// Reset this machine: the base pie's first-level "Reset this machine…" and the outline's "Reset
// everything on this page…" both come here. It forgets what this machine's pages keep in this
// browser (the settings whose keys the page names) and what its program wrote to its own disks
// here (each page says how), then reloads the page as a new visitor sees it. What the person
// made and took away, such as downloaded disks and exported drawings, is theirs and stays.
//
// A machine page says what it keeps with `keepsForReset` while it is open. A page that says
// nothing still gets the item: it forgets the keys named after its shelf (shelf:<name>…,
// toolbar-<name>, <name>-…, outline:<name>-…).

/**
 * @typedef {{ keys: RegExp[], kept?: string, forget?: () => Promise<void> | void }} Keeps
 * `kept`: what stays, in a phrase ("your snapshots"). `forget`: drops the program's own saved
 * state, such as the writes to its disks, before the reload.
 */

/** @type {{ now: Keeps | null }} */
export const pageKeeps = $state({ now: null });

/**
 * Say what this page keeps, while it is open. Returns the way to stop saying it.
 * @param {Keeps} keeps
 */
export function keepsForReset(keeps) {
	pageKeeps.now = keeps;
	return () => {
		if (pageKeeps.now === keeps) pageKeeps.now = null;
	};
}

/** The keys a page with only a shelf keeps. @param {string} shelfKey such as shelf:pdp7 or shelf:apple:lcp */
export function shelfKeys(shelfKey) {
	const name = shelfKey.replace(/^shelf:/, '').split(':')[0];
	const q = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	return [new RegExp(`^shelf:${q}(:|$)`), new RegExp(`^toolbar-${q}$`), new RegExp(`^${q}-`), new RegExp(`^outline:${q}-`)];
}

/** The settings in this browser that a reset of this page forgets. @param {RegExp[]} keys */
export function storedKeys(keys) {
	try {
		const all = [...Object.keys(globalThis.localStorage ?? {}), ...Object.keys(globalThis.sessionStorage ?? {})];
		return [...new Set(all.filter((k) => keys.some((r) => r.test(k))))];
	} catch {
		return [];
	}
}

/** What the confirmation says stays, if anything. @param {Keeps | null} keeps */
export const keptPhrase = (keeps) => (keeps?.kept ? ` Kept: ${keeps.kept.replace(/^your /, '')}.` : '');

/** What a reset forgets, in words: its settings, how many if any are kept yet, and the program's saved state. @param {Keeps | null} keeps @param {RegExp[]} keys */
export function forgetPhrase(keeps, keys) {
	const n = storedKeys(keys).length;
	const settings = n ? `its ${n} ${n === 1 ? 'setting' : 'settings'}` : 'its settings';
	return keeps?.forget ? `${settings} and what the program saved in this browser` : settings;
}

/**
 * Forget it all and reload. The caller has asked first.
 * @param {Keeps | null} keeps what the page said it keeps; with none, `fallback` keys
 * @param {RegExp[]} [fallback]
 */
export async function resetPage(keeps, fallback = []) {
	const keys = keeps?.keys ?? fallback;
	try {
		await keeps?.forget?.();
	} catch (e) {
		console.warn('Reset: the saved state was not all dropped', e);
	}
	for (const k of storedKeys(keys)) {
		try {
			globalThis.localStorage?.removeItem(k);
			globalThis.sessionStorage?.removeItem(k);
		} catch {
			/* Storage forbidden: nothing to forget. */
		}
	}
	location.reload();
}
