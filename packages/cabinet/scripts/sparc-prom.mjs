#!/usr/bin/env node
// Runs the sun4c emulator from the boot PROM, with ttya on stdout and stdin.
//
//   node scripts/sparc-prom.mjs [--seconds N] [--trace FILE] [--trace-from N] [--trace-count N]
//                               [--type TEXT] [--rom PATH] [--nvram PATH] [--ram MB]
//                               [--hd PATH|none] [--hd-write] [--scsi-log]
//                               [--when PATTERN TEXT]... [--dis ADDR:N] [--tail N --tail-from S]
//
// --type and --when text may hold \r and {break}, a BREAK on ttya (the serial console's L1-A).
//
// The PROM and NVRAM default to the copies in the SPARCstation work directory (SPARC_WORK,
// ~/GroundUp/git/sparcstation): roms/sun4_300/ss1v29.rom and nvram/sun4_60/timekpr. The disk
// on SCSI target 3 defaults to disks/sunos413.hd there; its writes are kept in memory and
// dropped at exit unless --hd-write is given.

import { readFileSync, existsSync, writeSync, openSync, closeSync, readSync, fstatSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Sun4c, SS1 } from "../dist/sparc/sun4c.js";
import { ScsiDisk } from "../dist/sparc/scsi.js";
import { disasm } from "../dist/sparc/disasm.js";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : dflt;
};
const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const romPath = opt("--rom", join(W, "roms/sun4_300/ss1v29.rom"));
const nvPath = opt("--nvram", join(W, "nvram/sun4_60/timekpr"));
const seconds = Number(opt("--seconds", "30"));
const traceFile = opt("--trace", null);
const traceFrom = Number(opt("--trace-from", "0"));
const traceCount = Number(opt("--trace-count", "1000000"));
const type = opt("--type", null);
const hdPath = opt("--hd", join(W, "disks/sunos413.hd"));
const hdWrite = args.includes("--hd-write");
const scsiLog = args.includes("--scsi-log");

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

const m = new Sun4c({
	model: SS1,
	rom: readFileSync(romPath),
	nvram: existsSync(nvPath) ? readFileSync(nvPath) : undefined,
	ramMB: Number(opt("--ram", "16")),
	epoch: Date.UTC(1992, 0, 1) / 1000,
	scsi,
});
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
function checkWhen() {
	if (!when.length) return;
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
	if (input[0] === -1) {
		input.shift();
		const a = m.scc1.a;
		a.setLines(a.dcd, a.cts, true);
		m.schedule(cpu.cycles + SS1.clock / 100, () => a.setLines(a.dcd, a.cts, false));
	} else if (input.length && m.scc1.a.receive(input[0])) input.shift();
}

function report(why) {
	const secs = (Date.now() - t0) / 1000;
	process.stderr.write(
		`\n[${why}: ${(cpu.cycles / SS1.clock).toFixed(2)} emulated s in ${secs.toFixed(1)} s; ` +
			`pc ${(cpu.pc >>> 0).toString(16)} npc ${(cpu.npc >>> 0).toString(16)} psr ${(cpu.psr >>> 0).toString(16)} ` +
			`tbr ${(cpu.tbr >>> 0).toString(16)} last trap ${cpu.lastTrap.toString(16)}]\n`,
	);
	if (fd >= 0) closeSync(fd);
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
			report("time");
			process.exit(0);
		}
		if (cpu.errorMode) {
			report(`error mode, trap ${cpu.errorTT.toString(16)}`);
			process.exit(1);
		}
		step();
	}
	setImmediate(loop);
}
loop();
