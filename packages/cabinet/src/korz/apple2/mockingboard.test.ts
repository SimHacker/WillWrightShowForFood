import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { M6502 } from "../../m6502/m6502.js";
import { MemoryStore } from "../../save/store.js";
import { Korz6502 } from "../m6502.js";
import { Mockingboard } from "./mockingboard.js";
import { Apple2Plus } from "./plus.js";
import { loadApple, saveApple } from "./snapshot.js";

const rom = new Uint8Array(readFileSync(new URL("../../../roms/apple2/apple2plus.rom", import.meta.url)));

function apple(code: number[], korz?: "compile" | "resolve") {
	const board = new Apple2Plus(rom);
	const mockingboard = new Mockingboard();
	board.plug(4, mockingboard);
	const cpu = korz ? new Korz6502(board, { korz }) : new M6502(board);
	board.wire(cpu);
	cpu.reset();
	code.forEach((b, i) => board.poke(0x300 + i, b));
	cpu.pc = 0x300;
	return { board, cpu, mockingboard, disk: null, videx: null };
}
const rungs = [undefined, "compile", "resolve"] as const;

test("mockingboard: two reads of timer 1 eight cycles apart differ by eight, as programs look for it", () => {
	for (const rung of rungs) {
		// LDY #4; LDA ($06),Y; STA $08; LDA ($06),Y; SEC; SBC $08; JMP *
		const { board, cpu } = apple([0xa0, 0x04, 0xb1, 0x06, 0x85, 0x08, 0xb1, 0x06, 0x38, 0xe5, 0x08, 0x4c, 0x0b, 0x03], rung);
		board.poke(0x06, 0x00);
		board.poke(0x07, 0xc4);
		while (cpu.pc !== 0x30b) cpu.step();
		assert.equal(cpu.a, 0xf8, rung ?? "switch");
	}
});

test("mockingboard: timer 1 free-running interrupts every latch + 2 cycles, on every rung", () => {
	const seen = rungs.map((rung) => {
		// The handler: BIT $C404 clears the flag; INC $10; RTI. Main: CLI; JMP *
		const { board, cpu } = apple([0x58, 0x4c, 0x01, 0x03], rung);
		[0x2c, 0x04, 0xc4, 0xe6, 0x10, 0x40].forEach((b, i) => board.poke(0x320 + i, b));
		// The Monitor's own handler jumps through $3FE.
		board.poke(0x3fe, 0x20);
		board.poke(0x3ff, 0x03);
		board.write(0xc40b, 0x40);
		board.write(0xc40e, 0xc0);
		board.write(0xc404, 998 & 0xff);
		board.write(0xc405, 998 >> 8);
		const start = board.cycles;
		while (board.cycles < start + 100_500) cpu.step();
		return board.peek(0x10);
	});
	assert.deepEqual(seen, [100, 100, 100]);
});

/** Set AY register `reg` through the first VIA, as a program does. */
function ay(board: Apple2Plus, reg: number, value: number): void {
	for (const [data, lines] of [[reg, 7], [value, 6]] as const) {
		board.write(0xc401, data);
		board.write(0xc400, lines);
		board.write(0xc400, 4);
	}
}

test("mockingboard: a tone comes out at its pitch, on the left; a register reads back", () => {
	const { board, mockingboard } = apple([]);
	board.write(0xc402, 0xff);
	board.write(0xc403, 0xff);
	ay(board, 0, 145);
	ay(board, 7, 0x3e);
	ay(board, 8, 15);
	board.write(0xc403, 0);
	board.write(0xc401, 0);
	assert.equal(mockingboard.chips[0].regs[8], 15);
	board.write(0xc403, 0xff);
	board.write(0xc401, 0);
	board.write(0xc400, 7);
	board.write(0xc403, 0);
	board.write(0xc400, 5);
	assert.equal(board.read(0xc401), 145);
	const left = new Float32Array(44100);
	const right = new Float32Array(44100);
	mockingboard.render(left, right, 44100, board.cycles, board.cycles + 1_020_484);
	let rises = 0;
	for (let i = 1; i < left.length; i++) if (left[i - 1]! < 0.16 && left[i]! >= 0.16) rises++;
	assert.ok(Math.abs(rises - 1_020_484 / (16 * 145)) <= 2, `${rises} Hz`);
	assert.ok(right.every((v) => v === 0));
});

test("mockingboard: a snapshot carries the timers, and RESET silences it", () => {
	const a = apple([0x4c, 0x00, 0x03]);
	a.board.write(0xc40b, 0x40);
	a.board.write(0xc40e, 0xc0);
	a.board.write(0xc405, 0x02);
	a.cpu.step();
	const store = new MemoryStore();
	saveApple(store, a, "t");
	const b = apple([]);
	loadApple(store, b);
	for (let i = 0; i < 400; i++) {
		a.cpu.step();
		b.cpu.step();
		assert.equal(b.cpu.irq, a.cpu.irq);
		assert.equal(b.cpu.pc, a.cpu.pc);
	}
	assert.equal(a.cpu.irq, true);
	a.board.reset();
	assert.equal(a.cpu.irq, false);
	assert.equal(a.mockingboard.due(), Infinity);
});
