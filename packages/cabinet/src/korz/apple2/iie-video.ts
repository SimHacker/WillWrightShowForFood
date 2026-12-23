import type { Apple2e } from "./iie.js";
import { FRAME_WIDTH, HIRES_PALETTE, VISIBLE_COLUMNS, VISIBLE_LINES, dotColors, hiresLine, rowAddress } from "./scan.js";

/**
 * The //e's picture, 560 by 192, as RGBA. Forty or eighty columns of text, lo-res, hi-res, and
 * the two double modes, which fetch the auxiliary byte and then the main one for every column.
 *
 * The character ROM is Apple's 342-0265: 4K, the US set first, eight bytes a glyph, indexed by the
 * screen code, a dot lit where the bit is 0, bit 0 at the left. Inverse letters and MouseText are
 * glyphs of their own. With the alternate set off, `$40`-`$7F` flash between two others instead.
 */

type Rgb = readonly [number, number, number];

function glyphOf(code: number, altchar: boolean, flash: boolean): number {
	if (altchar || code < 0x40 || code >= 0x80) return code;
	return (code & 0x3f) | (flash ? 0x00 : 0x80);
}

const wide = new Uint8Array(80);
const forty = new Uint8Array(VISIBLE_COLUMNS);

export function paintIIe(board: Apple2e, chars: Uint8Array, into: Uint8ClampedArray, flash: boolean, on: Rgb = [255, 255, 255], black: Rgb = [0, 0, 0], palette: readonly Rgb[] = HIRES_PALETTE, lores: readonly Rgb[] = palette): void {
	const mode = board.mode();
	const { col80, altchar, dhires } = board.sw;
	const double = col80 && dhires;
	const { ram, aux } = board;
	const dot = (at: number, color: Rgb): void => {
		into[at] = color[0];
		into[at + 1] = color[1];
		into[at + 2] = color[2];
		into[at + 3] = 255;
	};
	for (let y = 0; y < VISIBLE_LINES; y++) {
		const text = !mode.graphics || (mode.mixed && y >= 160);
		const row = y * FRAME_WIDTH * 4;
		if (!text && mode.hires) {
			for (let col = 0; col < VISIBLE_COLUMNS; col++) {
				const addr = rowAddress(y, col, mode);
				forty[col] = ram[addr]!;
				wide[col * 2] = aux[addr]! & 0x7f;
				wide[col * 2 + 1] = ram[addr]! & 0x7f;
			}
			const colors = double ? dotColors(wide) : hiresLine(forty);
			for (let x = 0; x < FRAME_WIDTH; x++) {
				const color = colors[x]!;
				// The double modes start seven dots earlier than single hi-res, a step round the color wheel.
				dot(row + x * 4, palette[double ? ((color << 1) | (color >> 3)) & 0xf : color] ?? black);
			}
			continue;
		}
		const eighty = text ? col80 : double;
		const columns = eighty ? 80 : 40;
		const stretch = eighty ? 1 : 2;
		for (let col = 0; col < columns; col++) {
			const addr = rowAddress(y, eighty ? col >> 1 : col, mode);
			const fromAux = eighty && (col & 1) === 0;
			const byte = (fromAux ? aux : ram)[addr]!;
			const x0 = row + col * 7 * stretch * 4;
			if (text) {
				const bits = chars[glyphOf(byte, altchar, flash) * 8 + (y & 7)]!;
				for (let d = 0; d < 7 * stretch; d++) dot(x0 + d * 4, (bits >> ((d / stretch) | 0)) & 1 ? black : on);
			} else {
				let color = y & 4 ? byte >> 4 : byte & 0xf;
				// An auxiliary column starts a dot clock earlier in the color cycle.
				if (fromAux) color = ((color << 1) | (color >> 3)) & 0xf;
				for (let d = 0; d < 7 * stretch; d++) dot(x0 + d * 4, lores[color] ?? black);
			}
		}
	}
}

/** The text on the screen, 24 rows of 40 or 80, MouseText as `.`. */
export function textOf(board: Apple2e): string[] {
	const mode = { ...board.mode(), graphics: false };
	const { col80, altchar } = board.sw;
	const out: string[] = [];
	for (let r = 0; r < 24; r++) {
		let line = "";
		for (let col = 0; col < VISIBLE_COLUMNS; col++) {
			const addr = rowAddress(r * 8, col, mode);
			for (const code of col80 ? [board.aux[addr]!, board.ram[addr]!] : [board.ram[addr]!]) {
				if (altchar && code >= 0x40 && code < 0x60) line += ".";
				else if (code < 0x20 || (code >= 0x80 && code < 0xa0)) line += String.fromCharCode((code & 0x1f) + 0x40);
				else line += String.fromCharCode(code >= 0x60 && code < 0x80 && !altchar ? code & 0x3f : code & 0x7f);
			}
		}
		out.push(line.trimEnd());
	}
	return out;
}
