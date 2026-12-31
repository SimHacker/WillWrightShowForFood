import type { Bus, M6502, M6502State } from "../../m6502/m6502.js";
import { Ciram, Nrom, parseINes, type INes, type Mapper } from "./cart.js";
import { Mmc5 } from "./mmc5.js";
import { Ppu, type PpuState } from "./ppu.js";

/**
 * The Nintendo Entertainment System's board, NTSC, for the Korz 6502 in its `nes` flavor (the
 * 2A03's 6502, decimal mode ignored). Written from the NESdev Wiki. Every bus access is one CPU
 * cycle and three PPU dots.
 *
 *   $0000–$07FF  2K of RAM, mirrored to $1FFF
 *   $2000–$2007  the PPU, mirrored to $3FFF
 *   $4000–$4017  the APU and I/O: $4014 OAM DMA, $4016 and $4017 the controllers
 *   $4020–$FFFF  the cartridge, through its mapper
 *
 * The 2A03's sound (the APU) keeps its registers and its frame-counter interrupt here; its
 * channels come later. OAM DMA stops the CPU for 513 cycles, which the board runs as it copies.
 */

export type NesSnapshot = {
	machine: "nes";
	version: 1;
	cart: string;
	cycles: number;
	cpu: M6502State;
	ram: Uint8Array;
	ciram: Uint8Array;
	ppu: PpuState;
	mapper: Record<string, unknown>;
	apu: Uint8Array;
	pads: number[];
	shift: number[];
	strobe: boolean;
	frameIrq: boolean;
	frameCycles: number;
};

/** The controller's buttons, in the order the console shifts them out. */
export const BUTTONS = ["A", "B", "Select", "Start", "Up", "Down", "Left", "Right"] as const;
export type Button = (typeof BUTTONS)[number];

export class Nes implements Bus {
	readonly ram = new Uint8Array(0x800);
	readonly cart: INes;
	readonly ciram: Ciram;
	readonly mapper: Mapper;
	readonly ppu: Ppu;
	readonly apu = new Uint8Array(0x18);
	cycles = 0;
	/** Each controller's buttons held, bit 0 A to bit 7 Right. */
	readonly pads = [0, 0];
	private readonly shift = [0, 0];
	private strobe = false;
	/** The APU's frame counter: its interrupt, unless $4017 bit 6 inhibits it. */
	private frameIrq = false;
	private frameCycles = 0;
	private cpu: M6502 | null = null;
	/**
	 * The compiler's promise (Bus.compiled, Bus.epoch): each address an opcode was compiled from is
	 * marked, and the count moves on a write to a marked address or to the mapper's registers, which
	 * bank the ROM. Until it moves, a compiled block need not look at its opcodes again.
	 */
	readonly compiled = new Uint8Array(0x10000);
	epoch = 0;
	/** The PPU and the APU's registers and the mapper's: no code runs there. */
	readonly unpromised = [0x2000, 0x6000] as const;

	constructor(file: Uint8Array) {
		this.cart = parseINes(file);
		this.ciram = new Ciram(this.cart.mirroring);
		this.mapper = mapperFor(this.cart, this.ciram);
		this.ppu = new Ppu(this.mapper);
	}

	attach(cpu: M6502): void {
		this.cpu = cpu;
	}

	private tick(): void {
		this.cycles++;
		this.ppu.tick3();
		// The APU's 4-step sequence raises its interrupt every 29,830 cycles, unless inhibited.
		if (++this.frameCycles >= 29830) {
			this.frameCycles = 0;
			if (!(this.apu[0x17]! & 0xc0)) this.frameIrq = true;
		}
		const cpu = this.cpu;
		if (cpu) {
			cpu.nmi = this.ppu.nmi;
			cpu.irq = this.mapper.irq || this.frameIrq;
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
		if (addr < 0x2000) return this.ram[addr & 0x7ff]!;
		if (addr < 0x4000) return effects ? this.ppu.read(addr) : this.ppu.peek(addr);
		if (addr < 0x4020) {
			if (addr === 0x4015) {
				const v = this.frameIrq ? 0x40 : 0;
				if (effects) this.frameIrq = false;
				return v;
			}
			if (addr === 0x4016 || addr === 0x4017) {
				const i = addr - 0x4016;
				const bit = this.strobe ? this.pads[i]! & 1 : this.shift[i]! & 1;
				if (effects && !this.strobe) this.shift[i] = (this.shift[i]! >> 1) | 0x80;
				return 0x40 | bit;
			}
			return 0;
		}
		return this.mapper.cpuRead(addr);
	}

	write(addr: number, value: number): void {
		this.tick();
		const v = value & 0xff;
		if (this.compiled[addr]) this.epoch++;
		if (addr < 0x2000) {
			this.ram[addr & 0x7ff] = v;
			return;
		}
		if (addr < 0x4000) {
			this.ppu.write(addr, v);
			return;
		}
		if (addr < 0x4020) {
			if (addr === 0x4014) {
				const page = new Uint8Array(256);
				for (let i = 0; i < 256; i++) page[i] = this.peek((v << 8) | i);
				this.ppu.dma(page);
				// The CPU is stopped while the DMA runs: 513 cycles, 514 on an odd one.
				for (let i = 0; i < 513 + (this.cycles & 1); i++) this.tick();
				return;
			}
			if (addr === 0x4016) {
				this.strobe = (v & 1) !== 0;
				if (this.strobe) (this.shift[0] = this.pads[0]!), (this.shift[1] = this.pads[1]!);
				else (this.shift[0] = this.pads[0]!), (this.shift[1] = this.pads[1]!);
				return;
			}
			this.apu[addr - 0x4000] = v;
			if (addr === 0x4017 && v & 0x40) this.frameIrq = false;
			return;
		}
		// A mapper write moves the epoch only when it changed the banks the CPU sees.
		const changes = this.mapper.bankChanges;
		this.mapper.cpuWrite(addr, v);
		if (changes !== this.mapper.bankChanges) this.epoch++;
	}

	/**
	 * The whole machine between instructions, for a snapshot: the CPU, RAM, the PPU, the
	 * console's nametable RAM, the mapper and its RAM, the APU's registers and the controllers.
	 * The ROMs are the cartridge's and are not in it; `cart` says which.
	 */
	snapshot(cpu: M6502, cart: string): NesSnapshot {
		return {
			machine: "nes", version: 1, cart, cycles: this.cycles, cpu: cpu.state(), ram: this.ram.slice(), ciram: this.ciram.ram.slice(),
			ppu: this.ppu.state(), mapper: this.mapper.state(), apu: this.apu.slice(), pads: [...this.pads], shift: [...this.shift],
			strobe: this.strobe, frameIrq: this.frameIrq, frameCycles: this.frameCycles,
		};
	}

	restore(cpu: M6502, s: NesSnapshot): void {
		cpu.restore(s.cpu);
		this.cycles = s.cycles;
		// Only what changed is copied, and the compiled code is spared unless a byte it came from
		// changed or the banks did: a tangent machine brought up to date keeps its code warm.
		let touched = false;
		const ram = this.ram;
		const c = this.compiled;
		for (let i = 0; i < 0x800; i++) {
			const v = s.ram[i]!;
			if (ram[i] === v) continue;
			ram[i] = v;
			if (c[i] || c[i | 0x800] || c[i | 0x1000] || c[i | 0x1800]) touched = true;
		}
		this.ciram.ram.set(s.ciram);
		this.ppu.restore(s.ppu);
		const banks = this.mapper.bankKey?.();
		const prgRam = (this.mapper as { prgRam?: Uint8Array }).prgRam;
		const ramBefore = prgRam && !touched ? prgRam.slice(0, 0x10000) : null;
		this.mapper.restore(s.mapper);
		if (banks === undefined || banks !== this.mapper.bankKey?.()) touched = true;
		else if (ramBefore && prgRam) {
			// Code run from the cartridge's RAM, at $6000: a change there counts if any of it was compiled.
			let codeInRam = false;
			for (let a = 0x6000; a < 0x8000 && !codeInRam; a++) if (c[a]) codeInRam = true;
			if (codeInRam) for (let i = 0; i < prgRam.length && !touched; i++) if (prgRam[i] !== ramBefore[i]) touched = true;
		}
		if (touched) this.epoch++;
		this.apu.set(s.apu);
		s.pads.forEach((v, i) => (this.pads[i] = v));
		s.shift.forEach((v, i) => (this.shift[i] = v));
		this.strobe = s.strobe;
		this.frameIrq = s.frameIrq;
		this.frameCycles = s.frameCycles;
	}

	press(button: Button, pad = 0): void {
		this.pads[pad]! |= 1 << BUTTONS.indexOf(button);
	}

	release(button: Button, pad = 0): void {
		this.pads[pad]! &= ~(1 << BUTTONS.indexOf(button));
	}
}

function mapperFor(cart: INes, ciram: Ciram): Mapper {
	switch (cart.mapper) {
		case 0: return new Nrom(cart, ciram);
		case 5: return new Mmc5(cart, ciram);
		default: throw new Error(`mapper ${cart.mapper} is not on this board yet`);
	}
}
