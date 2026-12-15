import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Sparc, type SparcBus } from "./cpu.js";
import { SparcSlots, slotStopped, slotsIdle, type SparcEvent, type SparcReturn } from "./slots.js";
import { PTE_VALID, PTE_WRITE, SS1, Sun4c } from "./sun4c.js";

const f3 = (op: number, rd: number, op3: number, rs1: number, simm: number): number =>
	((op << 30) | (rd << 25) | (op3 << 19) | (rs1 << 14) | (1 << 13) | (simm & 0x1fff)) | 0;
const bicc = (cond: number, a: boolean, words: number): number => (((a ? 1 : 0) << 29) | (cond << 25) | (2 << 22) | (words & 0x3fffff)) | 0;
const f3r = (op: number, rd: number, op3: number, rs1: number, rs2: number): number => ((op << 30) | (rd << 25) | (op3 << 19) | (rs1 << 14) | rs2) | 0;
const sethi = (rd: number, v: number): number => ((rd << 25) | (4 << 22) | (v >>> 10)) | 0;
const NOP = 0x01000000;
const OR = 0x02, ADD = 0x00, ANDN = 0x05, SUBCC = 0x14, TICC = 0x3a, JMPL = 0x38, RETT = 0x39, RDPSR = 0x29, WRPSR = 0x31;
const G1 = 1, G2 = 2, G3 = 3, O0 = 8, L0 = 16, L2 = 18, L3 = 19, I0 = 24;

/** A count-down loop in mapped RAM, run through the board so the fetch cache is used. */
function loopBoard(): Sun4c {
	const body = [
		f3(2, G1, OR, 0, 100), // 0x00
		f3(2, G2, ADD, G2, 3), // 0x04  the loop
		f3(2, G1, SUBCC, G1, 1), // 0x08
		bicc(9, false, -2), // 0x0c  bne 0x04
		NOP, // 0x10
		bicc(8, false, 0), // 0x14  ba .
		NOP,
	];
	const m = new Sun4c({ model: SS1, rom: new Uint8Array(16), ramMB: 16 });
	m.boot = false;
	m.cpu.onIdle = null;
	m.segmap[0] = 1;
	m.pte[1 << 6] = PTE_VALID | PTE_WRITE | 0;
	for (let i = 0; i < body.length; i++) m.ram[i] = body[i]!;
	return m;
}

test("nothing installed: the interpreter runs unwrapped; removing the last slot unwraps it again", () => {
	const m = loopBoard();
	const step = Sparc.prototype.step;
	const slots = new SparcSlots(m.cpu);
	assert.ok(slotsIdle());
	slots.install({ selector: "exec", guard: { pc: 0x08 }, by: "t", do: "count" });
	assert.ok(!slotsIdle());
	assert.notEqual(Sparc.prototype.step, step);
	assert.equal(slots.remove("t"), 1);
	assert.ok(slotsIdle());
	assert.equal(Sparc.prototype.step, step);
});

test("an observing exec slot runs on every lap and changes nothing about the run", () => {
	const plain = loopBoard();
	plain.cpu.run(1000);
	const m = loopBoard();
	const slots = new SparcSlots(m.cpu);
	const seen: number[] = [];
	slots.install({ selector: "exec", guard: { pc: "0x8" }, by: "t", run: (c) => void seen.push(c.cpu.reg(G1)) });
	m.cpu.run(1000);
	assert.equal(seen.length, 100);
	assert.deepEqual(seen.slice(0, 3), [100, 99, 98]);
	assert.equal(slots.list()[0]!.count, 100);
	assert.equal(m.cpu.cycles, plain.cpu.cycles);
	assert.equal(m.cpu.pc, plain.cpu.pc);
	assert.equal(m.cpu.reg(G2), plain.cpu.reg(G2));
	assert.equal(m.cpu.reg(G2), 300);
	slots.removeAll();
});

test("the page with an exec slot stays out of the fetch cache; others are cached", () => {
	const m = loopBoard();
	const slots = new SparcSlots(m.cpu);
	slots.install({ selector: "exec", guard: { pc: 0x08 }, by: "t", do: "count" });
	m.cpu.run(50);
	assert.ok(![...m.cpu.fetchTag].some((t) => (t & 0xfffff) === 0), "page 0 is not cached");
	slots.remove("t");
	m.cpu.run(100);
	assert.ok([...m.cpu.fetchTag].some((t) => (t & 0xfffff) === 0), "page 0 is cached again");
});

test("stop halts before the instruction; resume runs one lap to the next stop", () => {
	const m = loopBoard();
	const slots = new SparcSlots(m.cpu);
	const events: SparcEvent[] = [];
	slots.listen((e) => events.push(e));
	slots.install({ selector: "exec", guard: { pc: 0x08, s: 1 }, by: "bp", do: "stop" });
	m.run(10000);
	assert.ok(slotStopped(m.cpu));
	assert.equal(m.cpu.pc, 0x08);
	assert.equal(m.cpu.reg(G2), 3);
	const at = m.cpu.cycles;
	m.run(10000);
	assert.equal(m.cpu.cycles, at, "a stopped machine doesn't run");
	slots.resume();
	m.run(10000);
	assert.equal(m.cpu.pc, 0x08);
	assert.equal(m.cpu.reg(G2), 6);
	assert.deepEqual(slots.stopped && { by: slots.stopped.by, pc: slots.stopped.pc }, { by: "bp", pc: 8 });
	assert.equal(events.filter((e) => e.kind === "stop").length, 2);
	slots.remove("bp");
	slots.resume();
	m.run(10000);
	assert.equal(m.cpu.reg(G2), 300);
	assert.ok(slotsIdle());
});

test("a slot that doesn't match its guard doesn't run; one that throws is switched off", () => {
	const m = loopBoard();
	const slots = new SparcSlots(m.cpu);
	const events: SparcEvent[] = [];
	slots.listen((e) => events.push(e));
	slots.install({ selector: "exec", guard: { pc: 0x08, ctx: 5 }, by: "other", do: "stop" });
	slots.install({ selector: "exec", guard: { pc: 0x04 }, by: "bad", run: () => { throw new Error("oops"); } });
	m.cpu.run(1000);
	assert.equal(slotStopped(m.cpu), false);
	assert.equal(m.cpu.reg(G2), 300);
	assert.equal(slots.list().find((s) => s.by === "bad")!.error, "oops");
	assert.equal(events.filter((e) => e.kind === "error").length, 1);
	slots.removeAll();
});

test("specs the SPARC can't run say why", () => {
	const slots = new SparcSlots(loopBoard().cpu);
	assert.throws(() => slots.install({ selector: "exec", by: "t", do: "stop" }), /needs a pc/);
	assert.throws(() => slots.install({ selector: "exec", guard: { pc: 8 }, layer: "patch", by: "t", do: "stop" }), /observe/);
	assert.throws(() => slots.install({ selector: "load", by: "t", do: "stop" }), /selectors/);
	assert.throws(() => slots.install({ selector: "trap", guard: { va: 1 }, by: "t", do: "stop" }), /guards on/);
	assert.throws(() => slots.install({ selector: "exec", guard: { pc: { mask: 3, match: 0 } }, by: "t", do: "stop" }), /address, a list or a span/);
});

/** A flat RAM bus. */
class Ram implements SparcBus {
	readonly mem = new Int32Array(0x1000);
	read(_asi: number, addr: number): number {
		return this.mem[(addr >>> 2) & 0xfff]!;
	}
	write(_asi: number, addr: number, data: number, mask: number): void {
		const i = (addr >>> 2) & 0xfff;
		this.mem[i] = (this.mem[i]! & ~mask) | (data & mask);
	}
}

test("a trap slot sees %g1 and the arguments, and onReturn the result and the carry", () => {
	const ram = new Ram();
	// The caller: two system calls, 5 then 6, in a loop of one.
	const user = [
		f3(2, G1, OR, 0, 5), // 0x00
		f3(2, O0, OR, 0, 11), // 0x04
		f3(2, 8, TICC, 0, 0), // 0x08  ta 0
		f3(2, G3, OR, O0, 0), // 0x0c
		f3(2, G1, OR, 0, 6), // 0x10
		f3(2, 8, TICC, 0, 0), // 0x14  ta 0
		bicc(8, false, 0), // 0x18  ba .
		NOP,
	];
	user.forEach((w, i) => (ram.mem[i] = w));
	// The kernel at tbr 0x2000, tt 0x80: %o0 = %g1, the carry set for call 6 only, back to %l2.
	const k = 0x2000 + (0x80 << 4);
	const handler = [
		f3r(2, L0, RDPSR, 0, 0), // rd %psr, %l0
		sethi(L3, 0x00f00000), // the icc bits
		f3r(2, L0, ANDN, L0, L3),
		f3(2, 0, SUBCC, G1, 6),
		bicc(9, false, 4), // bne 1f
		NOP,
		sethi(L3, 0x00100000), // C
		f3r(2, L0, OR, L0, L3),
		f3(2, 0, WRPSR, L0, 0), // 1: wr %l0, %psr
		f3(2, I0, ADD, G1, 0), // the caller's %o0
		f3(2, 0, JMPL, L2, 0), // jmp %l2
		f3(2, 0, RETT, L2, 4), // rett %l2 + 4
	];
	handler.forEach((w, i) => (ram.mem[(k >>> 2) + i] = w));
	const cpu = new Sparc(ram, { nwindows: 7 });
	cpu.tbr = 0x2000;
	cpu.et = 1;
	cpu.wim = 0;
	const slots = new SparcSlots(cpu);
	const calls: { g1: number; o0: number }[] = [];
	const returns: SparcReturn[] = [];
	slots.install({
		selector: "trap",
		guard: { tt: 0x80 },
		by: "truss",
		run: (c) => {
			calls.push({ g1: c.g1, o0: c.arg(0) });
			c.onReturn((r) => returns.push(r));
		},
	});
	cpu.run(60);
	assert.deepEqual(calls, [{ g1: 5, o0: 11 }, { g1: 6, o0: 5 }]);
	assert.equal(returns.length, 2);
	assert.equal(returns[0]!.pc, 0x0c);
	assert.equal(returns[0]!.o0, 5);
	assert.equal(returns[0]!.carry, false);
	assert.equal(returns[1]!.pc, 0x18);
	assert.equal(returns[1]!.o0, 6);
	assert.equal(returns[1]!.carry, true);
	assert.equal(cpu.reg(G3), 5);
	slots.removeAll();
	assert.ok(slotsIdle());
});

test("an exec slot at a kernel address (top bit set) stops there", () => {
	const ram = new Ram();
	const at = 0xf8004800;
	ram.mem[(at >>> 2) & 0xfff] = f3(2, G1, OR, 0, 1);
	ram.mem[((at >>> 2) & 0xfff) + 1] = f3(2, G2, OR, 0, 2);
	const cpu = new Sparc(ram, { nwindows: 7 });
	cpu.pc = at;
	cpu.npc = at + 4;
	const slots = new SparcSlots(cpu);
	slots.install({ selector: "exec", guard: { pc: { start: at + 4, length: 4 } }, by: "bp", do: "stop" });
	cpu.run(10);
	assert.ok(slotStopped(cpu));
	assert.equal(cpu.pc >>> 0, at + 4);
	assert.equal(cpu.reg(G1), 1);
	assert.equal(cpu.reg(G2), 0);
	slots.removeAll();
});
