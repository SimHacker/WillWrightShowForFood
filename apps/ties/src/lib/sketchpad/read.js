/**
 * Alex Warth's Sketchpad, read while it runs. His program is unmodified in a frame of its own
 * (static/sketchpad); this walks its live objects from outside, through what it puts on its window
 * (`app`, `drawing`, `persistence`), and says what is there in plain data for the page to draw.
 * Reading changes nothing. `movePoint`, `openDrawing` and `importState` write, and so does act.js.
 *
 * His build shortens class names, so an object's kind is told by its shape: an instance has a
 * master, an arc has a centre `c`, a line says whether it is a guide, and the rest are points.
 */

/** @typedef {{ x: number, y: number }} Position */
/** @typedef {'point' | 'line' | 'arc' | 'instance' | 'constraint'} Kind */
/**
 * @typedef {{ key: string, kind: Kind, name: string, text: string, points: string[], things: string[], at: Position, error?: number, master?: string }} Node
 *   points and things: the keys of what it refers to; at: where it is on the screen of the frame.
 */
/** @typedef {{ drawing: string, nodes: Node[], drawings: { id: string, count: number }[], error: number }} Look */

/** @type {WeakMap<object, number>} */
const numbers = new WeakMap();
/** @type {Record<string, number>} */
const last = {};
/** An object's number among its kind, given when it is first seen and kept. @param {string} kind @param {any} o */
function numberOf(kind, o) {
	let n = numbers.get(o);
	if (n === undefined) numbers.set(o, (n = last[kind] = (last[kind] ?? 0) + 1));
	return n;
}

/** Number from 1 again: the program was loaded afresh, and nothing of the old one is left. */
export function renumber() {
	for (const kind of Object.keys(last)) delete last[kind];
	live = new Map();
}

/** @param {any} t @returns {Kind} */
const kindOf = (t) => ('master' in t ? 'instance' : 'isGuide' in t ? 'line' : 'c' in t ? 'arc' : 'point');
const TITLE = { point: 'Point', line: 'Line', arc: 'Arc', instance: 'Instance', constraint: 'Constraint' };
const round = (/** @type {number} */ n) => (Math.abs(n) < 0.05 ? '0' : n.toFixed(1));

/** The live objects by key, from the last look. @type {Map<string, any>} */
let live = new Map();
/** @param {string} key */
export const liveObject = (key) => live.get(key);

/**
 * Where the program puts a position on its screen. It keeps that function to itself, but gives it
 * to whatever a drawing draws: so a drawing of one thing that draws nothing and keeps the function.
 * @param {any} drawing @returns {(p: Position) => Position}
 */
export function toScreen(drawing) {
	/** @type {any} */
	let found = (/** @type {Position} */ p) => p;
	const things = [{ render: (/** @type {any} */ transform) => (found = transform) }];
	drawing.render.call({ things, attachers: [], constraints: [], drawText() {} });
	return found;
}

/** @param {any} win the frame's window @returns {Look | null} null until the program is running */
export function look(win) {
	const app = win?.app;
	const drawing = app?.drawing?.();
	if (!drawing) return null;
	const screen = toScreen(drawing);
	/** @type {Map<string, Node>} */
	const nodes = new Map();
	/** @type {Map<string, any>} */
	const objects = new Map();

	const point = (/** @type {any} */ h) => {
		const key = `point ${numberOf('point', h)}`;
		if (!nodes.has(key)) {
			objects.set(key, h);
			nodes.set(key, { key, kind: 'point', name: `Point ${numberOf('point', h)}`, text: `${round(h.x)}, ${round(h.y)}`, points: [], things: [], at: screen(h) });
		}
		return key;
	};
	const thing = (/** @type {any} */ t) => {
		const kind = kindOf(t);
		if (kind === 'point') return point(t);
		const n = numberOf(kind, t);
		const key = `${kind} ${n}`;
		if (nodes.has(key)) return key;
		objects.set(key, t);
		const to = kind === 'line' ? [t.a, t.b] : kind === 'arc' ? [t.a, t.b, t.c] : [...t.attachers];
		const keys = to.map(point);
		const master = kind === 'instance' ? String(app.drawingId(t.master) ?? '?') : undefined;
		const text =
			kind === 'instance'
				? `of drawing ${master}, turned ${round((t.angle * 180) / Math.PI)}°, size ${round(t.size)}`
				: `${keys.map((k) => k.replace('point ', '')).join(' → ')}${t.isGuide ? ', a guide' : ''}`;
		nodes.set(key, { key, kind, name: `${TITLE[kind]} ${n}`, text, points: keys, things: [], at: screen(t), master });
		return key;
	};

	drawing.things.forEach(thing);
	drawing.attachers.forEach(point);
	let total = 0;
	drawing.constraints.constraints.forEach((/** @type {any} */ c) => {
		const n = numberOf('constraint', c);
		const key = `constraint ${n}`;
		objects.set(key, c);
		/** @type {string[]} */ const ps = [];
		/** @type {string[]} */ const ts = [];
		c.forEachHandle((/** @type {any} */ h) => ps.push(point(h)));
		c.forEachThing((/** @type {any} */ t) => kindOf(t) !== 'point' && ts.push(thing(t)));
		const error = Number(c.computeError()) || 0;
		total += error * error;
		const on = [...ps, ...ts].map((k) => /** @type {Node} */ (nodes.get(k)).at);
		const at = { x: on.reduce((s, p) => s + p.x, 0) / (on.length || 1), y: on.reduce((s, p) => s + p.y, 0) / (on.length || 1) };
		nodes.set(key, { key, kind: 'constraint', name: c.displayName, text: `off by ${round(error)}`, points: ps, things: ts, at, error });
	});
	live = objects;
	return {
		drawing: String(app.drawingId(drawing) ?? '?'),
		nodes: [...nodes.values()],
		drawings: Object.entries(app.drawings).map(([id, d]) => ({ id, count: [.../** @type {any} */ (d).things].length })),
		error: Math.sqrt(total)
	};
}

/** Put a point somewhere else, in the drawing's own units. @param {string} key @param {'x' | 'y'} axis @param {number} value */
export function movePoint(key, axis, value) {
	const h = live.get(key);
	if (h && Number.isFinite(value)) h[axis] = value;
}
/** Where a point is now. @param {string} key @returns {Position | null} */
export function pointAt(key) {
	const h = live.get(key);
	return h ? { x: h.x, y: h.y } : null;
}

/**
 * What the program finds at a place on its screen, by its own rule: a point before a line, the
 * nearest first. @param {any} win @param {Position} at @returns {string} its key, or ''
 */
export function keyAt(win, at) {
	win.app.pen.moveToScreenPos(at);
	const found = win.app.handle() ?? win.app.thing();
	return found ? `${kindOf(found)} ${numberOf(kindOf(found), found)}` : '';
}

/** @param {any} win @param {string} id */
export const openDrawing = (win, id) => win.app.switchToDrawing(id);

const SLOT = 'sketchpad-state';
/** Run `fn` with the program's one saved slot lent to it, then put back what the person had saved. @param {any} win @param {() => any} fn */
function borrowSlot(win, fn) {
	const kept = win.localStorage.getItem(SLOT);
	try {
		return fn();
	} finally {
		if (kept === null) win.localStorage.removeItem(SLOT);
		else win.localStorage.setItem(SLOT, kept);
	}
}
/** Every drawing, its constraints and the view, as the program saves them. @param {any} win @returns {string} */
export const exportState = (win) =>
	borrowSlot(win, () => {
		win.persistence.save();
		return JSON.stringify(JSON.parse(win.localStorage.getItem(SLOT)), null, 1);
	});
/** @param {any} win @param {string} json */
export function importState(win, json) {
	if (JSON.parse(json)?.version !== 1) throw new Error('This is not a Sketchpad file.');
	borrowSlot(win, () => {
		win.localStorage.setItem(SLOT, json);
		win.persistence.load();
	});
}
