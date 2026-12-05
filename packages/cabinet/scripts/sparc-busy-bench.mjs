#!/usr/bin/env node
// Times the SPARCstation 1 doing busy work in Node (sparc-busy.mjs): OpenWindows 3 starting on
// SunOS 4.1.3 from snaps/sunos413-shell.zip, 42 emulated seconds, flat out. One run warms the
// host up, then each timed run starts from the snapshot again. Disk writes are kept in memory.
//
//   node scripts/sparc-busy-bench.mjs [runs] [seconds]
//
// Prints each run's wall time, MIPS, multiple of an SS1 and end-state hash; the hash must be the
// same for every run and for every version of the emulator that claims to run the same machine.

import { execFileSync } from "node:child_process";
import { fstatSync, openSync, readFileSync, readSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { busyRun } from "./sparc-busy.mjs";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const runs = Number(process.argv[2] ?? 2);
const seconds = Number(process.argv[3] ?? 42);

/** The disk image read-only, with writes in memory. */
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

const files = {
	rom: readFileSync(join(W, "roms/sun4_300/ss1v29.rom")),
	nvram: readFileSync(join(W, "nvram/sun4_60/timekpr")),
	fcode: execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]),
	snapshot: readFileSync(join(W, "snaps/sunos413-shell.zip")),
};
console.log(`Node ${process.version}, ${seconds} emulated s of OpenWindows starting from sunos413-shell.zip`);
for (let i = 0; i <= runs; i++) {
	const r = await busyRun({ ...files, blocks: new FileBlocks(join(W, "disks/sunos413.hd")), seconds });
	console.log(`${i ? `run ${i}` : "warm-up"}: ${(r.wall / 1000).toFixed(2)} s, ${r.mips.toFixed(1)} MIPS, ${r.times.toFixed(2)}× an SS1; ${(r.ran / 1e6).toFixed(0)} M instructions run, ${r.ranMips.toFixed(1)} MIPS; end ${r.hash}`);
}
