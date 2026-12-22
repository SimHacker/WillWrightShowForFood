/**
 * The pie menus of the Sketchpad page: one for each kind of thing, wherever it is pressed (in the
 * drawing, the map or a list), and one for the background. A direction means the same thing in all
 * of them: up selects, down deletes, left shows. Only data and what each choice runs are here.
 */
import { pie } from '@micropolis/pie';
import { act, copyFrom, copyTo, equal, general, insert, misremember, openDrawing, remember, removeConstraint, scale, solve, turn } from './act.js';

/** @typedef {import('@micropolis/pie').Item} Item */
/** @typedef {import('./read.js').Look} Look */
/**
 * @typedef {{
 *   win: any, now: Look, at: { x: number, y: number } | null, chosen: Set<string>,
 *   show: (key: string) => void, toggle: (key: string) => void, clear: () => void, trouble: (why: string) => void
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
const which = (label, about, c, says, run, can = () => true) => ({
	label,
	about,
	submenu: eight(label, c.now.drawings.filter((d) => d.id !== c.now.drawing).map((d) => item(`${d.id}${d.count ? ' •' : ''}`, says(d), () => run(d.id), { disabled: !can(d) })))
});
/** @param {Context} c */
const copyFromPie = (c) => which('Copy From', 'Everything in another drawing, as plain lines and points here', c, (d) => (d.count ? `Copy its ${d.count} things here` : 'Empty'), (id) => c.trouble(copyFrom(c.win, id, c.at)), (d) => d.count > 0);

/** The menu for one thing. @param {string} key @param {Context} c */
export function thingPie(key, c) {
	const n = c.now.nodes.find((m) => m.key === key);
	if (!n) return rootPie(c);
	/** A thing in the selection stands for everything of its kind that is selected. */
	const same = c.chosen.has(key) ? [key, ...[...c.chosen].filter((k) => k !== key && k.startsWith(`${n.kind} `))] : [key];
	const them = same.length > 1 ? `the ${same.length} selected ${n.kind}s` : n.name;
	/** @param {import('./act.js').Command} command */
	const run = (command) => () => c.trouble(act(c.win, command, same));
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
			which('Remember', `Make ${all} one thing: the master in an empty drawing, and an instance of it here`, c, (d) => (d.count ? 'Has something in it already' : `Drawing ${d.id} becomes the master`), (id) => c.trouble(remember(c.win, members, id)), (d) => !d.count),
			item('Recollect', 'Solve, until everything is where its constraints say', () => (c.now.nodes.some((m) => m.kind === 'constraint') ? solve(c.win) : c.trouble('There are no constraints to recollect it by.'))),
			which('Copy To', `Put a copy of ${all} in another drawing`, c, (d) => (d.count ? `Add it beside the ${d.count} things there` : 'Empty'), (id) => c.trouble(copyTo(c.win, members, id))),
			n.master ? item('Open Master', `Open drawing ${n.master}, which it is an instance of`, () => openDrawing(c.win, String(n.master))) : null,
			item('Dismember', 'Its own lines and points again, no longer an instance', () => (n.kind === 'instance' ? run('dismember')() : c.trouble(`${n.name} has no members to dis.`))),
			item('Misremember', `Knock ${all} a little out of place, for Recollect to put right`, () => c.trouble(misremember(c.win, members))),
			copyFromPie(c),
			null
		])
	};

	if (n.kind === 'constraint') return eight(n.name, [null, null, null, null, item('Delete', 'Take this constraint away', () => removeConstraint(c.win, key)), null, show, null]);
	if (n.kind === 'point')
		return eight(n.name, [select, item('Fix Place', `Keep ${them} where it is`, run('place')), item('Attacher', 'Let instances of this drawing be joined here, or stop', run('attacher')), item('Weight', `Hang a weight on ${them}`, run('weight')), null, null, show, constraints]);
	if (n.kind === 'line') {
		const others = [...c.chosen].filter((k) => k !== key && k.startsWith('line '));
		return eight(n.name, [
			select,
			item('Level', `Make ${them} level or upright, whichever is nearer`, run('level')),
			item('Equal', others.length ? `Make it as long as the ${others.length} selected` : 'Select another line first, then choose this', () => c.trouble(equal(c.win, [key, ...others])), { disabled: !others.length }),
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
		{ label: 'Turn', about: 'Turn it', submenu: eight('Turn', [item('180°', 'Upside down', () => turn(c.win, key, 180)), item('45° right', '', () => turn(c.win, key, -45)), item('90° right', '', () => turn(c.win, key, -90)), item('15° right', '', () => turn(c.win, key, -15)), null, item('15° left', '', () => turn(c.win, key, 15)), item('90° left', '', () => turn(c.win, key, 90)), item('45° left', '', () => turn(c.win, key, 45))]) },
		{ label: 'Resize', about: 'Make it bigger or smaller', submenu: pie({ count: 4, label: 'Resize', labels: { radius: 70 } }, [item('Double', '', () => scale(c.win, key, 2)), item('Bigger', 'A quarter bigger', () => scale(c.win, key, 1.25)), item('Half', '', () => scale(c.win, key, 0.5)), item('Smaller', 'A fifth smaller', () => scale(c.win, key, 0.8))]) },
		remove,
		memory,
		show,
		constraints
	]);
}

/** The menu for the background. @param {Context} c */
export function rootPie(c) {
	const full = c.now.drawings.filter((d) => d.count && d.id !== c.now.drawing);
	/** @param {'reCenter' | 'copy' | 'paste' | 'toggleAutoSolve' | 'toggleConstraintList'} command */
	const run = (command) => () => general(c.win, command, c.at);
	return eight(`Drawing ${c.now.drawing}`, [
		item('Solve', 'Make the constraints true, as holding the space bar does', () => solve(c.win)),
		item('Keep Solving', 'Solve all the time, or stop', run('toggleAutoSolve')),
		{ label: 'Drawings', about: 'Go to another drawing', submenu: round('Drawings', c.now.drawings.map((d) => item(`${d.id}${d.count ? ' •' : ''}`, d.count ? `${d.count} things` : 'Empty', () => openDrawing(c.win, d.id)))) },
		full.length
			? { label: 'Insert', about: 'Put another drawing in this one', submenu: round('Insert', full.map((d) => item(`Drawing ${d.id}`, `An instance of it, ${d.count} things`, () => insert(c.win, d.id, c.at)))) }
			: item('Insert', 'Draw something in another drawing first, then put it in this one', () => {}, { disabled: true }),
		{ label: 'View', about: 'The middle, and the selection', submenu: pie({ count: 2, label: 'View' }, [item('Center Here', 'Bring this place to the middle', run('reCenter'), { disabled: !c.at }), item('Select None', 'Forget what is selected', c.clear, { disabled: !c.chosen.size })]) },
		item('Paste', 'The drawing last copied', run('paste')),
		item('Copy', 'Copy this whole drawing', run('copy')),
		copyFromPie(c)
	]);
}
