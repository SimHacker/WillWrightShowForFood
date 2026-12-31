/**
 * An NES cartridge: its PRG ROM on the CPU's bus at $8000, its CHR ROM or RAM on the PPU's bus at
 * $0000, and the mapper chip that banks them. Read from an iNES file (.nes), whose 16-byte header
 * says how big each ROM is, which mapper the board has, and how the nametables mirror. Written
 * from the NESdev Wiki's pages on iNES and on each mapper.
 */

export type Mirroring = "horizontal" | "vertical" | "four";

export type INes = { prg: Uint8Array; chr: Uint8Array; mapper: number; mirroring: Mirroring; battery: boolean; chrRam: boolean };

/** Parse an iNES file. */
export function parseINes(file: Uint8Array): INes {
	if (file[0] !== 0x4e || file[1] !== 0x45 || file[2] !== 0x53 || file[3] !== 0x1a) throw new Error("not an iNES file: no NES\\x1a");
	const prgBanks = file[4]!;
	const chrBanks = file[5]!;
	const f6 = file[6]!;
	const f7 = file[7]!;
	const trainer = f6 & 4 ? 512 : 0;
	const mapper = (f6 >> 4) | (f7 & 0xf0);
	const at = 16 + trainer;
	const prg = file.slice(at, at + prgBanks * 0x4000);
	const chrRam = chrBanks === 0;
	const chr = chrRam ? new Uint8Array(0x2000) : file.slice(at + prg.length, at + prg.length + chrBanks * 0x2000);
	return { prg, chr, mapper, mirroring: f6 & 8 ? "four" : f6 & 1 ? "vertical" : "horizontal", battery: (f6 & 2) !== 0, chrRam };
}

/**
 * The cartridge as the board sees it. The CPU side is $4020–$FFFF. The PPU side is the pattern
 * tables ($0000–$1FFF) and the nametables ($2000–$2FFF), which the cartridge decides how to map
 * onto the console's 2K of nametable RAM, or onto its own.
 */
export interface Mapper {
	cpuRead(addr: number): number;
	cpuWrite(addr: number, value: number): void;
	/** A pattern-table byte; `sprite` says whether the PPU is fetching for sprites, which the MMC5 banks apart. */
	chrRead(addr: number, sprite: boolean): number;
	chrWrite(addr: number, value: number): void;
	ntRead(addr: number): number;
	ntWrite(addr: number, value: number): void;
	/** Is the cartridge pulling the CPU's IRQ line? */
	readonly irq: boolean;
	/** The PPU is drawing visible line `line` with rendering on (the MMC5 counts these). */
	scanline?(line: number): void;
	/** The PPU has left the visible lines, or turned rendering off. */
	frameEnd?(): void;
	/**
	 * The background tile at a nametable cell, for a mapper that decides it itself (the MMC5's
	 * extended attributes): the pattern byte for row `fine` of the tile, and its palette, or null for the usual fetch.
	 */
	bgTile?(cell: number, tile: number, fine: number, plane: 0 | 1): { byte: number; palette: number } | null;
	/** The size of 8×16 sprites matters to the MMC5's CHR banks. */
	spriteSize?(tall: boolean): void;
	/** What decides which ROM the CPU sees where, as a string, so a restore can tell whether the banks changed. */
	bankKey?(): string;
	/** Which bank is at a CPU address, as a small number (ROM's 8K bank, or 0x80 + a RAM bank); 0 where nothing banks. */
	bankAt?(addr: number): number;
	/** How many writes so far changed the CPU's banks; the board compares it around each write. */
	readonly bankChanges?: number;
	/** Its registers and RAM, for a snapshot: plain numbers and byte arrays. */
	state(): Record<string, unknown>;
	restore(s: Record<string, unknown>): void;
	/** Another mapper's state (of the same kind) taken in place, read straight from it, for a tangent run. */
	pull?(from: Mapper): void;
}

/** CIRAM, the console's own 2K of nametable RAM, mirrored as the cartridge wires it. */
export class Ciram {
	readonly ram = new Uint8Array(0x800);
	constructor(public mirroring: Mirroring) {}
	index(addr: number): number {
		const a = addr & 0xfff;
		const table = a >> 10;
		const page = this.mirroring === "vertical" ? table & 1 : this.mirroring === "horizontal" ? table >> 1 : table & 1;
		return (page << 10) | (a & 0x3ff);
	}
	read(addr: number): number {
		return this.ram[this.index(addr)]!;
	}
	write(addr: number, v: number): void {
		this.ram[this.index(addr)] = v;
	}
}

/** Mapper 0, NROM: 16K or 32K of PRG, 8K of CHR, no banking. Most test ROMs and the first games. */
export class Nrom implements Mapper {
	readonly irq = false;
	private readonly prgRam = new Uint8Array(0x2000);
	constructor(
		private readonly cart: INes,
		private readonly ciram: Ciram,
	) {}
	cpuRead(addr: number): number {
		if (addr >= 0x8000) return this.cart.prg[(addr - 0x8000) % this.cart.prg.length]!;
		if (addr >= 0x6000) return this.prgRam[addr - 0x6000]!;
		return 0;
	}
	cpuWrite(addr: number, value: number): void {
		if (addr >= 0x6000 && addr < 0x8000) this.prgRam[addr - 0x6000] = value;
	}
	chrRead(addr: number): number {
		return this.cart.chr[addr & 0x1fff]!;
	}
	chrWrite(addr: number, value: number): void {
		if (this.cart.chrRam) this.cart.chr[addr & 0x1fff] = value;
	}
	ntRead(addr: number): number {
		return this.ciram.read(addr);
	}
	ntWrite(addr: number, value: number): void {
		this.ciram.write(addr, value);
	}
	state(): Record<string, unknown> {
		return { prgRam: this.prgRam.slice(), chr: this.cart.chrRam ? this.cart.chr.slice() : null };
	}
	restore(s: Record<string, unknown>): void {
		this.prgRam.set(s.prgRam as Uint8Array);
		if (s.chr) this.cart.chr.set(s.chr as Uint8Array);
	}
	pull(from: Mapper): void {
		const other = from as Nrom;
		this.prgRam.set(other.prgRam);
		if (this.cart.chrRam) this.cart.chr.set(other.cart.chr);
	}
}
