// Engelbart's keyset and mouse as solids, in millimetres: x right, y away from the hands, z up.
// The keyset is from Eric Schlaepfer's measurements of an original
// (https://github.com/schlae/engelbart-keyset). The mouse is by eye from photographs of two
// originals, to the 4 by 2.75 by 2.5 inches in RR Auction's catalogue, until one is measured.

/** @typedef {{ id: string, color: number[], tris: Float32Array, at?: number[] }} Part */

/** Triangles with flat normals: x y z nx ny nz, three to a triangle. */
class Solid {
	/** @type {number[]} */
	out = [];

	/** @param {number[]} a @param {number[]} b @param {number[]} c */
	tri(a, b, c) {
		const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
		const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
		const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
		const l = Math.hypot(n[0], n[1], n[2]);
		if (l < 1e-9) return this;
		for (const p of [a, b, c]) this.out.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l);
		return this;
	}

	/** Rings of points, each joined to the next, the first and last closed. Counterclockwise from the end they climb to. @param {number[][][]} rings */
	loft(rings) {
		const n = rings[0].length;
		for (let r = 0; r + 1 < rings.length; r++)
			for (let i = 0; i < n; i++) {
				const j = (i + 1) % n;
				this.tri(rings[r][i], rings[r][j], rings[r + 1][j]);
				this.tri(rings[r][i], rings[r + 1][j], rings[r + 1][i]);
			}
		const cap = (/** @type {number[][]} */ ring, /** @type {boolean} */ up) => {
			const mid = [0, 1, 2].map((k) => ring.reduce((s, p) => s + p[k], 0) / n);
			for (let i = 0; i < n; i++) {
				const [a, b] = [ring[i], ring[(i + 1) % n]];
				if (up) this.tri(mid, a, b);
				else this.tri(mid, b, a);
			}
		};
		cap(rings[0], false);
		cap(rings[rings.length - 1], true);
		return this;
	}

	get tris() {
		return new Float32Array(this.out);
	}
}

/** A rectangle with round corners, counterclockwise from above. */
function outline(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ r, steps = 5) {
	const pts = [];
	for (const [cx, cy, a0] of [
		[x1 - r, y0 + r, -90],
		[x1 - r, y1 - r, 0],
		[x0 + r, y1 - r, 90],
		[x0 + r, y0 + r, 180]
	])
		for (let i = 0; i <= steps; i++) {
			const a = ((a0 + (90 * i) / steps) * Math.PI) / 180;
			pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
		}
	return pts;
}

/** A slab with round corners and its top edge eased by `ease`. */
function slab(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, r = 2, ease = 0) {
	const at = (/** @type {number} */ inset, /** @type {number} */ z) => outline(x0 + inset, x1 - inset, y0 + inset, y1 - inset, Math.max(0.3, r - inset)).map(([x, y]) => [x, y, z]);
	const rings = [at(0, z0)];
	if (ease)
		for (let i = 0; i <= 4; i++) {
			const a = (i / 4) * (Math.PI / 2);
			rings.push(at(ease * (1 - Math.cos(a)), z1 - ease + ease * Math.sin(a)));
		}
	else rings.push(at(0, z1));
	return new Solid().loft(rings).tris;
}

/** A cylinder along an axis: 0 x, 1 y, 2 z. */
function rod(/** @type {number[]} */ c, /** @type {number} */ r, /** @type {number} */ half, axis = 2, n = 28) {
	const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
	const ring = (/** @type {number} */ k, /** @type {number} */ rad) =>
		Array.from({ length: n }, (_, i) => {
			const a = (i / n) * 2 * Math.PI;
			const p = [0, 0, 0];
			p[axis] = c[axis] + k;
			p[u] = c[u] + rad * Math.cos(a);
			p[v] = c[v] + rad * Math.sin(a);
			return p;
		});
	return new Solid().loft([ring(-half, r), ring(half, r)]).tris;
}

/** Several solids as one part. @param {Float32Array[]} all */
function join(...all) {
	const out = new Float32Array(all.reduce((n, t) => n + t.length, 0));
	let at = 0;
	for (const t of all) {
		out.set(t, at);
		at += t.length;
	}
	return out;
}

const CREAM = [0.93, 0.9, 0.79];
const PLATE = [0.8, 0.77, 0.63];
const BLACK = [0.1, 0.1, 0.12];
const STEEL = [0.72, 0.74, 0.77];
const CORK = [0.45, 0.29, 0.2];

/** The keys, by the bit each adds to the chord: 25.4 mm apart, 19 wide, 139 long, 6.35 thick. */
export const KEY_PITCH = 25.4;
/** Where the keys turn, and how far their free ends go down. */
export const KEY_PIVOT = { y: 24, z: 12 };
export const KEY_DROP = 0.035;

/** @returns {Part[]} */
export function keysetParts() {
	const parts = [
		{ id: 'plate', color: PLATE, tris: slab(-63.5, 63.5, -92, 42, 2, 3.6, 1.5) },
		{ id: 'cork', color: CORK, tris: slab(-63, 63, -91.5, 41.5, 0, 2, 1.5) },
		{ id: 'cover', color: CREAM, tris: slab(-63.5, 63.5, -1.7, 42, 3.6, 30, 5, 4) },
		{ id: 'screws', color: STEEL, tris: join(rod([-35, 21, 30], 3.4, 0.7), rod([35, 21, 30], 3.4, 0.7)) }
	];
	[16, 8, 4, 2, 1].forEach((bit, i) => {
		const x = (i - 2) * KEY_PITCH;
		// About its own pivot, so a press is a turn.
		parts.push({ id: `key-${bit}`, color: CREAM, tris: slab(x - 9.5, x + 9.5, -113, 25, -3.2, 3.15, 2.5, 0.8), at: [0, KEY_PIVOT.y, KEY_PIVOT.z] });
	});
	return parts;
}

/** The mouse's wheels: each stands in its slot with its edge at the desk. `x` rolls left and right, `y` away and back. */
export const WHEELS = {
	x: { at: [-8, -40, 13.3], axis: 1 },
	y: { at: [24, 14, 13.3], axis: 0 }
};

/** Sections with more between them, on a curve through the ones given. @param {number[][][]} rings */
function smooth(rings, steps = 5) {
	const out = [];
	for (let i = 0; i + 1 < rings.length; i++) {
		const [a, b, c, d] = [rings[Math.max(0, i - 1)], rings[i], rings[i + 1], rings[Math.min(rings.length - 1, i + 2)]];
		for (let s = 0; s < steps; s++) {
			const t = s / steps;
			out.push(
				b.map((q, k) =>
					q.map((_, j) => {
						const [p0, p1, p2, p3] = [a[k][j], b[k][j], c[k][j], d[k][j]];
						return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
					})
				)
			);
		}
	}
	out.push(rings[rings.length - 1]);
	return out;
}

/** @param {number} radius the wheels', millimetres @returns {Part[]} */
export function mouseParts(radius) {
	// Sections from the back, under the palm, to the front, where the buttons are.
	const section = (/** @type {number} */ y, /** @type {number} */ h, /** @type {number} */ w, r = 9) =>
		outline(-w, w, 4, h, Math.min(r, (h - 4) / 2.2)).map(([x, z]) => [x, y, z]);
	// Lofted from front to back, which is counterclockwise as they climb toward the hand.
	const body = new Solid().loft(smooth([
		section(51, 54, 31),
		section(49.5, 58, 34),
		section(44, 61, 35),
		section(16, 61, 35),
		section(2, 58, 35),
		section(-14, 51, 35),
		section(-30, 40, 34.5),
		section(-42, 29, 33.5),
		section(-49, 20, 32),
		section(-51, 16, 29)
	]));
	// Open underneath, where the plate goes, so the wheels show in their slots.
	const shell = new Float32Array(body.out.length);
	let kept = 0;
	for (let i = 0; i < body.out.length; i += 18) {
		const t = body.out.slice(i, i + 18);
		if (t[5] < -0.9 && Math.max(t[2], t[8], t[14]) < 5) continue;
		shell.set(t, kept);
		kept += 18;
	}
	const wheel = (/** @type {{ at: number[], axis: number }} */ w) => {
		const [u, v] = [(w.axis + 1) % 3, (w.axis + 2) % 3];
		// A paint mark near the edge, so the turning shows.
		const mark = [0, 0, 0];
		mark[u] = radius * 0.72;
		mark[v] = 0;
		return { disc: rod([0, 0, 0], radius, 0.8, w.axis, 48), mark: rod(mark, radius * 0.14, 1.1, w.axis, 14) };
	};
	const x = wheel(WHEELS.x);
	const y = wheel(WHEELS.y);
	return [
		{ id: 'body', color: CREAM, tris: shell.subarray(0, kept) },
		// The plate, cut into bars around the two slots.
		{
			id: 'base',
			color: BLACK,
			tris: join(
				slab(-34, 34, -34, -8, 2.2, 4.4, 1),
				slab(-34, 18, -8, 36, 2.2, 4.4, 1),
				slab(30, 34, -8, 36, 2.2, 4.4, 1),
				slab(-34, 34, 36, 50, 2.2, 4.4, 4),
				slab(-32, -27, -46, -34, 2.2, 4.4, 1),
				slab(11, 32, -46, -34, 2.2, 4.4, 1),
				slab(-28, 28, -50, -46, 2.2, 4.4, 1)
			)
		},
		{ id: 'foot', color: STEEL, tris: rod([-20, 34, 1.7], 3, 1.7) },
		{ id: 'label', color: [0.55, 0.6, 0.75], tris: slab(-26, 14, -12, 8, 1.9, 2.3, 0.5) },
		{ id: 'wheel-x', color: STEEL, tris: x.disc, at: WHEELS.x.at },
		{ id: 'mark-x', color: [0.85, 0.2, 0.15], tris: x.mark, at: WHEELS.x.at },
		{ id: 'wheel-y', color: STEEL, tris: y.disc, at: WHEELS.y.at },
		{ id: 'mark-y', color: [0.85, 0.2, 0.15], tris: y.mark, at: WHEELS.y.at },
		{ id: 'button-4', color: [0.2, 0.12, 0.13], tris: rod([-19, 39, 63.5], 6, 3.4) },
		{ id: 'button-2', color: [0.48, 0.52, 0.56], tris: rod([0, 39, 63.5], 6, 3.4) },
		{ id: 'button-1', color: [0.2, 0.12, 0.13], tris: rod([19, 39, 63.5], 6, 3.4) }
	];
}

/** @param {number} x0 @param {number} x1 @param {number} y0 @param {number} y1 @returns {Part} */
export const deskPart = (x0, x1, y0, y1) => ({ id: 'desk', color: [0.27, 0.23, 0.2], tris: slab(x0, x1, y0, y1, -6, 0, 8) });
