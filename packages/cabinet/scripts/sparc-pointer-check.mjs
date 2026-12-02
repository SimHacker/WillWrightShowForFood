#!/usr/bin/env node
// Checks the page's pointer (apps/ties/src/lib/sparc-pointer.js) against the machine: loads a
// desktop snapshot, moves the browser's cursor along a path the way the page does without
// pointer lock, a move every 16 ms, and looks for the OpenWindows cursor in the frame buffer
// every frame, as the worker does. Each cursor picture's stops must all be off by the same
// amount, its hot spot. Then it clicks Next Page in the Help Viewer and, on the desktop, has the
// Exit notice warp the pointer and back. SEED picks the random stops, PNG_FAIL=PREFIX writes the
// screen at a failed stop, and TRY="go,X,Y;click,N;run,S" does more after, printing as it goes.
//
//   node scripts/sparc-pointer-check.mjs [snapshot] [--png FILE]
import { deflateSync, crc32 } from "node:zlib";
import { readFileSync, openSync, readSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Cgthree } from "../dist/sparc/cgthree.js";
import { SunKeyboard, SunMouse } from "../dist/sparc/sunkbd.js";
import { Sun4c, SS1 } from "../dist/sparc/sun4c.js";
import { ScsiDisk } from "../dist/sparc/scsi.js";
import { loadSun4cZip } from "../dist/sparc/snapshot.js";
import { CursorWatch, Pointer } from "../../../apps/ties/src/lib/sparc-pointer.js";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const args = process.argv.slice(2);
const pngAt = args.indexOf("--png");
const png = pngAt >= 0 ? args.splice(pngAt, 2)[1] : null;
const snap = args[0] ?? "snaps/sunos413-desktop.zip";
let seed = Number(process.env.SEED ?? Date.now() % 100000);
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
console.log(`seed ${seed}`);

class Blocks {
	constructor(p) {
		this.fd = openSync(p, "r");
		this.blocks = 4194304;
		this.over = new Map();
	}
	read(lba, n, into) {
		readSync(this.fd, into, 0, n * 512, lba * 512);
		for (let i = 0; i < n; i++) {
			const b = this.over.get(lba + i);
			if (b) into.set(b, i * 512);
		}
		return true;
	}
	write(lba, d) {
		for (let i = 0; i < d.length / 512; i++) this.over.set(lba + i, d.slice(i * 512, i * 512 + 512));
		return true;
	}
	writtenBlocks() {
		return this.over;
	}
	setWrittenBlocks(b) {
		this.over.clear();
		for (const [k, v] of b) this.over.set(k, v.slice());
	}
}

const fb = new Cgthree(readFileSync(join(W, "roms/sbus/sunw,501-1415.bin")));
const mouse = new SunMouse();
const m = new Sun4c({
	model: SS1,
	rom: readFileSync(join(W, "roms/sun4_300/ss1v29.rom")),
	nvram: readFileSync(join(W, "nvram/sun4_60/timekpr")),
	ramMB: 16,
	epoch: 0,
	scsi: [null, null, null, new ScsiDisk(new Blocks(join(W, "disks/sunos413.hd")))],
	sbus: [fb],
	keyboard: new SunKeyboard(),
	mouse,
});
await loadSun4cZip(m, readFileSync(join(W, snap)));
const now = () => m.cpu.cycles / SS1.clock;
const pointer = new Pointer(mouse, now);
const watch = new CursorWatch();
let warps = 0;

/** Runs `s` seconds of machine time, a frame each 16 ms, as the worker draws. */
function run(s) {
	const end = m.cpu.cycles + s * SS1.clock;
	while (m.cpu.cycles < end) {
		const frame = Math.min(end, m.cpu.cycles + 0.016 * SS1.clock);
		while (m.cpu.cycles < frame) {
			m.run(20000);
			if (pointer.pump() === "warp") warps++;
		}
		const at = watch.look(fb.vram, fb.dirty, pointer.est);
		fb.dirty.fill(0);
		if (at) pointer.saw(at.x, at.y, at.clean, at.picture);
	}
}

function writePng(path, vram = fb.vram) {
	const raw = Buffer.alloc(900 * 1153);
	for (let y = 0; y < 900; y++) raw.set(vram.subarray(y * 1152, (y + 1) * 1152), y * 1153 + 1);
	const chunk = (type, data) => {
		const b = Buffer.alloc(12 + data.length);
		b.writeUInt32BE(data.length, 0);
		b.write(type, 4, "latin1");
		data.copy(b, 8);
		b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
		return b;
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(1152, 0);
	ihdr.writeUInt32BE(900, 4);
	ihdr[8] = 8;
	ihdr[9] = 3;
	const plte = Buffer.alloc(768);
	for (let i = 0; i < 256; i++) {
		const c = fb.dac.abgr[i];
		plte[i * 3] = c & 0xff;
		plte[i * 3 + 1] = (c >>> 8) & 0xff;
		plte[i * 3 + 2] = (c >>> 16) & 0xff;
	}
	const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
	writeFileSync(path, Buffer.concat([sig, chunk("IHDR", ihdr), chunk("PLTE", plte), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}

run(1);
let failed = 0;
/** @type {{ x: number, y: number, steps: number, at: { x: number, y: number } | null, picture: number, vram: Uint8Array | null }[]} */
const stops = [];
/** Glides the browser's cursor to x, y in `steps` frames, then waits and checks. */
function glide(x, y, steps) {
	const from = pointer.target ?? { x: 576, y: 450 };
	for (let i = 1; i <= steps; i++) {
		pointer.moveTo(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps);
		run(0.016);
	}
	run(0.6);
	// A short move draws one patch, which only roughly places the cursor; read it after a
	// nudge away and back, which draws two.
	const back = { x, y };
	pointer.moveTo(x < 600 ? x + 40 : x - 40, y);
	run(0.3);
	pointer.moveTo(back.x, back.y);
	run(0.3);
	const at = watch.at;
	stops.push({ x, y, steps, at: at && { ...at }, picture: watch.picture, vram: process.env.PNG_FAIL ? fb.vram.slice() : null });
	if (!at) console.log(`FAIL to ${x},${y} in ${steps} frames: no cursor found`);
	const ok = !!at;
	if (!ok && process.env.PNG_FAIL) writePng(`${process.env.PNG_FAIL}-${x}-${y}.png`);
}

glide(300, 300, 20);
glide(310, 305, 3);
glide(1000, 120, 10);
glide(1100, 850, 40);
glide(40, 860, 6);
glide(600, 400, 1);
glide(601, 400, 1);
glide(20, 20, 30);
glide(900, 500, 60);
for (let i = 0; i < 8; i++) glide(200 + Math.round(random() * 800), 100 + Math.round(random() * 700), 1 + Math.round(random() * 30));

// Next Page in the Help Viewer, then a click, as the page sends it.
glide(1077, 89, 25);
const before = fb.vram.slice();
pointer.button(0, true);
pointer.button(0, false);
run(3);
let changed = 0;
for (let y = 150; y < 700; y++) for (let x = 640; x < 1100; x++) if (fb.vram[y * 1152 + x] !== before[y * 1152 + x]) changed++;
console.log(`${changed > 5000 ? "ok  " : "FAIL"} the click on Next Page changed ${changed} pixels of the Help Viewer's page`);
if (changed <= 5000) failed++;

// Exit from the Workspace menu: the notice moves the pointer onto its Cancel button, and back
// when it is clicked. Where the desktop's windows are, in sunos413-desktop.zip.
if (snap.includes("desktop")) {
	glide(300, 700, 10);
	pointer.button(2, true);
	pointer.button(2, false);
	run(1.5);
	glide(335, 811, 10);
	pointer.button(0, true);
	pointer.button(0, false);
	run(3);
	const onto = { ...pointer.est };
	const near = (/** @type {{ x: number, y: number }} */ p, x, y) => Math.abs(p.x - x) <= 3 && Math.abs(p.y - y) <= 3;
	const ok1 = warps === 1 && near(onto, 603, 463);
	console.log(`${ok1 ? "ok  " : "FAIL"} the exit notice moved the pointer to ${onto.x},${onto.y}, ${warps} warps`);
	pointer.button(0, true);
	pointer.button(0, false);
	run(3);
	const ok2 = warps === 2 && near(pointer.est, 335, 811);
	console.log(`${ok2 ? "ok  " : "FAIL"} Cancel moved it back to ${pointer.est.x},${pointer.est.y}, ${warps} warps`);
	if (!ok1 || !ok2) failed++;
}
// The watch reads a pixel in from the corner of the cursor's picture. That is the arrow's hot
// spot; HyperLook's hand has its at the fingertip. So each picture's stops should all be off by
// the same amount, and a stop off by anything else is the pointer missing.
const usual = new Map();
for (const s of stops) {
	if (!s.at) continue;
	const k = `${s.at.x - s.x},${s.at.y - s.y}`;
	const m = usual.get(s.picture) ?? new Map();
	m.set(k, (m.get(k) ?? 0) + 1);
	usual.set(s.picture, m);
}
for (const s of stops) {
	if (!s.at) continue;
	const m = usual.get(s.picture);
	const [k] = [...m].sort((a, b) => b[1] - a[1])[0];
	const [ux, uy] = k.split(",").map(Number);
	const dx = s.at.x - s.x - ux;
	const dy = s.at.y - s.y - uy;
	const ok = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
	if (!ok) failed++;
	console.log(`${ok ? "ok  " : "FAIL"} to ${s.x},${s.y} in ${s.steps} frames: picture ${s.picture} at ${s.at.x},${s.at.y}, ${ok ? "" : `${dx},${dy} from `}its usual ${ux},${uy}`);
	if (!ok && s.vram) writePng(`${process.env.PNG_FAIL}-${s.x}-${s.y}.png`, s.vram);
}
console.log(`${warps} warps, ${failed} failed`);

if (process.env.TRY) {
	for (const step of process.env.TRY.split(";")) {
		const [what, a, b] = step.split(",");
		if (what === "go") glide(+a, +b, 10);
		else if (what === "click") (pointer.button(+a, true), pointer.button(+a, false));
		else if (what === "run") run(+a);
		console.log(`${step}: est ${JSON.stringify(pointer.est)}, watch ${JSON.stringify(watch.at)}, ${warps} warps`);
	}
}
if (png) writePng(png);
process.exit(failed ? 1 : 0);
