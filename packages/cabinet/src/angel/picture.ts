import type { Picture } from "./png.js";

/**
 * Pictures on a machine's screen, for every machine: whether a template is where it should be,
 * where it is, and a hash of a rectangle to check. Screen angels and programs (the SPARC recipes
 * first) look at screens only through these, as RGBA pictures, so what they look for is the same
 * on any machine.
 */

export type Point = [x: number, y: number];

/**
 * A screen with pixels to look at. Before a machine draws its first frame, what it hands over may
 * have none (no data, no width); nothing is found on such a screen and nothing matches it.
 */
export const hasPixels = (p: Picture | null | undefined): p is Picture => !!p?.data && p.width > 0 && p.height > 0;
export type Rect = [x: number, y: number, w: number, h: number];

/** A template placed on the screen, with how far a color may be from its own and still match. */
export interface Placed {
	image?: Picture | undefined;
	at?: Point | undefined;
	channel?: number | undefined;
}

/**
 * The fraction of a template's opaque pixels that differ from the screen where it sits. Stops
 * counting once more than `give` of them differ, so an exact look fails at its first wrong pixel.
 */
export function mismatch(screen: Picture, look: Placed, give = 1): number {
	const { image, at } = look;
	if (!image || !at || !hasPixels(screen)) return 1;
	const near = look.channel ?? 0;
	const [x0, y0] = at;
	if (x0 < 0 || y0 < 0 || x0 + image.width > screen.width || y0 + image.height > screen.height) return 1;
	let opaque = 0;
	for (let t = 3; t < image.data.length; t += 4) if (image.data[t]! >= 128) opaque++;
	if (!opaque) return 1;
	const limit = give * opaque;
	let differ = 0;
	for (let y = 0; y < image.height; y++) {
		for (let x = 0; x < image.width; x++) {
			const t = (y * image.width + x) * 4;
			if (image.data[t + 3]! < 128) continue;
			const s = ((y0 + y) * screen.width + x0 + x) * 4;
			if (
				Math.abs(image.data[t]! - screen.data[s]!) > near ||
				Math.abs(image.data[t + 1]! - screen.data[s + 1]!) > near ||
				Math.abs(image.data[t + 2]! - screen.data[s + 2]!) > near
			) {
				differ++;
				if (differ > limit) return differ / opaque;
			}
		}
	}
	return differ / opaque;
}

/** FNV-1a of a rectangle's red, green and blue, as 8 hex digits: what a check compares. */
export function rectHash(p: Picture, [x0, y0, w, h]: Rect): string {
	let hash = 0x811c9dc5;
	if (!hasPixels(p)) return "";
	for (let y = y0; y < y0 + h; y++)
		for (let x = x0; x < x0 + w; x++) {
			const o = (y * p.width + x) * 4;
			for (let c = 0; c < 3; c++) hash = Math.imul(hash ^ (p.data[o + c] ?? 0), 0x01000193);
		}
	return (hash >>> 0).toString(16).padStart(8, "0");
}

/** A template's opaque pixels as x, y, color, in the order an exact search tries them. */
interface Prepared {
	x: Int32Array;
	y: Int32Array;
	rgb: Int32Array;
}

const prepared = new WeakMap<Picture, Prepared>();

/**
 * The opaque pixels, ordered so a wrong place fails soonest: first a few of the rarer color
 * spread over the template, then the commoner color's, then the rest in rows.
 */
function prepare(image: Picture): Prepared {
	const had = prepared.get(image);
	if (had) return had;
	const all: [number, number, number][] = [];
	const count = new Map<number, number>();
	for (let y = 0; y < image.height; y++)
		for (let x = 0; x < image.width; x++) {
			const t = (y * image.width + x) * 4;
			if (image.data[t + 3]! < 128) continue;
			const c = (image.data[t]! << 16) | (image.data[t + 1]! << 8) | image.data[t + 2]!;
			all.push([x, y, c]);
			count.set(c, (count.get(c) ?? 0) + 1);
		}
	const rare = all.filter((p) => count.get(p[2])! * 2 <= all.length);
	const common = all.filter((p) => count.get(p[2])! * 2 > all.length);
	const spread = (ps: typeof all, n: number) => (ps.length <= n ? ps : Array.from({ length: n }, (_, k) => ps[Math.floor((k * ps.length) / n)]!));
	const first = [...spread(rare, 8), ...spread(common, 8)];
	const seen = new Set(first);
	const order = [...first, ...all.filter((p) => !seen.has(p))];
	const p = { x: Int32Array.from(order, (q) => q[0]), y: Int32Array.from(order, (q) => q[1]), rgb: Int32Array.from(order, (q) => q[2]) };
	prepared.set(image, p);
	return p;
}

/**
 * Where a template is on the screen, searched within `rect` (the whole screen by default): the
 * top left corner of the first place it matches, or null. An exact search stops at a place's
 * first wrong pixel; with a tolerance or a channel `mismatch` judges each place.
 */
export function findPicture(screen: Picture, image: Picture, rect: Rect | null, tolerance = 0, channel = 0): Point | null {
	if (!hasPixels(screen)) return null;
	const [rx, ry, rw, rh] = rect ?? [0, 0, screen.width, screen.height];
	const { x: px, y: py, rgb } = prepare(image);
	if (!rgb.length) return null;
	const d = screen.data;
	const sw = screen.width;
	const exact = !tolerance && !channel;
	const look = { image, at: [0, 0] as Point, channel };
	for (let y = ry; y + image.height <= Math.min(screen.height, ry + rh); y++)
		for (let x = rx; x + image.width <= Math.min(sw, rx + rw); x++) {
			if (exact) {
				let k = 0;
				for (; k < rgb.length; k++) {
					const s = ((y + py[k]!) * sw + x + px[k]!) * 4;
					if (((d[s]! << 16) | (d[s + 1]! << 8) | d[s + 2]!) !== rgb[k]) break;
				}
				if (k === rgb.length) return [x, y];
				continue;
			}
			look.at = [x, y];
			if (mismatch(screen, look, tolerance) <= tolerance) return [x, y];
		}
	return null;
}
