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

/** @param {any} win @param {string} key @param {number} degrees anticlockwise */
export const turn = (win, key, degrees) => aim(win, key) && win.app.rotateInstanceBy((degrees * Math.PI) / 180);
/** @param {any} win @param {string} key @param {number} by */
export const scale = (win, key, by) => aim(win, key) && win.app.scaleInstanceBy(by);

/** @param {any} win @param {string} key */
export const removeConstraint = (win, key) => win.app.drawing().constraints.remove(liveObject(key));

/** Solve as holding the space bar for a second would. @param {any} win */
export function solve(win) {
	let left = 60;
	const step = () => {
		win.app.solve();
		if (--left > 0) requestAnimationFrame(step);
	};
	step();
}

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
