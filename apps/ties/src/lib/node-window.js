/**
 * A part of the page in a tab of its own (OUTLINE-AND-TOOLBAR.md, "A node in a window of its
 * own"). The tab is a normal one, in front, so it can be dragged out to a window of its own or
 * another monitor, grouped with other tabs, and taken full screen. It loads
 * `static/node-window.html`, a blank page of this site, whose address names the part; it tells
 * this page it is there, and the part is mounted into it with Svelte's `mount`, given the
 * contexts of where it came from. The tab is the same origin and the same program, opened without
 * `noopener`: nothing is serialized, and what it shows comes from the page's state and stays live.
 *
 * Only a tab this page opens itself knows the page: one opened by a ⌘-click or a ⇧-click on a
 * link has no `opener` (Chrome cuts it off), and is left with nothing to show. So the buttons
 * that open these are buttons, and a tab behind this one, or in a new window, is not possible.
 *
 * The tab gets the page's styles, copied into its head and copied again when the page's change
 * (Vite adds and replaces them as modules load). It closes when the page goes. Closing or
 * reloading it calls `onclose`, which brings the content back.
 *
 * Code in the content uses its own document (`el.ownerDocument`, its `defaultView`), not the
 * page's: listeners, pointer lock, full screen, the focus and frames are each window's own.
 * The `node-window` context is `{ win, doc }` in the tab and absent on the page.
 */
import { mount, unmount } from 'svelte';
import NodeWindowHost from './NodeWindowHost.svelte';

/** The page's styles into the tab's head, replacing the last copy. @param {Document} doc */
function copyStyles(doc) {
	for (const old of doc.head.querySelectorAll('[data-from-page]')) old.remove();
	for (const node of document.head.querySelectorAll('link[rel~="stylesheet"], style')) {
		const copy = /** @type {HTMLElement} */ (node.cloneNode(true));
		if (node.tagName === 'LINK') copy.setAttribute('href', /** @type {HTMLLinkElement} */ (node).href);
		copy.dataset.fromPage = '';
		doc.head.append(copy);
	}
}

/** @typedef {{ name: string, title: string, content: import('svelte').Snippet<[any]>, arg?: any, context?: Map<any, any>, onclose?: (why: 'closed' | 'page') => void }} NodeWindowOptions */

/** Tabs opened and not yet loaded, by name, and the one each was opened for. @type {Map<string, { o: NodeWindowOptions, win: Window, here: (win: Window) => void }>} */
const waiting = new Map();

if (typeof window !== 'undefined') {
	window.addEventListener('node-window-here', (e) => {
		const { name, win } = /** @type {CustomEvent<{ name: string, win: Window }>} */ (e).detail;
		const w = waiting.get(name);
		if (!w || w.win !== win) return;
		waiting.delete(name);
		w.here(win);
	});
}

/**
 * @typedef {{ win: Window, focus(): void, close(): void }} NodeWindow
 * @param {NodeWindowOptions} o
 * `name` names the part, in the tab's address. `content` is rendered with `arg`, so one snippet
 * can serve several tabs. `onclose` says why: the person closed or reloaded the tab, or the page
 * is going. The content is mounted once the tab has loaded.
 * @returns {NodeWindow | null} null when the browser would not open it
 */
export function openNodeWindow(o) {
	const win = window.open(`/node-window.html#${encodeURIComponent(o.name)}`, '_blank');
	if (!win) return null;

	let done = false;
	/** @type {(() => void) | null} */
	let undo = null;
	/** @param {'closed' | 'page'} why */
	const finish = (why) => {
		if (done) return;
		done = true;
		if (waiting.get(o.name)?.win === win) waiting.delete(o.name);
		clearInterval(poll);
		window.removeEventListener('pagehide', leave);
		undo?.();
		o.onclose?.(why);
	};
	const leave = () => {
		finish('page');
		win.close();
	};
	window.addEventListener('pagehide', leave);
	const poll = setInterval(() => win.closed && finish('closed'), 1000);

	waiting.set(o.name, {
		o,
		win,
		here: () => {
			if (done) return;
			const doc = win.document;
			for (const a of document.documentElement.attributes) doc.documentElement.setAttribute(a.name, a.value);
			doc.title = o.title;
			copyStyles(doc);
			doc.body.replaceChildren();
			doc.body.style.margin = '0';
			const styles = new MutationObserver(() => copyStyles(doc));
			styles.observe(document.head, { childList: true, subtree: true, characterData: true });
			const context = new Map(o.context ?? []);
			context.set('node-window', { win, doc });
			const app = mount(NodeWindowHost, { target: doc.body, props: { content: o.content, arg: o.arg }, context });
			undo = () => {
				styles.disconnect();
				try {
					unmount(app);
				} catch {
					/* The tab's document is already gone. */
				}
			};
			// Its own close, or a reload, which would leave it blank: either way the content goes home.
			win.addEventListener('pagehide', () => {
				finish('closed');
				setTimeout(() => {
					if (!win.closed) win.close();
				}, 0);
			});
		}
	});

	return {
		win,
		focus: () => win.focus(),
		close: () => {
			finish('closed');
			win.close();
		}
	};
}
