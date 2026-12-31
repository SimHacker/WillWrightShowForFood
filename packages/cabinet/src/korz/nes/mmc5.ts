import { Ciram, type INes, type Mapper } from "./cart.js";

/**
 * Nintendo's MMC5 (mapper 5), the most capable NES mapper, on the cartridge of the unreleased NES
 * SimCity among others. Written from the NESdev Wiki's MMC5 page:
 *
 *   $5100  PRG mode: one 32K bank, two 16K, 16K + two 8K, or four 8K
 *   $5101  CHR mode: 8K, 4K, 2K or 1K banks
 *   $5102  $5103  PRG RAM write protect (both must be set to write)
 *   $5104  ExRAM: extra nametable, extended attributes, plain RAM, or read-only RAM
 *   $5105  nametable mapping, two bits a quadrant: CIRAM page 0 or 1, ExRAM, or the fill
 *   $5106  $5107  the fill tile and its attribute
 *   $5113–$5117  PRG banks: RAM at $6000, then $8000–$FFFF (bit 7 chooses ROM in $5114–$5116)
 *   $5120–$512B  CHR banks: set A for sprites, set B for the background in 8×16 sprite mode
 *   $5130  CHR bank upper bits
 *   $5203  $5204  the scanline IRQ: its line, and its enable and status
 *   $5205  $5206  the 8 × 8 multiplier
 *   $5C00–$5FFF  ExRAM, 1K
 *
 * The scanline counter counts the lines the PPU draws with rendering on, as the real chip counts
 * them by watching the PPU fetch the same nametable byte three times at the start of a line. The
 * vertical split ($5200–$5202) and the MMC5's own sound are not here yet.
 */
export class Mmc5 implements Mapper {
	private prgMode = 3;
	private chrMode = 0;
	private ramProtect1 = 0;
	private ramProtect2 = 0;
	exramMode = 0;
	private ntMap = 0;
	private fillTile = 0;
	private fillAttr = 0;
	private readonly prgBanks = [0, 0, 0, 0, 0xff];
	private readonly chrA = new Uint16Array(8);
	private readonly chrB = new Uint16Array(4);
	/** Which set was written last: outside 8×16 sprites, the last-written set serves both. */
	private lastB = false;
	private chrHigh = 0;
	private irqLine = 0;
	private irqEnabled = false;
	private irqPending = false;
	private inFrame = false;
	private counter = 0;
	private mulA = 0xff;
	private mulB = 0xff;
	private tall = false;
	readonly exram = new Uint8Array(0x400);
	/** 64K of PRG RAM, the most an MMC5 board has; SimCity's battery save is in it. */
	readonly prgRam = new Uint8Array(0x10000);

	constructor(
		private readonly cart: INes,
		private readonly ciram: Ciram,
	) {}

	get irq(): boolean {
		return this.irqPending && this.irqEnabled;
	}

	spriteSize(tall: boolean): void {
		this.tall = tall;
	}

	// ---------- the CPU's side

	/** Where an address lands: a PRG ROM or RAM offset. */
	private prgAt(addr: number): { rom: boolean; at: number } {
		if (addr < 0x8000) return { rom: false, at: ((this.prgBanks[0]! & 7) << 13) | (addr & 0x1fff) };
		const slot = (addr - 0x8000) >> 13;
		let reg: number;
		let size: number;
		switch (this.prgMode) {
			case 0: (reg = 4), (size = 32); break;
			case 1: (reg = slot < 2 ? 2 : 4), (size = 16); break;
			case 2: (reg = slot < 2 ? 2 : slot + 1), (size = slot < 2 ? 16 : 8); break;
			default: (reg = slot + 1), (size = 8);
		}
		const v = this.prgBanks[reg]!;
		const rom = reg === 4 || (v & 0x80) !== 0;
		const bank8 = v & 0x7f;
		const base = size === 32 ? (bank8 & ~3) << 13 : size === 16 ? (bank8 & ~1) << 13 : bank8 << 13;
		const within = addr & ((size << 10) - 1);
		return { rom, at: base + within };
	}

	/** Which 8K bank is at an address: ROM banks as they are, RAM banks with 0x80 added; 0 below $6000. */
	bankAt(addr: number): number {
		if (addr < 0x6000) return 0;
		const { rom, at } = this.prgAt(addr);
		return rom ? (at % this.cart.prg.length) >> 13 : 0x80 | ((at & 0xffff) >> 13);
	}

	cpuRead(addr: number): number {
		if (addr >= 0x6000) {
			const { rom, at } = this.prgAt(addr);
			return rom ? this.cart.prg[at % this.cart.prg.length]! : this.prgRam[at & 0xffff]!;
		}
		if (addr >= 0x5c00) return this.exramMode >= 2 ? this.exram[addr - 0x5c00]! : 0;
		switch (addr) {
			case 0x5204: {
				const v = (this.irqPending ? 0x80 : 0) | (this.inFrame ? 0x40 : 0);
				this.irqPending = false;
				return v;
			}
			case 0x5205: return (this.mulA * this.mulB) & 0xff;
			case 0x5206: return (this.mulA * this.mulB) >> 8;
		}
		return 0;
	}

	cpuWrite(addr: number, value: number): void {
		const v = value & 0xff;
		if (addr >= 0x6000) {
			const { rom, at } = this.prgAt(addr);
			if (!rom && this.ramProtect1 === 2 && this.ramProtect2 === 1) this.prgRam[at & 0xffff] = v;
			return;
		}
		if (addr >= 0x5c00) {
			if (this.exramMode !== 3) this.exram[addr - 0x5c00] = v;
			return;
		}
		switch (addr) {
			case 0x5100:
				if ((v & 3) !== this.prgMode) this.bankChanges++;
				this.prgMode = v & 3;
				return;
			case 0x5101: this.chrMode = v & 3; return;
			case 0x5102: this.ramProtect1 = v & 3; return;
			case 0x5103: this.ramProtect2 = v & 3; return;
			case 0x5104: this.exramMode = v & 3; return;
			case 0x5105: this.ntMap = v; return;
			case 0x5106: this.fillTile = v; return;
			case 0x5107: this.fillAttr = v & 3; return;
			case 0x5130: this.chrHigh = v & 3; return;
			case 0x5203: this.irqLine = v; return;
			case 0x5204: this.irqEnabled = (v & 0x80) !== 0; return;
			case 0x5205: this.mulA = v; return;
			case 0x5206: this.mulB = v; return;
		}
		if (addr >= 0x5113 && addr <= 0x5117) {
			if (this.prgBanks[addr - 0x5113] !== v) this.bankChanges++;
			this.prgBanks[addr - 0x5113] = v;
		}
		else if (addr >= 0x5120 && addr <= 0x5127) (this.chrA[addr - 0x5120] = v | (this.chrHigh << 8)), (this.lastB = false);
		else if (addr >= 0x5128 && addr <= 0x512b) (this.chrB[addr - 0x5128] = v | (this.chrHigh << 8)), (this.lastB = true);
	}

	// ---------- the PPU's side

	/** A pattern-table address in the CHR ROM, by the mode and the set in use. */
	private chrAt(addr: number, set: "A" | "B"): number {
		const a = addr & 0x1fff;
		if (set === "A") {
			switch (this.chrMode) {
				case 0: return this.chrA[7]! * 0x2000 + a;
				case 1: return this.chrA[a < 0x1000 ? 3 : 7]! * 0x1000 + (a & 0xfff);
				case 2: return this.chrA[((a >> 11) << 1) | 1]! * 0x800 + (a & 0x7ff);
				default: return this.chrA[a >> 10]! * 0x400 + (a & 0x3ff);
			}
		}
		// Set B covers 4K, the same for both halves of the pattern tables.
		const b = a & 0xfff;
		switch (this.chrMode) {
			case 0: return this.chrB[3]! * 0x2000 + a;
			case 1: return this.chrB[3]! * 0x1000 + b;
			case 2: return this.chrB[((b >> 11) << 1) | 1]! * 0x800 + (b & 0x7ff);
			default: return this.chrB[b >> 10]! * 0x400 + (b & 0x3ff);
		}
	}

	chrRead(addr: number, sprite: boolean): number {
		const set = this.tall ? (sprite ? "A" : "B") : this.lastB ? "B" : "A";
		const chr = this.cart.chr;
		return chr[this.chrAt(addr, set) % chr.length]!;
	}

	chrWrite(addr: number, value: number): void {
		if (this.cart.chrRam) this.cart.chr[addr & 0x1fff] = value;
	}

	ntRead(addr: number): number {
		const a = addr & 0xfff;
		const quad = a >> 10;
		const off = a & 0x3ff;
		switch ((this.ntMap >> (quad * 2)) & 3) {
			case 0: return this.ciram.ram[off]!;
			case 1: return this.ciram.ram[0x400 | off]!;
			case 2: return this.exramMode <= 1 ? this.exram[off]! : 0;
			default: return off >= 0x3c0 ? this.fillAttr * 0x55 : this.fillTile;
		}
	}

	ntWrite(addr: number, value: number): void {
		const a = addr & 0xfff;
		const quad = a >> 10;
		const off = a & 0x3ff;
		switch ((this.ntMap >> (quad * 2)) & 3) {
			case 0: this.ciram.ram[off] = value; break;
			case 1: this.ciram.ram[0x400 | off] = value; break;
			case 2: if (this.exramMode <= 1) this.exram[off] = value; break;
		}
	}

	/** Extended attributes (ExRAM mode 1): each cell's own 4K CHR bank and palette. */
	bgTile(cell: number, tile: number, fine: number, plane: 0 | 1): { byte: number; palette: number } | null {
		if (this.exramMode !== 1) return null;
		const ex = this.exram[cell & 0x3ff]!;
		const bank = (ex & 0x3f) | (this.chrHigh << 6);
		const chr = this.cart.chr;
		const byte = chr[(bank * 0x1000 + tile * 16 + plane * 8 + fine) % chr.length]!;
		return { byte, palette: ex >> 6 };
	}

	/** Counts the writes that changed which ROM or RAM the CPU sees: the board moves its epoch only on these. */
	bankChanges = 0;

	bankKey(): string {
		return `${this.prgMode}:${this.prgBanks.join(",")}`;
	}

	state(): Record<string, unknown> {
		return {
			prgMode: this.prgMode, chrMode: this.chrMode, ramProtect1: this.ramProtect1, ramProtect2: this.ramProtect2, exramMode: this.exramMode,
			ntMap: this.ntMap, fillTile: this.fillTile, fillAttr: this.fillAttr, prgBanks: [...this.prgBanks], chrA: [...this.chrA], chrB: [...this.chrB],
			lastB: this.lastB, chrHigh: this.chrHigh, irqLine: this.irqLine, irqEnabled: this.irqEnabled, irqPending: this.irqPending, inFrame: this.inFrame,
			counter: this.counter, mulA: this.mulA, mulB: this.mulB, tall: this.tall, exram: this.exram.slice(), prgRam: this.prgRam.slice(),
			chr: this.cart.chrRam ? this.cart.chr.slice() : null,
		};
	}

	/** Another MMC5's state taken in place: its fields have the names a snapshot's do, so it is read as one. */
	pull(from: Mapper): void {
		const other = from as Mmc5;
		this.restore(other as unknown as Record<string, unknown>);
		if (this.cart.chrRam) this.cart.chr.set(other.cart.chr);
	}

	restore(s: Record<string, unknown>): void {
		const n = (k: string) => s[k] as number;
		this.prgMode = n("prgMode");
		this.chrMode = n("chrMode");
		this.ramProtect1 = n("ramProtect1");
		this.ramProtect2 = n("ramProtect2");
		this.exramMode = n("exramMode");
		this.ntMap = n("ntMap");
		this.fillTile = n("fillTile");
		this.fillAttr = n("fillAttr");
		(s.prgBanks as number[]).forEach((v, i) => (this.prgBanks[i] = v));
		this.chrA.set(s.chrA as number[]);
		this.chrB.set(s.chrB as number[]);
		this.lastB = s.lastB as boolean;
		this.chrHigh = n("chrHigh");
		this.irqLine = n("irqLine");
		this.irqEnabled = s.irqEnabled as boolean;
		this.irqPending = s.irqPending as boolean;
		this.inFrame = s.inFrame as boolean;
		this.counter = n("counter");
		this.mulA = n("mulA");
		this.mulB = n("mulB");
		this.tall = s.tall as boolean;
		this.exram.set(s.exram as Uint8Array);
		this.prgRam.set(s.prgRam as Uint8Array);
		if (s.chr) this.cart.chr.set(s.chr as Uint8Array);
	}

	scanline(line: number): void {
		if (!this.inFrame) {
			this.inFrame = true;
			this.counter = 0;
			this.irqPending = false;
		} else this.counter++;
		void line;
		if (this.counter === this.irqLine && this.irqLine !== 0) this.irqPending = true;
	}

	frameEnd(): void {
		this.inFrame = false;
	}
}
