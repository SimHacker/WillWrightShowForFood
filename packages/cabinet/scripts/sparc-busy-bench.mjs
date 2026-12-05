#!/usr/bin/env node
// Times the SPARCstation 1 doing busy work in Node (sparc-busy.mjs): OpenWindows 3 starting on
// SunOS 4.1.3 from snaps/sunos413-shell.zip, 42 emulated seconds, flat out. One run warms the
// host up, then each timed run starts from the snapshot again. Disk writes are kept in memory.
//
//   node scripts/sparc-busy-bench.mjs [runs] [seconds]
//   SPARC_COMPILED=1 node scripts/sparc-busy-bench.mjs ...   (with compiled blocks, src/sparc/compile.ts)
//
// SPARC_HEAT sets how many times a start is seen before it is compiled. A run stops after
// SPARC_WALL_S seconds of wall time (default 60) and the script exits 2.
//
// Prints each run's wall time, MIPS, multiple of an SS1 and end-state hash; the hash must be the
// same for every run and for every version of the emulator that claims to run the same machine.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { busyRun } from "./sparc-busy.mjs";
import { FileBlocks } from "./sparc-file-blocks.mjs";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const runs = Number(process.argv[2] ?? 2);
const seconds = Number(process.argv[3] ?? 42);

const files = {
	rom: readFileSync(join(W, "roms/sun4_300/ss1v29.rom")),
	nvram: readFileSync(join(W, "nvram/sun4_60/timekpr")),
	fcode: execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]),
	snapshot: readFileSync(join(W, "snaps/sunos413-shell.zip")),
};
const compiled = process.env.SPARC_COMPILED === "1";
const wallS = Number(process.env.SPARC_WALL_S ?? 60);
const heat = Number(process.env.SPARC_HEAT ?? 0) || undefined;
console.log(`Node ${process.version}, ${seconds} emulated s of OpenWindows starting from sunos413-shell.zip, ${compiled ? "compiled blocks" : "interpreted"}`);
for (let i = 0; i <= runs; i++) {
	const r = await busyRun({ ...files, blocks: new FileBlocks(join(W, "disks/sunos413.hd")), seconds, compiled, wallS, heat });
	if (r.stopped) {
		console.log(`stopped after ${wallS} s of wall time, at ${(r.insns / 20e6).toFixed(1)} of ${seconds} emulated s`);
		process.exit(2);
	}
	console.log(`${i ? `run ${i}` : "warm-up"}: ${(r.wall / 1000).toFixed(2)} s, ${r.mips.toFixed(1)} MIPS, ${r.times.toFixed(2)}× an SS1; ${(r.ran / 1e6).toFixed(0)} M cycles of instructions, ${r.ranMips.toFixed(1)} M/s; ${r.blocks} blocks ran ${((100 * r.inBlocks) / r.ran).toFixed(0)}% of them; end ${r.hash}`);
}
