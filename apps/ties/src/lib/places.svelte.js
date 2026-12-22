// The page's places: every outline node, with its title, what it is in, and how to go there
// (WEBTOP.md, "Places"). The outline was the first way to find them; this index lets other
// ways in (a pie menu of the places, tabs, windows, a search) be built over the same places
// without each one walking the DOM.
//
// A node registers when it is drawn and stays known when it closes: a closed node's children
// are not drawn, so the index learns them as the person explores, and keeps what it learned
// for the rest of the visit.

import { tick, untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { reveal } from './outline-reveal.svelte.js';
import { bringOut } from './shelf.svelte.js';

/** @typedef {{ id: string, title: string, name?: string, shortName?: string, hint: string, parent: string | null, seq: number, drawn: boolean }} Place */

/** @type {SvelteMap<string, Place>} */
export const places = new SvelteMap();
let seq = 0;

/**
 * A node is drawn, with its title and the node it is in. Returns what to call when it is no
 * longer drawn (it stays known).
 * @param {{ id: string, title: string, shortName?: string, hint?: string, parent: string | null }} p
 */
export function register(p) {
	// Untracked: called from a node's effect, which must depend only on the node's own id,
	// title and hint, not on the index it writes, or every node would wake every other.
	untrack(() => {
		const known = places.get(p.id);
		places.set(p.id, { id: p.id, title: p.title, shortName: p.shortName, hint: p.hint ?? '', parent: p.parent, seq: known?.seq ?? seq++, drawn: true });
	});
	return () =>
		untrack(() => {
			const now = places.get(p.id);
			if (now) places.set(p.id, { ...now, drawn: false });
		});
}

/** The places in `parent` (null for the top), in the order they were first drawn. @param {string | null} parent */
export const inside = (parent) => [...places.values()].filter((p) => p.parent === parent).sort((a, b) => a.seq - b.seq);

/** The ids from the top down to `id`, `id` last. @param {string} id */
export function pathTo(id) {
	const path = [];
	for (let p = places.get(id); p; p = p.parent ? places.get(p.parent) : undefined) path.unshift(p.id);
	return path;
}

/** Open the nodes on the way to a place, then bring it into view and flash it. @param {string} id */
export async function goTo(id) {
	bringOut([...pathTo(id), id]);
	// A place just brought out of the shelf is drawn a moment later, and is known only then.
	for (let tries = 60; !places.get(id)?.drawn && tries > 0; tries--) await new Promise((r) => setTimeout(r, 16));
	const path = pathTo(id);
	reveal.ids = path;
	reveal.n++;
	for (let i = 0; i <= path.length; i++) await tick();
	reveal.ids = [];
	const el = document.querySelector(`[data-outline="${CSS.escape(id)}"]`);
	if (!(el instanceof HTMLElement)) return;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	el.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
	el.animate([{ boxShadow: '0 0 0 3px #48f' }, { boxShadow: '0 0 0 3px transparent' }], { duration: still ? 1 : 1600, easing: 'ease-out' });
}
