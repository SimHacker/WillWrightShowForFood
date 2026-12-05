#!/usr/bin/env node
// Checks the compiled blocks (src/sparc/compile.ts) against the interpreter: two SPARCstation 1s
// from snaps/sunos413-shell.zip, one running blocks and one interpreting every instruction, both
// starting OpenWindows as sparc-busy-bench.mjs does, compared after every run of `chunk` cycles.
// At the first difference it starts again, goes to the start of that run, and goes on in runs of
// 64 cycles, then prints both states and the blocks the compiled machine entered in that run.
//
//   node scripts/sparc-lockstep.mjs [seconds] [chunk]
//
// It prints a line each emulated second, and gives up after SPARC_WALL_S seconds of wall time
// (default 180), exiting 2. SPARC_HEAT sets how hot a start must be to compile; a low one
// compiles more and checks more.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { disasm } from "../dist/sparc/disasm.js";
import { SS1 } from "../dist/sparc/index.js";
import { busyMachine } from "./sparc-busy.mjs";
import { FileBlocks } from "./sparc-file-blocks.mjs";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const seconds = Number(process.argv[2] ?? 42);
const chunk = Number(process.argv[3] ?? 20000);
const wallS = Number(process.env.SPARC_WALL_S ?? 180);
const heat = Number(process.env.SPARC_HEAT ?? 0) || undefined;
const files = {
	rom: readFileSync(join(W, "roms/sun4_300/ss1v29.rom")),
	nvram: readFileSync(join(W, "nvram/sun4_60/timekpr")),
	fcode: execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]),
	snapshot: readFileSync(join(W, "snaps/sunos413-shell.zip")),
};
const disk = join(W, "disks/sunos413.hd");

async function pair() {
	const a = await busyMachine({ ...files, blocks: new FileBlocks(disk), compiled: true, heat });
	const b = await busyMachine({ ...files, blocks: new FileBlocks(disk), compiled: false });
	return { a, b };
}

/** The differences between the two CPUs, as lines; none if they agree. */
function differ(a, b) {
	const out = [];
	for (const f of ["pc", "npc", "cycles", "psr", "wim", "y", "tbr", "annul", "errorMode"]) {
		if (a[f] !== b[f]) out.push(`${f}: compiled ${hex(a[f])}, interpreted ${hex(b[f])}`);
	}
	for (let i = 0; i < a.r.length; i++) if (a.r[i] !== b.r[i]) out.push(`r[${i}]: compiled ${hex(a.r[i])}, interpreted ${hex(b.r[i])}`);
	return out;
}
const hex = (v) => (typeof v === "number" ? (v >>> 0).toString(16) : String(v));

/** Records the blocks `cpu` enters: wraps each block it compiles from now on. */
function watch(cpu, log) {
	const compile = cpu.compileAt;
	cpu.compileAt = function (key, h, p, s, op) {
		const fn = compile.call(this, key, h, p, s, op);
		if (fn === null) return null;
		const wrapped = (...args) => {
			const r = fn(...args);
			log.push({ pc: args[9], cycles: args[8], p, r, src: fn.toString() });
			return r;
		};
		this.blockFn[h] = wrapped;
		return wrapped;
	};
}

const { a, b } = await pair();
const end = a.cpu.cycles + seconds * SS1.clock;
const t0 = performance.now();
const counts = (c) => `${c.blocksCompiled} compiled, ${c.blocksRun} run, ${c.blocksDropped} dropped, ${Math.round(process.memoryUsage().rss / 1e6)} MB`;
/** Gives up past the wall-clock limit, saying where it got to. */
const deadline = () => {
	if (performance.now() - t0 < wallS * 1000) return;
	console.log(`gave up after ${wallS} s of wall time at emulated cycle ${a.cpu.cycles}; ${counts(a.cpu)}`);
	process.exit(2);
};
let bad = -1;
let lastSecond = 0;
while (a.cpu.cycles < end) {
	const c0 = a.cpu.cycles;
	a.pump();
	b.pump();
	a.m.run(chunk);
	b.m.run(chunk);
	if (differ(a.cpu, b.cpu).length) {
		bad = c0;
		break;
	}
	deadline();
	const s = Math.floor((a.cpu.cycles - (end - seconds * SS1.clock)) / SS1.clock);
	if (s > lastSecond) {
		lastSecond = s;
		console.log(`${s} emulated s agree, ${((performance.now() - t0) / 1000).toFixed(1)} s; ${counts(a.cpu)}`);
	}
}
if (bad < 0) {
	let same = true;
	for (let i = 0; i < a.m.ram.length; i++) if (a.m.ram[i] !== b.m.ram[i]) { same = false; console.log(`RAM differs at word ${i}`); break; }
	console.log(same ? `agree for ${seconds} emulated s, RAM and registers; ${a.cpu.blocksCompiled} blocks` : "registers agree, RAM does not");
	process.exit(same ? 0 : 1);
}
console.log(`differ in the run from cycle ${bad}; again from the start, then 64 cycles at a time`);
const again = await pair();
while (again.a.cpu.cycles < bad) {
	deadline();
	again.a.pump();
	again.b.pump();
	again.a.m.run(Math.min(chunk, bad - again.a.cpu.cycles));
	again.b.m.run(Math.min(chunk, bad - again.b.cpu.cycles));
}
if (differ(again.a.cpu, again.b.cpu).length) console.log("already differ at the start of that run (not repeatable)");
const log = [];
watch(again.a.cpu, log);
for (;;) {
	deadline();
	if (log.length > 8) log.splice(0, log.length - 8);
	const before = { pc: again.b.cpu.pc, npc: again.b.cpu.npc, cycles: again.b.cpu.cycles };
	again.a.pump();
	again.b.pump();
	again.a.m.run(64);
	again.b.m.run(64);
	const d = differ(again.a.cpu, again.b.cpu);
	const ra = again.a.m.ram;
	const rb = again.b.m.ram;
	for (let i = 0; i < ra.length; i++) {
		if (ra[i] !== rb[i]) {
			d.push(`RAM word ${i} (byte ${hex(i * 4)}): compiled ${hex(ra[i])}, interpreted ${hex(rb[i])}`);
			if (d.length > 12) break;
		}
	}
	if (!d.length) continue;
	console.log(`from pc ${hex(before.pc)} npc ${hex(before.npc)} at cycle ${before.cycles}:`);
	for (const line of d) console.log(`  ${line}`);
	for (const e of log) {
		console.log(`block at pc ${hex(e.pc)} (word ${e.p}) entered at cycle ${e.cycles}, returned ${e.r}:`);
		const words = Math.max(2, (e.src.match(/code\[p0/g) ?? []).length);
		for (let i = 0; i < Math.min(words, 70); i++) {
			const pc = (e.pc + 4 * i) | 0;
			console.log(`    ${hex(pc)}  ${disasm(again.a.m.ram[e.p + i], pc)}`);
		}
	}
	if (log.length) console.log(`last block's code:\n${log[log.length - 1].src}`);
	// The interpreter's path from the first block listed, one instruction at a time.
	const third = await pair();
	const from = log.length ? log[0].cycles : before.cycles;
	while (third.b.cpu.cycles < from) {
		deadline();
		third.b.pump();
		third.b.m.run(Math.min(chunk, from - third.b.cpu.cycles));
	}
	console.log(`interpreted, from cycle ${third.b.cpu.cycles}:`);
	while (third.b.cpu.cycles < again.b.cpu.cycles) {
		deadline();
		const c = third.b.cpu;
		const at = c.pc;
		const op = c.bus.read(c.s ? 9 : 8, at >>> 0, -1);
		console.log(`    ${c.cycles} ${hex(at)}  ${disasm(op, at)}`);
		third.b.pump();
		third.b.m.run(1);
	}
	process.exit(1);
}
