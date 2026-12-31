import type { Mapper } from "./cart.js";

/**
 * The NES's picture processor, the Ricoh 2C02 (NTSC): 262 lines of 341 dots, three dots to each
 * CPU cycle, 240 lines shown. Written from the NESdev Wiki's PPU pages: the registers at
 * $2000–$2007, the scroll as its internal registers v, t, x and w (Loopy's description), the
 * pattern tables and nametables through the cartridge's mapper, the palette, and 64 sprites in OAM.
 *
 * It draws a line at a time, when the line's last dot is reached, with the scroll as it is then:
 * the horizontal scroll is copied from t at the start of each line and the vertical once a frame,
 * as the chip does, so a game that changes the scroll partway down the screen, on a sprite 0 hit
 * or a mapper's interrupt, gets its split. Drawing by the dot, and its effects on games that
 * write the PPU in the middle of a line, comes later.
 */

/** The 2C02's 64 colors, as the NESdev Wiki's default palette gives them, 0xRRGGBB. */
export const NES_PALETTE = [
	0x666666, 0x002a88, 0x1412a7, 0x3b00a4, 0x5c007e, 0x6e0040, 0x6c0600, 0x561d00, 0x333500, 0x0b4800, 0x005200, 0x004f08, 0x00404d, 0x000000, 0x000000, 0x000000,
	0xadadad, 0x155fd9, 0x4240ff, 0x7527fe, 0xa01acc, 0xb71e7b, 0xb53120, 0x994e00, 0x6b6d00, 0x388700, 0x0c9300, 0x008f32, 0x007c8d, 0x000000, 0x000000, 0x000000,
	0xfffeff, 0x64b0ff, 0x9290ff, 0xc676ff, 0xf36aff, 0xfe6ecc, 0xfe8170, 0xea9e22, 0xbcbe00, 0x88d800, 0x5ce430, 0x45e082, 0x48cdde, 0x4f4f4f, 0x000000, 0x000000,
	0xfffeff, 0xc0dfff, 0xd3d2ff, 0xe8c8ff, 0xfbc2ff, 0xfec4ea, 0xfeccc5, 0xf7d8a5, 0xe4e594, 0xcfef96, 0xbdf4ab, 0xb3f3cc, 0xb5ebf2, 0xb8b8b8, 0x000000, 0x000000,
];

export type PpuState = { ctrl: number; mask: number; status: number; oamAddr: number; v: number; t: number; x: number; w: boolean; line: number; dot: number; frame: number; buffer: number; bus: number; oam: number[]; palette: number[] };

export const DOTS = 341;
export const LINES = 262;
export const WIDTH = 256;
export const HEIGHT = 240;

export class Ppu {
	ctrl = 0;
	mask = 0;
	status = 0;
	oamAddr = 0;
	readonly oam = new Uint8Array(256);
	readonly palette = new Uint8Array(32);
	/** Loopy's registers: the current address v, the temporary t, fine x, and the write toggle. */
	v = 0;
	t = 0;
	x = 0;
	w = false;
	private buffer = 0;
	/** The last value written to any register, which reads of the write-only ones return. */
	private bus = 0;
	line = 261;
	dot = 0;
	frame = 0;
	/** RGBA, 256 × 240. */
	readonly pixels = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
	private readonly rgba = new Uint32Array(this.pixels.buffer);
	private readonly colors = new Uint32Array(64);
	/** For the line being drawn: the background's palette index per pixel (0 means transparent). */
	private readonly bgLine = new Uint8Array(WIDTH);
	onFrame: (() => void) | null = null;
	/**
	 * Draw the picture? `true` draws every line. A tangent run that wants only the game's numbers
	 * sets `null`, which draws lines only until sprite 0's hit, in case the game waits on it, or
	 * `false`, which draws nothing, for a game that doesn't (SimCity: a test checks the city comes
	 * out the same). Either way the scroll, the timing and the mapper's line count still run.
	 */
	draw: boolean | null = true;

	constructor(public mapper: Mapper) {
		NES_PALETTE.forEach((c, i) => (this.colors[i] = 0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | ((c >> 16) & 0xff)));
	}

	/** The NMI line: vblank with NMIs enabled. */
	get nmi(): boolean {
		return (this.status & 0x80) !== 0 && (this.ctrl & 0x80) !== 0;
	}

	private get rendering(): boolean {
		return (this.mask & 0x18) !== 0;
	}

	/** Three dots: one CPU cycle. */
	tick3(): void {
		this.dot += 3;
		if (this.dot < DOTS) return;
		this.dot -= DOTS;
		this.endLine();
	}

	private endLine(): void {
		const line = this.line;
		if (line < 240) {
			if (this.rendering) {
				this.mapper.scanline?.(line);
				if (this.draw || (this.draw === null && !(this.status & 0x40))) this.drawLine(line);
				else this.incrementY();
			} else {
				this.rgba.fill(this.colors[this.palette[0]! & 0x3f]!, line * WIDTH, (line + 1) * WIDTH);
				this.mapper.frameEnd?.();
			}
		}
		this.line++;
		if (this.line === 240) this.mapper.frameEnd?.();
		if (this.line === 241) {
			this.status |= 0x80;
			this.frame++;
			this.onFrame?.();
		}
		if (this.line === 261) this.status &= ~0xe0;
		if (this.line === LINES) {
			this.line = 0;
			// The pre-render line copies the vertical scroll from t.
			if (this.rendering) this.v = (this.v & 0x041f) | (this.t & 0x7be0);
		}
		if (this.line < 240 && this.rendering) this.v = (this.v & ~0x041f) | (this.t & 0x041f);
	}

	// ---------- the CPU's registers

	peek(reg: number): number {
		switch (reg & 7) {
			case 2: return (this.status & 0xe0) | (this.bus & 0x1f);
			case 4: return this.oam[this.oamAddr]!;
			case 7: return this.v >= 0x3f00 ? this.palette[this.paletteIndex(this.v)]! : this.buffer;
			default: return this.bus;
		}
	}

	read(reg: number): number {
		switch (reg & 7) {
			case 2: {
				const v = (this.status & 0xe0) | (this.bus & 0x1f);
				this.status &= ~0x80;
				this.w = false;
				return v;
			}
			case 4: return this.oam[this.oamAddr]!;
			case 7: {
				const a = this.v & 0x3fff;
				let out: number;
				if (a >= 0x3f00) {
					out = this.palette[this.paletteIndex(a)]!;
					this.buffer = this.mem(a - 0x1000);
				} else {
					out = this.buffer;
					this.buffer = this.mem(a);
				}
				this.v = (this.v + (this.ctrl & 4 ? 32 : 1)) & 0x7fff;
				return out;
			}
			default: return this.bus;
		}
	}

	write(reg: number, value: number): void {
		const v = value & 0xff;
		this.bus = v;
		switch (reg & 7) {
			case 0: {
				const wasNmi = this.nmi;
				this.ctrl = v;
				this.t = (this.t & ~0x0c00) | ((v & 3) << 10);
				this.mapper.spriteSize?.((v & 0x20) !== 0);
				void wasNmi;
				break;
			}
			case 1: this.mask = v; break;
			case 3: this.oamAddr = v; break;
			case 4: this.oam[this.oamAddr] = v; this.oamAddr = (this.oamAddr + 1) & 0xff; break;
			case 5:
				if (!this.w) {
					this.t = (this.t & ~0x001f) | (v >> 3);
					this.x = v & 7;
				} else this.t = (this.t & ~0x73e0) | ((v & 7) << 12) | ((v >> 3) << 5);
				this.w = !this.w;
				break;
			case 6:
				if (!this.w) this.t = (this.t & 0x00ff) | ((v & 0x3f) << 8);
				else {
					this.t = (this.t & 0x7f00) | v;
					this.v = this.t;
				}
				this.w = !this.w;
				break;
			case 7: {
				const a = this.v & 0x3fff;
				if (a >= 0x3f00) this.palette[this.paletteIndex(a)] = v & 0x3f;
				else if (a >= 0x2000) this.mapper.ntWrite(a, v);
				else this.mapper.chrWrite(a, v);
				this.v = (this.v + (this.ctrl & 4 ? 32 : 1)) & 0x7fff;
				break;
			}
		}
	}

	/** Palette RAM: $3F10, $3F14, $3F18 and $3F1C are the background's entries again. */
	private paletteIndex(a: number): number {
		const i = a & 0x1f;
		return (i & 0x13) === 0x10 ? i & 0x0f : i;
	}

	private mem(a: number): number {
		const addr = a & 0x3fff;
		return addr < 0x2000 ? this.mapper.chrRead(addr, false) : this.mapper.ntRead(addr);
	}

	// ---------- drawing

	private drawLine(line: number): void {
		const row = this.rgba.subarray(line * WIDTH, (line + 1) * WIDTH);
		const c = this.colors;
		const pal = this.palette;
		const m = this.mapper;
		const showBg = (this.mask & 8) !== 0;
		const showSprites = (this.mask & 0x10) !== 0;
		const bgTable = this.ctrl & 0x10 ? 0x1000 : 0;
		this.bgLine.fill(0);
		if (showBg) {
			let v = this.v;
			const fineY = (v >> 12) & 7;
			let fx = this.x;
			for (let px = 0; px < WIDTH; ) {
				const nt = 0x2000 | (v & 0x0fff);
				const tile = m.ntRead(nt);
				const cell = v & 0x3ff;
				let lo: number;
				let hi: number;
				let palette: number;
				const ext = m.bgTile?.(cell, tile, fineY, 0);
				if (ext) {
					lo = ext.byte;
					hi = m.bgTile!(cell, tile, fineY, 1)!.byte;
					palette = ext.palette;
				} else {
					const at = m.ntRead(0x23c0 | (v & 0x0c00) | ((v >> 4) & 0x38) | ((v >> 2) & 7));
					palette = (at >> (((v >> 4) & 4) | (v & 2))) & 3;
					lo = m.chrRead(bgTable + tile * 16 + fineY, false);
					hi = m.chrRead(bgTable + tile * 16 + 8 + fineY, false);
				}
				for (let b = fx; b < 8 && px < WIDTH; b++, px++) {
					const bit = 7 - b;
					const p = ((lo >> bit) & 1) | (((hi >> bit) & 1) << 1);
					const left = px < 8 && !(this.mask & 2);
					const idx = p && !left ? (palette << 2) | p : 0;
					this.bgLine[px] = idx;
					row[px] = c[pal[idx ? idx : 0]! & 0x3f]!;
				}
				fx = 0;
				// Coarse X along, into the next nametable at 32.
				if ((v & 0x1f) === 31) v = (v & ~0x1f) ^ 0x400;
				else v++;
			}
		} else row.fill(c[pal[0]! & 0x3f]!);
		if (showSprites) this.drawSprites(line, row);
		this.incrementY();
	}

	private drawSprites(line: number, row: Uint32Array): void {
		const tall = (this.ctrl & 0x20) !== 0;
		const height = tall ? 16 : 8;
		const table = this.ctrl & 8 ? 0x1000 : 0;
		const m = this.mapper;
		const c = this.colors;
		const pal = this.palette;
		let found = 0;
		/** Pixels already taken by a sprite in front, so earlier sprites win. */
		const taken = new Uint8Array(WIDTH);
		for (let i = 0; i < 64; i++) {
			const y = this.oam[i * 4]!;
			const dy = line - (y + 1);
			if (dy < 0 || dy >= height) continue;
			if (++found > 8) {
				this.status |= 0x20;
				break;
			}
			const tile = this.oam[i * 4 + 1]!;
			const attr = this.oam[i * 4 + 2]!;
			const sx = this.oam[i * 4 + 3]!;
			const flipV = (attr & 0x80) !== 0;
			const flipH = (attr & 0x40) !== 0;
			const behind = (attr & 0x20) !== 0;
			let r = flipV ? height - 1 - dy : dy;
			let addr: number;
			if (tall) {
				const base = (tile & 1) * 0x1000 + (tile & 0xfe) * 16;
				if (r >= 8) (addr = base + 16), (r -= 8);
				else addr = base;
			} else addr = table + tile * 16;
			const lo = m.chrRead(addr + r, true);
			const hi = m.chrRead(addr + r + 8, true);
			for (let b = 0; b < 8; b++) {
				const px = sx + b;
				if (px >= WIDTH) break;
				const bit = flipH ? b : 7 - b;
				const p = ((lo >> bit) & 1) | (((hi >> bit) & 1) << 1);
				if (!p) continue;
				if (px < 8 && !(this.mask & 4)) continue;
				const bg = this.bgLine[px]!;
				if (i === 0 && bg && px !== 255) this.status |= 0x40;
				if (taken[px]) continue;
				taken[px] = 1;
				if (behind && bg) continue;
				row[px] = c[pal[0x10 | ((attr & 3) << 2) | p]! & 0x3f]!;
			}
		}
	}

	/** Fine Y down a line, into coarse Y and the next nametable at row 30. */
	private incrementY(): void {
		let v = this.v;
		if ((v & 0x7000) !== 0x7000) v += 0x1000;
		else {
			v &= ~0x7000;
			let y = (v & 0x03e0) >> 5;
			if (y === 29) (y = 0), (v ^= 0x0800);
			else if (y === 31) y = 0;
			else y++;
			v = (v & ~0x03e0) | (y << 5);
		}
		this.v = v;
	}

	/** Everything the picture depends on, for a snapshot. */
	state(): PpuState {
		const { ctrl, mask, status, oamAddr, v, t, x, w, line, dot, frame } = this;
		return { ctrl, mask, status, oamAddr, v, t, x, w, line, dot, frame, buffer: this.buffer, bus: this.bus, oam: [...this.oam], palette: [...this.palette] };
	}

	restore(s: PpuState): void {
		Object.assign(this, { ctrl: s.ctrl, mask: s.mask, status: s.status, oamAddr: s.oamAddr, v: s.v, t: s.t, x: s.x, w: s.w, line: s.line, dot: s.dot, frame: s.frame });
		this.buffer = s.buffer;
		this.bus = s.bus;
		this.oam.set(s.oam);
		this.palette.set(s.palette);
		this.mapper.spriteSize?.((this.ctrl & 0x20) !== 0);
	}

	/** Another PPU's state taken in place, read straight from it, with nothing copied out first. */
	pull(from: Ppu): void {
		this.restore(from as unknown as PpuState);
	}

	/** One OAM DMA: 256 bytes from the CPU's page. */
	dma(bytes: Uint8Array): void {
		for (let i = 0; i < 256; i++) this.oam[(this.oamAddr + i) & 0xff] = bytes[i]!;
	}
}
