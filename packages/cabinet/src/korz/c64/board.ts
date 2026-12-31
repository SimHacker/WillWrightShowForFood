import type { Bus, M6502 } from "../../m6502/m6502.js";
import type { D64 } from "../../c64/d64.js";
import { Cia } from "./cia.js";
import { TRAPS, VirtualDrive } from "./drive.js";
import { Keyboard } from "./keyboard.js";
import { CYCLES_PER_FRAME, Vic } from "./vic.js";

/**
 * The Commodore 64's board, for the Korz 6502 (KORZ-C64.md, stages 1 and 2): 64K of RAM, the
 * BASIC, KERNAL and character ROMs, the 6510's port at $00 and $01, the PLA that banks them, color
 * RAM, two CIAs, the VIC-II, and the SID's registers (its sound comes in stage 5). Every bus
 * access is one cycle, and each brings the CIAs and the VIC-II along by that cycle.
 *
 * The 6510 is the 6502 with that port: the chip is the same `M6502`, and the port is here. Its
 * low three lines, LORAM, HIRAM and CHAREN, choose what the CPU sees at $A000, $D000 and $E000.
 * The inputs it does not drive float high. A write to $00 or $01 also writes the RAM under it,
 * as the address goes out on the bus.
 *
 * The VIC-II steals cycles through RDY, which the Korz 6502 already has (`ready`); stage 3 drops
 * it on bad lines and sprite fetches. Until then the CPU runs every cycle.
 *
 * The drive is device 8 as the KERNAL sees it, without a 1541 (drive.ts): traps on the KERNAL's
 * serial routines read and write a .d64 at once, as the KERNAL would have after a minute on the
 * serial bus (KORZ-C64.md, "Where the load time goes"). The traps are reached by JSR or JMP, which
 * end a compiled block, so the run loop sees each one between steps. A program that goes through
 * the KERNAL loads instantly; one with its own fast loader waits for the real 1541 in stage 6.
 */

export type C64Roms = { basic: Uint8Array; kernal: Uint8Array; chargen: Uint8Array };

/** What the CPU sees in each 4K page, by the PLA's three lines. */
const RAM = 0;
const BASIC = 1;
const KERNAL = 2;
const CHAR = 3;
const IO = 4;

export class C64 implements Bus {
	readonly ram = new Uint8Array(0x10000);
	readonly color = new Uint8Array(0x400);
	readonly basic: Uint8Array;
	readonly kernal: Uint8Array;
	readonly chargen: Uint8Array;
	readonly cia1 = new Cia();
	readonly cia2 = new Cia();
	readonly vic: Vic;
	readonly sid = new Uint8Array(0x20);
	readonly keys = new Keyboard();
	/** Joysticks, active low as the ports read them: bit 0 up, 1 down, 2 left, 3 right, 4 fire. */
	joy1 = 0xff;
	joy2 = 0xff;
	/** The RESTORE key, wired to NMI. */
	restore = false;
	cycles = 0;
	/** The 6510's port: its direction register and its output. */
	ddr = 0;
	port = 0;
	/** What the CPU sees in each 4K page now. */
	private readonly map = new Uint8Array(16);
	/** Device 8 on the serial bus, as the KERNAL sees it (drive.ts). */
	readonly drive: VirtualDrive = new VirtualDrive(this);
	private cpu: M6502 | null = null;

	// The compiler's promise (Bus.compiled, Bus.epoch): an address compiled from is marked, and
	// the count moves on a write there or a bank switch.
	readonly compiled = new Uint8Array(0x10000);
	epoch = 0;

	constructor(roms: C64Roms) {
		this.basic = roms.basic;
		this.kernal = roms.kernal;
		this.chargen = roms.chargen;
		this.vic = new Vic((a) => this.vicRead(a), this.color);
		this.vic.onFrame = () => {
			this.cia1.todPulse();
			this.cia2.todPulse();
			this.keys.frame();
		};
		this.cia1.portIn = (p) => (p === 0 ? this.keys.columns(this.cia1.prb | ~this.cia1.ddrb) & this.joy2 : this.keys.rows(this.cia1.pra | ~this.cia1.ddra) & this.joy1);
		// CIA 2's port A: the VIC-II bank in bits 0 and 1, the serial bus's CLK and DATA in 6 and 7.
		// With no drive on the bus, its lines float high.
		this.cia2.portIn = () => 0xff;
		this.bank();
		this.powerOn();
	}

	/** The CPU this board interrupts. */
	attach(cpu: M6502): void {
		this.cpu = cpu;
	}

	/** RAM as a C64 comes up: the 0, 255 pattern of its DRAM in 64-byte runs, and the port's lines floating. */
	powerOn(): void {
		for (let a = 0; a < 0x10000; a++) this.ram[a] = a & 0x40 ? 0xff : 0;
		this.ddr = this.port = 0;
		this.cia1.reset();
		this.cia2.reset();
		this.vic.reset();
		this.bank();
	}

	/** The 6510's port as its pins are: driven bits as written, the rest pulled up. */
	get lines(): number {
		return (this.port & this.ddr) | (~this.ddr & 0x17);
	}

	private bank(): void {
		const l = this.lines & 7;
		const loram = l & 1;
		const hiram = l & 2;
		const charen = l & 4;
		this.map.fill(RAM);
		if (loram && hiram) this.map[0xa] = this.map[0xb] = BASIC;
		if (hiram) this.map[0xe] = this.map[0xf] = KERNAL;
		if (loram || hiram) this.map[0xd] = charen ? IO : CHAR;
		this.epoch++;
	}

	/** The VIC-II's view: 16K of the 64K, the bank CIA 2 picks, with the character ROM at $1000 in banks 0 and 2. */
	private vicRead(addr: number): number {
		const bank = 3 - ((this.cia2.pra | ~this.cia2.ddra) & 3);
		const a = addr & 0x3fff;
		if (!(bank & 1) && (a & 0x3000) === 0x1000) return this.chargen[a & 0xfff]!;
		return this.ram[(bank << 14) | a]!;
	}

	/** One cycle of everything but the CPU. */
	private tick(): void {
		this.cycles++;
		this.cia1.tick();
		this.cia2.tick();
		this.vic.tick();
		const cpu = this.cpu;
		if (cpu) {
			cpu.irq = this.cia1.irq || this.vic.irq;
			cpu.nmi = this.cia2.irq || this.restore;
		}
	}

	read(addr: number): number {
		this.tick();
		return this.look(addr, true);
	}

	peek(addr: number): number {
		return this.look(addr, false);
	}

	private look(addr: number, effects: boolean): number {
		if (addr < 2) return addr === 0 ? this.ddr : this.lines | (this.port & ~this.ddr & 0xc0);
		const page = addr >> 12;
		switch (this.map[page]) {
			case BASIC: return this.basic[addr & 0x1fff]!;
			case KERNAL: return this.kernal[addr & 0x1fff]!;
			case CHAR: return this.chargen[addr & 0xfff]!;
			case IO: return this.io(addr, effects);
			default: return this.ram[addr]!;
		}
	}

	private io(addr: number, effects: boolean): number {
		if (addr < 0xd400) return effects ? this.vic.read(addr) : this.vic.peek(addr);
		if (addr < 0xd800) return this.sidRead(addr);
		if (addr < 0xdc00) return (this.color[addr & 0x3ff]! & 15) | 0xf0;
		if (addr < 0xdd00) return effects ? this.cia1.read(addr) : this.cia1.peek(addr);
		if (addr < 0xde00) return effects ? this.cia2.read(addr) : this.cia2.peek(addr);
		return 0xff;
	}

	private sidRead(addr: number): number {
		const r = addr & 0x1f;
		// The paddles and the third voice's oscillator and envelope are the readable ones.
		if (r === 0x19 || r === 0x1a) return 0xff;
		if (r === 0x1b) return (this.cycles * 7) & 0xff;
		return 0;
	}

	write(addr: number, value: number): void {
		this.tick();
		const v = value & 0xff;
		if (this.compiled[addr]) this.epoch++;
		if (addr < 2) {
			if (addr === 0) this.ddr = v;
			else this.port = v;
			this.ram[addr] = v;
			this.bank();
			return;
		}
		if (this.map[addr >> 12] === IO) {
			if (addr < 0xd400) this.vic.write(addr, v);
			else if (addr < 0xd800) this.sid[addr & 0x1f] = v;
			else if (addr < 0xdc00) this.color[addr & 0x3ff] = v & 15;
			else if (addr < 0xdd00) this.cia1.write(addr, v);
			else if (addr < 0xde00) this.cia2.write(addr, v);
			return;
		}
		// Under the ROMs, a write goes to the RAM below.
		this.ram[addr] = v;
	}

	/** The disk in drive 8. */
	get disk(): D64 | null {
		return this.drive.disk;
	}
	set disk(d: D64 | null) {
		this.drive.disk = d;
	}

	/** The files drive 8 has handed over, last first. */
	get loaded() {
		return this.drive.loaded;
	}

	/** Type text as a person would. */
	type(text: string): void {
		this.keys.type(text);
	}

	/** The 40 × 25 text screen. */
	text(): string[] {
		return this.vic.text();
	}

	/** Frames run so far. */
	get frames(): number {
		return Math.floor(this.cycles / CYCLES_PER_FRAME);
	}

	/**
	 * At an address the virtual drive traps, with the KERNAL in: the drive does the KERNAL's work
	 * and returns. The run loop asks before each step; false means run the instruction.
	 */
	trap(cpu: M6502): boolean {
		return this.map[0xf] === KERNAL && TRAPS.has(cpu.pc) && this.drive.trap(cpu);
	}
}
