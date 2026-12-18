/**
 * The page's base menu as a pie, and what choosing in it does: shared by the Places button and
 * background press (PlacesPie.svelte) and the Places submenu on every frame's view menu
 * (Outline.svelte). See PlacesPie.svelte for what is listed and how.
 */
import { fromList, withMore } from '@micropolis/pie';
import { goTo, inside } from './places.svelte.js';
import { piePrefs, setPieLock } from './pie-prefs.svelte.js';

/** @typedef {import('@micropolis/pie').Item} Item */
/** @typedef {import('@micropolis/pie').Pie} Pie */
/** @typedef {import('./shelf.svelte.js').Shelf} Shelf */

/** @param {Item[]} list @param {string} label */
const make = (list, label) => fromList(list, { label, labels: { radius: 70 } });

/** The outline's nodes under `parent` as drawn, a submenu for each that has nodes in it. @param {string | null} parent @param {string} title @returns {Pie} */
function menuFor(parent, title) {
	/** @type {Item[]} */
	const items = inside(parent).map((p) => ({
		label: p.title,
		about: p.hint || undefined,
		action: { goto: p.id },
		submenu: inside(p.id).length ? menuFor(p.id, p.title) : undefined
	}));
	if (parent) items.unshift({ label: `${title} ↵`, about: `Go to ${title}`, action: { goto: parent } });
	return make(withMore(items, 8, 'More…', (rest) => make(rest, `More of ${title}`)), title);
}

/** A place on the shelf as an item: marked ＋ when it is put away, a submenu when it is out and has nodes in it. @param {Shelf | undefined} shelf @param {import('./shelf.svelte.js').ShelfPlace} p @returns {Item} */
function shelfItem(shelf, p) {
	const out = shelf?.out(p.id) ?? true;
	return {
		label: out ? p.title : `＋ ${p.title}`,
		about: out ? p.hint : `Bring ${p.title} out into the outline${p.hint ? `: ${p.hint}` : ''}`,
		action: { goto: p.id },
		submenu: out && inside(p.id).length ? menuFor(p.id, p.title) : undefined
	};
}

/** The base menu: what matters first, then the groups, each a submenu (a group of one place is that place). @param {Shelf | undefined} shelf @returns {Pie} */
export function placesMenu(shelf) {
	if (!shelf) return menuFor(null, 'Places');
	const { direct, groups } = shelf.menu();
	const whole = [
		{ label: 'Everything out', about: 'Bring every place of this page out into the outline at once', action: { shelf: 'all' } },
		{ label: 'Back to the start', about: 'Put away all but what this machine and program start with', action: { shelf: 'reset' } },
		{
			label: piePrefs.lock ? 'Pies hold the pointer ✓' : 'Pies hold the pointer',
			about: piePrefs.lock
				? 'On: a pie opened with the mouse takes the pointer while it is up and gives it back where you pressed. Choose to turn it off'
				: 'Off: pies follow the pointer where it is. Choose to let a pie take the pointer while it is up, so it can be drawn wherever it fits',
			action: { pref: 'pie-lock' }
		}
	];
	const hasPage = groups.some((g) => g.id === 'page');
	const items = [
		...direct.map((p) => shelfItem(shelf, p)),
		...groups.map((g) => {
			const list = [...g.places.map((p) => shelfItem(shelf, p)), ...(g.id === 'page' ? whole : [])];
			return list.length === 1 ? list[0] : { label: g.title, about: g.about, submenu: make(withMore(list, 8, 'More…', (rest) => make(rest, `More of ${g.title}`)), g.title) };
		}),
		...(hasPage ? [] : whole)
	];
	return make(withMore(items, 8, 'More…', (rest) => make(rest, 'More places')), 'Places');
}

/**
 * Do what a base-menu item says. False if the item is not one of the base menu's.
 * @param {Shelf | undefined} shelf @param {Item | undefined} item
 */
export function choosePlace(shelf, item) {
	const act = /** @type {{ goto?: string, shelf?: string, pref?: string } | undefined} */ (item?.action);
	if (!act || typeof act !== 'object') return false;
	if (act.pref === 'pie-lock') return setPieLock(!piePrefs.lock), true;
	if (act.shelf === 'all') return shelf?.bringAll(), true;
	if (act.shelf === 'reset') return shelf?.reset(), true;
	if (!act.goto) return false;
	if (shelf && !shelf.out(act.goto)) shelf.bring(act.goto);
	goTo(act.goto);
	return true;
}

/**
 * Whether a page pie may open for this press. Not while the pointer is locked to anything (a
 * machine's screen has it, and the browser reports no position), and not on a machine's screen:
 * its presses are the machine's. Pies over a locked screen, warping its pointer and drawing their
 * own cursor, come later (WEBTOP.md, "Pies and the machine's screen").
 * @param {Event} e
 */
export function pieAllowed(e) {
	const t = /** @type {Element | null} */ (e.target);
	const doc = t?.ownerDocument ?? globalThis.document;
	if (doc?.pointerLockElement) return false;
	return !t?.closest?.('canvas, .screens, [data-screen]');
}
