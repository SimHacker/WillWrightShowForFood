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
//   from: paper            what is pictured: paper (the console's or teletype's last lines)
//   rows: 36               how many of the last lines; cols: how wide, longer lines cut
//   steps:                 after the snapshot loads: type TEXT (\r Return, \e Altmode, ^X
//     - type: "open mailbox\r"   Control-X), wait TEXT (until the console prints it), run S
//     - wait: "leaflet"          (seconds of machine time), start (the picture's paper begins
//                                here, not with the paper the snapshot holds)
// The picture is taken when the last step is done.
import { createHash } from "node:crypto";
import { mkdirSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";
import { Cabinet } from "../dist/cabinet.js";
import { assembleHilo, bootHilo } from "../dist/hilo.js";
import { ItsMachine } from "../dist/ka10/its.js";
import { Tops10Machine } from "../dist/ka10/tops10.js";
import { keepTtyPresent, setSystemLog } from "../dist/ka10/its-symbols.js";
import { assembleLander, bootLander } from "../dist/lander.js";
import { Pdp7 } from "../dist/plugins/pdp7.js";
import { Teletype } from "../dist/plugins/teletype.js";
import { paperSvg } from "../dist/save/picture.js";
import { unpackZip } from "../dist/save/zip.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const CABINET = join(HERE, "..");
const SHOTS = join(CABINET, "../../apps/ties/static/pictures/shots");
const CATALOGS = ["its/catalog.yml", "tapes/catalog.yml"];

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
const PACK_UNITS = ["rp03.2", "rp03.3", "rp03.0", "rp03.1"];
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
async function itsPaper(entry, shot) {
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
	const start = playKa10(m, entry, shot, runFor);
	if (start >= 0) return plain(m.output.slice(start));
	const printed = plain(m.output);
	// The held paper's last line, the prompt, goes on with the first line printed after the load.
	return held.length ? [...held.slice(0, -1), held.at(-1) + (printed[0] ?? ""), ...printed.slice(1)] : printed;
}

/** The PDP-7 programs a shot can boot, as cabinet-programs.js boots them. */
const PDP7_PROGRAMS = {
	hilo: { tape: "hilo/hilo.s", assemble: assembleHilo, boot: bootHilo },
	lander: { tape: "lander/lander.s", assemble: assembleLander, boot: bootLander },
};

/** A PDP-7 program booted fresh, the shot's steps typed on its teletype. */
async function pdp7Paper(entry, shot) {
	const prog = PDP7_PROGRAMS[entry.runs?.program];
	if (!prog) throw new Error(`${entry.id}: no way yet to boot PDP-7 program ${entry.runs?.program}`);
	const tape = (rel) => readFileSync(join(CABINET, "tapes", rel), "utf8");
	const program = prog.assemble(tape(prog.tape), tape("lib/readln.s"));
	const cpu = new Pdp7({ coreWords: 8192 });
	const tty = new Teletype({ printCycles: 100 });
	const box = new Cabinet({ cpu, devices: [tty] });
	prog.boot(cpu, program);
	// 1.75 us a memory cycle.
	const second = 571_429;
	box.run(second / 5);
	let mark = 0;
	let start = -1;
	for (const step of shot.steps ?? []) {
		if (step.start) start = tty.printed().length;
		else if (step.type !== undefined) {
			mark = tty.printed().length;
			for (const c of unescape(String(step.type))) {
				tty.type(c.charCodeAt(0) | 0o200);
				box.run(2_000);
			}
		} else if (step.wait !== undefined) {
			const text = unescape(String(step.wait));
			let spent = 0;
			while (spent < 60 * second && tty.printed().indexOf(text, mark) < 0) { box.run(10_000); spent += 10_000; }
			const at = tty.printed().indexOf(text, mark);
			if (at < 0) throw new Error(`${entry.id}: gave up waiting for ${JSON.stringify(text)}; the paper ends ${JSON.stringify(tty.printed().slice(-300))}`);
			spent = 0;
			while (spent < 10 * second && !/[\r\n]/.test(tty.printed().slice(at + text.length))) { box.run(10_000); spent += 10_000; }
		} else if (step.run !== undefined) box.run(Math.round(Number(step.run) * second));
	}
	box.run(second / 5);
	return plain(tty.printed().slice(Math.max(start, 0)));
}

const PICTURERS = {
	pdp10: { paper: (entry, shot) => (entry.runs.boot === "tops10" ? tops10Paper(entry, shot) : itsPaper(entry, shot)) },
	pdp7: { paper: pdp7Paper },
};

const catalogText = (doc) =>
	doc
		.toString({ lineWidth: 0, flowCollectionPadding: true })
		.split("\n")
		.map((line) => (/^\s*(-\s+)?(title|description|about):/.test(line) ? line : line.replace(/\[ ([^[\]]*?) \]/g, "[$1]")))
		.join("\n");

let failed = 0;
for (const rel of CATALOGS) {
	const file = join(CABINET, rel);
	const doc = parseDocument(readFileSync(file, "utf8"));
	const defaults = doc.get("defaults")?.toJSON() ?? {};
	let changed = false;
	for (const node of doc.get("entries").items) {
		const raw = node.toJSON();
		if (!raw.shot || (wanted.size && !wanted.has(raw.id))) continue;
		const entry = { ...raw, runs: { ...defaults.runs, ...raw.runs } };
		const from = raw.shot.from ?? "paper";
		const make = PICTURERS[entry.runs.machine]?.[from];
		if (!make) {
			console.error(`${raw.id}: no way yet to picture ${from} on ${entry.runs.machine}`);
			failed++;
			continue;
		}
		try {
			const lines = await make(entry, raw.shot);
			if (dry) {
				console.log(`== ${raw.id}\n${lines.slice(-Number(raw.shot.rows ?? 36)).join("\n")}`);
				continue;
			}
			const svg = paperSvg(lines, { cols: raw.shot.cols, rows: raw.shot.rows });
			mkdirSync(SHOTS, { recursive: true });
			writeFileSync(join(SHOTS, `${raw.id}.svg`), svg);
			const url = `/pictures/shots/${raw.id}.svg?${createHash("sha1").update(svg).digest("hex").slice(0, 8)}`;
			if (node.get("picture") !== url) {
				if (node.has("picture")) node.set("picture", url);
				else {
					const at = node.items.findIndex((p) => p.key?.value === "tags");
					node.items.splice(at < 0 ? node.items.length : at, 0, doc.createPair("picture", url));
				}
				changed = true;
			}
			console.log(`${raw.id}: ${url}`);
		} catch (e) {
			console.error(e.message);
			failed++;
		}
	}
	if (changed) writeFileSync(file, catalogText(doc));
}
process.exit(failed ? 1 : 0);
