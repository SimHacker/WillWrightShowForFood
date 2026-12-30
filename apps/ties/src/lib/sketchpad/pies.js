/**
 * The pie menus of the Sketchpad page: one for each kind of thing, wherever it is pressed (in the
 * drawing, the map or a list), and one for the background. A direction means the same thing in all
 * of them: up selects, down deletes, left shows. Only data and what each choice runs are here.
 */
import { pie } from '@hyperties/pie';
import { SHOWS } from './tools.js';

/** @typedef {import('@hyperties/pie').Item} Item */
/** @typedef {import('./read.js').Look} Look */
/**
 * @typedef {{
 *   act: (name: string, ...args: any[]) => any, now: Look, settings: Record<string, any>, at: { x: number, y: number } | null, chosen: Set<string>,
 *   show: (key: string) => void, toggle: (key: string) => void, clear: () => void, trouble: (why: string) => void, pop: (text: string) => void
 * }} Context
 */

/** Eight ways, clockwise from the top; a hole leaves a direction empty. @param {string} label @param {(Item | null)[]} items */
const eight = (label, items) => pie({ count: 8, label, labels: { radius: 70 } }, items);
/** @param {string} label @param {Item[]} items */
const round = (label, items) => pie({ label, labels: { radius: 70 } }, items);
/** @param {string} label @param {string} about @param {() => void} run @param {Partial<Item>} [more] @returns {Item} */
const item = (label, about, run, more = {}) => ({ label, about, action: run, ...more });

/**
 * Which drawing: the eight others in order, clockwise from the top, a dot on those with something
 * in them. @param {string} label @param {string} about @param {Context} c @param {(d: { id: string, count: number }) => string} says @param {(id: string) => void} run @param {(d: { id: string, count: number }) => boolean} [can] @returns {Item}
 */
const which = (label, about, c, says, run, can = () => true, why = () => '') => ({
	label,
	about,
	submenu: eight(label, c.now.drawings.filter((d) => d.id !== c.now.drawing).map((d) => item(`${d.id}${d.count ? ' •' : ''}`, says(d), () => run(d.id), { disabled: !can(d), whyDisabled: why(d) })))
});
/** @param {Context} c */
const copyFromPie = (c) => which('Copy From', 'Everything in another drawing, as plain lines and points here', c, (d) => (d.count ? `Copy its ${d.count} things here` : 'Empty'), (id) => c.trouble(c.act('copyFrom', id, c.at)), (d) => d.count > 0, (d) => `Drawing ${d.id} is empty: there is nothing in it to copy`);

/** An item whose thing shows what choosing it would do, while it is pointed at. @param {string} label @param {string} about @param {string[]} keys @param {Context} c @param {(n: number) => [degrees: number, by: number]} to @param {Partial<Item>} [more] @returns {Item} */
const posed = (label, about, keys, c, to, more = {}) =>
	item(label, about, () => c.act('settle', true), { preview: (n) => (n === null ? c.act('settle', false) : c.act('pose', keys, ...to(n))), ...more });

/**
 * Clockwise down the right and anticlockwise down the left, by more at a time, to the half turn at
 * the bottom, where the two meet. Each turns again at every notch it is pulled out, as far as all
 * the way round. Nothing is at the top. @param {string[]} keys @param {string} them @param {Context} c
 */
function turnPie(keys, them, c) {
	/** Pixels between notches: four are easy to tell apart, and 360 have to be near each other. @type {[number, number][]} */
	const steps = [[1, 6], [10, 14], [45, 26], [90, 44]];
	const side = (/** @type {1 | -1} */ way) =>
		steps.map(([by, step]) => {
			const arrow = way > 0 ? '↻' : '↺';
			return posed(`${arrow} ${by}°`, `Turn ${them} ${by}° ${way > 0 ? 'clockwise' : 'anticlockwise'}. Pull out for more, ${by}° at each notch`, keys, c, (n) => [way * by * n, 1], { pull: { step, most: 360 / by, text: (n) => `${arrow} ${by * n}°` } });
		});
	return pie({ count: 10, label: 'Turn', labels: { radius: 76 } }, [null, ...side(1), posed('180°', `Turn ${them} upside down`, keys, c, () => [180, 1]), ...side(-1).reverse()]);
}

/**
 * Opposites are opposite: bigger up and smaller down, by any amount, as far as they are pulled;
 * double right and half left, once and again at each notch. @param {string[]} keys @param {string} them @param {Context} c
 */
function resizePie(keys, them, c) {
	const percent = (/** @type {number} */ by) => `${(by * 100).toFixed(by < 0.1 ? 1 : 0)}%`;
	const smooth = (/** @type {string} */ label, /** @type {number} */ each) =>
		posed(label, `Make ${them} ${label.toLowerCase()}, by as much as you pull it out`, keys, c, (n) => [0, each ** n], { pull: { step: 60, most: 10, smooth: true, text: (n) => `${label} ${percent(each ** n)}` } });
	const notched = (/** @type {string} */ label, /** @type {string} */ about, /** @type {number} */ each) =>
		posed(label, `Make ${them} ${about}. Pull out to do it again at each notch`, keys, c, (n) => [0, each ** n], { pull: { step: 40, most: 4, text: (n) => (each > 1 ? `${2 ** n} Times` : `1/${2 ** n}`) } });
	return pie({ count: 4, label: 'Resize', labels: { radius: 70 } }, [smooth('Bigger', 1.4), notched('Double', 'twice as big', 2), smooth('Smaller', 1 / 1.4), notched('Half', 'half as big', 0.5)]);
}

/** The menu for one thing. @param {string} key @param {Context} c */
export function thingPie(key, c) {
	const n = c.now.nodes.find((m) => m.key === key);
	if (!n) return rootPie(c);
	/** A thing in the selection stands for everything of its kind that is selected. */
	const same = c.chosen.has(key) ? [key, ...[...c.chosen].filter((k) => k !== key && k.startsWith(`${n.kind} `))] : [key];
	const them = same.length > 1 ? `the ${same.length} selected ${n.kind}s` : n.name;
	/** @param {import('./act.js').Command} command */
	const run = (command) => () => c.trouble(c.act('act', command, same));
	const select = item(c.chosen.has(key) ? 'Deselect' : 'Select', 'Select several things to act on them together', () => c.toggle(key));
	const show = item('Show', `Show ${n.name} in the details`, () => c.show(key));
	const remove = item('Delete', `Delete ${them}`, run('delete'));
	const on = c.now.nodes.filter((m) => m.kind === 'constraint' && (m.points.includes(key) || m.things.includes(key) || (n.kind === 'line' && n.points.every((p) => m.points.includes(p)))));
	/** @type {Item | null} */
	const constraints = on.length
		? { label: 'Constraints', about: `The ${on.length} on ${n.name}. Choose one to show it`, submenu: round('Constraints', on.slice(0, 8).map((m) => item(m.name, m.text, () => c.show(m.key)))) }
		: null;

	/** Opposites are opposite: remember and dismember, copy to and copy from, misremember and recollect. */
	const members = [...new Set([key, ...(c.chosen.has(key) ? c.chosen : [])])].filter((k) => /^(line|arc|instance) /.test(k));
	const all = members.length > 1 ? `the ${members.length} selected` : n.name;
	/** @type {Item} */
	const memory = {
		label: 'Members',
		about: 'Put things together, or take one apart',
		submenu: eight('Members', [
			which('Remember', `Make ${all} one thing: the master in an empty drawing, and an instance of it here`, c, (d) => (d.count ? 'Has something in it already' : `Drawing ${d.id} becomes the master`), (id) => c.trouble(c.act('remember', members, id)), (d) => !d.count, (d) => `Drawing ${d.id} has something in it already: the master needs an empty drawing`),
			item('Recollect', 'Solve, until everything is where its constraints say', () => (c.now.nodes.some((m) => m.kind === 'constraint') ? c.act('solve') : c.trouble('There are no constraints to recollect it by.'))),
			which('Copy To', `Put a copy of ${all} in another drawing`, c, (d) => (d.count ? `Add it beside the ${d.count} things there` : 'Empty'), (id) => c.trouble(c.act('copyTo', members, id))),
			n.master ? item('Open Master', `Open drawing ${n.master}, which it is an instance of`, () => c.act('openDrawing', String(n.master))) : null,
			item('Dismember', 'Its own lines and points again, no longer an instance', () => (n.kind === 'instance' ? run('dismember')() : c.trouble(`${n.name} has no members to dis.`))),
			item('Misremember', `Knock ${all} a little out of place, for Recollect to put right`, () => c.trouble(c.act('misremember', members, Math.floor(Math.random() * 2 ** 31)))),
			copyFromPie(c),
			null
		])
	};

	// A constraint is true or it isn't: T and NIL, opposite (EASTER-EGGS.md).
	if (n.kind === 'constraint') return eight(n.name, [null, item('T', '???', () => c.pop('I PITY THE FOOL!')), null, null, item('Delete', 'Take this constraint away', () => c.act('removeConstraint', key)), item('NIL', '???', () => c.pop('I FITTY THE POOL!')), show, null]);
	if (n.kind === 'point')
		return eight(n.name, [select, item('Fix Place', `Keep ${them} where it is`, run('place')), item('Attacher', 'Let instances of this drawing be joined here, or stop', run('attacher')), item('Weight', `Hang a weight on ${them}`, run('weight')), null, null, show, constraints]);
	if (n.kind === 'line') {
		const others = [...c.chosen].filter((k) => k !== key && k.startsWith('line '));
		return eight(n.name, [
			select,
			item('Level', `Make ${them} level or upright, whichever is nearer`, run('level')),
			item('Equal', others.length ? `Make it as long as the ${others.length} selected` : 'Select another line first, then choose this', () => c.trouble(c.act('equal', [key, ...others])), { disabled: !others.length, whyDisabled: 'No other line is selected: select another line first' }),
			item('Fix Length', `Keep ${them} this long`, run('length')),
			remove,
			memory,
			show,
			constraints
		]);
	}
	if (n.kind === 'arc') return eight(n.name, [select, null, null, null, remove, memory, show, constraints]);
	const master = n.master ?? '';
	return eight(n.name, [
		select,
		item('Full Size', "Keep it the size of its master", run('size')),
		{ label: 'Turn', about: `Turn ${them}`, submenu: turnPie(same, them, c) },
		{ label: 'Resize', about: `Make ${them} bigger or smaller`, submenu: resizePie(same, them, c) },
		remove,
		memory,
		show,
		constraints
	]);
}

/**
 * What to look at: the middle up and the selection down, where they always were, and his display
 * settings at the sides, with a check mark on each that is on. @param {Context} c
 */
function viewPie(c) {
	const show = (/** @type {string} */ label, /** @type {string} */ about) => {
		const s = /** @type {typeof SHOWS[number]} */ (SHOWS.find((s) => s.label === label));
		return item(label, `${about}. Key: ${s.keys}`, () => c.act('tap', s.key, s.code, null), s.is ? { checked: !!c.settings[s.is] } : {});
	};
	return eight('View', [
		item('Center Here', 'Bring this place to the middle', () => c.act('general', 'reCenter', c.at), { disabled: !c.at, whyDisabled: 'There is no place under the pointer to center on' }),
		show('Tension Labels', 'A number on each fixed length: how far off it is'),
		show('Attacher Lines', 'Lines from an instance to where it is joined'),
		show('Flicker', 'Flicker, as the TX-2 did'),
		item('Select None', 'Forget what is selected', c.clear, { disabled: !c.chosen.size, whyDisabled: 'Nothing is selected' }),
		show('Debug', 'His debugging display'),
		show('Solver Picture', 'His picture of the solver at work'),
		show('Constraint List', 'The constraints, listed over the drawing')
	]);
}

/** The menu for the background. @param {Context} c */
export function rootPie(c) {
	const full = c.now.drawings.filter((d) => d.count && d.id !== c.now.drawing);
	/** @param {'copy' | 'paste' | 'toggleAutoSolve'} command */
	const run = (command) => () => c.act('general', command, c.at);
	return eight(`Drawing ${c.now.drawing}`, [
		item('Solve', 'Make the constraints true, as holding the space bar does', () => c.act('solve')),
		item('Keep Solving', c.settings.autoSolve ? 'On: it solves all the time. Choose this to stop. Key: Shift-S' : 'Off. Choose this to solve all the time. Key: Shift-S', run('toggleAutoSolve'), { checked: !!c.settings.autoSolve }),
		{ label: 'Drawings', about: 'Go to another drawing', submenu: round('Drawings', c.now.drawings.map((d) => item(`${d.id}${d.count ? ' •' : ''}`, d.count ? `${d.count} things` : 'Empty', () => c.act('openDrawing', d.id)))) },
		full.length
			? { label: 'Insert', about: 'Put another drawing in this one', submenu: round('Insert', full.map((d) => item(`Drawing ${d.id}`, `An instance of it, ${d.count} things`, () => c.act('insert', d.id, c.at)))) }
			: item('Insert', 'Draw something in another drawing first, then put it in this one', () => {}, { disabled: true, whyDisabled: 'No other drawing has anything in it yet: draw something in another drawing first' }),
		{ label: 'View', about: 'The middle, the selection, and what to show', submenu: viewPie(c) },
		item('Paste', 'The drawing last copied', run('paste')),
		item('Copy', 'Copy this whole drawing', run('copy')),
		copyFromPie(c)
	]);
}
