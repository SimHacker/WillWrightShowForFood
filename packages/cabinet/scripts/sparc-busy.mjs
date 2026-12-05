// The SPARCstation 1 doing busy work, for timing in Node (sparc-busy-bench.mjs) and in a browser's
// worker (apps/ties/scripts/sparc-busy-chrome.mjs): from a snapshot at a shell, type a command and
// run a stretch of emulated time as fast as the host allows. The default is OpenWindows 3
// starting on SunOS 4.1.3 from snaps/sunos413-shell.zip (BENCHMARKS.md, "OpenWindows starting").
//
// Nothing here touches the file system or the network: the caller gives the PROM, the NVRAM, the
// cgthree's FCode, the snapshot and a block device. The end state is hashed (the cgthree's memory,
// the CPU's registers, the cycle count), so a faster emulator can be checked to end where the
// last one did.

import { Cgthree, SHIFT, SS1, ScsiDisk, Sun4c, SunKeyboard, SunMouse, keyForChar, loadSun4cZip } from "../dist/sparc/index.js";

/** FNV-1a over bytes, continuing from `h`. @param {Uint8Array} bytes @param {number} [h] */
function fnv(bytes, h = 0x811c9dc5) {
	for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193);
	return h >>> 0;
}

/**
 * @param {{ rom: Uint8Array, nvram: Uint8Array, fcode: Uint8Array, snapshot: Uint8Array,
 *   blocks: import("../dist/sparc/index.js").BlockDevice, seconds?: number, text?: string,
 *   log?: (line: string) => void,
 *   sample?: { from: number, count: number, each: (m: Sun4c) => void } }} o
 * `sample` runs `count` instructions one at a time from `from` emulated seconds, calling `each`
 * before each one, for looking at what the machine runs; the time is then not worth reading.
 * @returns {Promise<{ wall: number, insns: number, mips: number, times: number, ran: number, ranMips: number, hash: string }>}
 * `insns` and `times` count emulated cycles, the idle skip's included, so `times` is emulated
 * time over wall time; `ran` is the instructions executed, and `ranMips` their rate.
 */
export async function busyRun(o) {
	const seconds = o.seconds ?? 42;
	const text = o.text ?? "/usr/openwin/bin/openwin\r";
	const fb = new Cgthree(o.fcode);
	const kbd = new SunKeyboard();
	const m = new Sun4c({
		model: SS1,
		rom: o.rom,
		nvram: o.nvram,
		ramMB: 16,
		epoch: Date.UTC(1992, 0, 1) / 1000,
		scsi: [null, null, null, new ScsiDisk(o.blocks)],
		sbus: [fb],
		keyboard: kbd,
		mouse: new SunMouse(),
	});
	await loadSun4cZip(m, o.snapshot);
	m.scc1.txCycles = 40;
	const cpu = m.cpu;

	// The text as key presses, one every 15 emulated ms once the keyboard's queue is empty, as
	// sparc-prom.mjs types. A wake is posted at each so the idle skip does not jump past it.
	/** @type {[number, boolean][]} */
	const keys = [];
	for (const ch of text) {
		const k = keyForChar(ch);
		if (!k) continue;
		if (k.shift) keys.push([SHIFT, true]);
		keys.push([k.code, true], [k.code, false]);
		if (k.shift) keys.push([SHIFT, false]);
	}
	let nextKey = cpu.cycles;
	let wake = -1;
	const pump = () => {
		if (!keys.length) return;
		if (cpu.cycles >= nextKey && !kbd.queue.length) {
			const [code, down] = /** @type {[number, boolean]} */ (keys.shift());
			if (down) kbd.keyDown(code);
			else kbd.keyUp(code);
			nextKey = cpu.cycles + SS1.clock * 0.015;
		} else if (cpu.cycles >= nextKey) nextKey = cpu.cycles + SS1.clock * 0.01;
		if (keys.length && wake !== nextKey) {
			wake = nextKey;
			m.schedule(nextKey, () => {});
		}
	};

	const start = cpu.cycles;
	const idle0 = cpu.idleSkipped;
	const end = start + seconds * SS1.clock;
	const t0 = performance.now();
	let shown = 0;
	const sampleAt = o.sample ? start + o.sample.from * SS1.clock : Infinity;
	let sampled = 0;
	while (cpu.cycles < end && !cpu.errorMode) {
		pump();
		if (o.sample && cpu.cycles >= sampleAt && sampled < o.sample.count) {
			const stop = Math.min(cpu.cycles + 200_000, end);
			while (cpu.cycles < stop && sampled < o.sample.count && !cpu.errorMode) {
				o.sample.each(m);
				m.run(1);
				sampled++;
			}
			continue;
		}
		m.run(Math.min(200_000, end - cpu.cycles, Math.max(1, sampleAt - cpu.cycles)));
		const s = Math.floor((cpu.cycles - start) / SS1.clock / 10);
		if (o.log && s > shown) {
			shown = s;
			o.log(`${s * 10} emulated s, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
		}
	}
	const wall = performance.now() - t0;
	const insns = cpu.cycles - start;
	const ran = insns - (cpu.idleSkipped - idle0);
	let h = fnv(fb.vram);
	h = fnv(new Uint8Array(new Int32Array([cpu.pc, cpu.npc, cpu.cycles, cpu.psr, cpu.wim, cpu.y]).buffer), h);
	h = fnv(new Uint8Array(cpu.r.buffer, cpu.r.byteOffset, cpu.r.byteLength), h);
	const mips = insns / (wall / 1000) / 1e6;
	return { wall, insns, mips, times: mips / (SS1.clock / 1e6), ran, ranMips: ran / (wall / 1000) / 1e6, hash: h.toString(16).padStart(8, "0") };
}
