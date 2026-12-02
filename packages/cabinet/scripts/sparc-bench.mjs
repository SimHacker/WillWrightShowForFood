#!/usr/bin/env node
// Times the SPARCstation 1 on the saved OpenWindows desktop.
//
//   node scripts/sparc-bench.mjs
//
// Loads snaps/sunos413-openwin.zip, warms up, then runs several stretches of emulated time as
// fast as the host allows. Prints seconds of wall time, millions of instructions a second, and
// the speed relative to an SS1 (20 MHz, one instruction a cycle). A second pass samples the PC.

import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, openSync, readSync, fstatSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Cgthree } from "../dist/sparc/cgthree.js";
import { SunKeyboard, SunMouse } from "../dist/sparc/sunkbd.js";
import { Sun4c, SS1 } from "../dist/sparc/sun4c.js";
import { ScsiDisk } from "../dist/sparc/scsi.js";
import { loadSun4cZip } from "../dist/sparc/snapshot.js";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const snapPath = process.argv[2] ?? join(W, "snaps/sunos413-openwin.zip");
const hdPath = join(W, "disks/sunos413.hd");

class FileBlocks {
	constructor(path) {
		this.fd = openSync(path, "r");
		this.blocks = Math.floor(fstatSync(this.fd).size / 512);
		this.overlay = new Map();
	}
	read(lba, count, into) {
		if (lba + count > this.blocks) return false;
		readSync(this.fd, into, 0, count * 512, lba * 512);
		for (let i = 0; i < count; i++) {
			const b = this.overlay.get(lba + i);
			if (b) into.set(b, i * 512);
		}
		return true;
	}
	write(lba, data) {
		const count = data.length / 512;
		if (lba + count > this.blocks) return false;
		for (let i = 0; i < count; i++) this.overlay.set(lba + i, data.slice(i * 512, (i + 1) * 512));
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

function machine() {
	const fb = new Cgthree(execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]));
	const m = new Sun4c({
		model: SS1,
		rom: readFileSync(join(W, "roms/sun4_300/ss1v29.rom")),
		nvram: readFileSync(join(W, "nvram/sun4_60/timekpr")),
		ramMB: 16,
		epoch: Date.UTC(1992, 0, 1) / 1000,
		scsi: [null, null, null, new ScsiDisk(new FileBlocks(hdPath))],
		sbus: [fb],
		keyboard: new SunKeyboard(),
		mouse: new SunMouse(),
	});
	return m;
}

/** Runs `seconds` of emulated time and returns the wall milliseconds and the instruction count. */
function stretch(m, seconds) {
	const end = m.cpu.cycles + seconds * SS1.clock;
	const start = m.cpu.cycles;
	const t0 = performance.now();
	while (m.cpu.cycles < end && !m.cpu.errorMode) m.run(200_000);
	return { wall: performance.now() - t0, insns: m.cpu.cycles - start };
}

const m = machine();
if (!existsSync(snapPath)) throw new Error(`no snapshot at ${snapPath}`);
await loadSun4cZip(m, readFileSync(snapPath));
m.scc1.txCycles = 40;

const WARM = 2;
const RUN = 8;
const ROUNDS = 3;
stretch(m, WARM);
const rounds = [];
for (let i = 0; i < ROUNDS; i++) rounds.push(stretch(m, RUN));

console.log(`snapshot ${snapPath}`);
console.log(`warmup ${WARM} s, then ${ROUNDS} rounds of ${RUN} emulated s`);
for (const [i, r] of rounds.entries()) {
	const mips = r.insns / (r.wall / 1000) / 1e6;
	const times = mips / (SS1.clock / 1e6);
	console.log(`round ${i + 1}: ${r.wall.toFixed(0)} ms, ${mips.toFixed(1)} MIPS, ${times.toFixed(2)}× an SS1`);
}
const best = rounds.reduce((a, b) => (a.wall < b.wall ? a : b));
const mips = best.insns / (best.wall / 1000) / 1e6;
console.log(`best: ${(mips / (SS1.clock / 1e6)).toFixed(2)}× an SS1, ${mips.toFixed(1)} MIPS`);

// Where the time goes: the PC every 4000 instructions for one more emulated second.
const hist = new Map();
const end = m.cpu.cycles + SS1.clock;
while (m.cpu.cycles < end && !m.cpu.errorMode) {
	hist.set(m.cpu.pc >>> 0, (hist.get(m.cpu.pc >>> 0) ?? 0) + 1);
	m.run(4000);
}
const top = [...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
const samples = top.reduce((n, [, c]) => n + c, 0);
console.log("hottest PCs in the last emulated second (samples every 4000 instructions):");
for (const [pc, n] of top) console.log(`  ${(pc >>> 0).toString(16).padStart(8, "0")}  ${((100 * n) / samples).toFixed(1)}%`);
