#!/usr/bin/env node
// Makes catalog entries' pictures again from their cartridges' `shot:` (CARTRIDGES.md §7a, "Each
// entry has a picture of itself"): loads the entry's snapshot, or boots it, types the shot's
// steps, pictures what it says to, writes apps/ties/static/pictures/shots/<id>.svg and points the
// entry's `picture:` at it with ?<sha1 prefix>, leaving the catalog file's comments alone.
//
//   node scripts/catalog-pictures.mjs [id...] [--its DIR] [--tops10 DIR] [--dry]
//
// With no ids, every entry with a `shot`. --its is the ITS packs and snaps/ (ITS_PACKS, default
// ~/GroundUp/git/its/dl/pdp10-ka); --tops10 is TOPS-10's four packs (TOPS10_PACKS, default
// ~/GroundUp/git/tops10/disks), which an entry with runs.boot tops10 boots. --dry prints the
// paper instead of writing anything.
//
// A shot:
//   from: paper            what is pictured: paper (the console's or teletype's last lines),
//                          display (ITS's display console, 80 by 24, as the page draws it),
//                          340 (the PDP-7's Type 340: every stroke of a refresh) or screen (an
//                          Apple app's, disks/apple2/APPS.yml, as a PNG: apple2-<id>.png)
//   rows: 36               paper: how many of the last lines; cols: how wide, longer lines cut
//   refresh: 20000         340: how many cycles of strokes make the picture
//   steps:                 after the snapshot loads: type TEXT (\r Return, \e Altmode, ^X
//     - type: "open mailbox\r"   Control-X), wait TEXT (until the console prints it), run S
//     - wait: "leaflet"          (seconds of machine time), start (the picture's paper begins
//                                here, not with the paper the snapshot holds); on the PDP-7
//                                also switches N (the console switches; held down is 0) and
//                                demo (the program's own Demo, played to its end)
// The picture is taken when the last step is done.
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { mkdirSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse, parseDocument } from "yaml";
import { catalogText, editRoomFile, readRoomFile, roomDirs, roomsCatalog } from "./rooms.mjs";
import { Cabinet } from "../dist/cabinet.js";
import { assembleHilo, bootHilo } from "../dist/hilo.js";
import {
	assembleForthKernel,
	assembleLp370,
	bootDuel,
	bootForth,
	bootLp370,
	bootUnixV0,
	compileForth,
	DataHand,
	DemoPlayer,
	forthDemo,
	houseDemo,
	LP370_SWITCHES,
	LP370_TAPES,
	lp370Demo,
	parseRbImage,
	toSvg,
	TuringDevice,
	turingDemo,
	UltimateMachine,
	ultimateDemo,
	UM_DEFAULT_TIMING,
	wavingHand,
} from "../dist/index.js";
import { ItsMachine } from "../dist/ka10/its.js";
import { ItsDisplay } from "../dist/ka10/its-display.js";
import { Tops10Machine } from "../dist/ka10/tops10.js";
import { keepTtyPresent, setSystemLog } from "../dist/ka10/its-symbols.js";
import { assembleLander, bootLander } from "../dist/lander.js";
import { Pdp7 } from "../dist/plugins/pdp7.js";
import { Clock } from "../dist/plugins/clock.js";
import { LightPen } from "../dist/plugins/lightpen.js";
import { PaperTape } from "../dist/plugins/papertape.js";
import { Teletype } from "../dist/plugins/teletype.js";
import { TinyTitan } from "../dist/plugins/tiny-titan.js";
import { Type340 } from "../dist/plugins/type340.js";
import { loadSymelec } from "../dist/symelec-fixtures.js";
import { paperSvg } from "../dist/save/picture.js";
import { unpackZip } from "../dist/save/zip.js";
import { Apple2Plus, DiskII, glyphsFromRom, HIRES_PALETTE, hiresLine, textRows, VIDEX_PICTURE_HEIGHT, VIDEX_PICTURE_WIDTH, Videx } from "../dist/korz/apple2/index.js";
import { Korz6502 } from "../dist/korz/m6502.js";
import { encodePng } from "../dist/angel/png.js";
import { APPLE_HZ } from "../dist/angel/angel.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const CABINET = join(HERE, "..");
const SHOTS = join(CABINET, "../../apps/ties/static/pictures/shots");
// The pictures' recipes: each room's SHOT.yml (machine-room/), and the Apple apps' `shot` in APPS.yml.
const APPS = "disks/apple2/APPS.yml";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = args.indexOf(name);
	if (i < 0) return dflt;
	const v = args[i + 1];
	args.splice(i, 2);
	return v;
};
const has = (name) => {
	const i = args.indexOf(name);
	if (i >= 0) args.splice(i, 1);
	return i >= 0;
};
const itsDir = opt("--its", process.env.ITS_PACKS ?? join(homedir(), "GroundUp/git/its/dl/pdp10-ka"));
const tops10Dir = opt("--tops10", process.env.TOPS10_PACKS ?? join(homedir(), "GroundUp/git/tops10/disks"));
const dry = has("--dry");
const wanted = new Set(args);

const unescape = (t) => t.replace(/\\r/g, "\r").replace(/\\e/g, "\x1b").replace(/\^([@-_])/g, (_, c) => String.fromCharCode(c.charCodeAt(0) - 64));
const plain = (text) => text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/[\x00-\x09\x0b-\x1f\x7f]/g, ""));

/** The ITS packs by unit, as ka10-its.mjs and the page attach them. */
const PACK_UNITS = JSON.parse(readFileSync(new URL("../its/packs.json", import.meta.url), "utf8")).units;
const BLOCK = 128 * 8;
class FilePack {
	constructor(path) {
		this.fd = openSync(path, "r");
		this.dirty = new Map();
		this.bytes = Buffer.alloc(BLOCK);
	}
	read(block, into) {
		const kept = this.dirty.get(block);
		if (kept) return into.set(kept);
		this.bytes.fill(0);
		readSync(this.fd, this.bytes, 0, BLOCK, block * BLOCK);
		for (let i = 0; i < 128; i++) into[i] = this.bytes.readBigUInt64LE(i * 8);
	}
	write(block, from) {
		this.dirty.set(block, BigUint64Array.from(from));
	}
}

/** A shot's steps on a KA10's console; where its `start` step put the picture's first line, or -1. */
function playKa10(m, entry, shot, runFor) {
	const cpu = m.cpu;
	const second = 1_000_000 * cpu.events.ticksPerUsec;
	let mark = 0;
	let start = -1;
	for (const step of shot.steps ?? []) {
		if (step.start) start = m.output.length;
		else if (step.type !== undefined) {
			mark = m.output.length;
			m.cty.type(unescape(String(step.type)));
		} else if (step.wait !== undefined) {
			const text = unescape(String(step.wait));
			const until = cpu.events.now + 60 * second;
			while (cpu.events.now < until && m.output.indexOf(text, mark) < 0) runFor(0.01);
			const at = m.output.indexOf(text, mark);
			if (at < 0) throw new Error(`${entry.id}: gave up waiting for ${JSON.stringify(text)}; the console ends ${JSON.stringify(m.output.slice(-300))}`);
			const eol = cpu.events.now + 10 * second;
			while (cpu.events.now < eol && !/[\r\n]/.test(m.output.slice(at + text.length))) runFor(0.01);
		} else if (step.run !== undefined) runFor(Number(step.run));
	}
	return start;
}

/**
 * TOPS-10 booted from its packs as pdp10.svelte.js's TOPS10_BOOT boots it in the page: the
 * monitor's questions, NO INITIA, [100,100]'s login, TTY NO CRLF. Each answer waits half a
 * second, since a key typed before the monitor's prompt is lost.
 */
const TOPS10_BOOT = [
	["SYSTEM", "WHY RELOAD:"],
	["SCHED", "DATE:"],
	["DEC-1-79", "TIME:"],
	["1400", "STARTUP OPTION"],
	["NO INITIA", "OFF-LINE\r\n."],
	["login 100,100", "Password:"],
	["demo1", "\n."],
	["tty no crlf", "\n."],
];

/** TOPS-10 booted and logged in, the shot's steps typed. */
async function tops10Paper(entry, shot) {
	const m = new Tops10Machine({ rung: "halves", print: () => {} });
	["ka_dskb0.rp3", "ka_dskb1.rp3", "ka_dskb2.rp3", "ka_dskb3.rp3"].forEach((name, u) => m.dp.attach(u, new FilePack(join(tops10Dir, name))));
	m.boot();
	const cpu = m.cpu;
	const second = 1_000_000 * cpu.events.ticksPerUsec;
	const runFor = (s) => {
		const until = cpu.events.now + s * second;
		while (cpu.events.now < until) cpu.run(10_000);
	};
	const waitFor = (text, from) => {
		const until = cpu.events.now + 300 * second;
		while (cpu.events.now < until && m.output.indexOf(text, from) < 0) cpu.run(10_000);
		if (m.output.indexOf(text, from) < 0) throw new Error(`${entry.id}: TOPS-10's boot gave up waiting for ${JSON.stringify(text)}; the console ends ${JSON.stringify(m.output.slice(-300))}`);
	};
	waitFor("\r\n", 0);
	for (const [keys, wait] of TOPS10_BOOT) {
		runFor(0.5);
		const mark = m.output.length;
		m.cty.type(`${keys}\r`);
		waitFor(wait, mark);
	}
	runFor(0.5);
	const start = playKa10(m, entry, shot, runFor);
	return plain(m.output.slice(Math.max(start, 0)));
}

/** ITS from the entry's snapshot, the shot's steps typed: the paper as the page would show it. */
/** An ITS entry's snapshot loaded and revived, with its held paper and a way to run it. */
async function itsLoaded(entry) {
	const snap = entry.runs?.snapshot;
	if (!snap) throw new Error(`${entry.id}: a PDP-10 shot needs runs.snapshot`);
	const store = await unpackZip(new Uint8Array(readFileSync(join(itsDir, snap))));
	const m = new ItsMachine({ rung: "halves", print: () => {} });
	PACK_UNITS.forEach((name, u) => m.dp.attach(u, new FilePack(join(itsDir, name))));
	m.loadSnapshot(store);
	// As the page leaves ITS: the system job's log off the console, and the console never idle.
	setSystemLog(m.cpu, -1);
	const held = store.has("page/console.json") ? JSON.parse(store.text("page/console.json")).lines : [];
	const cpu = m.cpu;
	const second = 1_000_000 * cpu.events.ticksPerUsec;
	const runFor = (s) => {
		const until = cpu.events.now + s * second;
		while (cpu.events.now < until) {
			cpu.run(10_000);
			keepTtyPresent(cpu, 0);
		}
	};
	// ITS says it was revived a moment after the load; keys typed while it does are lost.
	runFor(3);
	return { m, held, runFor };
}

async function itsPaper(entry, shot) {
	const { m, held, runFor } = await itsLoaded(entry);
	const start = playKa10(m, entry, shot, runFor);
	if (start >= 0) return plain(m.output.slice(start));
	const printed = plain(m.output);
	// The held paper's last line, the prompt, goes on with the first line printed after the load.
	return held.length ? [...held.slice(0, -1), held.at(-1) + (printed[0] ?? ""), ...printed.slice(1)] : printed;
}

/**
 * An ITS entry's display screen: what ITS sent after the load, cursor codes and all, drawn on
 * the page's 80 by 24 ItsDisplay (pdp10.svelte.js DISPLAY), its rows as the picture's lines. A
 * snapshot made in a screen editor starts with an empty screen, so the shot's steps type its
 * redisplay (^L) first.
 */
async function itsDisplay(entry, shot) {
	const { m, runFor } = await itsLoaded(entry);
	const mark = m.output.length;
	const start = playKa10(m, entry, shot, runFor);
	const screen = new ItsDisplay({ cols: 80, rows: 24 });
	screen.feed([...m.output.slice(start >= 0 ? start : mark)].map((c) => c.charCodeAt(0)));
	return screen.screenLines();
}

const tapeText = (rel) => readFileSync(join(CABINET, "tapes", rel), "utf8");
const tapeBytes = (rel) => readFileSync(join(CABINET, "tapes", rel));

/**
 * The PDP-7 programs a shot can boot, as cabinet-programs.js boots them: the switches it sets,
 * and the demo its Demo button plays, which a shot's `demo` step plays to the end.
 */
const PDP7_PROGRAMS = {
	hilo: { boot: ({ cpu }) => bootHilo(cpu, assembleHilo(tapeText("hilo/hilo.s"), tapeText("lib/readln.s"))) },
	lander: { boot: ({ cpu }) => bootLander(cpu, assembleLander(tapeText("lander/lander.s"), tapeText("lib/readln.s"))) },
	symelec: {
		// What the house demo needs: without bigpic the display file runs out before the flag.
		boot: ({ cpu }) => {
			loadSymelec(cpu, ["core8k", "bigpic"]);
			cpu.pc = 0o22;
		},
		demo: (h) => houseDemo(h),
	},
	lp370: {
		boot: ({ cpu }, my) => {
			my.program = assembleLp370(Object.fromEntries(LP370_TAPES.map((n) => [n, tapeText(`lp370/${n}`)])));
			bootLp370(cpu, my.program, LP370_SWITCHES.sensitivity | LP370_SWITCHES.intensity(7));
		},
		demo: (h, my) => lp370Demo(h, my.program),
	},
	duel: {
		boot: ({ cpu, box, ptr }) => {
			if (!bootDuel(box, cpu, ptr, tapeBytes("duel/rim.pt"), tapeBytes("duel/duel.pt"))) throw new Error("DUEL did not load to 646");
			cpu.switches = 0o777777;
		},
	},
	forth: forthProgram({ rings: true, demo: (h) => forthDemo(h) }),
	turing: forthProgram({
		extras: ["code.fs", "interrupt.fs", "tags.fs", "turing.fs", "pcomp-tm.fs"],
		devices: (cpu) => [new TuringDevice({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), rate: 1 / 3 })],
		demo: (h) => turingDemo(h),
	}),
	ultimate: forthProgram({
		extras: ["code.fs", "interrupt.fs", "tags.fs", "ultimate.fs"],
		devices: () => [new UltimateMachine(timesTiming(4))],
		demo: (h) => ultimateDemo(h),
	}),
	hand: forthProgram({
		extras: ["code.fs", "tags.fs", "clip.fs", "turtle3d.fs", "datahand.fs"],
		devices: (cpu, my) => [(my.hand = new DataHand())],
		// The page's synthetic hand, waving, until a camera sees one: fed each step at machine time.
		tick: (my, t) => my.hand.feed(wavingHand(t)),
	}),
	"ultimate-hand": forthProgram({
		extras: ["code.fs", "tags.fs", "clip.fs", "turtle3d.fs", "datahand.fs", "ultimate-hand.fs"],
		devices: (cpu, my) => [(my.hand = new DataHand()), new UltimateMachine(timesTiming(50))],
		tick: (my, t) => my.hand.feed(wavingHand(t)),
	}),
};

/** The Ultimate Machine's timing slowed n times, as cabinet-programs.js slows it for the page. */
function timesTiming(n) {
	return Object.fromEntries(Object.entries(UM_DEFAULT_TIMING).map(([k, v]) => [k, v * n]));
}

/**
 * Mitch Bradley's PDP-7 Forth as cabinet-programs.js's forthProgram builds it: as7 sop.s
 * kernel-names-full.s end.s, PIXIE's rings before end.s if `rings`, then the prelude, CREATE
 * DOES>, the turtle, the rings' words and the program's own files compiled on the machine.
 */
function forthProgram({ rings = false, extras = [], devices, demo, tick }) {
	let image = null;
	const forth = (f) => tapeText(`pdp7forth/${f}`);
	return {
		devices,
		tick,
		demo,
		boot: ({ cpu }) => {
			image ??= compileForth({
				kernel: assembleForthKernel({
					sop: tapeText("pdp7unix/sop.s"),
					kernel: forth("kernel-names-full.s"),
					end: forth("end.s"),
					kernelName: "kernel-names-full.s",
					pixie: rings ? { glue: forth("pixie.s"), rsppix: forth("rsppix.s") } : undefined,
				}),
				sources: ["prelude.fs", "does.fs", "turtle.fs", ...(rings ? ["pixie.fs"] : []), ...extras].map(forth),
			});
			bootForth(cpu, image);
		},
	};
}

/** A PDP-7 program booted fresh with its teletype and 340, the shot's steps played. */
function pdp7Run(entry, shot) {
	const prog = PDP7_PROGRAMS[entry.runs?.program];
	if (!prog) throw new Error(`${entry.id}: no way yet to boot PDP-7 program ${entry.runs?.program}`);
	const cpu = new Pdp7({ coreWords: 8192 });
	const tty = new Teletype({ printCycles: 100 });
	const pen = new LightPen({ aperture: 12, name: "shot", enabled: false });
	const t340 = new Type340({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), pens: [pen] });
	const ptr = new PaperTape();
	const my = {};
	const box = new Cabinet({ cpu, devices: [tty, t340, new Clock({ cpu }), ptr, new TinyTitan(), ...(prog.devices?.(cpu, my) ?? [])] });
	t340.clock = () => box.cycles;
	prog.boot({ cpu, box, ptr }, my);
	// 1.75 us a memory cycle.
	const second = 571_429;
	/** Runs n cycles, a program's `tick` between every 50,000 with the machine's time in seconds. */
	const run = (n) => {
		if (!prog.tick) return box.run(n);
		let step = {};
		for (let left = n; left > 0; left -= 50_000) {
			prog.tick(my, box.cycles / second);
			step = box.run(Math.min(left, 50_000));
		}
		return step;
	};
	const typeKey = (c) => tty.type((c === "\n" ? 0o15 : c.charCodeAt(0)) | 0o200);
	run(second / 5);
	let mark = 0;
	let start = -1;
	for (const step of shot.steps ?? []) {
		if (step.start) start = tty.printed().length;
		else if (step.type !== undefined) {
			mark = tty.printed().length;
			for (const c of unescape(String(step.type))) {
				typeKey(c);
				run(2_000);
			}
		} else if (step.wait !== undefined) {
			const text = unescape(String(step.wait));
			let spent = 0;
			while (spent < 60 * second && tty.printed().indexOf(text, mark) < 0) {
				run(10_000);
				spent += 10_000;
			}
			const at = tty.printed().indexOf(text, mark);
			if (at < 0) throw new Error(`${entry.id}: gave up waiting for ${JSON.stringify(text)}; the paper ends ${JSON.stringify(tty.printed().slice(-300))}`);
			spent = 0;
			while (spent < 10 * second && !/[\r\n]/.test(tty.printed().slice(at + text.length))) {
				run(10_000);
				spent += 10_000;
			}
		} else if (step.run !== undefined) run(Math.round(Number(step.run) * second));
		else if (step.switches !== undefined) cpu.switches = Number(step.switches);
		else if (step.demo) {
			if (!prog.demo) throw new Error(`${entry.id}: ${entry.runs.program} has no demo`);
			const type = (text) => {
				for (const c of text) typeKey(c);
			};
			const player = new DemoPlayer(prog.demo({ cpu, pen, type }, my));
			let spent = 0;
			while (!player.done && spent < 200_000_000) spent += player.advance(run, 50_000);
			if (!player.done) throw new Error(`${entry.id}: the demo did not finish`);
		}
	}
	run(second / 5);
	return { tty, t340, box: { run }, start };
}

/**
 * PDP-7 UNIX from the pdp7-unix restoration, booted off the RB09 as unixv0.ts's bootUnixV0 boots
 * it, the shot's steps typed as its teletype takes them.
 */
function unixPaper(entry, shot) {
	const u = bootUnixV0({ image: parseRbImage(gunzipSync(tapeBytes("unixv0/image.fs.gz"))), bootTape: tapeBytes("unixv0/boot.rim") });
	const second = 571_429;
	let start = -1;
	for (const step of shot.steps ?? []) {
		if (step.start) start = u.paper().length;
		else if (step.type !== undefined) u.type(unescape(String(step.type)));
		else if (step.wait !== undefined) {
			const text = unescape(String(step.wait));
			if (!u.runUntil(text, 120 * second)) throw new Error(`${entry.id}: gave up waiting for ${JSON.stringify(text)}; the paper ends ${JSON.stringify(u.paper().slice(-300))}`);
		} else if (step.run !== undefined) u.box.run(Math.round(Number(step.run) * second));
	}
	// The kernel ends a line with LF, then CR.
	return plain(u.paper().slice(Math.max(start, 0)).replace(/\n\r/g, "\n"));
}

const pdp7Paper = async (entry, shot) => {
	if (entry.runs?.program === "unix") return unixPaper(entry, shot);
	const { tty, start } = pdp7Run(entry, shot);
	return plain(tty.printed().slice(Math.max(start, 0)));
};

/** What the 340 draws in a refresh (`refresh` cycles, default 20000), as media.ts's toSvg draws it. */
const pdp7Screen = async (entry, shot) => {
	const { t340, box } = pdp7Run(entry, shot);
	// A frame arrives in pieces: the picture is every piece of a whole refresh, each stroke
	// once, at its brightest, since a program redraws the same ones many times over.
	const strokes = new Map();
	t340.onFrame = (f) => {
		for (const s of f.segments) {
			if (!s.intensify) continue;
			const key = `${s.x0},${s.y0},${s.x1},${s.y1}`;
			if ((strokes.get(key)?.intensity ?? -1) < s.intensity) strokes.set(key, s);
		}
	};
	box.run(Number(shot.refresh ?? 20_000));
	t340.onFrame = undefined;
	return toSvg([...strokes.values()], { size: 512 });
};

/**
 * An Apple app booted on the Korz Apple ][+ with a language card, its first start's disks in
 * the drives (or the shot's `start`, by label), the shot's steps played: run S, type TEXT, wait
 * TEXT (until the text screen shows it), insert { drive1: disk } as an app's actions do, and
 * actions S (for S seconds the app's actions answer the prompts they name, as on the page). The screen as a PNG, each line twice, text white on
 * black and graphics in color, as scripts/lcp-angel.mjs paints it.
 */
async function appleScreen(entry, shot) {
	const roms = (f) => new Uint8Array(readFileSync(join(CABINET, "roms/apple2", f)));
	const start = shot.start ? entry.starts.find((s) => s.label === shot.start) : entry.starts[0];
	if (!start) throw new Error(`${entry.id}: no start ${shot.start}`);
	const board = new Apple2Plus(roms("apple2plus.rom"));
	board.installLanguageCard();
	const disk = new DiskII(roms("diskii.rom"));
	const insert = (drive, id) => {
		const file = entry.disks[id]?.file;
		if (!file) throw new Error(`${entry.id}: no disk ${id}`);
		disk.insert(drive, new Uint8Array(readFileSync(join(CABINET, "disks/apple2", file))), file.split("/").at(-1));
	};
	start.drives.forEach((id, i) => insert(i + 1, id));
	board.plug(6, disk);
	const videx = entry.profile?.includes("videx") ? new Videx(roms("videx-fw24.rom"), roms("videx-chr.rom")) : null;
	if (videx) board.plug(3, videx);
	const onVidex = () => !!videx && Videx.showing(board.annunciators, board.graphics);
	const cpu = new Korz6502(board, { korz: "compile" });
	cpu.reset();
	const keys = [];
	const run = (seconds) => {
		const end = board.cycles + seconds * APPLE_HZ;
		while (board.cycles < end) {
			cpu.step();
			if (keys.length && !(board.key & 0x80)) board.press(keys.shift());
		}
	};
	const screenText = () => onVidex() ? videx.text().join("\n") : textRows((a) => board.ram[a] ?? 0, board.mode().page2 ? 0x800 : 0x400).join("\n");
	for (const step of shot.steps ?? []) {
		if (step.run !== undefined) run(Number(step.run));
		else if (step.insert) for (const [drive, id] of Object.entries(step.insert)) insert(Number(drive.replace("drive", "")), id);
		else if (step.actions !== undefined) {
			// The app's actions answer their prompts, as the page's screen angel does, a screen once.
			let answered = "";
			for (let t = 0; t < Number(step.actions); t += 0.25) {
				run(0.25);
				const text = screenText();
				// The longest prompt on the screen: FLIP DISK OVER AND HIT RETURN, not HIT RETURN.
				const act = keys.length ? undefined : (entry.actions ?? []).filter((a) => a.prompt && text.includes(a.prompt)).sort((a, b) => b.prompt.length - a.prompt.length)[0];
				if (!act || answered === text) continue;
				answered = text;
				for (const [drive, id] of Object.entries(act.insert ?? {})) insert(Number(drive.replace("drive", "")), start.use?.[id] ?? id);
				for (const c of act.keys ?? "") keys.push(c.charCodeAt(0));
			}
		}
		else if (step.type !== undefined) for (const c of unescape(String(step.type))) keys.push(c.charCodeAt(0));
		else if (step.wait !== undefined) {
			const text = unescape(String(step.wait));
			let spent = 0;
			while (spent < 120 && !screenText().includes(text)) {
				run(0.25);
				spent += 0.25;
			}
			if (!screenText().includes(text)) throw new Error(`${entry.id}: gave up waiting for ${JSON.stringify(text)}; the screen says\n${screenText()}`);
		}
	}
	while (keys.length) run(0.05);
	run(0.5);
	if (onVidex()) {
		const W = VIDEX_PICTURE_WIDTH, H = VIDEX_PICTURE_HEIGHT;
		const once = new Uint8ClampedArray(W * H * 4);
		videx.paint(once, 0, [0xff, 0xff, 0xff], [0, 0, 0]);
		const data = new Uint8ClampedArray(W * H * 2 * 4);
		for (let y = 0; y < H; y++) for (const yy of [2 * y, 2 * y + 1]) data.set(once.subarray(y * W * 4, (y + 1) * W * 4), yy * W * 4);
		return { png: await encodePng({ width: W, height: H * 2, data }) };
	}
	const face = glyphsFromRom(roms("chargen.rom"));
	const W = 560, H = 192;
	const data = new Uint8ClampedArray(W * H * 2 * 4);
	const put = (x, y, [r, g, b]) => {
		for (const yy of [2 * y, 2 * y + 1]) data.set([r, g, b, 255], (yy * W + x) * 4);
	};
	const mode = board.mode();
	const ram = board.ram;
	const hiresBytes = new Uint8Array(40);
	for (let y = 0; y < H; y++) {
		const below = mode.mixed && y >= 160;
		const hires = mode.graphics && mode.hires && !below;
		const lores = mode.graphics && !mode.hires && !below;
		const textAt = (mode.page2 ? 0x800 : 0x400) + ((y >> 3) & 7) * 0x80 + (y >> 6) * 0x28;
		if (hires) {
			const at = (mode.page2 ? 0x4000 : 0x2000) + (y & 7) * 0x400 + ((y >> 3) & 7) * 0x80 + (y >> 6) * 0x28;
			for (let col = 0; col < 40; col++) hiresBytes[col] = ram[at + col] ?? 0;
			const colors = hiresLine(hiresBytes);
			for (let x = 0; x < W; x++) put(x, y, HIRES_PALETTE[colors[x]] ?? [0, 0, 0]);
			continue;
		}
		for (let col = 0; col < 40; col++) {
			const byte = ram[textAt + col] ?? 0;
			if (lores) {
				const color = HIRES_PALETTE[y & 4 ? byte >> 4 : byte & 0xf] ?? [0, 0, 0];
				for (let b = 0; b < 14; b++) put(col * 14 + b, y, color);
				continue;
			}
			const bits = (face[(byte & 0x3f) * 8 + (y & 7)] ?? 0) ^ (byte < 0x40 ? 0x7f : 0);
			for (let b = 0; b < 7; b++) {
				const c = (bits >> b) & 1 ? [0xf0, 0xf0, 0xf0] : [0, 0, 0];
				put(col * 14 + b * 2, y, c);
				put(col * 14 + b * 2 + 1, y, c);
			}
		}
	}
	return { png: await encodePng({ width: W, height: H * 2, data }) };
}

const PICTURERS = {
	apple2: { screen: appleScreen },
	pdp10: { paper: (entry, shot) => (entry.runs.boot === "tops10" ? tops10Paper(entry, shot) : itsPaper(entry, shot)), display: itsDisplay },
	pdp7: { paper: pdp7Paper, 340: pdp7Screen },
};

let failed = 0;
/**
 * One picture: made by its machine's picturer from its shot, written to the shots, and its URL
 * given to `set` (which says whether that changed the catalog).
 */
async function picture(id, entry, shot, set) {
	const file = id.replace(":", "-");
	const from = shot.from ?? "paper";
	const make = PICTURERS[entry.runs?.machine]?.[from];
	if (!make) {
		console.error(`${id}: no way yet to picture ${from} on ${entry.runs?.machine}`);
		failed++;
		return false;
	}
	try {
		// Paper comes back as lines; a screen as its SVG.
		const got = await make(entry, shot);
		if (dry) {
			const said = got.png ? `${got.png.length} bytes of PNG` : typeof got === "string" ? `${(got.match(/<(line|circle) /g) ?? []).length} strokes` : got.slice(-Number(shot.rows ?? 36)).join("\n");
			console.log(`== ${id}\n${said}`);
			return false;
		}
		const [bytes, ext] = got.png ? [got.png, "png"] : [typeof got === "string" ? got : paperSvg(got, { cols: shot.cols, rows: shot.rows, screen: from === "display" }), "svg"];
		mkdirSync(SHOTS, { recursive: true });
		writeFileSync(join(SHOTS, `${file}.${ext}`), bytes);
		const url = `/pictures/shots/${file}.${ext}?${createHash("sha1").update(bytes).digest("hex").slice(0, 8)}`;
		console.log(`${id}: ${url}`);
		return set(url);
	} catch (e) {
		console.error(e.message);
		failed++;
		return false;
	}
}

/** Set a YAML map's picture, before its tags if it has none yet. */
function setPictureOn(doc, map, url) {
	if (map.get("picture") === url) return false;
	if (map.has("picture")) map.set("picture", url);
	else {
		const at = map.items.findIndex((p) => p.key?.value === "tags");
		map.items.splice(at < 0 ? map.items.length : at, 0, doc.createPair("picture", url));
	}
	return true;
}

// The rooms: each with a SHOT.yml, its picture written into its ROOM.yml.
const catalog = roomsCatalog();
for (const [id, dir] of roomDirs()) {
	// SHOT.yml holds the room's `shot:` section.
	const shot = readRoomFile(dir, "SHOT.yml")?.shot;
	if (!shot || (wanted.size && !wanted.has(id))) continue;
	const entry = catalog.entry(id);
	if (!entry) continue;
	await picture(id, entry, shot, (url) => editRoomFile(dir, "ROOM.yml", (doc) => setPictureOn(doc, doc.contents, url)));
}

// The Apple apps, in APPS.yml.
{
	const file = join(CABINET, APPS);
	const doc = parseDocument(readFileSync(file, "utf8"));
	let changed = false;
	for (const node of doc.get("apps").items) {
		const raw = node.toJSON();
		// An Apple app's catalog id is apple2:<id> (src/apple2/disk-catalog.ts), its picture apple2-<id>.
		const id = `apple2:${raw.id}`;
		if (!raw.shot || (wanted.size && !wanted.has(id))) continue;
		if (await picture(id, { ...raw, runs: { machine: "apple2" } }, raw.shot, (url) => setPictureOn(doc, node, url))) changed = true;
	}
	if (changed) writeFileSync(file, catalogText(doc));
}
process.exit(failed ? 1 : 0);
