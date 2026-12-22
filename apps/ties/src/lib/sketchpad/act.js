/**
 * Commands on Alex Warth's Sketchpad from outside, for the page's pie menus. Each is his own
 * command, the one his keys give, aimed by putting his pen on the thing first. A line under
 * another line is aimed at where his program finds it and not the other.
 */
import { liveObject, openDrawing, toScreen } from './read.js';

/** @typedef {{ x: number, y: number }} Position */

/** Places on a thing, the likeliest first, in the drawing's units. @param {any} t @returns {Position[]} */
function placesOn(t) {
	if ('isGuide' in t) return [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8].map((k) => ({ x: t.a.x + (t.b.x - t.a.x) * k, y: t.a.y + (t.b.y - t.a.y) * k }));
	if ('c' in t) {
		const r = Math.hypot(t.a.x - t.c.x, t.a.y - t.c.y);
		return Array.from({ length: 24 }, (_, i) => ({ x: t.c.x + r * Math.cos((i * Math.PI) / 12), y: t.c.y + r * Math.sin((i * Math.PI) / 12) }));
	}
	const w = 'master' in t ? t.size / 4 : 0;
	return [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: -w, y: 0 }, { x: 0, y: w }, { x: 0, y: -w }].map((d) => ({ x: t.x + d.x, y: t.y + d.y }));
}

/** Put the pen on a thing. @param {any} win @param {string} key @returns {boolean} false when something else is in the way everywhere */
function aim(win, key) {
	const t = liveObject(key);
	if (!t) return false;
	const drawing = win.app.drawing();
	const screen = toScreen(drawing);
	const isPoint = key.startsWith('point ');
	for (const p of placesOn(t)) {
		if ((isPoint ? drawing.handleAt(p) : drawing.thingAt(p)) !== t) continue;
		win.app.pen.moveToScreenPos(screen(p));
		return true;
	}
	return false;
}

/** His commands that act on what the pen is on, by our names for them. */
const COMMANDS = /** @type {const} */ ({
	level: 'horizontalOrVertical',
	length: 'fixedDistance',
	place: 'fixedPoint',
	weight: 'weight',
	attacher: 'toggleAttacher',
	size: 'fullSize',
	dismember: 'dismember',
	delete: 'del'
});

/** @typedef {keyof typeof COMMANDS} Command */

/** One command on each of these things. @param {any} win @param {Command} command @param {string[]} keys @returns {string} what went wrong, or '' */
export function act(win, command, keys) {
	const missed = keys.filter((key) => {
		if (!aim(win, key)) return true;
		win.app[COMMANDS[command]]();
		return false;
	});
	return missed.length ? `Something else is on top of ${missed.join(', ')}` : '';
}

/** Lines made the same length as the first. @param {any} win @param {string[]} keys */
export function equal(win, keys) {
	win.app.endEqualLength();
	const missed = keys.filter((key) => !aim(win, key) || (win.app.moreEqualLength(), false));
	win.app.endEqualLength();
	return missed.length ? `Something else is on top of ${missed.join(', ')}` : '';
}

/** Where everything in the drawing was before `pose`, to put back. @type {{ drawing: any, was: [any, { x: number, y: number, angle?: number, size?: number }][] } | null} */
let before = null;

/**
 * Turn and scale these instances about their middles, from how they were when this first was
 * called: again with other numbers it starts from there again, so a menu can show what it would
 * do as the pointer moves. `settle` ends it, keeping what is shown or putting everything back.
 * @param {any} win @param {string[]} keys @param {number} degrees clockwise @param {number} by
 */
export function pose(win, keys, degrees, by) {
	const drawing = win.app.drawing();
	const things = keys.map(liveObject).filter(Boolean);
	if (before) putBack();
	else {
		const was = new Map();
		const note = (/** @type {any} */ t) => was.set(t, 'master' in t ? { x: t.x, y: t.y, angle: t.angle, size: t.size } : { x: t.x, y: t.y });
		drawing.things.forEach((/** @type {any} */ t) => ('master' in t && note(t), t.forEachHandle(note)));
		before = { drawing, was: [...was] };
	}
	const a = (-degrees * Math.PI) / 180;
	const [c, s] = [Math.cos(a) * by, Math.sin(a) * by];
	for (const t of things) {
		t.angle += a;
		t.size *= by;
		for (const h of t.attachers) {
			const [x, y] = [h.x - t.x, h.y - t.y];
			h.x = t.x + x * c - y * s;
			h.y = t.y + x * s + y * c;
		}
	}
}
function putBack() {
	for (const [t, was] of before?.was ?? []) Object.assign(t, was);
}
/** @param {any} _win @param {boolean} keep */
export function settle(_win, keep) {
	if (!keep) putBack();
	before = null;
}

/**
 * The opposite of his dismember: these things become the master in an empty drawing, with an
 * instance of it where they were. A point they share with something left behind, or that a
 * constraint from outside holds, becomes an attacher, so everything stays joined. What fixes a
 * point or hangs a weight on it stays outside, holding the instance.
 * @param {any} win @param {string[]} keys lines, arcs and instances @param {string} id the empty drawing @returns {string} what went wrong, or ''
 */
export function remember(win, keys, id) {
	const { app } = win;
	const drawing = app.drawing();
	const inside = new Set(keys.map(liveObject).filter(Boolean));
	if (!inside.size) return 'There is nothing here to remember. Select some lines first.';
	const all = Object.values(app.drawings);
	const used = new Set(all.flatMap((d) => [...d.things].map((t) => t.master)));
	const master = app.drawings[id];
	if (!master.isEmpty()) return `Drawing ${id} has something in it already. Copy To can add to it.`;
	if (used.has(master)) return `Drawing ${id} is empty, but something is still an instance of it.`;
	master.clear();

	/** @param {(h: any) => void} fn @param {boolean} within */
	const handles = (fn, within) => [...drawing.things].forEach((t) => inside.has(t) === within && t.forEachHandle(fn));
	const ours = new Set();
	const theirs = new Set(drawing.attachers);
	handles((h) => ours.add(h), true);
	handles((h) => theirs.add(h), false);
	const joints = new Set([...ours].filter((h) => theirs.has(h)));
	/** @type {any[]} */
	const moving = [];
	for (const c of [...drawing.constraints.constraints]) {
		/** @type {any[]} */ const on = [];
		let whole = true;
		let names = false; // a thing, which it must stay with
		// An instance's joint also names the point in its master, which is in neither.
		c.forEachHandle((/** @type {any} */ h) => (ours.has(h) || theirs.has(h)) && on.push(h));
		c.forEachThing((/** @type {any} */ t) => ((whole &&= inside.has(t) || ours.has(t)), (names ||= inside.has(t))));
		const worldly = /^(fixed point|weight)$/.test(c.displayName);
		if (whole && !worldly && on.every((h) => ours.has(h)) && (names || !on.length || !on.every((h) => theirs.has(h)))) moving.push(c);
		else for (const h of on) if (ours.has(h)) joints.add(h);
	}

	drawing.things = drawing.things.filter((/** @type {any} */ t) => !inside.has(t));
	for (const c of moving) drawing.constraints.remove(c);
	/** The point left outside, by the one in the master. */
	const outside = new Map();
	for (const h of joints) {
		const own = new h.constructor({ x: h.x, y: h.y });
		outside.set(own, h);
		for (const t of inside) t.replaceHandle(h, own);
		for (const c of moving) c.replaceHandle(h, own);
	}
	for (const t of [...inside].reverse()) master.things.unshift(t);
	for (const c of moving.reverse()) master.constraints.add(c);
	const { topLeft, bottomRight } = master.boundingBox();
	const at = { x: (topLeft.x + bottomRight.x) / 2, y: (topLeft.y + bottomRight.y) / 2 };
	master.center();
	for (const own of outside.keys()) app.addAttacher(master, own);
	const instance = drawing.addInstance(master, at, master.size, 0);
	const ends = [...instance.attachers];
	[...master.attachers].forEach((own, i) => drawing.replaceHandle(ends[i], outside.get(own)));
	return '';
}

/**
 * Copy things from one drawing to another, with the constraints that are wholly among them.
 * @param {any[]} things @param {any} from @param {any} to @param {{ x: number, y: number }} by how far to move them
 */
function copyThings(things, from, to, by) {
	const moved = (/** @type {any} */ p) => ({ x: p.x + by.x, y: p.y + by.y });
	const points = new Map();
	const copies = new Map();
	const instances = things.filter((t) => 'master' in t);
	for (const t of things.filter((t) => !('master' in t)).reverse()) {
		const arc = 'c' in t;
		const n = arc ? to.addArc(moved(t.a), moved(t.b), moved(t.c)) : to.addLine(moved(t.a), moved(t.b), t.isGuide);
		for (const k of arc ? ['a', 'b', 'c'] : ['a', 'b']) points.set(t[k], n[k]);
		copies.set(t, n);
	}
	for (const t of instances.reverse()) {
		const n = to.addInstance(t.master, moved(t), t.size, t.angle);
		copies.set(t, n);
		const ends = [...n.attachers];
		[...t.attachers].forEach((h, i) => {
			if (points.has(h)) to.replaceHandle(ends[i], points.get(h));
			else {
				Object.assign(ends[i], moved(h));
				points.set(h, ends[i]);
			}
		});
	}
	for (const c of [...from.constraints.constraints].reverse()) {
		if (c.displayName === 'instance point') continue; // addInstance made these
		let whole = true;
		c.forEachHandle((/** @type {any} */ h) => (whole &&= points.has(h)));
		c.forEachThing((/** @type {any} */ t) => (whole &&= copies.has(t) || points.has(t)));
		if (whole) to.constraints.add(c.map(copies, points, moved));
	}
}

/** Copy these things into another drawing, beside whatever is in it. @param {any} win @param {string[]} keys @param {string} id @returns {string} what went wrong, or '' */
export function copyTo(win, keys, id) {
	const drawing = win.app.drawing();
	const target = win.app.drawings[id];
	const chosen = new Set(keys.map(liveObject));
	const things = [...drawing.things].filter((t) => chosen.has(t));
	if (things.some((t) => t.master?.contains(target))) return `Drawing ${id} would be inside itself.`;
	const scrap = new drawing.constructor();
	copyThings(things, drawing, scrap, { x: 0, y: 0 });
	scrap.center();
	let by = { x: 0, y: 0 };
	if (!target.isEmpty()) {
		const [old, add] = [target.boundingBox(), scrap.boundingBox()];
		const wide = add.bottomRight.x - add.topLeft.x;
		by = { x: old.bottomRight.x + wide * 0.6 + 20, y: (old.topLeft.y + old.bottomRight.y) / 2 };
	}
	copyThings([...scrap.things], scrap, target, by);
	target.center();
	return '';
}

/** Copy all of another drawing into this one, as plain lines and points: an instance, dismembered at once. @param {any} win @param {string} id @param {Position | null} at on the frame's screen */
export function copyFrom(win, id, at) {
	const { app } = win;
	const source = app.drawings[id];
	if (source.contains(app.drawing())) return `Drawing ${id} has this one inside it.`;
	app.pen.moveToScreenPos(at ?? { x: win.innerWidth / 2, y: win.innerHeight / 2 });
	const { topLeft, bottomRight } = source.boundingBox();
	const { x, y } = app.pen.pos;
	copyThings([...source.things], source, app.drawing(), { x: x - (topLeft.x + bottomRight.x) / 2, y: y - (topLeft.y + bottomRight.y) / 2 });
	return '';
}

/**
 * Knock these things' points a little out of place, all but the fixed ones, and turn an instance a
 * little: something for the solver to put right.
 * @param {any} win @param {string[]} keys @param {number} seed the same one knocks them the same way
 */
export function misremember(win, keys, seed) {
	const { app } = win;
	const random = () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const fixed = new Set();
	app.drawing().constraints.forEach((/** @type {any} */ c) => c.displayName === 'fixed point' && c.forEachHandle((/** @type {any} */ h) => fixed.add(h)));
	const points = new Set();
	const off = () => (random() < 0.5 ? -1 : 1) * (10 + random() * 20);
	for (const t of keys.map(liveObject).filter(Boolean)) {
		t.forEachHandle((/** @type {any} */ h) => fixed.has(h) || points.add(h));
		if ('master' in t) t.angle += off() / 100;
	}
	for (const h of points) h.moveBy(off(), off());
	return points.size || keys.some((k) => k.startsWith('instance ')) ? '' : 'Every point of it is fixed. It remembers perfectly.';
}

/** @param {any} win @param {string} key */
export const removeConstraint = (win, key) => win.app.drawing().constraints.remove(liveObject(key));

/** Put another drawing in this one, where the menu was opened. @param {any} win @param {string} id @param {Position | null} at on the frame's screen */
export function insert(win, id, at) {
	win.app.pen.moveToScreenPos(at ?? { x: win.innerWidth / 2, y: win.innerHeight / 2 });
	win.app.instantiate(id);
}
/** @param {any} win @param {'reCenter' | 'copy' | 'paste' | 'toggleAutoSolve' | 'toggleConstraintList'} command @param {Position | null} at */
export function general(win, command, at) {
	if (at) win.app.pen.moveToScreenPos(at);
	win.app[command]();
}
export { openDrawing };
