// The page's own state as something to record and play back: which nodes are open and how tall,
// what is out of Places, the outline's order, the toolbar, the music, a machine's own views. Each
// piece registers here under an id, with a way to read it as plain data and a way to set it. A
// recording (packages/cabinet/src/session.ts) holds the whole of it at the start and each piece
// again when it changes, as events of the device `page`: [cycle, 'page', id, JSON].
//
// Playing one back shows the recorded page and keeps nothing of it in this browser: setters do not
// save, and savers ask `pageReplay.playing` first. At the end every piece goes back to what it was,
// but for any the person changed meanwhile. `follow` is the person's: off, a recording's page
// changes stay out of theirs, and turning it off or on in the middle takes effect at once.
//
// Loudness and mute are left out: how loud it is is the listener's affair.
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

/** @typedef {{ get: () => unknown, set: (value: any) => void }} Part */

/** @type {SvelteMap<string, Part>} */
const parts = new SvelteMap();
const read = (/** @type {Part} */ p) => JSON.stringify(p.get());

/** Register a piece of the page, from an $effect: returns its going. @param {string} id @param {() => unknown} get @param {(value: any) => void} set */
export function pagePart(id, get, set) {
	const part = { get, set };
	return untrack(() => {
		parts.set(id, part);
		pageReplay.arrived(id);
		return () =>
			untrack(() => {
				if (parts.get(id) === part) parts.delete(id);
			});
	});
}

/**
 * What every machine page has around its machine: the toolbar, what is out of Places, and the
 * outline's order. Each node adds itself (Outline.svelte).
 * @param {string} name @param {{ places: any, showPlaces: (v: any) => void }} bar @param {{ choices: Record<string, boolean> }} shelf @param {{ order: string[], all: string[] }} outline
 */
export function pageArrangement(name, bar, shelf, outline) {
	$effect(() => pagePart(`toolbar:${name}`, () => bar.places, (v) => bar.showPlaces(v)));
	$effect(() => pagePart(`places:${name}`, () => shelf.choices, (v) => (shelf.choices = v)));
	$effect(() =>
		pagePart(`order:${name}`, () => outline.order, (v) => (outline.order = [...v.filter((/** @type {string} */ k) => outline.all.includes(k)), ...outline.all.filter((k) => !v.includes(k))]))
	);
}

/**
 * Tell `said` the whole page now, then each piece as it changes, until the returned stop. A node
 * that first appears later (one inside a node just opened) is told when it does.
 * @param {(id: string, json: string) => void} said
 */
export function watchPage(said) {
	/** @type {Map<string, string>} */
	const last = new Map();
	const tell = () => {
		for (const [id, p] of parts) {
			const now = read(p);
			if (last.get(id) === now) continue;
			last.set(id, now);
			untrack(() => said(id, now));
		}
	};
	untrack(tell);
	return $effect.root(() => {
		$effect(tell);
	});
}

const FOLLOW = 'replay-page-changes';

class PageReplay {
	playing = $state(false);
	/** Whether a recording's page changes show in this page. */
	follow = $state(globalThis.localStorage?.getItem(FOLLOW) !== 'off');
	/** The page before the replay. @type {Map<string, string>} */
	#mine = new Map();
	/** The recording's page so far. @type {Map<string, string>} */
	#theirs = new Map();
	/** What this page read as after each was put in it. A piece that reads otherwise is the person's. @type {Map<string, string>} */
	#shown = new Map();

	begin() {
		this.end();
		for (const [id, p] of parts) this.#mine.set(id, read(p));
		this.playing = true;
	}

	/** One event of the recording's. @param {string} id @param {string} json */
	event(id, json) {
		if (!this.playing) return;
		this.#theirs.set(id, json);
		if (this.follow) this.#put(id, json);
	}

	/** A piece came onto the page: it takes the recording's state for it, if there is one. @param {string} id */
	arrived(id) {
		const p = parts.get(id);
		if (!this.playing || !p) return;
		if (!this.#mine.has(id)) this.#mine.set(id, read(p));
		const json = this.#theirs.get(id);
		if (json && this.follow) this.#put(id, json);
	}

	/** @param {boolean} on */
	setFollow(on) {
		this.follow = on;
		try {
			globalThis.localStorage?.setItem(FOLLOW, on ? 'on' : 'off');
		} catch {
			/* Storage forbidden: for this visit. */
		}
		if (!this.playing) return;
		if (on) for (const [id, json] of this.#theirs) this.#put(id, json);
		else this.#restore();
	}

	end() {
		if (!this.playing) return;
		this.#restore();
		this.playing = false;
		this.#mine.clear();
		this.#theirs.clear();
	}

	/** @param {string} id @param {string} json */
	#put(id, json) {
		const p = parts.get(id);
		if (!p) return;
		// Theirs since it was last put here: that is what to go back to.
		const now = read(p);
		if (now !== this.#shown.get(id)) this.#mine.set(id, now);
		try {
			p.set(JSON.parse(json));
			this.#shown.set(id, read(p));
		} catch {
			/* A piece this page can't take, from another version: it stays as it is. */
		}
	}

	#restore() {
		for (const [id, shown] of this.#shown) {
			const p = parts.get(id);
			const mine = this.#mine.get(id);
			if (p && mine !== undefined && read(p) === shown) p.set(JSON.parse(mine));
		}
		this.#shown.clear();
	}
}

export const pageReplay = new PageReplay();
