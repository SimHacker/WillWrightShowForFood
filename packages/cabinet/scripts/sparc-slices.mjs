#!/usr/bin/env node
// Checks that the SPARC ends in the same state however its runs are divided up, which playing a
// recording back depends on (src/stream/tape.ts): the same command typed at the same snapshot on
// machines that differ in how they are run, compared as they go.
//
//   node scripts/sparc-slices.mjs [emulated seconds] [command]
//
// `whole` runs in long stretches and skips all its idle time. The others are held to it: `laps`
// never skips, `slices` runs in stretches of random length on random idle budgets, as the page
// does, and `compiled` is `slices` with compiled blocks.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { busyMachine } from "./sparc-busy.mjs";
import { FileBlocks } from "./sparc-file-blocks.mjs";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const seconds = Number(process.argv[2] ?? 6);
const text = `${process.argv[3] ?? "ls -l /usr/lib"}\r`;
const STEP = 100_000;
const files = {
	rom: readFileSync(join(W, "roms/sun4_300/ss1v29.rom")),
	nvram: readFileSync(join(W, "nvram/sun4_60/timekpr")),
	fcode: execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]),
	snapshot: readFileSync(join(W, "snaps/sunos413-shell.zip")),
};
let seed = 1;
const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;

/** Runs a machine to a cycle count in its own way. @type {Record<string, (m: any, end: number) => void>} */
const WAYS = {
	whole: (m, end) => m.run(end - m.cpu.cycles),
	laps: (m, end) => m.run(end - m.cpu.cycles),
	slices: (m, end) => {
		while (m.cpu.cycles < end) {
			m.idleHeld = false;
			m.idleBudget = Math.floor(random() * 30_000);
			m.run(Math.min(end - m.cpu.cycles, 1 + Math.floor(random() * 40_000)));
		}
	},
};
WAYS.compiled = WAYS.slices;

const all = await Promise.all(
	Object.entries(WAYS).map(async ([name, run]) => {
		const o = await busyMachine({ ...files, blocks: new FileBlocks(join(W, "disks/sunos413.hd")), text, compiled: name === "compiled" });
		if (name === "laps") o.cpu.onIdle = null;
		return { name, run, ...o, bad: false };
	}),
);
const [first, ...rest] = all;
const start = first.cpu.cycles;
/** @param {{ cpu: any }} o */
const at = ({ cpu }) => `cycle ${cpu.cycles - start}, pc ${(cpu.pc >>> 0).toString(16)}, psr ${(cpu.psr >>> 0).toString(16)}`;
for (let end = start + STEP; end <= start + seconds * 20e6; end += STEP) {
	for (const o of all) {
		if (o.bad) continue;
		o.pump();
		o.run(o.m, end);
		if (o === first) continue;
		if (at(o) !== at(first) || o.cpu.r.some((/** @type {number} */ v, /** @type {number} */ i) => v !== first.cpu.r[i])) {
			o.bad = true;
			console.log(`FAIL ${o.name} parts from whole in the ${STEP} cycles before ${end - start}: ${at(o)}; whole: ${at(first)}`);
		}
	}
	if (rest.every((o) => o.bad)) break;
}
for (const o of rest) if (!o.bad) console.log(`ok   ${o.name}: the same as whole for ${seconds} emulated s; ${o.cpu.idleSkipped - 0} cycles skipped, whole ${first.cpu.idleSkipped}`);
process.exit(rest.some((o) => o.bad) ? 1 : 0);
