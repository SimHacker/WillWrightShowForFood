/**
 * A part of the page in a window of its own (OUTLINE-AND-TOOLBAR.md, "A node in a window of
 * its own"). The window is opened from the page without `noopener`, so it is the same origin
 * and the same program: the content is the page's own snippet, mounted with Svelte's `mount`
 * into the window's body, given the contexts of where it came from. Nothing is serialized;
 * what it shows comes from the page's state and stays live.
 *
 * The window gets the page's styles, copied into its head and copied again when the page's
 * change (Vite adds and replaces them as modules load). Its place and size are kept in this
 * browser by name, so it opens where it was. It closes when the page goes. Closing or reloading
 * it calls `onclose`, which brings the content back.
 *
 * Code in the content uses its own document (`el.ownerDocument`, its `defaultView`), not the
 * page's: listeners, pointer lock, full screen, the focus and frames are each window's own.
 * The `node-window` context is `{ win, doc }` in the window and absent on the page.
 */
import { mount, unmount } from 'svelte';
import NodeWindowHost from './NodeWindowHost.svelte';

const KEY = (/** @type {string} */ name) => `node-window:${name}`;

/** @param {string} name @returns {{ x: number, y: number, w: number, h: number } | null} */
function keptPlace(name) {
	try {
		const p = JSON.parse(globalThis.localStorage?.getItem(KEY(name)) ?? 'null');
		return p && [p.x, p.y, p.w, p.h].every((n) => Number.isFinite(n)) ? p : null;
	} catch {
		return null;
	}
}

/** @param {string} name @param {Window} win */
function keepPlace(name, win) {
	try {
		if (win.closed || !win.outerWidth) return;
		const p = { x: win.screenX, y: win.screenY, w: win.innerWidth, h: win.innerHeight };
		globalThis.localStorage?.setItem(KEY(name), JSON.stringify(p));
	} catch {
		/* Storage forbidden, or the window is going: the place is forgotten. */
	}
}

/** The page's styles into the window's head, replacing the last copy. @param {Document} doc */
function copyStyles(doc) {
	for (const old of doc.head.querySelectorAll('[data-from-page]')) old.remove();
	for (const node of document.head.querySelectorAll('link[rel~="stylesheet"], style')) {
		const copy = /** @type {HTMLElement} */ (node.cloneNode(true));
		if (node.tagName === 'LINK') copy.setAttribute('href', /** @type {HTMLLinkElement} */ (node).href);
		copy.dataset.fromPage = '';
		doc.head.append(copy);
	}
}

/**
 * @typedef {{ win: Window, focus(): void, close(): void }} NodeWindow
 * @param {{
 *   name: string,
 *   title: string,
 *   content: import('svelte').Snippet<[any]>,
 *   arg?: any,
 *   context?: Map<any, any>,
 *   width?: number,
 *   height?: number,
 *   onclose?: (why: 'closed' | 'page') => void
 * }} o
 * `name` is the window's, and where its place is kept. `content` is rendered with `arg`, so one
 * snippet can serve several windows. `onclose` says why: the person closed or reloaded the
 * window, or the page is going.
 * @returns {NodeWindow | null} null when the browser would not open it
 */
export function openNodeWindow(o) {
	const kept = keptPlace(o.name);
	const w = Math.round(kept?.w ?? o.width ?? 800);
	const h = Math.round(kept?.h ?? o.height ?? 600);
	const at = kept ? `,left=${Math.round(kept.x)},top=${Math.round(kept.y)}` : '';
	const win = window.open('', o.name, `popup,width=${w},height=${h}${at}`);
	if (!win) return null;
	const doc = win.document;
	// A window of this name left from before the page reloaded still has its old content.
	doc.head.replaceChildren();
	doc.body.replaceChildren();
	for (const a of document.documentElement.attributes) doc.documentElement.setAttribute(a.name, a.value);
	const base = doc.createElement('base');
	base.href = document.baseURI;
	const meta = doc.createElement('meta');
	meta.setAttribute('charset', 'utf-8');
	doc.head.append(meta, base);
	doc.title = o.title;
	copyStyles(doc);
	doc.body.style.margin = '0';
	const styles = new MutationObserver(() => copyStyles(doc));
	styles.observe(document.head, { childList: true, subtree: true, characterData: true });

	const context = new Map(o.context ?? []);
	context.set('node-window', { win, doc });
	const app = mount(NodeWindowHost, { target: doc.body, props: { content: o.content, arg: o.arg }, context });

	let done = false;
	/** @param {'closed' | 'page'} why */
	const finish = (why) => {
		if (done) return;
		done = true;
		keepPlace(o.name, win);
		styles.disconnect();
		clearInterval(poll);
		window.removeEventListener('pagehide', leave);
		try {
			unmount(app);
		} catch {
			/* The window's document is already gone. */
		}
		o.onclose?.(why);
	};
	// Its own close button, or a reload, which would leave it blank: either way the content goes home.
	win.addEventListener('pagehide', () => {
		finish('closed');
		setTimeout(() => {
			if (!win.closed) win.close();
		}, 0);
	});
	const leave = () => {
		finish('page');
		win.close();
	};
	window.addEventListener('pagehide', leave);
	const poll = setInterval(() => (win.closed ? finish('closed') : keepPlace(o.name, win)), 1000);

	return {
		win,
		focus: () => win.focus(),
		close: () => {
			finish('closed');
			win.close();
		}
	};
}
