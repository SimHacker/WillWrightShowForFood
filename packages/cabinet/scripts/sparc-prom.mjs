#!/usr/bin/env node
// Runs the sun4c emulator from the boot PROM, with ttya on stdout and stdin.
//
//   node scripts/sparc-prom.mjs [--seconds N] [--trace FILE] [--trace-from N] [--trace-count N]
//                               [--model ss1|ss2] [--type TEXT] [--rom PATH] [--nvram PATH] [--ram MB]
//                               [--hd PATH|none] [--hd-write] [--hd1 PATH] [--hd1-write] [--scsi-log]
//                               [--when PATTERN TEXT]... [--done PATTERN] [--dis ADDR:N] [--tail N --tail-from S]
//                               [--fb bwtwo|cgthree|bwtwo,cgthree] [--kbd] [--keys-at S TEXT]... [--png-at S FILE]...
//                               [--mouse-at S DX DY]... [--mouse-fast-at S DX DY]...
//                               [--click-at S BUTTON]... [--press-at S BUTTON]...
//                               [--release-at S BUTTON]... [--png FILE]
//                               [--save FILE] [--load FILE] [--audio FILE] [--save-nvram FILE] [--prom-wait N]
//
// --type and --when text may hold \r and {break}, a BREAK on ttya (the serial console's L1-A).
//
// The PROM and NVRAM default to the copies in the SPARCstation work directory (SPARC_WORK,
// ~/GroundUp/git/sparcstation): roms/sun4_300/ss1v29.rom and nvram/sun4_60/timekpr. The disk
// on SCSI target 3 defaults to disks/sunos413.hd there; its writes are kept in memory and
// dropped at exit unless --hd-write is given.

import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, writeSync, writeFileSync, openSync, closeSync, readSync, fstatSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import { Bwtwo, BW2_WIDTH, BW2_HEIGHT, BW2_STRIDE } from "../dist/sparc/bwtwo.js";
import { Cgthree, CG3_WIDTH } from "../dist/sparc/cgthree.js";
import { CONTROL, SHIFT, SunKeyboard, SunMouse, TYPE5_CODES, keyForChar } from "../dist/sparc/sunkbd.js";
import { Sun4c, SS1, SS2 } from "../dist/sparc/sun4c.js";
import { ScsiDisk } from "../dist/sparc/scsi.js";
import { loadSun4cZip, saveSun4cZip } from "../dist/sparc/snapshot.js";
import { disasm } from "../dist/sparc/disasm.js";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : dflt;
};
const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
// --model ss2 is the SPARCstation 2, with its own PROM unless --rom names one.
// --save-nvram FILE writes the NVRAM (the 2 KB timekeeper, IDPROM included) there at the end.
const base = { ss1: SS1, ss2: SS2 }[opt("--model", "ss1")];
if (!base) throw new Error(`unknown --model ${opt("--model")}`);
// --prom-wait N overrides the model's cycles per boot PROM read, for timing experiments.
const model = opt("--prom-wait", null) === null ? base : { ...base, promWait: Number(opt("--prom-wait")) };
const romPath = opt("--rom", join(W, base === SS2 ? "roms/sun4_300/ss2-29.rom" : "roms/sun4_300/ss1v29.rom"));
const nvPath = opt("--nvram", join(W, "nvram/sun4_60/timekpr"));
const seconds = Number(opt("--seconds", "30"));
const traceFile = opt("--trace", null);
const traceFrom = Number(opt("--trace-from", "0"));
const traceCount = Number(opt("--trace-count", "1000000"));
const type = opt("--type", null);
const hdPath = opt("--hd", join(W, "disks/sunos413.hd"));
const hdWrite = args.includes("--hd-write");
const scsiLog = args.includes("--scsi-log");
const savePath = opt("--save", null);
const saveNvram = opt("--save-nvram", null);
const loadPath = opt("--load", null);
if (savePath && hdWrite) throw new Error("--save keeps the disk's writes in the snapshot; --hd-write has already put them in the image");

/** A raw disk image read through a file descriptor. Writes stay in memory unless --hd-write. */
class FileBlocks {
	constructor(path, writable) {
		this.fd = openSync(path, writable ? "r+" : "r");
		this.blocks = Math.floor(fstatSync(this.fd).size / 512);
		this.writable = writable;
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
		if (this.writable) writeSync(this.fd, data, 0, data.length, lba * 512);
		else for (let i = 0; i < count; i++) this.overlay.set(lba + i, data.slice(i * 512, (i + 1) * 512));
		return true;
	}
	/** The blocks written since the image, for a snapshot. */
	writtenBlocks() {
		return this.overlay;
	}
	/** Replaces those blocks. */
	setWrittenBlocks(blocks) {
		this.overlay.clear();
		for (const [lba, b] of blocks) this.overlay.set(lba, b.slice());
	}
}

const scsi = [];
if (hdPath !== "none" && existsSync(hdPath)) {
	const disk = new ScsiDisk(new FileBlocks(hdPath, hdWrite));
	scsi[3] = scsiLog
		? {
				reset: () => disk.reset(),
				command(cdb, lun) {
					const r = disk.command(cdb, lun);
					process.stderr.write(`[scsi 3: ${[...cdb].map((b) => b.toString(16).padStart(2, "0")).join(" ")} lun ${lun} -> status ${r.status}${r.dataIn ? ` in ${r.dataIn.length}` : ""}${r.dataOut ? ` out ${r.dataOut}` : ""}]\n`);
					return r;
				},
			}
		: disk;
}
// --hd1 PATH: a second disk on SCSI target 1 (sd1), the NeWS workstation's source disk.
// Its writes are kept in memory too, unless --hd1-write.
const hd1Path = opt("--hd1", null);
if (hd1Path) {
	if (args.includes("--hd1-write") && savePath) throw new Error("--save keeps the disk's writes in the snapshot; --hd1-write has already put them in the image");
	scsi[1] = new ScsiDisk(new FileBlocks(hd1Path, args.includes("--hd1-write")));
}

/** Each disk's sha1 by SCSI target, which --save records and --load checks. */
const diskShas = () => {
	const shas = {};
	for (const [id, path] of [[3, hdPath !== "none" && existsSync(hdPath) ? hdPath : null], [1, hd1Path]]) {
		if (!path) continue;
		const hash = createHash("sha1");
		const fd = openSync(path, "r");
		const buf = Buffer.alloc(64 << 20);
		for (let at = 0, n; (n = readSync(fd, buf, 0, buf.length, at)) > 0; at += n) hash.update(buf.subarray(0, n));
		closeSync(fd);
		shas[id] = hash.digest("hex");
	}
	return shas;
};

// --fb bwtwo|cgthree puts that card in SBus slot 1, with its FCode PROM from roms/bwtwo.zip or
// roms/cgthree.zip. A list, --fb bwtwo,cgthree, puts one in each slot from 1, so the first is the
// console; a screen's PNG then has the slot in its name, x.png as x.s1.png and x.s2.png.
const fbName = opt("--fb", null);
const card = (name) => {
	if (name === "bwtwo") return new Bwtwo(execFileSync("unzip", ["-p", join(W, "roms/bwtwo.zip"), "bw2_525-1081-01.bin"]));
	if (name === "cgthree") return new Cgthree(execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]));
	throw new Error(`unknown --fb ${name}`);
};
const fbs = fbName ? fbName.split(",").map(card) : [];
const fb = fbs[0] ?? null;
// --kbd attaches a Type 5 keyboard and a mouse; with a frame buffer the PROM then uses the screen.
const kbd = args.includes("--kbd") ? new SunKeyboard() : null;
const mouse = kbd ? new SunMouse() : null;

const m = new Sun4c({
	model,
	rom: readFileSync(romPath),
	nvram: existsSync(nvPath) ? readFileSync(nvPath) : undefined,
	ramMB: Number(opt("--ram", "16")),
	epoch: Math.floor(Date.now() / 1000),
	scsi,
	sbus: fbs.length ? fbs : [null],
	keyboard: kbd ?? undefined,
	mouse: mouse ?? undefined,
});

/** The screens as PNGs, one a slot when there are more than one. */
function writePng(file) {
	if (fbs.length < 2) return writeCardPng(file, fb);
	fbs.forEach((card, i) => writeCardPng(file.replace(/(\.png)?$/, `.s${i + 1}.png`), card));
}

/** A screen as a PNG: 1-bit grayscale for the bwtwo, 8-bit with the colour map for the cgthree. */
function writeCardPng(file, fb) {
	const color = fb instanceof Cgthree;
	const stride = color ? CG3_WIDTH : BW2_STRIDE;
	const raw = Buffer.alloc(BW2_HEIGHT * (stride + 1));
	for (let y = 0; y < BW2_HEIGHT; y++) {
		const row = y * (stride + 1);
		if (color) raw.set(fb.vram.subarray(y * stride, (y + 1) * stride), row + 1);
		else
			for (let x = 0; x < stride; x++) {
				const off = y * stride + x;
				raw[row + 1 + x] = ~(fb.vram[off >> 2] >>> (24 - (off & 3) * 8)) & 0xff;
			}
	}
	const chunk = (type, data) => {
		const len = Buffer.alloc(4);
		len.writeUInt32BE(data.length);
		const td = Buffer.concat([Buffer.from(type), data]);
		const crc = Buffer.alloc(4);
		crc.writeUInt32BE(crc32(td));
		return Buffer.concat([len, td, crc]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(BW2_WIDTH, 0);
	ihdr.writeUInt32BE(BW2_HEIGHT, 4);
	ihdr[8] = color ? 8 : 1;
	ihdr[9] = color ? 3 : 0;
	const plte = color ? [chunk("PLTE", Buffer.from(fb.dac.colors))] : [];
	writeFileSync(
		file,
		Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), ...plte, chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]),
	);
	process.stderr.write(`[screen at ${(m.cpu.cycles / SS1.clock).toFixed(1)} s: ${file}]\n`);
}

// --png-at S FILE (repeatable): the screen at S emulated seconds. --png FILE: at the end.
const pngAt = [];
for (let i = 0; i < args.length; i++) if (args[i] === "--png-at") pngAt.push([Number(args[i + 1]) * SS1.clock, args[i + 2]]);
pngAt.sort((a, b) => a[0] - b[0]);
const pngEnd = opt("--png", null);

// --keys-at S TEXT (repeatable): type TEXT on the keyboard from S emulated seconds, a key every
// 30 ms. {stop-a} is L1-A, the abort; {Name} presses the key with that KeyboardEvent.code.
const keysAt = [];
for (let i = 0; i < args.length; i++) if (args[i] === "--keys-at") keysAt.push([Number(args[i + 1]) * SS1.clock, args[i + 2]]);
keysAt.sort((a, b) => a[0] - b[0]);
const keyEvents = [];
function typeKeys(text) {
	for (const part of text.replace(/\\r/g, "\r").replace(/\\n/g, "\n").split(/(\{[A-Za-z0-9-]+\})/)) {
		if (part === "{stop-a}") keyEvents.push([0x01, true], [0x4d, true], [0x4d, false], [0x01, false]);
		else if (/^\{\w+\}$/.test(part)) {
			const code = TYPE5_CODES[part.slice(1, -1)];
			if (code !== undefined) keyEvents.push([code, true], [code, false]);
		} else
			for (const ch of part) {
				const k = keyForChar(ch);
				if (!k) continue;
				if (k.shift) keyEvents.push([SHIFT, true]);
				if (k.control) keyEvents.push([CONTROL, true]);
				keyEvents.push([k.code, true], [k.code, false]);
				if (k.control) keyEvents.push([CONTROL, false]);
				if (k.shift) keyEvents.push([SHIFT, false]);
			}
	}
}
// --mouse-at S DX DY (repeatable): move the mouse by DX, DY pixels (y down) from S seconds, a
// pixel each 8 ms; --mouse-fast-at moves 4 pixels each 10 ms, for sending the pointer to a
// corner. X accelerates both until `xset m 1 1`; after it both land to the pixel.
// --click-at S BUTTON: press and release button 0 (left), 1 or 2 at S seconds; --press-at and
// --release-at S BUTTON do one half, for a drag with --mouse-at between them.
const mouseAt = [];
for (let i = 0; i < args.length; i++) {
	if (args[i] === "--mouse-at") mouseAt.push([Number(args[i + 1]) * SS1.clock, "move", Number(args[i + 2]), Number(args[i + 3]), 1]);
	if (args[i] === "--mouse-fast-at") mouseAt.push([Number(args[i + 1]) * SS1.clock, "move", Number(args[i + 2]), Number(args[i + 3]), 4]);
	if (args[i] === "--click-at") mouseAt.push([Number(args[i + 1]) * SS1.clock, "click", Number(args[i + 2])]);
	if (args[i] === "--press-at") mouseAt.push([Number(args[i + 1]) * SS1.clock, "down", Number(args[i + 2])]);
	if (args[i] === "--release-at") mouseAt.push([Number(args[i + 1]) * SS1.clock, "up", Number(args[i + 2])]);
}
mouseAt.sort((a, b) => a[0] - b[0]);
const mouseSteps = [];
let nextMouse = 0;
function pumpMouse() {
	while (mouseAt.length && cpu.cycles >= mouseAt[0][0]) {
		const [, kind, a, b, px] = mouseAt.shift();
		if (kind === "click") mouseSteps.push(["down", a], ["up", a]);
		else if (kind === "down" || kind === "up") mouseSteps.push([kind, a]);
		else {
			const n = Math.max(1, Math.ceil(Math.max(Math.abs(a), Math.abs(b)) / px));
			let x = 0;
			let y = 0;
			for (let k = 1; k <= n; k++) {
				const nx = Math.round((a * k) / n);
				const ny = Math.round((b * k) / n);
				mouseSteps.push(["move", nx - x, ny - y, px]);
				x = nx;
				y = ny;
			}
		}
	}
	if (!mouseSteps.length || cpu.cycles < nextMouse) return;
	const [kind, a, b, px] = mouseSteps.shift();
	if (kind === "move") mouse.move(a, b);
	else mouse.button(a, kind === "down");
	nextMouse = cpu.cycles + SS1.clock * (kind !== "move" ? 0.1 : px > 1 ? 0.01 : 0.008);
}

let nextKey = 0;
// Each wake is posted once. pumpKeys runs every slice, and posting again on every slice builds
// a list of hundreds of thousands of duplicate timers that the board walks from the front.
let wakeKey = -1;
let wakePng = -1;
let wakeHold = -1;
let wakeMouseAt = -1;
let wakeMouse = -1;
function arm(t, held) {
	if (t === held) return held;
	m.schedule(t, () => {});
	return t;
}
function pumpKeys() {
	if (mouse) pumpMouse();
	while (keysAt.length && cpu.cycles >= keysAt[0][0]) typeKeys(keysAt.shift()[1]);
	while (pngAt.length && cpu.cycles >= pngAt[0][0]) writePng(pngAt.shift()[1]);
	// A wake at the next key or picture, so an idle machine does not skip past it.
	if (keysAt.length) wakeKey = arm(keysAt[0][0], wakeKey);
	if (pngAt.length) wakePng = arm(pngAt[0][0], wakePng);
	if (mouseAt.length) wakeMouseAt = arm(mouseAt[0][0], wakeMouseAt);
	if (mouseSteps.length) wakeMouse = arm(Math.max(nextMouse, cpu.cycles + 1), wakeMouse);
	if (!keyEvents.length || cpu.cycles < nextKey || kbd.queue.length) {
		if (keyEvents.length && kbd.queue.length && wakeHold <= cpu.cycles) wakeHold = arm(cpu.cycles + SS1.clock * 0.01, -1);
		else if (keyEvents.length && cpu.cycles < nextKey) wakeHold = arm(nextKey, wakeHold);
		return;
	}
	const [code, down] = keyEvents.shift();
	if (down) kbd.keyDown(code);
	else kbd.keyUp(code);
	nextKey = cpu.cycles + SS1.clock * 0.015;
	if (keyEvents.length) wakeHold = arm(nextKey, wakeHold);
}
m.scc1.txCycles = 40;

let out = "";
m.scc1.a.port = {
	tx(b) {
		const c = String.fromCharCode(b & 0x7f);
		out += c;
		process.stdout.write(c);
	},
};

// Input for ttya: typed text queued and fed as the receiver takes it. -1 is a BREAK.
const input = [];
const enqueue = (text) => {
	for (const part of text.replace(/\\r/g, "\r").replace(/\\n/g, "\n").split(/(\{break\})/)) {
		if (part === "{break}") input.push(-1);
		else for (const ch of part) input.push(ch.charCodeAt(0));
	}
};
if (type) enqueue(type);
// --when PATTERN TEXT (repeatable): once ttya has printed PATTERN, after the previous match, type TEXT.
const when = [];
for (let i = 0; i < args.length; i++) if (args[i] === "--when") when.push([args[i + 1], args[i + 2]]);
let whenFrom = 0;
// --done PATTERN: once the --when list is used up and ttya then prints PATTERN, stop (and --save).
const donePattern = opt("--done", null);
function checkWhen() {
	if (!when.length) {
		if (donePattern && out.indexOf(donePattern, whenFrom) >= 0 && !stopping) finish("done", 0);
		return;
	}
	const k = out.indexOf(when[0][0], whenFrom);
	if (k < 0) return;
	whenFrom = k + when[0][0].length;
	enqueue(when.shift()[1]);
}
if (process.stdin.isTTY) {
	process.stdin.setRawMode(true);
	process.stdin.on("data", (d) => {
		for (const b of d) {
			if (b === 0x1d) process.exit(0); // ^]
			input.push(b);
		}
	});
}

const cpu = m.cpu;
// --io N: log the last N type 1 (on-board I/O) accesses at the end, with repeats counted.
// --io-file FILE: all of them to a file, repeats collapsed.
const ioN = Number(opt("--io", "0"));
const ioFile = opt("--io-file", null);
const ioFd = ioFile ? openSync(ioFile, "w") : -1;
const io = [];
if (ioN || ioFd >= 0) {
	let prev = "";
	let reps = 0;
	m.onIo = (w, pa, data, mask) => {
		const s = `${(cpu.pc >>> 0).toString(16)} ${w ? "W" : "R"} ${(pa >>> 0).toString(16).padStart(8, "0")} ${(data >>> 0).toString(16).padStart(8, "0")} & ${(mask >>> 0).toString(16)}`;
		if (ioFd >= 0) {
			if (s === prev) reps++;
			else {
				if (reps) writeSync(ioFd, `  x${reps + 1}\n`);
				writeSync(ioFd, `${(cpu.cycles / SS1.clock).toFixed(4)} ${s}\n`);
				prev = s;
				reps = 0;
			}
		}
		if (!ioN) return;
		const last = io[io.length - 1];
		if (last && last[0] === s) last[1]++;
		else {
			io.push([s, 1]);
			if (io.length > ioN) io.shift();
		}
	};
}
const fd = traceFile ? openSync(traceFile, "w") : -1;
let traced = 0;
const total = seconds * SS1.clock;
const slice = 20_000;
const t0 = Date.now();
let instructions = 0;

const tailN = Number(opt("--tail", "0"));
const tail = new Int32Array(tailN * 2);
let tailAt = 0;

// --tail-from S: record the tail only after S emulated seconds, running at full speed before.
const tailFrom = Number(opt("--tail-from", "0")) * SS1.clock;

function step() {
	if (tailN && cpu.cycles >= tailFrom) {
		const end = Math.min(cpu.cycles + slice, total);
		while (cpu.cycles < end && !cpu.errorMode) {
			if (!cpu.annul) {
				tail[tailAt * 2] = cpu.pc;
				tail[tailAt * 2 + 1] = cpu.lastTrap;
				tailAt = (tailAt + 1) % tailN;
			}
			cpu.lastTrap = -1;
			m.run(1);
		}
	} else if (fd >= 0) {
		// Traced runs go an instruction at a time through the board's run loop.
		const end = Math.min(cpu.cycles + slice, total);
		while (cpu.cycles < end && !cpu.errorMode) {
			const pc = cpu.pc >>> 0;
			if (instructions >= traceFrom && traced < traceCount && !cpu.annul) {
				const op = m.read(cpu.s ? 9 : 8, pc, -1);
				cpu.mae = false;
				writeSync(fd, `${pc.toString(16).padStart(8, "0")}: ${disasm(op, pc)}\n`);
				traced++;
			}
			m.run(1);
			instructions++;
		}
	} else {
		m.run(slice);
	}
	checkWhen();
	if (kbd || pngAt.length) pumpKeys();
	if (input[0] === -1) {
		input.shift();
		const a = m.scc1.a;
		a.setLines(a.dcd, a.cts, true);
		m.schedule(cpu.cycles + SS1.clock / 100, () => a.setLines(a.dcd, a.cts, false));
	} else if (input.length && m.scc1.a.receive(input[0])) input.shift();
	if (audioPath) for (let n; (n = m.audio.take(heard)); ) heardAll.push(heard.slice(0, n));
}

// --audio FILE: what the speaker played, as an 8000 Hz WAV file, and a count at the end.
const audioPath = opt("--audio", null);
const heard = new Float32Array(4096);
const heardAll = [];
function writeWav(path) {
	const n = heardAll.reduce((a, s) => a + s.length, 0);
	const wav = Buffer.alloc(44 + n * 2);
	wav.write("RIFF", 0, "latin1");
	wav.writeUInt32LE(36 + n * 2, 4);
	wav.write("WAVEfmt ", 8, "latin1");
	wav.writeUInt32LE(16, 16);
	wav.writeUInt16LE(1, 20);
	wav.writeUInt16LE(1, 22);
	wav.writeUInt32LE(8000, 24);
	wav.writeUInt32LE(16000, 28);
	wav.writeUInt16LE(2, 32);
	wav.writeUInt16LE(16, 34);
	wav.write("data", 36, "latin1");
	wav.writeUInt32LE(n * 2, 40);
	let at = 44;
	let loud = 0;
	for (const s of heardAll)
		for (const v of s) {
			if (Math.abs(v) > 0.01) loud++;
			wav.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), at);
			at += 2;
		}
	writeFileSync(path, wav);
	process.stderr.write(`${n} samples (${(n / 8000).toFixed(2)} s), ${loud} not silent, in ${path}\n`);
}

function report(why) {
	const secs = (Date.now() - t0) / 1000;
	process.stderr.write(
		`\n[${why}: ${(cpu.cycles / SS1.clock).toFixed(2)} emulated s in ${secs.toFixed(1)} s; ` +
			`pc ${(cpu.pc >>> 0).toString(16)} npc ${(cpu.npc >>> 0).toString(16)} psr ${(cpu.psr >>> 0).toString(16)} ` +
			`tbr ${(cpu.tbr >>> 0).toString(16)} last trap ${cpu.lastTrap.toString(16)}]\n`,
	);
	if (fd >= 0) closeSync(fd);
	if (pngEnd && fb) writePng(pngEnd);
	if (audioPath) writeWav(audioPath);
	for (const [s, n] of io) process.stderr.write(`${s}${n > 1 ? ` x${n}` : ""}\n`);
	// --dis ADDR:N disassembles N words of supervisor memory at ADDR (hex).
	for (let i = 0; i < args.length; i++) {
		if (args[i] !== "--dis") continue;
		const [a, n] = args[i + 1].split(":");
		const base = parseInt(a, 16);
		for (let k = 0; k < Number(n ?? 32); k++) {
			const pc = (base + k * 4) >>> 0;
			const op = m.read(11, pc, -1);
			cpu.mae = false;
			process.stderr.write(`${pc.toString(16).padStart(8, "0")}: ${(op >>> 0).toString(16).padStart(8, "0")}  ${disasm(op, pc)}\n`);
		}
	}
	for (let k = 0; k < tailN; k++) {
		const i = (tailAt + k) % tailN;
		const pc = tail[i * 2] >>> 0;
		const trap = tail[i * 2 + 1];
		const op = m.read(9, pc, -1);
		cpu.mae = false;
		process.stderr.write(`${trap >= 0 ? `  [trap ${trap.toString(16)}]\n` : ""}${pc.toString(16).padStart(8, "0")}: ${disasm(op, pc)}\n`);
	}
}

function loop() {
	const until = Date.now() + 50;
	while (Date.now() < until) {
		if (cpu.cycles >= total) {
			finish("time", 0);
			return;
		}
		if (cpu.errorMode) {
			finish(`error mode, trap ${cpu.errorTT.toString(16)}`, 1);
			return;
		}
		step();
	}
	setImmediate(loop);
}

let stopping = false;
/** Writes the snapshot, when one was asked for, and stops. */
async function finish(why, code) {
	stopping = true;
	report(why);
	if (saveNvram) {
		mkdirSync(dirname(saveNvram), { recursive: true });
		writeFileSync(saveNvram, m.nvram);
		process.stderr.write(`saved ${saveNvram}\n`);
	}
	if (savePath && code === 0) {
		mkdirSync(dirname(savePath), { recursive: true });
		writeFileSync(savePath, await saveSun4cZip(m, basename(savePath, ".zip"), diskShas()));
		process.stderr.write(`saved ${savePath}\n`);
	}
	process.exit(code);
}

if (loadPath) {
	await loadSun4cZip(m, readFileSync(loadPath), diskShas());
	process.stderr.write(`loaded ${loadPath} at ${(m.cpu.cycles / SS1.clock).toFixed(2)} emulated s\n`);
}
// A loaded snapshot brings its own clock. The page and this harness show today's date; the
// benchmark keeps its own epoch so its numbers stay comparable.
m.setTime(Date.now() / 1000);
if (kbd || pngAt.length) pumpKeys();
loop();
