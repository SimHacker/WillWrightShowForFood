import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Am7990 } from "./am7990.js";
import { Am79c30, type Am79c30Host } from "./am79c30.js";
import { Bwtwo } from "./bwtwo.js";
import { Cgthree } from "./cgthree.js";
import { Sparc, TT, type SparcBus } from "./cpu.js";
import { disasm } from "./disasm.js";
import { Esp, I_BUS, I_DISCONNECT, I_FUNCTION, DATA_IN, STATUS } from "./esp.js";
import { MemoryBlocks, ScsiDisk, guessGeometry } from "./scsi.js";
import { PTE_VALID, PTE_WRITE, SS1, Sun4c } from "./sun4c.js";
import { SHIFT, SunKeyboard, SunMouse, TYPE5_CODES, keyForChar } from "./sunkbd.js";
import { sunosProcs, sunosStats } from "./sunos.js";
import { aoutSymbols } from "./symbols.js";

// Instruction encoders.
const f3 = (op: number, rd: number, op3: number, rs1: number, simm: number): number =>
	((op << 30) | (rd << 25) | (op3 << 19) | (rs1 << 14) | (1 << 13) | (simm & 0x1fff)) | 0;
const f3r = (op: number, rd: number, op3: number, rs1: number, rs2: number): number => ((op << 30) | (rd << 25) | (op3 << 19) | (rs1 << 14) | rs2) | 0;
const sethi = (rd: number, v: number): number => ((rd << 25) | (4 << 22) | (v >>> 10)) | 0;
const bicc = (cond: number, a: boolean, words: number): number => (((a ? 1 : 0) << 29) | (cond << 25) | (2 << 22) | (words & 0x3fffff)) | 0;
const NOP = 0x01000000;
const ADD = 0x00, OR = 0x02, ADDCC = 0x10, SUBCC = 0x14, SAVE = 0x3c, TICC = 0x3a;
const LD = 0x00, ST = 0x04, LDUB = 0x01;
const G1 = 1, G2 = 2, G3 = 3, O0 = 8, L0 = 16, I0 = 24;

/** A flat RAM bus for the integer unit alone. */
class Ram implements SparcBus {
	readonly mem = new Int32Array(0x4000);
	read(_asi: number, addr: number): number {
		return this.mem[(addr >>> 2) & 0x3fff]!;
	}
	write(_asi: number, addr: number, data: number, mask: number): void {
		const i = (addr >>> 2) & 0x3fff;
		this.mem[i] = (this.mem[i]! & ~mask) | (data & mask);
	}
}

function cpuWith(code: number[]): { cpu: Sparc; ram: Ram } {
	const ram = new Ram();
	code.forEach((w, i) => (ram.mem[i] = w));
	return { cpu: new Sparc(ram, { nwindows: 7 }), ram };
}

test("reset: PC 0, supervisor, traps off, the window below the top", () => {
	const { cpu } = cpuWith([]);
	assert.equal(cpu.pc, 0);
	assert.equal(cpu.npc, 4);
	assert.equal(cpu.s, 1);
	assert.equal(cpu.et, 0);
	assert.equal(cpu.cwp, 6);
});

test("sethi, or, add and the condition codes of addcc and subcc", () => {
	const { cpu } = cpuWith([
		sethi(G1, 0x7fffffff & ~0x3ff),
		f3(2, G1, OR, G1, 0x3ff),
		f3(2, G2, ADDCC, G1, 1), // 0x7fffffff + 1: overflow, negative
		f3(2, G3, SUBCC, 0, 1), // 0 - 1: borrow, negative
		f3(2, O0, ADD, G3, 2),
	]);
	cpu.run(3);
	assert.equal(cpu.reg(G1), 0x7fffffff);
	assert.equal(cpu.reg(G2) >>> 0, 0x80000000);
	assert.equal(cpu.icc, 0b1010); // N and V
	cpu.run(4);
	assert.equal(cpu.reg(G3), -1);
	assert.equal(cpu.icc, 0b1001); // N and C
	cpu.run(5);
	assert.equal(cpu.reg(O0), 1);
});

test("an annulled branch not taken skips its delay slot", () => {
	const { cpu } = cpuWith([
		f3(2, 0, SUBCC, 0, 0), // Z set
		bicc(9, true, 3), // bne,a: not taken, slot annulled
		f3(2, G1, OR, 0, 7),
		f3(2, G2, OR, 0, 9),
	]);
	cpu.run(4);
	assert.equal(cpu.reg(G1), 0);
	assert.equal(cpu.reg(G2), 9);
});

test("ld, st and ldub, big-endian", () => {
	const { cpu, ram } = cpuWith([
		sethi(G1, 0x12345400),
		f3(2, G1, OR, G1, 0x378),
		f3(3, G1, ST, 0, 0x100),
		f3(3, G2, LDUB, 0, 0x101),
		f3(3, G3, LD, 0, 0x100),
	]);
	cpu.run(20);
	assert.equal(ram.mem[0x40], 0x12345778);
	assert.equal(cpu.reg(G2), 0x34);
	assert.equal(cpu.reg(G3), 0x12345778);
});

test("save into an invalid window traps to window overflow, with %l1 and %l2 the PC and nPC", () => {
	const { cpu } = cpuWith([f3(2, 14, SAVE, 14, -96)]);
	cpu.et = 1;
	cpu.tbr = 0x1000;
	cpu.wim = 1 << ((cpu.cwp + 6) % 7);
	cpu.step();
	assert.equal(cpu.lastTrap, TT.WINDOW_OVERFLOW);
	assert.equal(cpu.pc, 0x1050);
	assert.equal(cpu.reg(L0 + 1), 0);
	assert.equal(cpu.reg(L0 + 2), 4);
	assert.equal(cpu.et, 0);
});

test("ta 8 traps to 0x88 and a trap with traps off is error mode", () => {
	const { cpu } = cpuWith([f3(2, 8, TICC, 0, 8)]);
	cpu.et = 1;
	cpu.tbr = 0x2000;
	cpu.step();
	assert.equal(cpu.pc, 0x2000 | (0x88 << 4));
	const b = cpuWith([f3(2, 8, TICC, 0, 8)]).cpu;
	b.step();
	assert.ok(b.errorMode);
	assert.equal(b.errorTT, 0x88);
});

test("the in and out registers overlap across save", () => {
	const { cpu } = cpuWith([f3(2, O0, OR, 0, 42), f3(2, 14, SAVE, 14, -96)]);
	cpu.run(2);
	assert.equal(cpu.reg(I0), 42);
});

test("a save into a masked window traps from the dispatch loop", () => {
	const { cpu } = cpuWith([f3(2, 14, SAVE, 14, -96)]);
	cpu.et = 1;
	cpu.tbr = 0x1000;
	cpu.wim = 1 << ((cpu.cwp + 6) % 7);
	cpu.run(1);
	assert.equal(cpu.lastTrap, TT.WINDOW_OVERFLOW);
	assert.equal(cpu.pc, 0x1050);
	assert.equal(cpu.et, 0);
});

test("a loop in RAM matches the interpreter through the dispatch loop", () => {
	const LDD = 0x03, STD = 0x07, Mulscc = 0x24, RESTORE = 0x3d;
	const body = [
		sethi(G1, 0x1000),
		f3(2, G2, OR, 0, 1),
		f3(2, G3, OR, 0, 2),
		f3(2, G2, ADDCC, G2, 1),
		f3(3, G2, STD, G1, 0),
		f3(3, G2, STD, G1, 8),
		f3(3, O0, LDD, G1, 8),
		f3(3, 4, LD, G1, 0),
		f3(3, G2, 5, G1, 16),
		f3(3, 5, LDUB, G1, 16),
		f3r(2, G2, Mulscc, G2, G3),
		f3(2, 14, SAVE, 14, -64),
		f3(2, 0, RESTORE, 0, 0),
		f3(2, G3, SUBCC, G3, 2),
		bicc(1, false, 3),
		NOP,
		f3(2, 6, OR, 0, 9),
		NOP,
	];
	const baAt = body.length;
	body.push(bicc(8, false, -baAt), NOP);
	const rom = new Uint8Array(16);
	const fast = new Sun4c({ model: SS1, rom, ramMB: 16 });
	const slow = new Sun4c({ model: SS1, rom, ramMB: 16 });
	for (const m of [fast, slow]) {
		m.boot = false;
		m.cpu.onIdle = null;
		m.segmap[0] = 1;
		m.pte[1 << 6] = PTE_VALID | PTE_WRITE | 0;
		m.pte[(1 << 6) + 1] = PTE_VALID | PTE_WRITE | 1;
		for (let i = 0; i < body.length; i++) m.ram[i] = body[i]!;
	}
	fast.cpu.run(4000);
	while (slow.cpu.cycles < fast.cpu.cycles && !slow.cpu.errorMode) slow.cpu.step();
	assert.equal(fast.cpu.errorMode, false);
	assert.equal(slow.cpu.pc, fast.cpu.pc);
	assert.equal(slow.cpu.npc, fast.cpu.npc);
	assert.equal(slow.cpu.cycles, fast.cpu.cycles);
	assert.equal(slow.cpu.icc, fast.cpu.icc);
	assert.equal(slow.cpu.y, fast.cpu.y);
	assert.equal(slow.cpu.cwp, fast.cpu.cwp);
	assert.equal(slow.cpu.lastTrap, fast.cpu.lastTrap);
	for (let i = 0; i < fast.cpu.r.length; i++) assert.equal(slow.cpu.r[i], fast.cpu.r[i], `register file ${i}`);
	for (let i = 0; i < 8; i++) assert.equal(slow.ram[1024 + i], fast.ram[1024 + i], `ram ${i}`);
	assert.notEqual(fast.cpu.reg(O0), 0, "the double load wrote a register");
});

test("mulscc in the dispatch loop matches the interpreter", () => {
	const code = [f3r(2, G1, 0x24, G1, G2), f3r(2, G1, 0x24, G1, G2), f3r(2, G1, 0x24, G1, G2), f3r(2, G1, 0x24, G1, G2)];
	const fast = cpuWith(code).cpu;
	const slow = cpuWith(code).cpu;
	fast.y = slow.y = 0x5;
	fast.setReg(G2, 3);
	slow.setReg(G2, 3);
	fast.run(4);
	for (let i = 0; i < 4; i++) slow.step();
	assert.equal(fast.reg(G1), slow.reg(G1));
	assert.equal(fast.y, slow.y);
	assert.equal(fast.icc, slow.icc);
	assert.equal(fast.pc, slow.pc);
});

test("disassembly of common kernel instructions", () => {
	assert.equal(disasm(0x9de3bfa0, 0), "save %sp, -0x60, %sp");
	assert.equal(disasm(0x81c7e008, 0), "ret");
	assert.equal(disasm(0x81e80000, 0), "restore");
	assert.equal(disasm(NOP, 0), "nop");
	assert.equal(disasm(0x7ffd8819, 0xf80ef9cc), "call f8051a30");
	assert.equal(disasm(0xc20a8000, 0), "ldub [%o2], %g1");
	assert.equal(disasm(f3r(2, G1, OR, 0, G2), 0), "mov %g2, %g1");
});

test("a blank IDPROM becomes a SPARCstation 1, and the clock follows setTime", () => {
	const m = new Sun4c({ model: SS1, rom: new Uint8Array(4), epoch: 0 });
	assert.equal(m.nvram[0x7d8], 0x01);
	assert.equal(m.nvram[0x7d9], 0x51);
	assert.equal(m.nvram[0x7da], 0x08);
	assert.equal(m.nvram[0x7dc], 0x20);
	assert.equal(m.nvram[0x7df], 0x01);
	let sum = 0;
	for (let i = 0; i < 15; i++) sum ^= m.nvram[0x7d8 + i]!;
	assert.equal(m.nvram[0x7e7], sum);
	m.nvram[0x7d8] = 0x01;
	m.nvram[0x7d9] = 0x52;
	m.repairIdprom();
	assert.equal(m.nvram[0x7d9], 0x52, "a format-1 IDPROM is left alone");
	m.setTime(Date.UTC(2026, 11, 2, 15, 30, 45) / 1000);
	assert.equal(m.nvram[0x7ff], 0x58, "years since 1968");
	assert.equal(m.nvram[0x7fe], 0x12);
	assert.equal(m.nvram[0x7fd], 0x02);
	assert.equal(m.nvram[0x7fb], 0x15);
	assert.equal(m.nvram[0x7fa], 0x30);
	assert.equal(m.nvram[0x7f9]! & 0x7f, 0x45);
	assert.equal(m.nvram[0x7fc]! & 7, 4);
});

test("the read bit holds the clock at the time it is set, and each new hold sees the clock move", () => {
	const m = new Sun4c({ model: SS1, rom: new Uint8Array(4), epoch: Date.UTC(2026, 11, 2, 15, 30, 45) / 1000 });
	const nv = m as unknown as { nvramWrite(i: number, b: number): void; nvramRead(i: number): number };
	// The boot PROM's check that the clock runs: set READ, read the seconds, clear READ, over and over.
	const seconds = (): number => {
		nv.nvramWrite(0x7f8, 0x40);
		const s = nv.nvramRead(0x7f9) & 0x7f;
		nv.nvramWrite(0x7f8, 0x00);
		return s;
	};
	assert.equal(seconds(), 0x45);
	m.cpu.cycles += SS1.clock;
	assert.equal(seconds(), 0x46);
});

test("the MMU maps a virtual page and faults on an invalid one", () => {
	const m = new Sun4c({ model: SS1, rom: new Uint8Array(16), epoch: 0 });
	m.boot = false;
	// Segment 0x3f8 of context 0 uses PMEG 5; its page 0 maps physical page 3.
	const va = 0x0fe00000;
	m.segmap[(va >>> 18) & 0xfff] = 5;
	m.pte[5 << 6] = PTE_VALID | PTE_WRITE | 3;
	m.write(11, va + 8, 0x11223344, -1);
	assert.equal(m.ram[(3 << 10) + 2], 0x11223344);
	assert.equal(m.read(11, va + 8, -1), 0x11223344);
	assert.ok(m.pte[5 << 6]! & 0x03000000, "accessed and modified");
	m.read(11, va + 0x1000, -1);
	assert.ok(m.cpu.mae);
	assert.equal(m.buserr[1], va + 0x1000);
});

test("the panels' inspection reads through the MMU without touching it", () => {
	const m = new Sun4c({ model: SS1, rom: new Uint8Array(16), epoch: 0 });
	m.boot = false;
	const va = 0x0fe00000;
	m.segmap[(va >>> 18) & 0xfff] = 5;
	m.pte[5 << 6] = PTE_VALID | PTE_WRITE | 3;
	m.pte[(5 << 6) + 1] = PTE_VALID | PTE_WRITE | 4;
	m.pte[(5 << 6) + 3] = PTE_VALID | 9;
	m.ram[(3 << 10) + 2] = 0x11223344;
	assert.equal(m.peek(va + 8), 0x11223344);
	assert.equal(m.pte[5 << 6]! & 0x03000000, 0, "not accessed");
	assert.equal(m.peek(va + 0x2000), null);
	assert.equal(m.peek(0x40000000), null, "in the hole");
	assert.equal(m.peekPhysical(0x3008), 0x11223344);
	assert.deepEqual(
		m.mapOf().map((r) => [r.va >>> 0, r.pa, r.pages]),
		[
			[va, 3, 2],
			[va + 0x3000, 9, 1],
		],
	);
});

test("a reset through the system enable register restarts at 0, not after the store", () => {
	const stba = (rd: number, rs1: number, asi: number): number => ((3 << 30) | (rd << 25) | (0x15 << 19) | (rs1 << 14) | (asi << 5)) | 0;
	const code = [sethi(G1, 0x40000000), f3(2, G2, OR, 0, 4), stba(G2, G1, 2), NOP];
	const rom = new Uint8Array(code.length * 4);
	code.forEach((w, i) => new DataView(rom.buffer).setInt32(i * 4, w));
	const m = new Sun4c({ model: SS1, rom, epoch: 0 });
	for (let i = 0; i < 3; i++) m.cpu.step();
	assert.equal(m.resets, 1);
	m.cpu.step();
	assert.equal(m.cpu.pc, 0);
	assert.equal(m.cpu.reg(G1), 0);
	m.cpu.step();
	assert.equal(m.cpu.reg(G1) >>> 0, 0x40000000);
	assert.equal(m.cpu.pc, 4);
});

/** A host for the ESP alone: time moves when asked, and DMA goes to and from an array. */
function espRig(disk: ScsiDisk) {
	let now = 0;
	const timers: { t: number; fn: () => void }[] = [];
	const memory = new Uint8Array(0x10000);
	let dmaAddr = 0;
	let dmaIn = false;
	let enabled = false;
	let irq = false;
	let pending = false;
	const transfer = (): void => {
		while (pending && enabled) {
			if (dmaIn) memory[dmaAddr++] = esp.dmaRead();
			else esp.dmaWrite(memory[dmaAddr++]!);
		}
	};
	const esp: Esp = new Esp({
		now: () => now,
		at: (t, fn) => timers.push({ t, fn }),
		drq: (s) => {
			pending = s;
			transfer();
		},
		irq: (s) => (irq = s),
	});
	esp.targets[3] = disk;
	const settle = (): void => {
		while (timers.length) {
			timers.sort((a, b) => a.t - b.t);
			const e = timers.shift()!;
			now = Math.max(now, e.t);
			e.fn();
		}
	};
	const dma = (addr: number, toMemory: boolean): void => {
		dmaAddr = addr;
		dmaIn = toMemory;
		enabled = true;
		transfer();
	};
	return { esp, memory, settle, dma, irq: () => irq };
}

test("ESP: a DMA select, inquiry data in, command complete, message accepted, disconnect", () => {
	const disk = new ScsiDisk(new MemoryBlocks(new Uint8Array(512 * 2048)));
	const { esp, memory, settle, dma, irq } = espRig(disk);
	memory.set([0x12, 0, 0, 0, 36, 0], 0x100);
	esp.write(0, 6);
	esp.write(1, 0);
	esp.write(4, 3);
	dma(0x100, false);
	esp.write(3, 0xc1);
	settle();
	assert.ok(irq());
	assert.equal(esp.read(4) & 7, DATA_IN);
	assert.equal(esp.read(6), 4);
	assert.equal(esp.read(5), I_FUNCTION | I_BUS);

	esp.write(0, 36);
	esp.write(1, 0);
	dma(0x200, true);
	esp.write(3, 0x90);
	settle();
	assert.equal(esp.read(4) & 7, STATUS);
	assert.equal(esp.read(5), I_BUS);
	assert.equal(String.fromCharCode(...memory.subarray(0x208, 0x210)), " SEAGATE");

	esp.write(3, 0x11);
	settle();
	assert.equal(esp.read(5), I_FUNCTION);
	assert.equal(esp.read(7), 2);
	assert.equal(esp.read(2), 0);
	assert.equal(esp.read(2), 0);
	esp.write(3, 0x12);
	settle();
	assert.equal(esp.read(5), I_DISCONNECT);
	assert.ok(!irq());
});

test("ESP: selecting an absent target times out with a disconnect", () => {
	const { esp, settle } = espRig(new ScsiDisk(new MemoryBlocks(new Uint8Array(512 * 64))));
	esp.write(5, 0x93);
	esp.write(4, 5);
	esp.write(2, 0);
	esp.write(3, 0x41);
	settle();
	assert.equal(esp.read(5), I_DISCONNECT);
	assert.equal(esp.read(6), 0);
});

test("SCSI disk: read capacity and the geometry MAME gives a 2 GB raw image", () => {
	assert.deepEqual(guessGeometry(4194304), { cylinders: 8192, heads: 16, sectors: 32 });
	const data = new Uint8Array(512 * 4096);
	data[512 * 7] = 0xab;
	const disk = new ScsiDisk(new MemoryBlocks(data));
	const cap = disk.command(Uint8Array.of(0x25, 0, 0, 0, 0, 0, 0, 0, 0, 0), 0).dataIn!;
	assert.equal(((cap[0]! << 24) | (cap[1]! << 16) | (cap[2]! << 8) | cap[3]!) + 1, 4096);
	const r = disk.command(Uint8Array.of(0x08, 0, 0, 7, 1, 0), 0);
	assert.equal(r.status, 0);
	assert.equal(r.dataIn![0], 0xab);
	const bad = disk.command(Uint8Array.of(0xff, 0, 0, 0, 0, 0), 0);
	assert.equal(bad.status, 2);
	const sense = disk.command(Uint8Array.of(0x03, 0, 0, 0, 18, 0), 0).dataIn!;
	assert.equal(sense[2], 0x05);
	assert.equal(sense[12], 0x20);
});

test("LANCE: initialization, a transmitted frame, and loopback into the receive ring", () => {
	const mem = new Uint16Array(0x8000);
	const lance = new Am7990({ read16: (a) => mem[(a >>> 1) & 0x7fff]!, write16: (a, d) => (mem[(a >>> 1) & 0x7fff] = d) });
	const ib = 0x100;
	const rx = 0x200;
	const tx = 0x300;
	const put = (a: number, ...w: number[]): void => w.forEach((v, i) => (mem[(a >>> 1) + i] = v));
	put(ib, 0, 0x2008, 0x0a00, 0x0201, 0, 0, 0, 0, rx, 0x0000, tx, 0x0000);
	put(rx, 0x1000, 0x8000, -1536 & 0xffff, 0);
	put(tx, 0x2000, 0x8300, -64 & 0xffff, 0);
	for (let i = 0; i < 32; i++) mem[(0x2000 >>> 1) + i] = 0x0800 + i;
	const sent: Uint8Array[] = [];
	lance.onTransmit = (f) => sent.push(f);
	lance.write(1, 1);
	lance.write(0, ib);
	lance.write(1, 2);
	lance.write(0, 0);
	lance.write(1, 0);
	lance.write(0, 0x41); // INIT, INEA
	assert.ok(lance.read(0) & 0x0100, "IDON");
	assert.ok(lance.irq);
	assert.deepEqual([...lance.mac], [0x08, 0x20, 0x00, 0x0a, 0x01, 0x02]);
	lance.write(0, 0x0142); // clear IDON, STRT, INEA
	assert.equal(sent.length, 1);
	assert.equal(sent[0]!.length, 64);
	assert.equal(mem[(tx >>> 1) + 1]! & 0x8000, 0, "the transmit descriptor is the host's again");
	assert.ok(lance.read(0) & 0x0200, "TINT");
	assert.ok(lance.receive(sent[0]!.slice(0, 60)) === false, "not for this address");
	const frame = new Uint8Array(60);
	frame.set([0x08, 0x20, 0x00, 0x0a, 0x01, 0x02]);
	assert.ok(lance.receive(frame));
	assert.equal(mem[(rx >>> 1) + 1]! & 0x8300, 0x0300, "STP and ENP, owned by the host");
	assert.equal(mem[(rx >>> 1) + 3], 64);
});

test("keyboard: the self-test response, the layout, make and break codes", () => {
	const kbd = new SunKeyboard();
	kbd.receive(0x01);
	assert.deepEqual(kbd.queue.splice(0), [0xff, 0x04, 0x7f]);
	kbd.receive(0x0f);
	assert.deepEqual(kbd.queue.splice(0), [0xfe, 0x21]);
	kbd.receive(0x0e);
	kbd.receive(0x09);
	assert.equal(kbd.leds, 0x09);
	kbd.keyDown(SHIFT);
	kbd.keyDown(0x4d);
	kbd.keyUp(0x4d);
	kbd.keyUp(SHIFT);
	assert.deepEqual(kbd.queue.splice(0), [0x63, 0x4d, 0xcd, 0xe3, 0x7f]);
	assert.deepEqual(keyForChar("A"), { code: 0x4d, shift: true, control: false });
	assert.deepEqual(keyForChar("\x03"), { code: 0x66, shift: false, control: true });
	assert.equal(TYPE5_CODES.Backspace, 0x42);
	assert.equal(TYPE5_CODES.Delete, 0x42);
	assert.deepEqual(keyForChar("\b"), { code: 0x2b, shift: false, control: false });
	assert.deepEqual(keyForChar("\x7f"), { code: 0x42, shift: false, control: false });
});

test("mouse: five-byte packets, buttons active low, y up, the motion in the first pair", () => {
	const mouse = new SunMouse();
	mouse.move(200, 10);
	assert.deepEqual(mouse.queue.splice(0), [0x87, 127, -10 & 0xff, 0, 0]);
	assert.ok(mouse.moving, "73 pixels still to send");
	mouse.drained();
	assert.deepEqual(mouse.queue.splice(0), [0x87, 73, 0, 0, 0]);
	mouse.button(0, true);
	assert.deepEqual(mouse.queue.splice(0), [0x83, 0, 0, 0, 0]);
	mouse.drained();
	assert.equal(mouse.queue.length, 0);
	assert.ok(!mouse.moving);
});

test("bwtwo: PROM, video memory, and the retrace interrupt on SBus slot 1", () => {
	const prom = new Uint8Array(0x8000);
	prom.set([0xfd, 0x00, 0x12, 0x34]);
	const fb = new Bwtwo(prom);
	// The PROM is "ba ." with a nop in its delay slot.
	const m = new Sun4c({ rom: Uint8Array.of(0x10, 0x80, 0, 0, 0x01, 0, 0, 0), sbus: [fb] });
	assert.equal(m.type1Read(0x0a000000, -1) >>> 0, 0xfd001234);
	m.type1Write(0x0a800000 + 144, 0x80000000 | 0, -1);
	assert.equal(fb.vram[36]! >>> 0, 0x80000000);
	assert.equal(fb.dirty[1], 1);
	assert.equal(m.type1Read(0x0c000000, -1), 0);
	assert.ok(m.cpu.mae, "an empty slot times out");
	m.cpu.mae = false;
	m.type1Write(0x0a400010, 0x80000000 | 0, 0xff000000 | 0);
	m.run(SS1.clock / 60);
	assert.ok(fb.irq);
	assert.equal(m.cpu.irl, 7);
	m.type1Write(0x0a400010, 0x00800000, 0x00ff0000);
	assert.ok(!fb.irq);
});

test("cgthree: the Bt458 colour map through word writes, and a byte a pixel", () => {
	const cg = new Cgthree(new Uint8Array(0x800));
	cg.write(0x400000, 1, -1);
	// Four colour bytes a word, most significant first: red, green, blue of 1, then red of 2.
	cg.write(0x400004, 0x11223344, -1);
	cg.write(0x400004, 0x55660000, 0xffff0000 | 0);
	assert.deepEqual([...cg.dac.colors.subarray(3, 9)], [0x11, 0x22, 0x33, 0x44, 0x55, 0x66]);
	assert.equal(cg.dac.abgr[1], 0xff332211);
	assert.equal(cg.dac.address, 3);
	cg.write(0x800000 + 1152 * 2, 0x01020304, 0x00ff0000);
	assert.equal(cg.vram[1152 * 2 + 1], 0x02);
	assert.equal(cg.dirty[2], 1);
	assert.equal(cg.read(0xbff800 + 1152 * 2, -1), 0x00020000);
	assert.equal(cg.framePage(0x800000)?.index, 0);
	assert.equal(cg.framePage(0x400000), null);
});

/** A clock the audio chip can schedule on, without a CPU. */
class AudioHost implements Am79c30Host {
	t = 0;
	readonly clock = SS1.clock;
	irqs = 0;
	private events: { t: number; fn: () => void }[] = [];
	now(): number {
		return this.t;
	}
	at(t: number, fn: () => void): void {
		this.events.push({ t, fn });
	}
	irq(): void {
		this.irqs++;
	}
	/** Runs to t, firing what came due. */
	until(t: number): void {
		this.t = t;
		for (;;) {
			let k = -1;
			for (let i = 0; i < this.events.length; i++) if (this.events[i]!.t <= this.t && (k < 0 || this.events[i]!.t < this.events[k]!.t)) k = i;
			if (k < 0) return;
			this.events.splice(k, 1)[0]!.fn();
		}
	}
}

test("a cached double load and store, and a cache flush that leaves RAM alone", () => {
	const words = (code: number[]) => {
		const rom = new Uint8Array(code.length * 4);
		code.forEach((w, i) => new DataView(rom.buffer).setInt32(i * 4, w));
		return rom;
	};
	const LDD = 0x03, STD = 0x07;
	const va = 0x0fe00000;
	const sta = (rd: number, rs1: number, asi: number, rs2: number) => ((3 << 30) | (rd << 25) | (0x14 << 19) | (rs1 << 14) | (asi << 5) | rs2) | 0;
	const lda = (rd: number, rs1: number, asi: number, rs2: number) => ((3 << 30) | (rd << 25) | (0x10 << 19) | (rs1 << 14) | (asi << 5) | rs2) | 0;
	const code = [
		sethi(G1, va),
		f3(2, G2, OR, 0, 0x11),
		f3(2, G3, OR, 0, 0x22),
		f3(3, G2, STD, G1, 0),
		f3(3, G2, STD, G1, 8),
		f3(3, O0, LDD, G1, 8),
		sta(G2, G1, 0x0d, 0),
		lda(4, G1, 0x0d, 0),
		f3(3, 5, LD, G1, 0),
		bicc(8, false, 0),
		NOP,
	];
	const m = new Sun4c({ model: SS1, rom: words(code), ramMB: 16 });
	m.segmap[(va >>> 18) & 0xfff] = 5;
	m.pte[5 << 6] = PTE_VALID | PTE_WRITE | 3;
	m.run(80);
	assert.equal(m.cpu.reg(O0), 0x11);
	assert.equal(m.cpu.reg(O0 + 1), 0x22);
	assert.equal(m.cpu.reg(4), 0, "a flush load reads zero");
	assert.equal(m.cpu.reg(5), 0x11, "the flush store did not write RAM");
	assert.equal(m.ram[(3 << 10) + 2], 0x11);
	assert.equal(m.cpu.lastTrap, -1);
});

test("AMD 79C30: an armed chip interrupts at 8 kHz and the Bb byte is a sample", () => {
	const host = new AudioHost();
	const chip = new Am79c30(host);
	// ba . so the CPU spins instead of taking the unimplemented-instruction trap.
	const m = new Sun4c({ model: SS1, rom: new Uint8Array([0x10, 0x80, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00]), ramMB: 1 });
	// CR then DR, byte lanes of the word at 0xf7201000. INIT active, interrupts on; MCR4 Bb interrupt.
	m.type1Write(0x07201000, 0x21 << 24, 0xff000000);
	m.type1Write(0x07201000, 0x01 << 16, 0x00ff0000);
	m.type1Write(0x07201000, 0x44 << 24, 0xff000000);
	m.type1Write(0x07201000, 0x08 << 16, 0x00ff0000);
	assert.equal(m.cpu.irl, 0);
	m.run(SS1.clock / 8000);
	assert.equal(m.cpu.irl, 13);
	// Reading the interrupt register clears it. The byte lane is the top of the word.
	assert.equal(m.type1Read(0x07201000, 0xff000000) >>> 24, 0x10);
	assert.equal(m.cpu.irl, 0);
	// μ-law 0xff is silence. 0x00 is a large negative sample.
	m.type1Write(0x07201004, 0xff << 16, 0x00ff0000);
	m.type1Write(0x07201004, 0x00 << 16, 0x00ff0000);
	const heard = new Float32Array(4);
	assert.equal(m.audio.take(heard), 2);
	assert.equal(heard[0], 0);
	assert.ok(heard[1]! < -0.5);

	chip.write(0, 0x21);
	chip.write(1, 0x01);
	chip.write(0, 0x44);
	chip.write(1, 0x08);
	host.until(host.clock / 8000);
	assert.equal(chip.irq, true);
	assert.equal(chip.read(0), 0x10);
	assert.equal(chip.irq, false);
	host.until((host.clock / 8000) * 3);
	assert.equal(chip.irq, true);
});

test("the panels read ps and vmstat out of a SunOS kernel's memory by its symbols", () => {
	// An OMAGIC a.out with no text or data and four symbols, then a kernel memory of words.
	const names = ["_allproc", "_time", "_avenrun", "_selwait"];
	const values = [0xf8180000, 0xf8180010, 0xf8180020, 0xf8180100];
	const strs: number[] = [0, 0, 0, 0];
	const syms: number[] = [];
	const word = (a: number[], v: number) => a.push(v >>> 24, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
	names.forEach((n, i) => {
		word(syms, strs.length);
		syms.push(0x09, 0, 0, 0); // N_BSS | N_EXT
		word(syms, values[i]!);
		strs.push(...[...n].map((c) => c.charCodeAt(0)), 0);
	});
	strs.splice(0, 4);
	const size: number[] = [];
	word(size, strs.length + 4);
	const head: number[] = [];
	for (const v of [0x01030107, 0, 0, 0, syms.length, 0xf8004000, 0, 0]) word(head, v);
	const s = aoutSymbols(new Uint8Array([...head, ...syms, ...size, ...strs]))!;
	assert.equal(s.get("_selwait")!.value, 0xf8180100);
	assert.deepEqual(s.at(0xf8180104), { symbol: s.get("_selwait"), offset: 4 });

	const mem = new Map<number, number>();
	const get = (va: number) => mem.get((va & ~3) >>> 0) ?? 0;
	const put = (va: number, v: number) => mem.set(va >>> 0, v >>> 0);
	const putHalf = (va: number, v: number) => put(va & ~3, va & 2 ? (get(va) & 0xffff0000) | v : (get(va) & 0xffff) | (v << 16));
	const putBytes = (va: number, bytes: number[]) =>
		bytes.forEach((b, i) => {
			const sh = 24 - ((va + i) & 3) * 8;
			put((va + i) & ~3, (get(va + i) & ~(0xff << sh)) | (b << sh));
		});
	const A = 0xff000000, B = 0xff000100, UA = 0xff100000;
	put(0xf8180000, A);
	put(A + 8, B); // p_nxt
	put(A + 28, UA); // p_uarea
	putBytes(A + 33, [26, 0, 3]); // p_pri, p_cpu, p_stat SRUN
	putBytes(A + 37, [20]); // p_nice
	put(A + 56, 0x1); // SLOAD
	putHalf(A + 60, 100);
	putHalf(A + 68, 131);
	putHalf(A + 70, 130);
	put(A + 84, 10);
	put(A + 96, 5);
	put(A + 112, 128);
	put(UA + 868, A); // u_procp
	putBytes(UA + 876, [...[..."xnews"].map((c) => c.charCodeAt(0)), 0]);
	put(B + 28, UA + 0x2000); // swapped out: its u area is not in memory
	putBytes(B + 35, [1]);
	put(B + 56, 0);
	putHalf(B + 68, 1);
	put(B + 108, 0xf8180100); // p_wchan
	put(0xf8180010, 1000);
	put(0xf8180020, 384);
	const m = { peek: (va: number) => mem.get(va >>> 0) ?? null };
	const ps = sunosProcs(m, s)!;
	assert.equal(ps.length, 2);
	assert.deepEqual(
		ps.map((p) => [p.pid, p.ppid, p.uid, p.state, p.comm, p.size, p.rss, p.cpu, p.loaded, p.wchanName]),
		[
			[131, 130, 100, "running", "xnews", 10, 5, 0.5, true, ""],
			[1, 0, 0, "sleeping", "", 0, 0, 0, false, "_selwait"],
		],
	);
	const st = sunosStats(m, s)!;
	assert.equal(st.time, 1000);
	assert.equal(st.load[0], 1.5);
});
