import assert from "node:assert/strict";
import { test } from "node:test";
import { encodeGif, encodeJpeg, rgba, shrink, type Indexed } from "./images.js";

/** A GIF's one image back as indexes: the reader the guests' browsers have, in brief. */
function decodeGif(g: Uint8Array): Indexed {
	assert.equal(String.fromCharCode(...g.subarray(0, 6)), "GIF87a");
	const width = g[6]! | (g[7]! << 8);
	const height = g[8]! | (g[9]! << 8);
	const bits = (g[10]! & 7) + 1;
	const palette = g.slice(13, 13 + (3 << bits));
	let at = 13 + (3 << bits);
	assert.equal(g[at], 0x2c);
	at += 10;
	const min = g[at++]!;
	const data: number[] = [];
	while (g[at]) {
		const n = g[at]!;
		data.push(...g.subarray(at + 1, at + 1 + n));
		at += n + 1;
	}
	assert.equal(g[at + 1], 0x3b);
	const clear = 1 << min;
	const pixels: number[] = [];
	let size = min + 1;
	let table: number[][] = [];
	const reset = () => {
		table = Array.from({ length: clear + 2 }, (_, i) => [i]);
		size = min + 1;
	};
	reset();
	let bit = 0;
	let prev: number[] | null = null;
	for (;;) {
		let code = 0;
		for (let i = 0; i < size; i++, bit++) code |= ((data[bit >> 3]! >> (bit & 7)) & 1) << i;
		if (code === clear) {
			reset();
			prev = null;
			continue;
		}
		if (code === clear + 1) break;
		const entry: number[] = code < table.length ? table[code]! : [...prev!, prev![0]!];
		pixels.push(...entry);
		if (prev && table.length < 4096) table.push([...prev, entry[0]!]);
		if (table.length === 1 << size && size < 12) size++;
		prev = entry;
	}
	return { width, height, pixels: Uint8Array.from(pixels), palette };
}

function noise(width: number, height: number, colors: number): Indexed {
	let seed = 1;
	const pixels = Uint8Array.from({ length: width * height }, (_, i) => ((seed = (seed * 1103515245 + 12345) >>> 0) >>> 16) % (i % 97 < 60 ? colors : 3));
	const palette = Uint8Array.from({ length: colors * 3 }, (_, i) => (i * 37) & 255);
	return { width, height, pixels, palette };
}

test("GIF: indexes and colors as they were, through clears of a full table, 2 to 256 colors", () => {
	for (const [w, h, colors] of [[1, 1, 2], [37, 11, 2], [200, 150, 16], [640, 480, 256]] as const) {
		const img = noise(w, h, colors);
		const back = decodeGif(encodeGif(img));
		assert.equal(back.width, w);
		assert.equal(back.height, h);
		assert.deepEqual(back.pixels, img.pixels);
		assert.deepEqual(back.palette.subarray(0, colors * 3), img.palette);
	}
});

test("shrink: every nth pixel, same palette", () => {
	const img: Indexed = { width: 4, height: 2, pixels: Uint8Array.of(1, 2, 3, 4, 5, 6, 7, 8), palette: Uint8Array.of(0, 0, 0) };
	assert.deepEqual(shrink(img, 2), { width: 2, height: 1, pixels: Uint8Array.of(1, 3), palette: img.palette });
});

test("JPEG: markers in order, Annex K tables whole, no 0xFF unstuffed in the scan", () => {
	const img = noise(37, 19, 16);
	const j = encodeJpeg(img.width, img.height, rgba(img));
	assert.deepEqual([...j.subarray(0, 4)], [0xff, 0xd8, 0xff, 0xe0]);
	assert.deepEqual([...j.subarray(-2)], [0xff, 0xd9]);
	const markers: number[] = [];
	let at = 2;
	while (at < j.length && j[at] === 0xff && j[at + 1] !== 0xda) {
		markers.push(j[at + 1]!);
		at += 2 + ((j[at + 2]! << 8) | j[at + 3]!);
	}
	assert.deepEqual(markers, [0xe0, 0xdb, 0xdb, 0xc0, 0xc4, 0xc4, 0xc4, 0xc4]);
	at += 2 + ((j[at + 2]! << 8) | j[at + 3]!);
	for (let i = at; i < j.length - 2; i++) if (j[i] === 0xff) assert.equal(j[i + 1], 0, `0xFF at ${i} not stuffed`);
});
