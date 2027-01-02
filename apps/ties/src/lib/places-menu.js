/**
 * The page's base menu as a pie, and what choosing in it does: shared by the Places button and
 * background press (PlacesPie.svelte) and the Places submenu on every frame's view menu
 * (Outline.svelte). See PlacesPie.svelte for what is listed and how.
 */
import { fromList, pie, withMore } from '@hyperties/pie';
import { goTo, inside } from './places.svelte.js';
import { piePrefs, setPieLock } from './pie-prefs.svelte.js';
import { placeName, placeShortName } from './place-names.js';
import { forgetPhrase, keptPhrase, pageKeeps, resetPage, shelfKeys } from './page-reset.svelte.js';

/** @typedef {import('@hyperties/pie').Item} Item */
/** @typedef {import('@hyperties/pie').Pie} Pie */
/** @typedef {import('./shelf.svelte.js').Shelf} Shelf */

/** @param {Item[]} list @param {string} label */
const make = (list, label) => fromList(list, { label, labels: { radius: 70 } });

/** The outline's nodes under `parent` as drawn, a submenu for each that has nodes in it. @param {string | null} parent @param {string} title @returns {Pie} */
function menuFor(parent, title) {
	/** @type {Item[]} */
	const items = inside(parent).map((p) => ({
		label: placeShortName(p),
		about: p.hint || undefined,
		action: { goto: p.id },
		submenu: inside(p.id).length ? menuFor(p.id, placeName(p)) : undefined
	}));
	if (parent) items.unshift({ label: 'Go there', about: `Go to ${title}`, action: { goto: parent } });
	return make(withMore(items, 8, 'More', (rest) => make(rest, `More of ${title}`)), title);
}

/** A place on the shelf as an item, by its plain name: a submenu when it is out and has nodes in it. @param {Shelf | undefined} shelf @param {import('./shelf.svelte.js').ShelfPlace} p @returns {Item} */
function shelfItem(shelf, p) {
	const out = shelf?.out(p.id) ?? true;
	return {
		label: placeShortName(p),
		about: p.hint,
		action: { goto: p.id },
		submenu: out && inside(p.id).length ? menuFor(p.id, placeName(p)) : undefined
	};
}

/** The base menu: what matters first, then the groups, each a submenu (a group of one place is that place). @param {Shelf | undefined} shelf @returns {Pie} */
export function placesMenu(shelf) {
	if (!shelf) return menuFor(null, 'Places');
	const resetItem = resetMachineItem(shelf);
	const factoryItem = factorySettingsItem();
	const { direct, groups } = shelf.menu();
	const whole = [
		{ label: 'Show all', about: 'Show every part of this page below the screen', action: { shelf: 'all' } },
		{ label: 'Reset panels', about: 'Show only the parts this page starts with; every setting is kept', action: { shelf: 'reset' } },
		{
			label: piePrefs.lock ? 'Mouse lock:\non' : 'Mouse lock:\noff',
			about: piePrefs.lock
				? 'On: a pie opened with the mouse takes the pointer while it is up and gives it back where you pressed. Choose to turn it off'
				: 'Off: pies follow the pointer where it is. Choose to let a pie take the pointer while it is up, so it can be drawn wherever it fits',
			action: { pref: 'pie-lock' }
		},
	];
	const hasPage = groups.some((g) => g.id === 'page');
	const items = [
		...direct.map((p) => shelfItem(shelf, p)),
		...groups.map((g) => {
			const list = [...g.places.map((p) => shelfItem(shelf, p)), ...(g.id === 'page' ? whole : [])];
			return list.length === 1 ? list[0] : { label: g.title, about: g.about, submenu: make(withMore(list, 8, 'More', (rest) => make(rest, `More of ${g.title}`)), g.title) };
		}),
		...(hasPage ? [] : whole)
	];
	// Always on the first ring, side by side: this machine's reset, then everything's, in front of
	// "More" when the ring is full.
	items.splice(items.length < 7 ? items.length : 5, 0, resetItem, factoryItem);
	return make(withMore(items, 8, 'More', (rest) => make(rest, 'More')), 'Go to');
}

/**
 * Factory settings: every option on every page of this site as it first came, asked yes or no, No
 * north where a flick lands first, Yes south. Beside Reset this machine on the first ring.
 * @returns {Item}
 */
function factorySettingsItem() {
	return {
		label: 'Factory\nsettings',
		about: 'Reset every option on every page of this site to how it first came, your marks, ratings and albums too (asks yes or no)',
		submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 70 }, label: 'Reset everything?' }, [
			{ label: 'No', about: 'Keep everything as it is', action: { pref: 'none' } },
			undefined,
			{ label: 'Yes, reset all', about: 'Forget every setting this site keeps in this browser, on every page (your marks, ratings and album pages, Sketchpad drawings and saved music seeds too), and reload', action: { pref: 'factory' } },
			undefined
		])
	};
}

/**
 * Reset this machine, asked yes or no as Factory settings is: No north, where a flick lands
 * first, Yes south. @param {Shelf} shelf @returns {Item}
 */
function resetMachineItem(shelf) {
	const keeps = pageKeeps.now;
	const what = forgetPhrase(keeps, keeps?.keys ?? shelfKeys(shelf.key));
	return {
		label: 'Reset this\nmachine',
		about: `Start this machine over as a new visitor sees it: forget ${what}, and reload (asks yes or no).${keptPhrase(keeps)}`,
		submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 70 }, label: 'Reset this machine?' }, [
			{ label: 'No', about: 'Keep everything as it is', action: { pref: 'none' } },
			undefined,
			{ label: 'Yes, reset it', about: `Forget ${what}, and reload this machine as it first came.${keptPhrase(keeps)}`, action: { pref: 'reset-page' } },
			undefined
		])
	};
}

/** Every setting forgotten, on every page: the page reloads with ?reset, which app.html handles before anything reads them. */
function factoryReset() {
	const url = new URL(location.href);
	url.searchParams.set('reset', '');
	location.href = url.toString();
}

/**
 * Do what a base-menu item says. False if the item is not one of the base menu's.
 * @param {Shelf | undefined} shelf @param {Item | undefined} item
 */
export function choosePlace(shelf, item) {
	const act = /** @type {{ goto?: string, shelf?: string, pref?: string } | undefined} */ (item?.action);
	if (!act || typeof act !== 'object') return false;
	if (act.pref === 'pie-lock') return setPieLock(!piePrefs.lock), true;
	if (act.pref === 'none') return true;
	if (act.pref === 'factory') return factoryReset(), true;
	if (act.pref === 'reset-page') return void resetPage(pageKeeps.now, shelf ? shelfKeys(shelf.key) : []), true;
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
