#!/usr/bin/env node
// What the SPARCstation runs while OpenWindows starts (sparc-busy.mjs), for planning the block
// compiler (SPARCSTATION.md, "Compiling SPARC code"): from FROM emulated seconds, COUNT
// instructions one at a time (less SunOS 4.1.3's idle loop, which the real run skips), with how long the straight-line runs between control transfers
// are, how much of the work the hottest instructions cover, the mix, the hottest call targets
// and the traps.
//
//   node scripts/sparc-mix.mjs [from] [count]

import { execFileSync } from "node:child_process";
import { fstatSync, openSync, readFileSync, readSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { disasm } from "../dist/sparc/disasm.js";
import { busyRun } from "./sparc-busy.mjs";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const from = Number(process.argv[2] ?? 20);
const count = Number(process.argv[3] ?? 10_000_000);

class FileBlocks {
	constructor(path) {
		this.fd = openSync(path, "r");
		this.blocks = Math.floor(fstatSync(this.fd).size / 512);
		this.overlay = new Map();
	}
	read(lba, n, into) {
		readSync(this.fd, into, 0, n * 512, lba * 512);
		for (let i = 0; i < n; i++) {
			const b = this.overlay.get(lba + i);
			if (b) into.set(b, i * 512);
		}
		return true;
	}
	write(lba, data) {
		for (let i = 0; i < data.length / 512; i++) this.overlay.set(lba + i, data.slice(i * 512, (i + 1) * 512));
		return true;
	}
	writtenBlocks() {
		return this.overlay;
	}
	setWrittenBlocks(blocks) {
		this.overlay.clear();
		for (const [lba, b] of blocks) this.overlay.set(lba, b.slice());
	}
}

/** The instruction's class, for the mix; and whether it transfers control (ends a straight run). */
function classify(op) {
	const top = op >>> 30;
	if (top === 1) return ["call", true];
	if (top === 0) {
		const op2 = (op >>> 22) & 7;
		if (op2 === 4) return [op === 0x01000000 ? "nop" : "sethi", false];
		if (op2 === 2) return [((op >>> 25) & 15) === 8 ? "ba" : "bicc", true];
		if (op2 === 6) return ["fbfcc", true];
		return ["other", false];
	}
	const op3 = (op >>> 19) & 63;
	if (top === 2) {
		if (op3 === 0x38) return ["jmpl", true];
		if (op3 === 0x39) return ["rett", true];
		if (op3 === 0x3a) return ["ticc", true];
		if (op3 === 0x3c) return ["save", false];
		if (op3 === 0x3d) return ["restore", false];
		if (op3 === 0x24) return ["mulscc", false];
		if (op3 === 0x34 || op3 === 0x35) return ["fpop", false];
		if (op3 >= 0x28 && op3 <= 0x33) return ["rd/wr special", false];
		if (op3 & 0x10) return ["alu cc", false];
		return ["alu", false];
	}
	if (op3 & 0x20) return ["fp load/store", false];
	if (op3 & 0x10) return ["alternate-space load/store", false];
	if (op3 === 3 || op3 === 7) return ["ldd/std", false];
	if (op3 === 0x0d || op3 === 0x0f) return ["ldstub/swap", false];
	return [(op3 & 4) && op3 !== 0x0c ? "store" : "load", false];
}

const pcs = new Map();
const ops = new Map();
const mix = new Map();
const calls = new Map();
const traps = new Map();
const runLengths = new Map();
let run = 0;
let insns = 0;
let supervisor = 0;
let lastCycles = -1;
let skipped = 0;
const files = {
	rom: readFileSync(join(W, "roms/sun4_300/ss1v29.rom")),
	nvram: readFileSync(join(W, "nvram/sun4_60/timekpr")),
	fcode: execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]),
	snapshot: readFileSync(join(W, "snaps/sunos413-shell.zip")),
};
await busyRun({
	...files,
	blocks: new FileBlocks(join(W, "disks/sunos413.hd")),
	seconds: from + 30,
	sample: {
		from,
		count,
		each(m) {
			const cpu = m.cpu;
			if (lastCycles >= 0 && cpu.cycles - lastCycles > 1) skipped += cpu.cycles - lastCycles - 1;
			lastCycles = cpu.cycles;
			if (cpu.lastTrap >= 0) {
				traps.set(cpu.lastTrap, (traps.get(cpu.lastTrap) ?? 0) + 1);
				runLengths.set(run, (runLengths.get(run) ?? 0) + 1);
				run = 0;
				cpu.lastTrap = -1;
			}
			if (cpu.annul) return;
			const pc = cpu.pc >>> 0;
			// SunOS 4.1.3's idle loop, which run() jumps over and run(1) cannot.
			if (cpu.s && pc >= 0xf811049c && pc <= 0xf8110500) return;
			const op = m.read(cpu.s ? 9 : 8, pc, -1) | 0;
			cpu.mae = false;
			insns++;
			if (cpu.s) supervisor++;
			const key = pc * 2 + cpu.s;
			pcs.set(key, (pcs.get(key) ?? 0) + 1);
			ops.set(key, op);
			const [cls, ends] = classify(op);
			mix.set(cls, (mix.get(cls) ?? 0) + 1);
			if (cls === "call") {
				const t = (pc + (op << 2)) >>> 0;
				calls.set(t, (calls.get(t) ?? 0) + 1);
			}
			run++;
			if (ends) {
				// The delay slot belongs to the run the transfer ends.
				runLengths.set(run + 1, (runLengths.get(run + 1) ?? 0) + 1);
				run = -1;
			}
		},
	},
});

const pct = (n, of = insns) => `${((100 * n) / of).toFixed(1)}%`;
console.log(`${insns} instructions from ${from} emulated s, ${pct(supervisor)} in supervisor mode, ${skipped} cycles skipped idle`);
let runs = 0;
let weighted = 0;
for (const [len, n] of runLengths) {
	runs += n;
	weighted += len * n;
}
console.log(`straight runs: ${runs}, mean ${(weighted / runs).toFixed(1)} instructions`);
const lens = [...runLengths].sort((a, b) => a[0] - b[0]);
let acc = 0;
for (const q of [0.25, 0.5, 0.75, 0.9]) {
	acc = 0;
	for (const [len, n] of lens) {
		acc += len * n;
		if (acc >= q * weighted) {
			console.log(`  ${q * 100}% of instructions are in runs of at most ${len}`);
			break;
		}
	}
}
const hot = [...pcs.values()].sort((a, b) => b - a);
console.log(`distinct instructions run: ${hot.length}`);
for (const n of [100, 1000, 5000, 20000]) console.log(`  the hottest ${n} cover ${pct(hot.slice(0, n).reduce((a, b) => a + b, 0))}`);
console.log("hottest instructions, in address order:");
for (const [key, n] of [...pcs].sort((a, b) => b[1] - a[1]).slice(0, 40).sort((a, b) => a[0] - b[0])) {
	const pc = Math.floor(key / 2);
	console.log(`  ${key & 1 ? "s" : "u"} ${pc.toString(16).padStart(8, "0")}  ${pct(n).padStart(6)}  ${disasm(ops.get(key), pc)}`);
}
console.log("mix:");
for (const [cls, n] of [...mix].sort((a, b) => b[1] - a[1])) console.log(`  ${cls.padEnd(28)} ${pct(n)}`);
console.log("hottest call targets (calls):");
for (const [t, n] of [...calls].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`  ${t.toString(16).padStart(8, "0")}  ${n}`);
console.log("traps:");
for (const [tt, n] of [...traps].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`  ${tt.toString(16).padStart(2, "0")}  ${n}`);
