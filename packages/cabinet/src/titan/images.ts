/**
 * Pictures for Titan's web (VIRTUAL-NETWORK.md, "Titan's machines"): GIF and JPEG, which the
 * guests' browsers show inline (Netscape 1.0 both, Mosaic 2.7 GIF), and PNG for the rest. A
 * screen is indexed color, a frame buffer's memory and its color map, so GIF, which is the same,
 * is the default: nothing lost and small. JPEG is for anything photographic.
 *
 * GIF87a (CompuServe, 1987): one image, a global color table, LZW codes of 3 to 12 bits. JPEG
 * (ITU T.81, 1992) baseline: JFIF, YCbCr without subsampling, the standard tables of Annex K.
 */

/** Pixels as indexes into a palette of RGB triples. */
export type Indexed = { width: number; height: number; pixels: Uint8Array; palette: Uint8Array };

/** Every `n`th pixel of every `n`th row: a smaller picture with the same colors. */
export function shrink(img: Indexed, n: number): Indexed {
	const width = Math.max(1, Math.floor(img.width / n));
	const height = Math.max(1, Math.floor(img.height / n));
	const pixels = new Uint8Array(width * height);
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels[y * width + x] = img.pixels[y * n * img.width + x * n]!;
	return { width, height, pixels, palette: img.palette };
}

/** RGBA, for PNG. */
export function rgba(img: Indexed): Uint8Array {
	const out = new Uint8Array(img.width * img.height * 4);
	for (let i = 0, o = 0; i < img.pixels.length; i++, o += 4) {
		const k = img.pixels[i]! * 3;
		out[o] = img.palette[k] ?? 0;
		out[o + 1] = img.palette[k + 1] ?? 0;
		out[o + 2] = img.palette[k + 2] ?? 0;
		out[o + 3] = 255;
	}
	return out;
}

class Bytes {
	private buf = new Uint8Array(65536);
	length = 0;
	push(...b: number[]): void {
		for (const x of b) this.byte(x);
	}
	byte(x: number): void {
		if (this.length === this.buf.length) {
			const more = new Uint8Array(this.buf.length * 2);
			more.set(this.buf);
			this.buf = more;
		}
		this.buf[this.length++] = x & 0xff;
	}
	bytes(b: ArrayLike<number>): void {
		for (let i = 0; i < b.length; i++) this.byte(b[i]!);
	}
	le16(x: number): void {
		this.push(x, x >> 8);
	}
	be16(x: number): void {
		this.push(x >> 8, x);
	}
	done(): Uint8Array {
		return this.buf.slice(0, this.length);
	}
}

/** A GIF87a of one image. */
export function encodeGif(img: Indexed): Uint8Array {
	const colors = Math.max(2, img.palette.length / 3);
	let bits = 1;
	while (1 << bits < colors) bits++;
	const out = new Bytes();
	out.bytes([..."GIF87a"].map((c) => c.charCodeAt(0)));
	out.le16(img.width);
	out.le16(img.height);
	out.push(0x80 | ((bits - 1) << 4) | (bits - 1), 0, 0);
	for (let i = 0; i < 3 << bits; i++) out.byte(img.palette[i] ?? 0);
	out.byte(0x2c);
	out.le16(0);
	out.le16(0);
	out.le16(img.width);
	out.le16(img.height);
	out.byte(0);
	const min = Math.max(2, bits);
	out.byte(min);
	const data = lzw(img.pixels, min);
	for (let i = 0; i < data.length; i += 255) {
		const n = Math.min(255, data.length - i);
		out.byte(n);
		out.bytes(data.subarray(i, i + n));
	}
	out.push(0, 0x3b);
	return out.done();
}

/** GIF's LZW: codes least significant bit first, a clear code first and whenever the table is full. */
function lzw(pixels: Uint8Array, min: number): Uint8Array {
	const out = new Bytes();
	const clear = 1 << min;
	const eoi = clear + 1;
	let size = min + 1;
	let next = eoi + 1;
	let table = new Map<number, number>();
	let acc = 0;
	let nacc = 0;
	const emit = (code: number) => {
		acc |= code << nacc;
		nacc += size;
		while (nacc >= 8) {
			out.byte(acc);
			acc >>>= 8;
			nacc -= 8;
		}
	};
	emit(clear);
	if (!pixels.length) {
		emit(eoi);
		if (nacc) out.byte(acc);
		return out.done();
	}
	let prefix = pixels[0]!;
	for (let i = 1; i < pixels.length; i++) {
		const k = pixels[i]!;
		const key = (prefix << 8) | k;
		const code = table.get(key);
		if (code !== undefined) {
			prefix = code;
			continue;
		}
		emit(prefix);
		if (next === 4096) {
			emit(clear);
			table = new Map();
			next = eoi + 1;
			size = min + 1;
		} else {
			if (next >= 1 << size) size++;
			table.set(key, next++);
		}
		prefix = k;
	}
	emit(prefix);
	emit(eoi);
	if (nacc) out.byte(acc);
	return out.done();
}

const ZIGZAG = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const LUMA_Q = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const CHROMA_Q = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, ...Array<number>(32).fill(99)];
const AC_SYMBOLS = (rows: string) => rows.split(/\s+/).filter(Boolean).map((h) => parseInt(h, 16));
/** Annex K.3: the number of codes of each length, 1 to 16, and the symbols in order. */
const HUFF = {
	dcLuma: { bits: [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], vals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
	dcChroma: { bits: [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], vals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
	acLuma: {
		bits: [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d],
		vals: AC_SYMBOLS(`01 02 03 00 04 11 05 12 21 31 41 06 13 51 61 07 22 71 14 32 81 91 a1 08 23 42 b1 c1 15 52 d1 f0
			24 33 62 72 82 09 0a 16 17 18 19 1a 25 26 27 28 29 2a 34 35 36 37 38 39 3a 43 44 45 46 47 48 49
			4a 53 54 55 56 57 58 59 5a 63 64 65 66 67 68 69 6a 73 74 75 76 77 78 79 7a 83 84 85 86 87 88 89
			8a 92 93 94 95 96 97 98 99 9a a2 a3 a4 a5 a6 a7 a8 a9 aa b2 b3 b4 b5 b6 b7 b8 b9 ba c2 c3 c4 c5
			c6 c7 c8 c9 ca d2 d3 d4 d5 d6 d7 d8 d9 da e1 e2 e3 e4 e5 e6 e7 e8 e9 ea f1 f2 f3 f4 f5 f6 f7 f8 f9 fa`),
	},
	acChroma: {
		bits: [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77],
		vals: AC_SYMBOLS(`00 01 02 03 11 04 05 21 31 06 12 41 51 07 61 71 13 22 32 81 08 14 42 91 a1 b1 c1 09 23 33 52 f0
			15 62 72 d1 0a 16 24 34 e1 25 f1 17 18 19 1a 26 27 28 29 2a 35 36 37 38 39 3a 43 44 45 46 47 48
			49 4a 53 54 55 56 57 58 59 5a 63 64 65 66 67 68 69 6a 73 74 75 76 77 78 79 7a 82 83 84 85 86 87
			88 89 8a 92 93 94 95 96 97 98 99 9a a2 a3 a4 a5 a6 a7 a8 a9 aa b2 b3 b4 b5 b6 b7 b8 b9 ba c2 c3
			c4 c5 c6 c7 c8 c9 ca d2 d3 d4 d5 d6 d7 d8 d9 da e2 e3 e4 e5 e6 e7 e8 e9 ea f2 f3 f4 f5 f6 f7 f8 f9 fa`),
	},
};

type Huff = { bits: number[]; vals: number[] };
type Codes = { code: Uint16Array; len: Uint8Array };

function codesOf(h: Huff): Codes {
	const code = new Uint16Array(256);
	const len = new Uint8Array(256);
	let c = 0;
	let k = 0;
	for (let l = 1; l <= 16; l++) {
		for (let i = 0; i < h.bits[l - 1]!; i++, k++) {
			code[h.vals[k]!] = c++;
			len[h.vals[k]!] = l;
		}
		c <<= 1;
	}
	return { code, len };
}

/** IJG's scaling of a table by quality, 1 to 100. */
function scaled(q: number[], quality: number): number[] {
	const s = quality < 50 ? 5000 / quality : 200 - quality * 2;
	return q.map((v) => Math.min(255, Math.max(1, Math.floor((v * s + 50) / 100))));
}

const COS = Array.from({ length: 8 }, (_, x) => Array.from({ length: 8 }, (_, u) => Math.cos(((2 * x + 1) * u * Math.PI) / 16) * (u ? 0.5 : Math.SQRT1_2 / 2) * 2));

/** The 8x8 forward DCT, in place, as T.81 A.3.3 defines it. */
function fdct(b: Float64Array, t: Float64Array): void {
	for (let y = 0; y < 8; y++)
		for (let u = 0; u < 8; u++) {
			let s = 0;
			for (let x = 0; x < 8; x++) s += b[y * 8 + x]! * COS[x]![u]!;
			t[y * 8 + u] = s / 2;
		}
	for (let u = 0; u < 8; u++)
		for (let v = 0; v < 8; v++) {
			let s = 0;
			for (let y = 0; y < 8; y++) s += t[y * 8 + u]! * COS[y]![v]!;
			b[v * 8 + u] = s / 2;
		}
}

/** A baseline JPEG of RGBA pixels (alpha ignored), quality 1 to 100. */
export function encodeJpeg(width: number, height: number, rgbaPixels: Uint8Array, quality = 85): Uint8Array {
	const qY = scaled(LUMA_Q, quality);
	const qC = scaled(CHROMA_Q, quality);
	const out = new Bytes();
	out.push(0xff, 0xd8);
	out.push(0xff, 0xe0);
	out.be16(16);
	out.bytes([0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0]);
	out.be16(1);
	out.be16(1);
	out.push(0, 0);
	for (const [id, q] of [[0, qY], [1, qC]] as const) {
		out.push(0xff, 0xdb);
		out.be16(67);
		out.byte(id);
		for (let k = 0; k < 64; k++) out.byte(q[ZIGZAG[k]!]!);
	}
	out.push(0xff, 0xc0);
	out.be16(17);
	out.byte(8);
	out.be16(height);
	out.be16(width);
	out.push(3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1);
	for (const [cls, h] of [[0x00, HUFF.dcLuma], [0x10, HUFF.acLuma], [0x01, HUFF.dcChroma], [0x11, HUFF.acChroma]] as const) {
		out.push(0xff, 0xc4);
		out.be16(3 + 16 + h.vals.length);
		out.byte(cls);
		out.bytes(h.bits);
		out.bytes(h.vals);
	}
	out.push(0xff, 0xda);
	out.be16(12);
	out.push(3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0);

	const dc = [codesOf(HUFF.dcLuma), codesOf(HUFF.dcChroma)];
	const ac = [codesOf(HUFF.acLuma), codesOf(HUFF.acChroma)];
	let acc = 0;
	let nacc = 0;
	const put = (code: number, len: number) => {
		acc = (acc << len) | (code & ((1 << len) - 1));
		nacc += len;
		while (nacc >= 8) {
			const b = (acc >>> (nacc - 8)) & 0xff;
			out.byte(b);
			if (b === 0xff) out.byte(0);
			nacc -= 8;
		}
		acc &= (1 << nacc) - 1;
	};
	const huff = (c: Codes, sym: number) => put(c.code[sym]!, c.len[sym]!);
	const magnitude = (v: number) => {
		let n = 0;
		for (let a = Math.abs(v); a; a >>= 1) n++;
		return n;
	};
	const block = new Float64Array(64);
	const tmp = new Float64Array(64);
	const pred = [0, 0, 0];
	for (let by = 0; by < height; by += 8)
		for (let bx = 0; bx < width; bx += 8)
			for (let comp = 0; comp < 3; comp++) {
				for (let y = 0; y < 8; y++)
					for (let x = 0; x < 8; x++) {
						const o = (Math.min(height - 1, by + y) * width + Math.min(width - 1, bx + x)) * 4;
						const r = rgbaPixels[o]!;
						const g = rgbaPixels[o + 1]!;
						const b = rgbaPixels[o + 2]!;
						block[y * 8 + x] = (comp === 0 ? 0.299 * r + 0.587 * g + 0.114 * b : comp === 1 ? -0.168736 * r - 0.331264 * g + 0.5 * b + 128 : 0.5 * r - 0.418688 * g - 0.081312 * b + 128) - 128;
					}
				fdct(block, tmp);
				const q = comp ? qC : qY;
				const t = comp ? 1 : 0;
				const zz = ZIGZAG.map((n) => Math.round(block[n]! / q[n]!));
				const diff = zz[0]! - pred[comp]!;
				pred[comp] = zz[0]!;
				const dn = magnitude(diff);
				huff(dc[t]!, dn);
				if (dn) put(diff < 0 ? diff - 1 : diff, dn);
				let run = 0;
				for (let k = 1; k < 64; k++) {
					const v = zz[k]!;
					if (!v) {
						run++;
						continue;
					}
					while (run > 15) {
						huff(ac[t]!, 0xf0);
						run -= 16;
					}
					const n = magnitude(v);
					huff(ac[t]!, (run << 4) | n);
					put(v < 0 ? v - 1 : v, n);
					run = 0;
				}
				if (run) huff(ac[t]!, 0);
			}
	if (nacc) put(0x7f, 8 - nacc);
	out.push(0xff, 0xd9);
	return out.done();
}
