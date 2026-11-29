#!/usr/bin/env node
// Boot TOPS-10 6.03 on the cabinet's KA10 from the four RP03 packs, the way tops10/run.ini
// boots it on SIMH's pdp10-ka, answer the monitor's questions, then type each --cmd.
//
//   node scripts/ka10-tops10.mjs [packdir] [--rung simh|halves] [--seconds S] [--history N]
//                                [--startup OPTION] [--warm FILE] [--cmd TEXT --wait TEXT]...
//
// packdir holds ka_dskb0.rp3 to ka_dskb3.rp3 (default ~/GroundUp/git/tops10/disks). The packs
// are only read: every block TOPS-10 writes stays in memory. In TEXT, ^X is Control-X and \r, \n
// are Return and Linefeed. --warm writes the 32 KB chunks of each pack that were read, as
// its/warm.json lists ITS's, for the page to fetch before it boots (tops10/README.md).
import { openSync, readSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Tops10Machine } from "../dist/ka10/tops10.js";

const args = process.argv.slice(2);
const flag = (name, dflt) => {
	const i = args.indexOf(name);
	if (i < 0) return dflt;
	const v = args[i + 1];
	args.splice(i, 2);
	return v;
};
const seconds = Number(flag("--seconds", "600"));
const rung = flag("--rung", "simh");
const history = Number(flag("--history", "0"));
const startup = flag("--startup", "QUICK");
const warmFile = flag("--warm", "");
const unescape = (t) =>
	t
		.replace(/\\r/g, "\r")
		.replace(/\\n/g, "\n")
		.replace(/\^([@-_])/g, (_, c) => String.fromCharCode(c.charCodeAt(0) - 64));
const cmds = [];
for (let i = args.indexOf("--cmd"); i >= 0; i = args.indexOf("--cmd")) {
	const text = unescape(args[i + 1] ?? "");
	const waits = args[i + 2] === "--wait";
	const w = waits ? unescape(args[i + 3] ?? "") : "";
	args.splice(i, waits ? 4 : 2);
	cmds.push({ text, wait: w });
}
const dir = args[0] ?? join(homedir(), "GroundUp/git/tops10/disks");

const BLOCK = 128 * 8;
/** Blocks per fetch: 32 KB, the page's chunk. */
const CHUNK = 32;
class FilePack {
	constructor(path) {
		this.fd = openSync(path, "r");
		this.dirty = new Map();
		this.bytes = Buffer.alloc(BLOCK);
		this.seen = new Set();
	}
	read(block, into) {
		const kept = this.dirty.get(block);
		if (kept) return into.set(kept);
		this.seen.add(Math.floor(block / CHUNK));
		this.bytes.fill(0);
		readSync(this.fd, this.bytes, 0, BLOCK, block * BLOCK);
		for (let i = 0; i < 128; i++) into[i] = this.bytes.readBigUInt64LE(i * 8);
	}
	write(block, from) {
		this.dirty.set(block, BigUint64Array.from(from));
	}
}

const m = new Tops10Machine({ rung, print: (ch) => process.stdout.write(String.fromCharCode(ch & 0o177)) });
const cpu = m.cpu;
if (history) cpu.setHistory(history);
const NAMES = [0, 1, 2, 3].map((u) => `ka_dskb${u}.rp3`);
const packs = NAMES.map((f) => new FilePack(join(dir, f)));
packs.forEach((p, u) => m.dp.attach(u, p));
m.boot();

const t0 = performance.now();
const ticksPerSecond = 1_000_000 * cpu.events.ticksPerUsec;
const deadline = seconds * ticksPerSecond;

function runUntil(text, from) {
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
	console.error(`\n[${what}: ${s.toFixed(1)} s wall, ${sim.toFixed(1)} s simulated, ${cpu.instructions} instructions, disk ${m.dp.reads} reads ${m.dp.writes} writes]`);
}

/** run.ini's answers, then each --cmd: wait for the text since the last answer, then type. */
const steps = [
	{ wait: "\r\n", text: "SYSTEM\r" },
	{ wait: "WHY RELOAD:", text: "SCHED\r" },
	{ wait: "DATE:", text: "DEC-1-79\r" },
	{ wait: "TIME:", text: "1400\r" },
	{ wait: "STARTUP OPTION", text: startup + "\r" },
	...cmds.map((c) => ({ wait: c.wait, text: `${c.text}${c.text.length === 1 && c.text < " " ? "" : "\r"}` })),
];
let mark = 0;
let ok = true;
for (const s of steps) {
	if (s.wait) ok = runUntil(s.wait, mark);
	else {
		const t = cpu.events.now;
		while (cpu.events.now < t + 2 * ticksPerSecond) cpu.run(10_000);
	}
	if (!ok) break;
	report(`saw ${JSON.stringify(s.wait)}`);
	// The monitor prints its prompt after the text waited for; a key before it is lost.
	const t = cpu.events.now;
	while (cpu.events.now < t + ticksPerSecond / 2) cpu.run(10_000);
	mark = m.output.length;
	m.cty.type(s.text);
}
if (ok) {
	const t = cpu.events.now;
	while (cpu.events.now < t + 3 * ticksPerSecond && cpu.events.now < deadline) cpu.run(10_000);
}
if (!ok && history) console.error(cpu.showHistory(Math.min(history, 60)).join("\n"));
report("end");
if (warmFile && ok) {
	const warm = { chunk: CHUNK * BLOCK, packs: Object.fromEntries(packs.map((p, u) => [NAMES[u], [...p.seen].sort((a, b) => a - b)])) };
	writeFileSync(warmFile, `${JSON.stringify(warm)}\n`);
	const n = packs.reduce((a, p) => a + p.seen.size, 0);
	console.error(`[${warmFile}: ${n} chunks, ${((n * CHUNK * BLOCK) / 1e6).toFixed(1)} MB]`);
}
process.exit(ok ? 0 : 1);
