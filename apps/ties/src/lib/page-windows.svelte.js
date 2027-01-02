// Windows on the page itself, over everything else, in the manner of gwern.net's popups: each a
// frame with a tab at its top left that shows its title and its buttons. A window is
// overlapping, a normal window you move by its tab and size by its corner, or full frame, the
// zoomed window, filling the page; its tab's ⤢ switches between them.
//
// Two kinds of content. A link (`url`) opens in a frame of its own, an iframe, the way a
// CraftSpace card opens a post or a room without leaving the space. A part of the page (`slot`)
// is a node pulled out of an outline (Outline.svelte, `frame`): the node's live content moves
// into the window, the same elements, still running, and its row stays in the outline, saying
// where the content went. The window remembers where it came from (`origin`): its tab can show
// the row it left, and put the content back there.
//
// Where each window is and how big, overlapping or full, is kept per id in this browser, and is
// a piece of the page (page-state.svelte.js): recorded, played back and shared with the rest.
// The links open on the page are kept too, so a reload brings them back.
//
// A page shown inside a window's frame is itself a hyperties page, with this same store. It
// keeps no windows of its own: it neither reopens the kept links nor saves any, and a window it
// opens opens on the page at the top, beside the one it is in. Otherwise every frame would reopen
// the kept links, itself among them, a window in a window in a window.
import { untrack } from 'svelte';
import { pagePart } from './page-state.svelte.js';

/** @typedef {'overlap' | 'full'} WindowMode */
/** @typedef {{ x: number, y: number, w: number, h: number }} Rect */
/**
 * @typedef {{ label: string, show?: () => void, back?: () => void }} Origin
 * Where a window's content came from: its outline row, by its title; `show` scrolls the row into
 * view and lights it, `back` puts the content back under it.
 */
/**
 * @typedef {{ id: string, title: string, url?: string, slot?: boolean, mode: WindowMode, folded: boolean, rect: Rect, z: number, origin?: Origin, el?: HTMLElement | null, onclose?: () => void }} PageWindow
 */

/** Whether this page is inside a frame, such as a window's: then the page at the top keeps the windows. */
export const inFrame = (() => {
	try {
		return typeof window !== 'undefined' && window.self !== window.top;
	} catch {
		return true;
	}
})();

/** The window store of the page at the top, when it is a hyperties page this page can reach. @returns {PageWindows | null} */
function topStore() {
	try {
		return /** @type {any} */ (window.top)?.__pageWindows ?? null;
	} catch {
		return null;
	}
}

const KEY = (/** @type {string} */ id) => `page-window:${id}`;
const LINKS = 'page-windows:links';

function load(/** @type {string} */ key) {
	try {
		return JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null');
	} catch {
		return null;
	}
}
function keep(/** @type {string} */ key, /** @type {unknown} */ value) {
	try {
		if (value === null) globalThis.localStorage?.removeItem(key);
		else globalThis.localStorage?.setItem(key, JSON.stringify(value));
	} catch {
		/* Storage full or forbidden: the window forgets. */
	}
}

/** A first place for a new window: a little down and right of the last, in the page's middle. @param {number} n */
function firstRect(n) {
	const W = globalThis.innerWidth ?? 1200;
	const H = globalThis.innerHeight ?? 800;
	const w = Math.min(900, Math.round(W * 0.6));
	const h = Math.min(700, Math.round(H * 0.7));
	const step = (n % 6) * 28;
	return { x: Math.max(8, Math.round((W - w) / 2) + step - 70), y: Math.max(8, Math.round((H - h) / 3) + step), w, h };
}

/** Keep a window's tab on the screen, so it can always be grabbed again. @param {Rect} r */
function onScreen(r) {
	const W = globalThis.innerWidth ?? 1200;
	const H = globalThis.innerHeight ?? 800;
	const w = Math.max(240, Math.min(r.w, W));
	const h = Math.max(140, Math.min(r.h, H));
	// The tab is at the window's top left, so the left edge stays on the screen with it.
	return { x: Math.min(Math.max(r.x, 0), W - 80), y: Math.min(Math.max(r.y, 0), H - 40), w, h };
}

/**
 * The windows' colors. Every part of a frame is drawn from these, as CSS variables on the layer the
 * windows are in, so a page, a person or a script can change the scheme; these are the defaults.
 * @typedef {{ tab: string, tabText: string, tabHover: string, border: string, body: string, bodyText: string, grip: string }} WindowColors
 */
/** @type {WindowColors} */
export const DEFAULT_COLORS = { tab: '#c6ebbd', tabText: '#0c2410', tabHover: '#9fd493', border: '#3c6e3d', body: '#000', bodyText: '#d8e8d8', grip: '#c6ebbd' };
const COLORS = 'page-windows:colors';

class PageWindows {
	/** @type {PageWindow[]} */
	list = $state([]);
	/** The color scheme, the defaults with whatever was set over them. @type {WindowColors} */
	colors = $state({ ...DEFAULT_COLORS, ...(load(COLORS) ?? {}) });

	/** Change some of the colors, kept in this browser; `reset` puts the defaults back. @param {Partial<WindowColors> | 'reset'} c */
	setColors(c) {
		this.colors = c === 'reset' ? { ...DEFAULT_COLORS } : { ...this.colors, ...c };
		untrack(() => keep(COLORS, c === 'reset' ? null : this.colors));
	}

	#top = 1;

	/** @param {string} id */
	get(id) {
		return this.list.find((w) => w.id === id);
	}

	/**
	 * Open a window, or bring it to the front if it is open.
	 * @param {{ id: string, title: string, url?: string, slot?: boolean, mode?: WindowMode, at?: { x: number, y: number }, origin?: Origin, onclose?: () => void }} o
	 */
	open(o) {
		const there = this.get(o.id);
		if (there) {
			if (o.mode) there.mode = o.mode;
			this.raise(o.id);
			return there;
		}
		const kept = load(KEY(o.id));
		let rect = kept?.rect ? onScreen(kept.rect) : firstRect(this.list.length);
		if (o.at && !kept?.rect) rect = onScreen({ ...rect, x: o.at.x - 40, y: o.at.y - 14 });
		/** @type {PageWindow} */
		const w = { id: o.id, title: o.title, url: o.url, slot: o.slot, mode: o.mode ?? kept?.mode ?? 'overlap', folded: kept?.folded === true, rect, z: ++this.#top, origin: o.origin, el: null, onclose: o.onclose };
		this.list.push(w);
		this.#save(w);
		this.#saveLinks();
		return this.get(o.id);
	}

	/** Close a window: a link's frame goes; a part of the page goes back where it came from. @param {string} id */
	close(id) {
		const w = this.get(id);
		if (!w) return;
		this.list = this.list.filter((x) => x.id !== id);
		this.#saveLinks();
		w.onclose?.();
	}

	/** @param {string} id */
	raise(id) {
		const w = this.get(id);
		if (w && w.z !== this.#top) w.z = ++this.#top;
	}

	/** @param {string} id @param {WindowMode} [mode] the other one if not named */
	setMode(id, mode) {
		const w = this.get(id);
		if (!w) return;
		w.mode = mode ?? (w.mode === 'full' ? 'overlap' : 'full');
		this.raise(id);
		this.#save(w);
	}

	/**
	 * Fold a window down to its tab, or open it out again. A folded window is only its tab: the tab
	 * is the window's icon, to drag about, and later to put in lists, outlines and containers. Its
	 * size is kept for when it opens. @param {string} id @param {boolean} [folded] the other way if not named
	 */
	fold(id, folded) {
		const w = this.get(id);
		if (!w) return;
		w.folded = folded ?? !w.folded;
		this.raise(id);
		this.#save(w);
	}

	/** @param {string} id @param {Rect} rect */
	place(id, rect) {
		const w = this.get(id);
		if (!w) return;
		w.rect = onScreen(rect);
		this.#save(w);
	}

	/** Where a pulled-out part's content goes: the window's frame, once the host has drawn it. @param {string} id */
	slotOf(id) {
		return this.get(id)?.el ?? null;
	}

	/** @param {PageWindow} w */
	#save(w) {
		untrack(() => keep(KEY(w.id), { mode: w.mode, folded: w.folded, rect: w.rect }));
	}

	#saveLinks() {
		if (inFrame) return;
		untrack(() =>
			keep(
				LINKS,
				this.list.filter((w) => w.url).map((w) => ({ id: w.id, title: w.title, url: w.url }))
			)
		);
	}

	/** The links that were open on the page when it went, opened again. */
	restoreLinks() {
		if (inFrame) return;
		for (const l of load(LINKS) ?? []) if (l?.id && l?.url && !this.get(l.id)) this.open({ id: l.id, title: l.title ?? l.url, url: l.url });
	}

	/** What a recording or a shared page holds of the windows: which links are open, and where every window is. */
	snapshot() {
		return this.list.map((w) => ({ id: w.id, title: w.title, url: w.url, mode: w.mode, folded: w.folded, rect: w.rect }));
	}

	/** @param {any[]} v */
	restore(v) {
		if (!Array.isArray(v)) return;
		for (const s of v) {
			const w = this.get(s.id) ?? (s.url ? this.open({ id: s.id, title: s.title ?? s.url, url: s.url }) : undefined);
			if (!w) continue;
			if (s.mode === 'overlap' || s.mode === 'full') w.mode = s.mode;
			if (typeof s.folded === 'boolean') w.folded = s.folded;
			if (s.rect) w.rect = onScreen(s.rect);
		}
		for (const w of [...this.list]) if (w.url && !v.some((s) => s.id === w.id)) this.close(w.id);
	}
}

export const pageWindows = new PageWindows();
if (typeof window !== 'undefined' && !inFrame) /** @type {any} */ (window).__pageWindows = pageWindows;

/** For the host: the windows as a piece of the page, from an $effect. */
export function pageWindowsPart() {
	if (inFrame) return;
	return pagePart(
		'windows',
		() => pageWindows.snapshot(),
		(v) => pageWindows.restore(v)
	);
}

/**
 * A link as a window can show it. YouTube refuses to show its watch pages in a frame, so a watch
 * or youtu.be link becomes YouTube's embeddable player for the same video, starting at the same
 * time (t=1h2m3s, t=3723s or t=3723 all become start=3723).
 * @param {string} url
 */
export function framable(url) {
	let u;
	try {
		u = new URL(url, globalThis.location?.href ?? 'https://hyperties.org/');
	} catch {
		return url;
	}
	const host = u.hostname.replace(/^www\.|^m\./, '');
	const id = host === 'youtu.be' ? u.pathname.slice(1) : host === 'youtube.com' && u.pathname === '/watch' ? u.searchParams.get('v') : null;
	if (!id) return url;
	const t = u.searchParams.get('t') ?? u.searchParams.get('start') ?? '';
	const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t);
	const start = m ? (Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)) : 0;
	return `https://www.youtube.com/embed/${encodeURIComponent(id)}${start ? `?start=${start}` : ''}`;
}

/**
 * Open a link in a window on the page: overlapping, or full frame.
 * @param {string} url @param {string} title @param {WindowMode} [mode]
 */
export function openLinkWindow(url, title, mode = 'overlap') {
	url = framable(url);
	if (inFrame) {
		const top = topStore();
		if (top) return top.open({ id: `link:${new URL(url, location.href).href}`, title, url: new URL(url, location.href).href, mode });
		window.open(url, '_blank', 'noopener');
		return undefined;
	}
	return pageWindows.open({ id: `link:${url}`, title, url, mode });
}
