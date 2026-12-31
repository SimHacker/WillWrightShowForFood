/**
 * The VIC-II, the C64's video chip, PAL (6569): 312 raster lines of 63 cycles, 50 frames a
 * second. Stage 1 of KORZ-C64.md, written from Christian Bauer's "The MOS 6567/6569 video
 * controller (VIC-II) and its application in the Commodore 64" (1996): the registers, the raster
 * counter and its interrupt, and a picture drawn one raster line at a time, at the end of each
 * line, from the registers as they are then. Drawing by the line is what lets a program change
 * mode, colors or scroll partway down the screen, as SimCity does between its map and its icons.
 *
 * What is not here yet, and comes in stage 3: bad lines and sprite fetches stealing cycles
 * (through the CPU's `ready`, which the Korz 6502 already has), drawing by the cycle, the
 * collision registers, and the border tricks.
 *
 * Colors are Philip "Pepto" Timmermann's measured PAL palette.
 */

/** Pepto's PAL palette, as 0xRRGGBB. */
export const PALETTE = [
	0x000000, 0xffffff, 0x68372b, 0x70a4b2, 0x6f3d86, 0x588d43, 0x352879, 0xb8c76f, 0x6f4f25, 0x433900, 0x9a6759, 0x444444, 0x6c6c6c,
	0x9ad284, 0x6c5eb5, 0x959595,
];

export const LINES = 312;
export const CYCLES_PER_LINE = 63;
export const CYCLES_PER_FRAME = LINES * CYCLES_PER_LINE;

/** The picture: the display window and a border around it, 32 pixels at the sides, 36 above and below. */
export const WIDTH = 384;
export const HEIGHT = 272;
/** The raster line drawn as the picture's first row, and the raster x at its first column. */
const TOP_LINE = 51 - 36;
const LEFT_X = 24 - 32;

/** How the VIC-II reaches memory: a 14-bit address in its bank, the board's to map, character ROM included. */
export type VicMemory = (addr: number) => number;

export type VicState = { regs: number[]; line: number; cycle: number; compare: number; flags: number; frame: number };

export class Vic {
	readonly regs = new Uint8Array(0x40);
	line = 0;
	cycle = 0;
	/** The raster line the interrupt compares against, nine bits. */
	compare = 0;
	/** $D019's four flags: raster, sprite-background, sprite-sprite, light pen. */
	flags = 0;
	frame = 0;
	/** RGBA, WIDTH × HEIGHT. */
	readonly pixels = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
	private readonly rgba = new Uint32Array(this.pixels.buffer);
	private readonly colors = new Uint32Array(16);
	/** Per pixel of the line being drawn: the graphics put a foreground pixel there, for sprite priority. */
	private readonly fore = new Uint8Array(WIDTH);
	/** Called at the end of each frame, after its last line. */
	onFrame: (() => void) | null = null;

	constructor(
		private readonly memory: VicMemory,
		private readonly colorRam: Uint8Array,
	) {
		// Little-endian RGBA in a Uint32: 0xAABBGGRR.
		PALETTE.forEach((c, i) => (this.colors[i] = 0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | ((c >> 16) & 0xff)));
	}

	get irq(): boolean {
		return (this.flags & this.regs[0x1a]! & 15) !== 0;
	}

	reset(): void {
		this.regs.fill(0);
		this.line = this.cycle = this.compare = this.flags = 0;
	}

	/** One cycle. */
	tick(): void {
		if (++this.cycle < CYCLES_PER_LINE) return;
		this.cycle = 0;
		this.drawLine(this.line);
		if (++this.line >= LINES) {
			this.line = 0;
			this.frame++;
			this.onFrame?.();
		}
		if (this.line === this.compare) this.flags |= 1;
	}

	peek(reg: number): number {
		const r = reg & 0x3f;
		switch (r) {
			case 0x11: return (this.regs[0x11]! & 0x7f) | ((this.line & 0x100) >> 1);
			case 0x12: return this.line & 0xff;
			case 0x16: return this.regs[0x16]! | 0xc0;
			case 0x18: return this.regs[0x18]! | 0x01;
			case 0x19: return this.flags | 0x70 | (this.irq ? 0x80 : 0);
			case 0x1a: return this.regs[0x1a]! | 0xf0;
			case 0x1e: case 0x1f: return 0;
			default:
				if (r >= 0x2f) return 0xff;
				if (r >= 0x20) return this.regs[r]! | 0xf0;
				return this.regs[r]!;
		}
	}

	read(reg: number): number {
		return this.peek(reg);
	}

	write(reg: number, value: number): void {
		const r = reg & 0x3f;
		const v = value & 0xff;
		if (r === 0x19) {
			// Writing a 1 acknowledges that flag.
			this.flags &= ~v & 15;
			return;
		}
		if (r >= 0x2f) return;
		this.regs[r] = v;
		if (r === 0x11) this.compare = (this.compare & 0xff) | ((v & 0x80) << 1);
		else if (r === 0x12) this.compare = (this.compare & 0x100) | v;
		if ((r === 0x11 || r === 0x12) && this.line === this.compare) this.flags |= 1;
	}

	/** The 40×25 screen as text, from screen codes: for tests and screen angels. */
	text(): string[] {
		const screen = (this.regs[0x18]! >> 4) * 0x400;
		const rows: string[] = [];
		for (let y = 0; y < 25; y++) {
			let s = "";
			for (let x = 0; x < 40; x++) s += screenCodeChar(this.memory(screen + y * 40 + x));
			rows.push(s.trimEnd());
		}
		return rows;
	}

	private drawLine(line: number): void {
		const y = line - TOP_LINE;
		if (y < 0 || y >= HEIGHT) return;
		const regs = this.regs;
		const row = this.rgba.subarray(y * WIDTH, (y + 1) * WIDTH);
		const border = this.colors[regs[0x20]! & 15]!;
		const d011 = regs[0x11]!;
		const d016 = regs[0x16]!;
		const den = (d011 & 0x10) !== 0;
		const rsel = (d011 & 8) !== 0;
		const csel = (d016 & 8) !== 0;
		const top = rsel ? 51 : 55;
		const bottom = rsel ? 251 : 247;
		this.fore.fill(0);
		if (!den || line < top || line >= bottom) {
			row.fill(border);
			this.drawSprites(line, row);
			return;
		}
		const yscroll = d011 & 7;
		const xscroll = d016 & 7;
		const ecm = (d011 & 0x40) !== 0;
		const bmm = (d011 & 0x20) !== 0;
		const mcm = (d016 & 0x10) !== 0;
		const d018 = regs[0x18]!;
		const screen = (d018 >> 4) * 0x400;
		const chars = ((d018 >> 1) & 7) * 0x800;
		const bitmap = d018 & 8 ? 0x2000 : 0;
		const bg = [regs[0x21]! & 15, regs[0x22]! & 15, regs[0x23]! & 15, regs[0x24]! & 15];
		const c = this.colors;
		// The rows of text start on the first bad line, where the line's low bits match the scroll.
		const first = 0x30 + yscroll;
		const dy = line - first;
		const textRow = dy >= 0 ? dy >> 3 : -1;
		const pixelRow = dy & 7;
		const valid = textRow >= 0 && textRow < 25;
		for (let px = 0; px < 320; px++) {
			const sx = px - xscroll;
			const out = px + 32;
			if (!valid || sx < 0) {
				row[out] = c[bg[0]!]!;
				continue;
			}
			const col = sx >> 3;
			const bit = 7 - (sx & 7);
			const cell = textRow * 40 + col;
			const code = this.memory(screen + cell);
			const color = this.colorRam[cell]! & 15;
			let ink = bg[0]!;
			let fg = false;
			if (!bmm) {
				const glyph = this.memory(chars + (ecm ? code & 0x3f : code) * 8 + pixelRow);
				if (mcm && !ecm && color & 8) {
					const pair = (glyph >> (bit & 6)) & 3;
					ink = pair === 3 ? color & 7 : bg[pair]!;
					fg = pair >= 2;
				} else if (ecm && mcm) {
					ink = 0;
				} else {
					const on = (glyph >> bit) & 1;
					ink = on ? color : ecm ? bg[code >> 6]! : bg[0]!;
					fg = on === 1;
				}
			} else {
				const b = this.memory(bitmap + cell * 8 + pixelRow);
				if (ecm) ink = 0;
				else if (mcm) {
					const pair = (b >> (bit & 6)) & 3;
					ink = pair === 0 ? bg[0]! : pair === 1 ? code >> 4 : pair === 2 ? code & 15 : color;
					fg = pair >= 2;
				} else {
					const on = (b >> bit) & 1;
					ink = on ? code >> 4 : code & 15;
					fg = on === 1;
				}
			}
			row[out] = c[ink]!;
			if (fg) this.fore[out] = 1;
		}
		row.fill(border, 0, 32);
		row.fill(border, 352);
		if (!csel) {
			row.fill(border, 32, 39);
			row.fill(border, 343, 352);
		}
		this.drawSprites(line, row);
	}

	private drawSprites(line: number, row: Uint32Array): void {
		const regs = this.regs;
		const enabled = regs[0x15]!;
		if (!enabled) return;
		const screen = (regs[0x18]! >> 4) * 0x400;
		const c = this.colors;
		// Sprite 0 is in front, so it is drawn last.
		for (let i = 7; i >= 0; i--) {
			const m = 1 << i;
			if (!(enabled & m)) continue;
			const yexp = (regs[0x17]! & m) !== 0;
			const sy = regs[1 + i * 2]!;
			const dy = (line - sy) & 0xff;
			const height = yexp ? 42 : 21;
			if (dy >= height) continue;
			const r = yexp ? dy >> 1 : dy;
			const data = this.memory(screen + 0x3f8 + i) * 64 + r * 3;
			const bits = (this.memory(data) << 16) | (this.memory(data + 1) << 8) | this.memory(data + 2);
			if (!bits) continue;
			const x0 = regs[i * 2]! | (regs[0x10]! & m ? 0x100 : 0);
			const xexp = (regs[0x1d]! & m) !== 0;
			const multi = (regs[0x1c]! & m) !== 0;
			const behind = (regs[0x1b]! & m) !== 0;
			const own = regs[0x27 + i]! & 15;
			const mc = [0, regs[0x25]! & 15, own, regs[0x26]! & 15];
			for (let p = 0; p < 24; p++) {
				let ink: number;
				if (multi) {
					const pair = (bits >> (22 - (p & ~1))) & 3;
					if (!pair) continue;
					ink = mc[pair]!;
				} else {
					if (!((bits >> (23 - p)) & 1)) continue;
					ink = own;
				}
				for (let w = 0; w < (xexp ? 2 : 1); w++) {
					// Sprite x 24 is the display window's left edge, picture column 32.
					const out = x0 + (xexp ? p * 2 + w : p) - LEFT_X;
					if (out < 0 || out >= WIDTH) continue;
					if (behind && this.fore[out]) continue;
					row[out] = c[ink]!;
				}
			}
		}
	}

	state(): VicState {
		return { regs: [...this.regs], line: this.line, cycle: this.cycle, compare: this.compare, flags: this.flags, frame: this.frame };
	}

	restore(s: VicState): void {
		this.regs.set(s.regs);
		this.line = s.line;
		this.cycle = s.cycle;
		this.compare = s.compare;
		this.flags = s.flags;
		this.frame = s.frame;
	}
}

/** A screen code as the character it shows, upper case and graphics as the C64 starts. */
export function screenCodeChar(code: number): string {
	const c = code & 0x7f;
	if (c === 0) return "@";
	if (c >= 1 && c <= 26) return String.fromCharCode(64 + c);
	if (c >= 27 && c <= 31) return "[£]^_"[c - 27]!;
	if (c >= 32 && c <= 63) return String.fromCharCode(c);
	return " ";
}
