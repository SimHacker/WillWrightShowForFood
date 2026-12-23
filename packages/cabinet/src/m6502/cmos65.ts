import {
	absolute, absoluteXY, adc, and, asl, bit, branch, brk, cmp, eor, implied, indirectX, indirectY, lda, lsr, next, ora, pull, push, read, rol, ror, sbc, setNZ, write, zp, zpXY,
	type M6502,
} from "./m6502.js";

/**
 * What the 65C02 does differently from the NMOS 6502: the instructions it added (`BRA`, `PHX`,
 * `STZ`, `TRB`, `(zp)` and the rest), the opcodes that were undocumented and are now NOPs of a
 * fixed length, and the old ones whose cycles or flags changed (decimal mode, `JMP (ind)`, the
 * shifts at `abs,X`, `BRK`). `cmosPerform` runs an opcode when it is one of those and says so;
 * anything else is the NMOS switch. The WDC part, with `RMB`, `SMB`, `BBR`, `BBS`, `WAI` and `STP`.
 */

// This file and m6502.ts import each other: only its functions are ready when these tables are built.
const C = 1;
const Z = 2;
const D = 8;

type Run = (cpu: M6502) => void;
const OPS: (Run | undefined)[] = [];
const LENGTHS: number[] = [];

function op(code: number, bytes: number, run: Run): void {
	OPS[code] = run;
	LENGTHS[code] = bytes;
}

/** A second read of the operand byte, the 65C02's idle cycle. */
export function idle(cpu: M6502): void {
	read(cpu, cpu.lastByte);
}

function zpX(cpu: M6502): number {
	return zpXY(cpu, cpu.x);
}

/** `abs,X`, with the idle cycle on a page cross, or always for a store. */
export function absX(cpu: M6502, always: boolean): number {
	const base = absolute(cpu);
	const addr = (base + cpu.x) & 0xffff;
	if (always || (addr ^ base) & 0xff00) idle(cpu);
	return addr;
}

/** `(zp)`, the mode without an index. */
export function zpInd(cpu: M6502): number {
	const at = next(cpu);
	const lo = read(cpu, at);
	return (read(cpu, (at + 1) & 0xff) << 8) | lo;
}

/** Read, read again, write. */
export function modify(cpu: M6502, addr: number, f: (v: number) => number): void {
	const v = read(cpu, addr);
	read(cpu, addr);
	write(cpu, addr, f(v) & 0xff);
}

/** `BBR` and `BBS`: branch when the zero-page byte's bit is as asked. */
export function branchOnBit(cpu: M6502, mask: number, set: boolean): void {
	const at = zp(cpu);
	const v = read(cpu, at);
	read(cpu, at);
	const rel = next(cpu);
	if (((v & mask) !== 0) !== set) return;
	const target = (cpu.pc + (rel < 0x80 ? rel : rel - 256)) & 0xffff;
	read(cpu, cpu.pc);
	if ((target ^ cpu.pc) & 0xff00) read(cpu, cpu.pc);
	cpu.pc = target;
}

for (let hi = 0; hi < 16; hi++) {
	// One byte, one cycle: only the fetch.
	op((hi << 4) | 0x03, 1, () => {});
	op((hi << 4) | 0x0b, 1, () => {});
	const mask = 1 << (hi & 7);
	op((hi << 4) | 0x07, 2, (cpu) => modify(cpu, zp(cpu), hi < 8 ? (v) => v & ~mask : (v) => v | mask));
	op((hi << 4) | 0x0f, 3, (cpu) => branchOnBit(cpu, mask, hi >= 8));
}
for (const code of [0x02, 0x22, 0x42, 0x62, 0x82, 0xc2, 0xe2]) op(code, 2, (cpu) => void next(cpu));
op(0x44, 2, (cpu) => void read(cpu, zp(cpu)));
for (const code of [0x54, 0xd4, 0xf4]) op(code, 2, (cpu) => void read(cpu, zpX(cpu)));
for (const code of [0x5c, 0xdc, 0xfc]) {
	op(code, 3, (cpu) => {
		absolute(cpu);
		idle(cpu);
	});
}

/** Decimal arithmetic takes one more cycle, and N and Z are the result's. */
export function decimalFixed(cpu: M6502, value: number, at: number, subtract: boolean): void {
	if ((cpu.p & D) === 0) {
		if (subtract) sbc(cpu, value);
		else adc(cpu, value);
		return;
	}
	read(cpu, at);
	if (subtract) {
		const borrow = cpu.p & C ? 0 : 1;
		const a = cpu.a;
		sbc(cpu, value);
		const low = (a & 0x0f) - (value & 0x0f) - borrow;
		let out = a - value - borrow;
		if (out < 0) out -= 0x60;
		if (low < 0) out -= 0x06;
		cpu.a = out & 0xff;
	} else adc(cpu, value);
	setNZ(cpu, cpu.a);
}

/** Where the operand is for each `bbb` of the accumulator group, and the instruction's bytes. Immediate has no address. */
const ALU_MODES: readonly ([(cpu: M6502) => number, number] | null)[] = [
	[indirectX, 2],
	[zp, 2],
	null,
	[absolute, 3],
	[(cpu) => indirectY(cpu, false), 2],
	[zpX, 2],
	[(cpu) => absoluteXY(cpu, cpu.y, false), 3],
	[(cpu) => absoluteXY(cpu, cpu.x, false), 3],
];
ALU_MODES.forEach((entry, bbb) => {
	if (!entry) return;
	const [mode, bytes] = entry;
	for (const subtract of [false, true]) {
		op((subtract ? 0xe1 : 0x61) | (bbb << 2), bytes, (cpu) => {
			const at = mode(cpu);
			decimalFixed(cpu, read(cpu, at), at, subtract);
		});
	}
});
for (const subtract of [false, true]) {
	op(subtract ? 0xe9 : 0x69, 2, (cpu) => {
		const value = next(cpu);
		// SingleStepTests records these two addresses for the extra cycle of an immediate.
		decimalFixed(cpu, value, subtract ? 0x00 : 0x7f, subtract);
	});
	op(subtract ? 0xf2 : 0x72, 2, (cpu) => {
		const at = zpInd(cpu);
		decimalFixed(cpu, read(cpu, at), at, subtract);
	});
}

op(0x12, 2, (cpu) => ora(cpu, read(cpu, zpInd(cpu))));
op(0x32, 2, (cpu) => and(cpu, read(cpu, zpInd(cpu))));
op(0x52, 2, (cpu) => eor(cpu, read(cpu, zpInd(cpu))));
op(0x92, 2, (cpu) => write(cpu, zpInd(cpu), cpu.a));
op(0xb2, 2, (cpu) => lda(cpu, read(cpu, zpInd(cpu))));
op(0xd2, 2, (cpu) => cmp(cpu, cpu.a, read(cpu, zpInd(cpu))));

op(0x64, 2, (cpu) => write(cpu, zp(cpu), 0));
op(0x74, 2, (cpu) => write(cpu, zpX(cpu), 0));
op(0x9c, 3, (cpu) => write(cpu, absolute(cpu), 0));
op(0x9e, 3, (cpu) => write(cpu, absX(cpu, true), 0));

export const testAnd = (set: boolean): ((cpu: M6502, addr: number) => void) => (cpu, addr) =>
	modify(cpu, addr, (v) => {
		cpu.p = (cpu.p & ~Z) | ((v & cpu.a) === 0 ? Z : 0);
		return set ? v | cpu.a : v & ~cpu.a;
	});
op(0x04, 2, (cpu) => testAnd(true)(cpu, zp(cpu)));
op(0x0c, 3, (cpu) => testAnd(true)(cpu, absolute(cpu)));
op(0x14, 2, (cpu) => testAnd(false)(cpu, zp(cpu)));
op(0x1c, 3, (cpu) => testAnd(false)(cpu, absolute(cpu)));

// BIT with an immediate operand sets only Z.
op(0x89, 2, (cpu) => {
	const v = next(cpu);
	cpu.p = (cpu.p & ~Z) | ((v & cpu.a) === 0 ? Z : 0);
});
op(0x34, 2, (cpu) => bit(cpu, read(cpu, zpX(cpu))));
op(0x3c, 3, (cpu) => bit(cpu, read(cpu, absX(cpu, false))));

op(0x1a, 1, (cpu) => {
	implied(cpu);
	cpu.a = (cpu.a + 1) & 0xff;
	setNZ(cpu, cpu.a);
});
op(0x3a, 1, (cpu) => {
	implied(cpu);
	cpu.a = (cpu.a - 1) & 0xff;
	setNZ(cpu, cpu.a);
});

export const pushes = (reg: "x" | "y"): Run => (cpu) => {
	implied(cpu);
	push(cpu, cpu[reg]);
};
export const pulls = (reg: "x" | "y"): Run => (cpu) => {
	implied(cpu);
	read(cpu, 0x100 | cpu.s);
	cpu[reg] = pull(cpu);
	setNZ(cpu, cpu[reg]);
};
op(0xda, 1, pushes("x"));
op(0x5a, 1, pushes("y"));
op(0xfa, 1, pulls("x"));
op(0x7a, 1, pulls("y"));

op(0x80, 2, (cpu) => branch(cpu, true));

/** The pointer's high byte comes from the next page now, at the cost of a cycle. */
export function jumpIndirect(cpu: M6502): void {
	const ptr = absolute(cpu);
	const lo = read(cpu, ptr);
	read(cpu, (ptr + 1) & 0xffff);
	cpu.pc = (read(cpu, (ptr + 1) & 0xffff) << 8) | lo;
}
export function jumpIndexedIndirect(cpu: M6502): void {
	const ptr = (absolute(cpu) + cpu.x) & 0xffff;
	read(cpu, (cpu.lastByte - 1) & 0xffff);
	const lo = read(cpu, ptr);
	cpu.pc = (read(cpu, (ptr + 1) & 0xffff) << 8) | lo;
}
op(0x6c, 3, jumpIndirect);
op(0x7c, 3, jumpIndexedIndirect);

// The shifts at abs,X pay for the page cross only when there is one. INC and DEC always do.
op(0x1e, 3, (cpu) => modify(cpu, absX(cpu, false), (v) => asl(cpu, v)));
op(0x3e, 3, (cpu) => modify(cpu, absX(cpu, false), (v) => rol(cpu, v)));
op(0x5e, 3, (cpu) => modify(cpu, absX(cpu, false), (v) => lsr(cpu, v)));
op(0x7e, 3, (cpu) => modify(cpu, absX(cpu, false), (v) => ror(cpu, v)));

op(0x00, 1, (cpu) => {
	brk(cpu);
	cpu.p &= ~D;
});

/** WAI: stopped until an interrupt line is down. A masked IRQ goes on to the next instruction. */
export function wai(cpu: M6502): void {
	implied(cpu);
	read(cpu, cpu.pc);
	if (!cpu.irq && !cpu.nmi && !cpu.nmiPending) cpu.pc = (cpu.pc - 1) & 0xffff;
}
/** STP: stopped until reset. */
export function stp(cpu: M6502): void {
	implied(cpu);
	read(cpu, cpu.pc);
	cpu.pc = (cpu.pc - 1) & 0xffff;
	cpu.jammed = true;
}
op(0xcb, 1, wai);
op(0xdb, 1, stp);

/** Run `code` if the 65C02 does it its own way. False leaves it to the NMOS switch. */
export function cmosPerform(cpu: M6502, code: number): boolean {
	const run = OPS[code];
	if (!run) return false;
	run(cpu);
	return true;
}

/** An opcode's length on the 65C02 when the NMOS table doesn't give it, or undefined. */
export function cmosBytes(code: number): number | undefined {
	return LENGTHS[code];
}
