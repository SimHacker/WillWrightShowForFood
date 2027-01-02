#!/usr/bin/env node
// Boot ITS on the cabinet's KA10, the way build/build.tcl boots it on SIMH's pdp10-ka:
// `boot ptr` reads DSKDMP off paper tape, then `its` and Altmode G start the system.
//
//   node scripts/ka10-its.mjs [workdir] [--rung simh|halves] [--login NAME] [--history N] [--seconds S]
//                             [--fuzz DIAL] [--type-ms N] [--now ISO] [--cmd|--keys TEXT [--wait TEXT]]... [--commit DIR] [--save ZIP [--check TEXT] [--expect TEXT]]
//
// After logging in, each --cmd is typed with a Return and the console is run until it prints
// the --wait that follows it, so `--cmd :macsym --wait "(C1)" --cmd "diff(x^3,x);" --wait "(C2)"`
// drives MACSYMA. --fuzz puts the halves switch's floating point through fuzzy.ts with a dial
// such as ulp=1,rate=0.01 or chop=8. In TEXT, \e is Altmode and ^X is Control-X.
//
// --save writes the machine as it stands, once the commands have run, to a snapshot zip the
// PDP-10 page loads for an instant start (apps/ties/src/lib/its-worker.js): the KA10's state and
// core, the packs' written blocks (ka10/snapshot.ts), page/worker.json (the system and the packs,
// so the page loads it only onto the same) and page/console.json (the paper printed since login,
// so the page shows the opening). It then loads the zip back into a fresh machine and types LOOK,
// or --check TEXT, and waits for the last --wait, or --expect TEXT, to prove the snapshot
// resumes; --check takes \e and ^X as --cmd does. --paper-from TEXT starts the paper at the --cmd TEXT instead,
// leaving out the steps before it. its/README.md has the commands for each snapshot.
//
// workdir holds dskdmp.rim and the packs its/packs.json lists, from the PDP-10/its
// project's prebuilt image (default ~/GroundUp/git/its/dl/work). The packs are
// only read: every block ITS writes stays in memory.
import { openSync, readSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { exactFloat } from "../dist/ka10/float.js";
import { fuzzy, parseDial } from "../dist/ka10/fuzzy.js";
import { ItsMachine } from "../dist/ka10/its.js";
import { MemoryStore } from "../dist/save/store.js";
import { packZip, unpackZip } from "../dist/save/zip.js";

const args = process.argv.slice(2);
const flag = (name, dflt) => {
	const i = args.indexOf(name);
	if (i < 0) return dflt;
	const v = args[i + 1];
	args.splice(i, 2);
	return v;
};
const login = flag("--login", "");
const history = Number(flag("--history", "0"));
const seconds = Number(flag("--seconds", "120"));
const rung = flag("--rung", "simh");
const fuzz = flag("--fuzz", "");
const save = flag("--save", "");
const paperFrom = flag("--paper-from", "");
// --type-ms N types a --cmd a key at a time, N simulated milliseconds apart, for a program that
// echoes as it reads, like TECO, where a long line typed at once overflows ITS's input buffer.
const typeMs = Number(flag("--type-ms", "0"));
const unescapeText = (t) => t.replace(/\\e/g, "\x1b").replace(/\^([@-_])/g, (_, c) => String.fromCharCode(c.charCodeAt(0) - 64));
// The --check text takes the same \e and ^X as --cmd: ^L is a screen editor's redisplay.
const checkText = unescapeText(flag("--check", "LOOK"));
const expect = flag("--expect", "");
// --now ISO sets the date and time ITS reads from the clock at boot, running on from there in wall
// time: DOCTOR and the other games keep working hours, and a snapshot can be made after them.
const nowFlag = flag("--now", "");
// --commit DIR writes each pack, with every block ITS wrote applied, into DIR under its own name, so
// what this run did to the file system (INQUIR entries, accounts) becomes part of the image.
const commitDir = flag("--commit", "");
// --cmd TEXT types TEXT and a Return; --keys TEXT types TEXT alone. Either may take a --wait. They
// run in the order given.
const cmds = [];
for (let i = 0; i < args.length; ) {
	if (args[i] !== "--cmd" && args[i] !== "--keys") {
		i++;
		continue;
	}
	const text = unescapeText(args[i + 1] ?? "");
	const w = args[i + 2] === "--wait" ? (args[i + 3] ?? "") : "";
	cmds.push({ text, wait: w, ret: args[i] === "--cmd" });
	args.splice(i, w ? 4 : 2);
}
const dir = args[0] ?? join(homedir(), "GroundUp/git/its/dl/work");

// The packs by unit, as both this script and the page attach them (apps/ties PACKS): a snapshot
// saves each unit's written blocks under its number, so the two must agree.
const PACK_UNITS = JSON.parse(readFileSync(new URL("../its/packs.json", import.meta.url), "utf8")).units;
// The console output already printed when the program's commands began, so the paper a snapshot
// keeps is the game from its opening on, not the login before it.
let paperStart = 0;

const BLOCK = 128 * 8;
class FilePack {
	constructor(path) {
		this.fd = openSync(path, "r");
		this.dirty = new Map();
		this.bytes = Buffer.alloc(BLOCK);
	}
	read(block, into) {
		const kept = this.dirty.get(block);
		if (kept) {
			into.set(kept);
			return;
		}
		this.bytes.fill(0);
		readSync(this.fd, this.bytes, 0, BLOCK, block * BLOCK);
		for (let i = 0; i < 128; i++) into[i] = this.bytes.readBigUInt64LE(i * 8);
	}
	write(block, from) {
		this.dirty.set(block, BigUint64Array.from(from));
	}
}

const nowAt = nowFlag ? Date.parse(nowFlag) : NaN;
const startedAt = Date.now();
const now = Number.isNaN(nowAt) ? undefined : () => new Date(nowAt + (Date.now() - startedAt));
const m = new ItsMachine({ rung, now, print: (ch) => process.stdout.write(String.fromCharCode(ch)) });
const cpu = m.cpu;
if (fuzz) {
	if (rung !== "halves") throw new Error("--fuzz needs --rung halves");
	cpu.float = fuzzy(exactFloat, parseDial(fuzz));
}
if (history) cpu.setHistory(history);
// The unit order of build/build.tcl: the system pack is the third one written.
const packs = PACK_UNITS.map((name) => new FilePack(join(dir, name)));
packs.forEach((pack, u) => m.dp.attach(u, pack));
m.pt.attach(new Uint8Array(readFileSync(join(dir, "dskdmp.rim"))));
m.bootPtr();

const t0 = performance.now();
const ticksPerSecond = 1_000_000 * cpu.events.ticksPerUsec;
const deadline = seconds * ticksPerSecond;

/** Run until the console has printed `text` since `from`, or the simulated deadline passes. */
function runUntil(text, from = 0) {
	while (cpu.events.now < deadline) {
		const why = cpu.run(10_000);
		if (m.output.indexOf(text, from) >= 0) return true;
		if (why === "halt") {
			console.error(`\n[halted at PC ${cpu.PC.toString(8)}]`);
			return false;
		}
	}
	console.error(`\n[gave up waiting for ${JSON.stringify(text)}]`);
	return false;
}

function report(what) {
	const s = (performance.now() - t0) / 1000;
	const sim = cpu.events.now / ticksPerSecond;
	console.error(
		`\n[${what}: ${s.toFixed(1)} s wall, ${sim.toFixed(1)} s simulated, ${cpu.instructions} instructions, ${(cpu.instructions / s / 1e6).toFixed(2)} MIPS, disk ${m.dp.reads} reads ${m.dp.writes} writes]`,
	);
}

function dump() {
	if (history) console.error(cpu.showHistory(Math.min(history, 60)).join("\n"));
}

let ok = runUntil("DSKDMP");
report("DSKDMP");
if (ok) {
	let mark = m.output.length;
	m.cty.type("its\r");
	ok = runUntil("\n", mark);
	mark = m.output.length;
	m.cty.type("\x1bg");
	ok = runUntil("IN OPERATION", mark);
	report("ITS");
	if (ok && login) {
		mark = m.output.length;
		m.cty.type("\x1a");
		runUntil("\n", mark);
		const t = cpu.events.now;
		while (cpu.events.now < t + ticksPerSecond) cpu.run(10_000);
		mark = m.output.length;
		m.cty.type(`:login ${login}\r`);
		ok = runUntil("Happy", mark); // "Happy hacking", which a system message can split in two
		const t2 = cpu.events.now;
		while (cpu.events.now < t2 + 2 * ticksPerSecond) cpu.run(10_000);
		report("login");
		paperStart = m.output.length;
		for (const c of cmds) {
			if (!ok) break;
			if (c.text === paperFrom) paperStart = m.output.length;
			mark = m.output.length;
			const typed = c.ret ? `${c.text}\r` : c.text;
			if (typeMs > 0) {
				for (const ch of typed) {
					m.cty.type(ch);
					const tk = cpu.events.now;
					while (cpu.events.now < tk + (typeMs / 1000) * ticksPerSecond) cpu.run(1_000);
				}
			} else m.cty.type(typed);
			if (c.wait) ok = runUntil(c.wait, mark);
			else {
				const t3 = cpu.events.now;
				while (cpu.events.now < t3 + ticksPerSecond) cpu.run(10_000);
			}
			report(JSON.stringify(c.text));
		}
	}
}
if (commitDir && ok) {
	mkdirSync(commitDir, { recursive: true });
	PACK_UNITS.forEach((name, u) => {
		const pack = packs[u];
		const bytes = Buffer.from(readFileSync(join(dir, name)));
		const block = Buffer.alloc(BLOCK);
		for (const [n, words] of pack.dirty) {
			for (let i = 0; i < 128; i++) block.writeBigUInt64LE(words[i], i * 8);
			block.copy(bytes, n * BLOCK);
		}
		writeFileSync(join(commitDir, name), bytes);
		console.error(`[committed ${name}: ${pack.dirty.size} blocks written into ${join(commitDir, name)}]`);
	});
}
if (save && ok) {
	// The paper the page shows, from the program's opening on: plain lines, control codes dropped.
	const paper = m.output.slice(paperStart);
	const lines = paper.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/[\x00-\x09\x0b-\x1f\x7f]/g, ""));
	while (lines.length > 1 && lines.at(-1) === "") lines.pop();

	const store = new MemoryStore();
	m.saveSnapshot(store, "its");
	store.put("page/worker.json", JSON.stringify({ system: "its", packs: PACK_UNITS, up: true }));
	// What ITS was told the console is, by a --cmd's :tctyp, so the page knows it after the load.
	const tctyp = cmds.map((c) => c.text.match(/^:tctyp (\w+)/i)?.[1]?.toLowerCase()).filter(Boolean).at(-1);
	const told = tctyp === "imlac" || tctyp === "timlac" ? "display" : tctyp === "glass" ? "glass" : tctyp === "printing" ? "paper" : null;
	store.put("page/console.json", JSON.stringify({ lines: lines.length ? lines : [""], told }));
	const bytes = await packZip(store, "auto");
	mkdirSync(dirname(save), { recursive: true });
	writeFileSync(save, bytes);
	console.error(`[saved ${save}: ${(bytes.length / 1024).toFixed(0)} KB, ${store.files.size} files, ${lines.length} lines of paper]`);

	// Load it back into a fresh machine on fresh packs and type --check (LOOK): a game that resumes
	// prints its room again, so --expect (the last --wait text) comes back.
	const room = expect || (cmds.at(-1)?.wait ?? "");
	const check = new ItsMachine({ rung, print: () => {} });
	PACK_UNITS.forEach((name, u) => check.dp.attach(u, new FilePack(join(dir, name))));
	check.loadSnapshot(await unpackZip(bytes));
	// ITS prints that it was revived a moment after the load, and keys typed meanwhile are lost.
	const revived = check.cpu.events.now + 3 * ticksPerSecond;
	while (check.cpu.events.now < revived) check.cpu.run(10_000);
	const mark = check.output.length;
	check.cty.type(`${checkText}\r`);
	const until = check.cpu.events.now + 10 * ticksPerSecond;
	while (check.cpu.events.now < until && check.output.indexOf(room, mark) < 0) check.cpu.run(10_000);
	const resumed = !!room && check.output.indexOf(room, mark) >= 0;
	const said = `${JSON.stringify(checkText)} printed ${JSON.stringify(room)}`;
	console.error(resumed ? `[round-trip: ${said}, the snapshot resumes]` : `[round-trip: ${JSON.stringify(checkText)} did not print ${JSON.stringify(room)}]`);
	ok = resumed;
}
if (fuzz) console.error(`[fuzz ${fuzz}: ${cpu.float.perturbed} of ${cpu.float.results} floating results changed]`);
if (cpu.coprocessed) {
	const top = [...cpu.coprocessed.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
	console.error(`[coprocessed: ${top.map(([op, n]) => `${op.toString(8)}×${n}`).join(" ") || "none"}]`);
}
if (!ok) dump();
process.exit(ok ? 0 : 1);
