/**
 * Zork's map: exits paired into passages, and where to draw each room. A passage leaves a room by
 * one way and comes into the next by another, and in Zork the two often don't line up: west out of
 * one room and north back again. So a passage keeps both ways, and is drawn as a bend between them.
 */
import type { DungeonExit, DungeonRoom, Way } from "./types.js";

export type Point = { x: number; y: number };

/** Which side of a room each way leaves by, y down. UP and DOWN take a corner; the rest have no side. */
export const SIDES: Record<Way, Point | null> = {
	NORTH: { x: 0, y: -1 }, SOUTH: { x: 0, y: 1 }, EAST: { x: 1, y: 0 }, WEST: { x: -1, y: 0 },
	NE: { x: 1, y: -1 }, NW: { x: -1, y: -1 }, SE: { x: 1, y: 1 }, SW: { x: -1, y: 1 },
	UP: { x: 0.5, y: -1 }, DOWN: { x: -0.5, y: 1 }, ENTER: null, EXIT: null, CROSS: null, LAUNC: null, LAND: null,
};
const BACK: Partial<Record<Way, Way>> = { NORTH: "SOUTH", SOUTH: "NORTH", EAST: "WEST", WEST: "EAST", NE: "SW", SW: "NE", NW: "SE", SE: "NW", UP: "DOWN", DOWN: "UP", ENTER: "EXIT", EXIT: "ENTER", LAUNC: "LAND", LAND: "LAUNC" };

/** `out` leaves `from`; `back` leaves `to`, or is null when there is no way back. */
export type Passage = { id: string; from: string; to: string; out: DungeonExit; back: DungeonExit | null };

/** How well two exits make one passage: the opposite way first, then a way with a side at all. */
const fit = (a: DungeonExit, b: DungeonExit) => (BACK[a.way] === b.way ? 4 : 0) + (SIDES[a.way] ? 1 : 0) + (SIDES[b.way] ? 1 : 0) + ((a.door ?? a.flag) === (b.door ?? b.flag) ? 1 : 0);

/** Without the ways that have no side, where one that has a side goes to the same place on the same terms. */
const once = (exits: DungeonExit[]) => exits.filter((e) => SIDES[e.way] || !exits.some((x) => SIDES[x.way] && x.door === e.door && x.flag === e.flag));

/**
 * Every exit that leads somewhere, two to a passage where there is a way back. An exit that only
 * repeats a passage already there, as ENTER repeats WEST at the kitchen window, is left out.
 */
export function passages(rooms: DungeonRoom[]): Passage[] {
	const out: Passage[] = [];
	const byId = new Map(rooms.map((r) => [r.id, r]));
	const done = new Set<string>();
	for (const a of rooms)
		for (const to of new Set(a.exits.map((e) => e.to))) {
			const b = to ? byId.get(to) : undefined;
			const pair = [a.id, to].sort().join(" ");
			if (!b || done.has(pair)) continue;
			done.add(pair);
			const add = (from: DungeonRoom, o: DungeonExit, dest: DungeonRoom, back: DungeonExit | null) => out.push({ id: `${from.id} ${o.way} ${dest.id}`, from: from.id, to: dest.id, out: o, back });
			const there = once(a.exits.filter((e) => e.to === b.id));
			if (a === b) {
				for (const e of there) add(a, e, a, null);
				continue;
			}
			const here = once(b.exits.filter((e) => e.to === a.id));
			const taken = new Set<DungeonExit>();
			const best = there.flatMap((x) => here.map((y) => ({ x, y, n: fit(x, y) }))).sort((p, q) => q.n - p.n);
			for (const { x, y } of best) if (!taken.has(x) && !taken.has(y)) (taken.add(x), taken.add(y), add(a, x, b, y));
			for (const e of there) if (!taken.has(e)) (taken.add(e), add(a, e, b, null));
			for (const e of here) if (!taken.has(e)) (taken.add(e), add(b, e, a, null));
		}
	return out;
}

export const CELL = { w: 150, h: 92 };
export const BOX = { w: 104, h: 44 };

export const centre = (at: Point): Point => ({ x: at.x * CELL.w, y: at.y * CELL.h });

/** Where a way leaves a room's box, and the direction it goes; ways with no side aim at the other room. */
export function port(at: Point, way: Way | null, toward: Point): { p: Point; d: Point } {
	const c = centre(at), t = centre(toward);
	let side = way && SIDES[way];
	if (!side) {
		const dx = t.x - c.x, dy = t.y - c.y;
		side = Math.abs(dx) * BOX.h > Math.abs(dy) * BOX.w ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
	}
	const n = Math.hypot(side.x, side.y);
	return { p: { x: c.x + (side.x * BOX.w) / 2, y: c.y + (side.y * BOX.h) / 2 }, d: { x: side.x / n, y: side.y / n } };
}

/** A passage as a curve: out of one room by its way, and into the other by the way back. */
export function curve(p: Passage, a: Point, b: Point): { d: string; mid: Point; end: Point; angle: number } {
	const from = port(a, p.out.way, b);
	if (p.from === p.to) {
		// Back where you started: a loop at that side.
		const { p: s, d } = from, r = 20, side = { x: -d.y, y: d.x };
		const c1 = { x: s.x + d.x * 2 * r + side.x * r, y: s.y + d.y * 2 * r + side.y * r }, c2 = { x: s.x + d.x * 2 * r - side.x * r, y: s.y + d.y * 2 * r - side.y * r };
		return { d: `M${xy(s)}C${xy(c1)} ${xy(c2)} ${xy(s)}`, mid: { x: s.x + d.x * 1.5 * r, y: s.y + d.y * 1.5 * r }, end: s, angle: Math.atan2(-d.y, -d.x) };
	}
	const to = port(b, p.back?.way ?? null, a);
	const reach = Math.min(120, Math.max(18, Math.hypot(to.p.x - from.p.x, to.p.y - from.p.y) * 0.45));
	const c1 = { x: from.p.x + from.d.x * reach, y: from.p.y + from.d.y * reach };
	const c2 = { x: to.p.x + to.d.x * reach, y: to.p.y + to.d.y * reach };
	const half = (k: "x" | "y") => (from.p[k] + 3 * c1[k] + 3 * c2[k] + to.p[k]) / 8;
	return { d: `M${xy(from.p)}C${xy(c1)} ${xy(c2)} ${xy(to.p)}`, mid: { x: half("x"), y: half("y") }, end: to.p, angle: Math.atan2(-to.d.y, -to.d.x) };
}
const xy = (p: Point) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
