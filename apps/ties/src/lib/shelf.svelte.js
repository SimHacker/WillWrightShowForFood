// The shelf: which of a page's places are out in the outline and which are put away (WEBTOP.md,
// "The shelf"). A machine page has many more places than a person wants at once, so the outline
// starts with the few this machine and this program need, and the rest wait on the shelf, listed
// in the base menu (PlacesPie), to be brought out one at a time and put away again.
//
// The page says what exists (`places`: each with its id, title, hint and group); the input
// stack's `places` option says what starts out (by id or by group) and how the menu is ordered,
// so a machine, a window system and a program each add their own (packages/cabinet/input/layers);
// and the person's own bringing out and putting away is kept in this browser, per entry.
//
// Today every place is one of a kind: bringing it out shows the one there is, or goes to it if
// it is out. Places there can be many of (a second view of a screen, another map of a city) are
// the next step, as instances made from the place on the shelf.

/**
 * @typedef {{ id: string, title: string, name?: string, shortName?: string, hint?: string, group: string, essential?: boolean, required?: boolean, held?: boolean }} ShelfPlace
 *   essential: out at the start whatever the stack says (this page's own guide);
 *   required: what the program can't be used without (a teletype program's teletype): out at
 *     every visit, even if it was put away before; putting it away lasts only for this visit;
 *   held: out now whatever anyone says (a node that has the screen in it).
 * @typedef {{ title: string, about?: string }} ShelfGroup
 * @typedef {{ start?: Record<string, boolean>, top?: string[], groups?: Record<string, ShelfGroup> }} ShelfPlan
 */

import { placeGroup } from './place-names.js';

/** The shelves of the pages now showing, so going to a place can bring it out first. @type {Set<Shelf>} */
const shelves = new Set();

/**
 * Bring out any of these places that are put away, on whichever shelf has them: called on the
 * way to a place (outline-reveal's seekHome, places' goTo), so nothing is gone to that isn't there.
 * @param {string[]} ids
 */
export function bringOut(ids) {
	for (const shelf of shelves) for (const id of ids) if (shelf.has(id) && !shelf.out(id)) shelf.bring(id);
}

export class Shelf {
	#key;
	/** The person's own choices, by place id: true out, false put away. @type {Record<string, boolean>} */
	choices = $state({});
	/** What exists on this page now. @type {ShelfPlace[]} */
	places = $state([]);
	/** What starts out, the menu's order and the groups' names, from the stack. @type {ShelfPlan} */
	plan = $state({});
	/** Required places put away this visit, not kept. @type {Record<string, boolean>} */
	#awayNow = $state({});

	/** Where this browser keeps the person's choices, such as shelf:pdp7. */
	get key() {
		return this.#key;
	}

	/** @param {string} key where this browser keeps the person's choices */
	constructor(key) {
		this.#key = key;
		try {
			const kept = JSON.parse(globalThis.localStorage?.getItem(key) ?? '{}');
			if (kept && typeof kept === 'object') this.choices = kept;
		} catch {
			/* nothing kept */
		}
		shelves.add(this);
	}

	/** The page is going: this shelf no longer answers for its places. */
	dispose() {
		shelves.delete(this);
	}

	/** @param {string} id */
	place(id) {
		return this.places.find((p) => p.id === id);
	}

	/** A place starts out: essential, or named by the plan, itself or its group. @param {ShelfPlace} p */
	startsOut(p) {
		const s = this.plan.start ?? {};
		return !!p.essential || (s[p.id] ?? s[p.group] ?? false);
	}

	/** The place is out in the outline. One the page doesn't list (another machine's) is out. @param {string} id */
	out(id) {
		const p = this.place(id);
		if (!p) return true;
		if (p.held) return true;
		if (p.required) return !this.#awayNow[id];
		return this.choices[id] ?? this.startsOut(p);
	}

	/** Is this id one the shelf looks after: a place the page listed. @param {string} id */
	has(id) {
		return !!this.place(id);
	}

	#save() {
		try {
			globalThis.localStorage?.setItem(this.#key, JSON.stringify(this.choices));
		} catch {
			/* kept for this visit only */
		}
	}

	/** @param {string} id */
	bring(id) {
		this.#awayNow = { ...this.#awayNow, [id]: false };
		this.choices = { ...this.choices, [id]: true };
		this.#save();
	}

	/** @param {string} id */
	putAway(id) {
		if (this.place(id)?.required) return void (this.#awayNow = { ...this.#awayNow, [id]: true });
		this.choices = { ...this.choices, [id]: false };
		this.#save();
	}

	/** Everything the page has, out at once: the whole outline, for whoever wants it all. */
	bringAll() {
		this.#awayNow = {};
		this.choices = Object.fromEntries(this.places.map((p) => [p.id, true]));
		this.#save();
	}

	/** How many places are put away now. */
	get away() {
		return this.places.filter((p) => !this.out(p.id)).length;
	}

	/** Back to what this machine and program start with. */
	reset() {
		this.#awayNow = {};
		this.choices = {};
		this.#save();
	}

	/** The group's title, or its id. @param {string} group */
	groupTitle(group) {
		return this.plan.groups?.[group]?.title ?? group;
	}

	/**
	 * The menu: the essential places first (a guide goes first in its group instead), then the plan's `top`, each a place or a group whose
	 * places are listed directly, then every other group that has places, in the plan's order.
	 * @returns {{ direct: ShelfPlace[], groups: { id: string, title: string, about?: string, places: ShelfPlace[] }[] }}
	 */
	menu() {
		/** @type {ShelfPlace[]} */
		const direct = this.places.filter((p) => p.essential && placeGroup(p) !== 'guides');
		const taken = new Set(direct.map((p) => p.id));
		for (const t of this.plan.top ?? []) {
			for (const p of this.places) {
				if ((p.id === t || placeGroup(p) === t) && !taken.has(p.id)) {
					direct.push(p);
					taken.add(p.id);
				}
			}
		}
		const order = [...Object.keys(this.plan.groups ?? {}), ...this.places.map(placeGroup)];
		const groups = [];
		for (const g of new Set(order)) {
			const places = this.places.filter((p) => placeGroup(p) === g && !taken.has(p.id)).sort((a, b) => Number(!!b.essential) - Number(!!a.essential));
			if (places.length) groups.push({ id: g, title: this.groupTitle(g), about: this.plan.groups?.[g]?.about, places });
		}
		return { direct, groups };
	}
}
