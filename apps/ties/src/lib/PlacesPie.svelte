<script>
	/**
	 * The base menu of a page: its places as nested pie menus (WEBTOP.md, "The shelf" and
	 * "Places"). With a shelf, it lists everything the page has, out or put away: this page's own
	 * guide and the program's places first, then the groups (guides, screens, the machine, the
	 * network, looking inside, this page), each a submenu; a place put away is marked ＋, and
	 * choosing it brings it out into the outline and goes to it, while one that is out is just
	 * gone to. Without a shelf, it lists the outline's nodes as they are drawn. At most eight to a
	 * pie, the rest behind "More…"; a node with nodes in it is a submenu whose first item goes to
	 * the node itself. Choosing a place opens the nodes on the way and brings it into
	 * view. A submenu has its way back pinned opposite the direction it was opened in.
	 *
	 * It opens on the mouse's side buttons (back and forward) anywhere on the page but a machine's
	 * screen, and never while the pointer is locked, kept from the browser's history while the page
	 * is open; on a right press on the page's background (not on a screen, a control, a link or text being edited; Shift-right-click is still the browser's
	 * own menu); or on its button (`button`) for a press, a flick and a release; from the keyboard, Enter on the button opens it to be picked with the
	 * keypad's directions. The places are those drawn so far this visit (places.svelte.js), so
	 * the menus grow as the outline is explored.
	 */
	import { untrack } from 'svelte';
	import PieMenu from '@micropolis/pie/PieMenu.svelte';
	import { choosePlace, pieAllowed, placesMenu } from './places-menu.js';
	import { lockFor, pieProps, piePrefs } from './pie-prefs.svelte.js';

	/** `side`: this one opens on the mouse's side buttons and the background; one per page. `handle`: the page's round handle, for the start of its toolbar. @type {{ button?: boolean, side?: boolean, handle?: boolean, compact?: boolean, shelf?: import('./shelf.svelte.js').Shelf }} */
	let { button = true, side: onSide = false, handle = false, compact = false, shelf } = $props();

	/** @type {{ x: number, y: number } | null} */
	let at = $state(null);
	/** Opened by a press, tracked until it is let go; or from the keyboard, to be picked in. */
	let pressed = $state(true);
	/** Opened by a mouse press, with the preference on: the pie holds the pointer while it is up. */
	let lock = $state(false);

	/** Made when it opens and kept while it is up, as the rows' pies are. */
	const menu = $derived(at ? untrack(() => placesMenu(shelf)) : null);

	const SIDE = new Set([3, 4]);

	/** A right press on the page's background: not on something that takes the mouse itself. @param {MouseEvent} e */
	const onBackground = (e) => e.button === 2 && !e.shiftKey && e.target instanceof Element && !e.target.closest('canvas, input, textarea, select, button, a, [contenteditable], .pie, .console, pre');

	/** @param {MouseEvent} e */
	function side(e) {
		if (!onSide || !(SIDE.has(e.button) || onBackground(e)) || !pieAllowed(e)) return;
		e.preventDefault();
		if (e.type === 'mousedown' && !at) {
			pressed = true;
			lock = lockFor(e);
			at = { x: e.clientX, y: e.clientY };
		}
	}

	/** @param {PointerEvent} e */
	function fromButton(e) {
		e.preventDefault();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		pressed = true;
		lock = lockFor(e);
		at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	}

	/** Enter or Space on the button: the pie, up to be picked in with the keypad or the pointer. @param {KeyboardEvent} e */
	function fromKey(e) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		e.stopPropagation();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		pressed = false;
		lock = false;
		at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	}

	/** @param {string} _id @param {import('@micropolis/pie').Item | undefined} item */
	function chose(_id, item) {
		at = null;
		choosePlace(shelf, item);
	}
</script>

<svelte:window onmousedown={side} onmouseup={side} onauxclick={side} oncontextmenu={(e) => onSide && onBackground(e) && pieAllowed(e) && e.preventDefault()} />

{#if handle}
	<!-- The page's own handle, first in its toolbar and always there: nothing moves it or takes it out. -->
	<button
		type="button"
		class="handle"
		aria-label="This page's menu: Places"
		title="🥧 This page's menu, always here: everything on the page, out or put away. Press and flick, or click"
		onpointerdown={fromButton}
		onkeydown={fromKey}>🥧</button
	>
{/if}

{#if button}
	<button type="button" class={['places', { compact }]} title="🥧 The page's places as pie menus: press, flick toward one, let go. The mouse's side buttons open it anywhere" onpointerdown={fromButton} onkeydown={fromKey}>🥧 Places</button>
{/if}

{#if at && menu}
	<PieMenu {...pieProps()} pie={menu} {at} {pressed} {lock} policy={{ showDelay: piePrefs.delay }} onchoose={chose} oncancel={() => (at = null)} />
{/if}

<style>
	.places {
		font: inherit;
		white-space: nowrap;
	}
	.handle {
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		font-size: 1.2rem;
		line-height: 1;
		border: 1px solid rgb(245 239 227 / 0.35);
		background: rgb(26 24 19 / 0.75);
		color: #f4efe3;
		cursor: context-menu;
		touch-action: none;
	}
	.handle:hover,
	.handle:focus-visible {
		background: rgb(26 24 19 / 0.95);
	}
	.places.compact {
		font-size: 0.8rem;
	}
</style>
