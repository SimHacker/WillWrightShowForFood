import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { PASS_CYCLES } from "../compile65.js";
import { M6502 } from "../../m6502/m6502.js";
import { Korz6502 } from "../m6502.js";
import { MemoryStore } from "../../save/store.js";
import { loadApple, saveApple } from "./snapshot.js";
import { DiskII } from "./disk2.js";
import { paintIIe, textOf } from "./iie-video.js";
import { Apple2e } from "./iie.js";
import { Apple2Plus } from "./plus.js";
import { HIRES_PALETTE } from "./scan.js";

const ROMS = join(import.meta.dirname, "../../../roms/apple2");
const rom = (name: string): Uint8Array => new Uint8Array(readFileSync(join(ROMS, name)));

function boot(korz?: "compile"): { board: Apple2e; cpu: M6502; run(cycles: number): void; type(text: string): void } {
	const board = new Apple2e(rom("apple2e-enhanced.rom"));
	const cpu = korz ? new Korz6502(board, { korz, flavor: "wdc65c02" }) : new M6502(board, "wdc65c02");
	board.wire(cpu);
	cpu.reset();
	const run = (cycles: number): void => {
		for (const end = board.cycles + cycles; board.cycles < end; ) cpu.step();
	};
	const type = (text: string): void => {
		for (const ch of text) {
			board.press(ch.charCodeAt(0));
			run(60_000);
		}
	};
	return { board, cpu, run, type };
}

test("the //e's switches: write to set, read back in bit 7", () => {
	const b = new Apple2e(rom("apple2e-enhanced.rom"));
	const pairs = [[0xc001, 0xc018], [0xc003, 0xc013], [0xc005, 0xc014], [0xc007, 0xc015], [0xc009, 0xc016], [0xc00b, 0xc017], [0xc00d, 0xc01f], [0xc00f, 0xc01e]] as const;
	for (const [on, status] of pairs) {
		assert.equal(b.read(status) & 0x80, 0, status.toString(16));
		b.read(on);
		assert.equal(b.read(status) & 0x80, 0, `a read of ${on.toString(16)} is the keyboard`);
		b.write(on, 0);
		assert.equal(b.read(status) & 0x80, 0x80, status.toString(16));
		b.write(on - 1, 0);
		assert.equal(b.read(status) & 0x80, 0, status.toString(16));
	}
});

test("the //e's banks: RAMRD, RAMWRT, ALTZP and 80STORE", () => {
	const b = new Apple2e(rom("apple2e-enhanced.rom"));
	b.write(0x1000, 0x11);
	b.write(0xc005, 0);
	b.write(0x1000, 0x22);
	assert.equal(b.read(0x1000), 0x11);
	b.write(0xc003, 0);
	assert.equal(b.read(0x1000), 0x22);
	b.write(0xc002, 0);
	b.write(0xc004, 0);

	b.write(0x80, 1);
	b.read(0xc083);
	b.read(0xc083);
	b.write(0xd000, 0x33);
	b.write(0xc009, 0);
	b.write(0x80, 2);
	b.write(0xd000, 0x44);
	assert.deepEqual([b.read(0x80), b.read(0xd000)], [2, 0x44]);
	b.write(0xc008, 0);
	assert.deepEqual([b.read(0x80), b.read(0xd000)], [1, 0x33]);

	b.write(0xc001, 0);
	b.read(0xc055);
	b.write(0x400, 0xaa);
	b.write(0x2000, 0xbb);
	assert.deepEqual([b.aux[0x400], b.ram[0x2000]], [0xaa, 0xbb], "hires page 1 follows only while hires is on");
	b.read(0xc057);
	b.write(0x2000, 0xcc);
	assert.equal(b.aux[0x2000], 0xcc);
	assert.equal(b.mode().page2, false, "80STORE keeps page 1 on the screen");
});

test("the //e boots its own ROM, types lower case, and PR#3 gives 80 columns", () => {
	for (const korz of [undefined, "compile"] as const) {
		const { board, run, type } = boot(korz);
		run(2_000_000);
		assert.match(textOf(board)[0]!, /^ +Apple \/\/e$/, korz);
		// No disk controller: Reset gives the prompt.
		type("\r");
	}
	const { board, cpu, run, type } = boot("compile");
	run(1_000_000);
	board.reset();
	cpu.reset();
	run(1_000_000);
	type("PR#3\r");
	run(500_000);
	assert.equal(board.sw.col80, true);
	type('print "hello, "; 6*7\r');
	run(500_000);
	assert.ok(textOf(board).includes("hello, 42"), textOf(board).join("\n"));
	const pixels = new Uint8ClampedArray(560 * 192 * 4);
	paintIIe(board, rom("apple2e-chr.rom"), pixels, false);
	assert.ok(pixels.some((v, i) => i % 4 === 0 && v === 255));
});

for (const which of ["apple2plus", "apple2e"] as const) {
	test(`${which}: the ROM's PREAD gives where each paddle is turned, and the buttons read`, () => {
		const board = which === "apple2e" ? new Apple2e(rom("apple2e-enhanced.rom")) : new Apple2Plus(rom("apple2plus.rom"));
		const cpu = new Korz6502(board, { korz: "compile", flavor: which === "apple2e" ? "wdc65c02" : "nmos" });
		for (const value of [0, 1, 40, 127, 200, 254, 255]) {
			for (let n = 0; n < 4; n++) {
				board.paddles.fill(77);
				board.paddles[n] = value;
				// LDX #n, JSR PREAD, and stay there.
				board.ram.set([0xa2, n, 0x20, 0x1e, 0xfb, 0x4c, 0x05, 0x03], 0x300);
				cpu.pc = 0x300;
				for (const end = board.cycles + 6000; board.cycles < end; ) cpu.step();
				assert.equal(cpu.y, value, `paddle ${n}`);
			}
		}
		board.buttons = 0b101;
		assert.deepEqual([1, 2, 3].map((n) => board.read(0xc060 + n) >> 7), [1, 0, 1]);
	});
}

test("the //e says whether a key is still down, after the program has taken it", () => {
	const board = new Apple2e(rom("apple2e-enhanced.rom"));
	board.press(0x41);
	board.keyDown = true;
	assert.equal(board.read(0xc000), 0xc1);
	assert.equal(board.read(0xc010), 0xc1);
	assert.equal(board.read(0xc000), 0x41);
	assert.equal(board.read(0xc010), 0xc1, "still held");
	board.keyDown = false;
	assert.equal(board.read(0xc010), 0x41, "let go");
});

test("the //e's self test passes", () => {
	const { board, cpu, run } = boot("compile");
	board.plug(6, new DiskII(rom("diskii.rom")));
	board.buttons = 2;
	run(60_000_000);
	assert.match(textOf(board).join("\n"), /System OK/i, `pc ${cpu.pc.toString(16)}\n${textOf(board).join("\n")}`);
});

test("the //e's inverse and flashing characters are their normal ones with every dot flipped, on the same rows", () => {
	const board = new Apple2e(rom("apple2e-enhanced.rom"));
	const chars = rom("apple2e-chr.rom");
	const pixels = new Uint8ClampedArray(560 * 192 * 4);
	/** The top left character's dots, 8 rows of 7. */
	const cell = (code: number, col80 = false, flash = false, altchar = false): number[] => {
		board.sw.col80 = col80;
		board.sw.altchar = altchar;
		board.ram[0x400] = board.aux[0x400] = code;
		paintIIe(board, chars, pixels, flash);
		return Array.from({ length: 56 }, (_, i) => (pixels[(((i / 7) | 0) * 560 + (i % 7) * (col80 ? 1 : 2)) * 4] ? 1 : 0));
	};
	for (const col80 of [false, true]) {
		for (let c = 0; c < 0x40; c++) {
			const normal = cell(0x80 | c, col80);
			const flipped = normal.map((d) => 1 - d);
			assert.deepEqual(cell(c, col80), flipped, `inverse $${c.toString(16)}`);
			assert.deepEqual(cell(0x40 | c, col80, true), flipped, `flash on $${c.toString(16)}`);
			assert.deepEqual(cell(0x40 | c, col80, false), normal, `flash off $${c.toString(16)}`);
		}
		for (let c = 0x60; c < 0x80; c++) assert.deepEqual(cell(c, col80, false, true), cell(0x80 | c, col80).map((d) => 1 - d), `inverse lower case $${c.toString(16)}`);
	}
	const A = cell(0xc1);
	assert.ok(A.slice(0, 7).includes(1), "a //e letter starts on the cell's top row");
	assert.ok(!A.slice(49).includes(1), "and leaves the bottom row clear");
});

test("a //e comes back from a snapshot with both banks and its switches, and goes on the same", () => {
	const a = boot("compile");
	a.run(1_000_000);
	a.board.reset();
	a.cpu.reset();
	a.run(1_000_000);
	a.type("PR#3\r10 PRINT 42\r");
	const store = new MemoryStore();
	const box = (m: typeof a) => ({ board: m.board, cpu: m.cpu, disk: null, videx: null });
	saveApple(store, box(a), "test");
	const b = boot("compile");
	loadApple(store, box(b));
	for (const m of [a, b]) m.type("RUN\r");
	assert.deepEqual(textOf(b.board), textOf(a.board));
	assert.ok(textOf(b.board).includes("42"));
	assert.deepEqual([b.board.cycles, b.cpu.pc], [a.board.cycles, a.cpu.pc]);
});

test("double hi-res: Apple's four-byte patterns come out as solid colors", () => {
	const board = new Apple2e(rom("apple2e-enhanced.rom"));
	board.write(0xc00d, 0);
	for (const a of [0xc050, 0xc052, 0xc057, 0xc05e]) board.read(a);
	const pixels = new Uint8ClampedArray(560 * 192 * 4);
	// Auxiliary, main, auxiliary, main, by lo-res color number.
	const patterns: [number, number[]][] = [[0, [0, 0, 0, 0]], [1, [0x08, 0x11, 0x22, 0x44]], [2, [0x11, 0x22, 0x44, 0x08]], [3, [0x19, 0x33, 0x66, 0x4c]], [4, [0x22, 0x44, 0x08, 0x11]], [6, [0x33, 0x66, 0x4c, 0x19]], [8, [0x44, 0x08, 0x11, 0x22]], [9, [0x4c, 0x19, 0x33, 0x66]], [12, [0x66, 0x4c, 0x19, 0x33]], [15, [0x7f, 0x7f, 0x7f, 0x7f]]];
	for (const [color, [a0, m0, a1, m1]] of patterns) {
		for (let c = 0; c < 40; c++) {
			board.aux[0x2000 + c] = (c & 1 ? a1 : a0)!;
			board.ram[0x2000 + c] = (c & 1 ? m1 : m0)!;
		}
		paintIIe(board, rom("apple2e-chr.rom"), pixels, false);
		for (const x of [100, 101, 102, 103, 300]) assert.deepEqual([...pixels.subarray(x * 4, x * 4 + 3)], [...HIRES_PALETTE[color]!], `color ${color} at ${x}`);
	}
});

/** The compiler and the switch side by side: every register after every block, and memory at the end. */
function sideBySide(which: "apple2plus" | "apple2e", cycles: number, setUp: (board: Apple2Plus, cpu: M6502) => void): Apple2Plus {
	const make = (compiled: boolean) => {
		const board = which === "apple2e" ? new Apple2e(rom("apple2e-enhanced.rom")) : new Apple2Plus(rom("apple2plus.rom"));
		if (which === "apple2plus") board.installLanguageCard();
		const flavor = which === "apple2e" ? "wdc65c02" : "nmos";
		const cpu = compiled ? new Korz6502(board, { korz: "compile", flavor }) : new M6502(board, flavor);
		cpu.reset();
		setUp(board, cpu);
		return { board, cpu };
	};
	const a = make(true);
	const b = make(false);
	const korz = a.cpu as Korz6502;
	while (a.board.cycles < cycles) {
		const at = korz.pc;
		korz.step();
		for (let n = 0; n < korz.lastRun; n++) b.cpu.step();
		for (const r of ["pc", "a", "x", "y", "s", "p", "cycles"] as const) if (korz[r] !== b.cpu[r]) assert.fail(`${r} is ${korz[r]}, not ${b.cpu[r]}, after the block at $${at.toString(16)}, cycle ${a.board.cycles}`);
	}
	assert.equal(a.board.cycles, b.board.cycles);
	assert.deepEqual(a.board.ram, b.board.ram);
	assert.deepEqual(a.board.state(), b.board.state());
	if (a.board instanceof Apple2e) assert.deepEqual(a.board.aux, (b.board as Apple2e).aux);
	return a.board;
}

for (const which of ["apple2plus", "apple2e"] as const) {
	test(`${which}: DOS 3.3 boots the same on the compiler and the switch, block by block`, () => {
		const image = new Uint8Array(readFileSync(join(ROMS, "../../disks/apple2/dos33/dos-3.3-january-1983.dsk")));
		sideBySide(which, 14_000_000, (board) => {
			const disk = new DiskII(rom("diskii.rom"));
			disk.insert(1, image, "dos.dsk");
			board.plug(6, disk);
		});
	});

	test(`${which}: a store onto the next instruction, and a bank switched under the block, are seen at once`, () => {
		sideBySide(which, 60_000, (board, cpu) => {
			board.ram.set([
				0xa9, 0xe8, 0x8d, 0x05, 0x08, // LDA #$E8, STA $0805: the next opcode becomes INX
				0xea, 0xa9, 0xea, 0x8d, 0x05, 0x08, // and then NOP again
				0x2c, 0x8b, 0xc0, 0x2c, 0x8b, 0xc0, // write the card's bank 1
				0xa9, 0x60, 0x8d, 0x00, 0xd0, // RTS at $D000
				0x20, 0x00, 0xd0, 0x4c, 0x00, 0x08,
			], 0x800);
			cpu.pc = 0x800;
			cpu.s = 0xff;
		});
		// LDA $C08A from $D000 itself: the ROM comes back under the block that is running.
		sideBySide(which, 60_000, (board, cpu) => {
			board.read(0xc08b);
			board.read(0xc08b);
			[0xad, 0x8a, 0xc0, 0xe8, 0xc8, 0x4c, 0x00, 0xd0].forEach((v, i) => board.write(0xd000 + i, v));
			cpu.pc = 0xd000;
			cpu.s = 0xff;
		});
	});
}

test("the //e's bank switches are seen inside a block: RAMRD changes the code it is running from", () => {
	sideBySide("apple2e", 60_000, (board, cpu) => {
		const e = board as Apple2e;
		// Main: STA $C003 (read aux), INX, JMP. Aux: the same place holds INY, STA $C002, JMP.
		e.ram.set([0x8d, 0x03, 0xc0, 0xe8, 0xe8, 0xe8, 0xe8, 0x4c, 0x00, 0x08], 0x800);
		e.aux.set([0x8d, 0x03, 0xc0, 0xc8, 0x8d, 0x02, 0xc0, 0x4c, 0x00, 0x08], 0x800);
		cpu.pc = 0x800;
	});
});

test("a compiled loop stops within a pass of the cycle it is given", () => {
	const board = new Apple2Plus(rom("apple2plus.rom"));
	const cpu = new Korz6502(board, { korz: "compile" });
	board.ram.set([0xe8, 0x8d, 0x00, 0x03, 0x4c, 0x00, 0x08], 0x800);
	cpu.pc = 0x800;
	for (let until = cpu.cycles + 50; until < 3000; until += 50) {
		while (cpu.cycles < until) cpu.step(until);
		assert.ok(cpu.cycles - until <= PASS_CYCLES);
		assert.ok(cpu.cycles - until < 10, "this loop's pass is 9 cycles");
	}
});
