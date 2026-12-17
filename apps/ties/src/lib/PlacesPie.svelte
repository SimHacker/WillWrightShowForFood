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
	 * It opens on the mouse's side buttons (back and forward) anywhere on the page, kept from the
	 * browser's history while the page is open; on a right press on the page's background (not on
	 * a screen, a control, a link or text being edited; Shift-right-click is still the browser's
	 * own menu); or on its button (`button`) for a press, a flick and a release; from the keyboard, Enter on the button opens it to be picked with the
	 * keypad's directions. The places are those drawn so far this visit (places.svelte.js), so
	 * the menus grow as the outline is explored.
	 */
	import PieMenu from '@micropolis/pie/PieMenu.svelte';
	import { fromList, withMore } from '@micropolis/pie';
	import { goTo, inside } from './places.svelte.js';

	/** `side`: this one opens on the mouse's side buttons and the background; one per page. @type {{ button?: boolean, side?: boolean, compact?: boolean, shelf?: import('./shelf.svelte.js').Shelf }} */
	let { button = true, side: onSide = false, compact = false, shelf } = $props();

	/** @type {{ x: number, y: number } | null} */
	let at = $state(null);
	/** Opened by a press, tracked until it is let go; or from the keyboard, to be picked in. */
	let pressed = $state(true);

	/** @param {string | null} parent @param {string} title @returns {import('@micropolis/pie').Pie} */
	function menuFor(parent, title) {
		/** @type {import('@micropolis/pie').Item[]} */
		const items = inside(parent).map((p) => ({
			label: p.title,
			about: p.hint || undefined,
			action: { goto: p.id },
			submenu: inside(p.id).length ? menuFor(p.id, p.title) : undefined
		}));
		if (parent) items.unshift({ label: `${title} ↵`, about: `Go to ${title}`, action: { goto: parent } });
		/** @param {import('@micropolis/pie').Item[]} list @param {string} [label] */
		const make = (list, label = title) => fromList(list, { label, labels: { radius: 70 } });
		return make(withMore(items, 8, 'More…', (rest) => make(rest, `More of ${title}`)));
	}

	/** A place on the shelf as an item: marked when it is put away, a submenu when it is out and has nodes in it. @param {import('./shelf.svelte.js').ShelfPlace} p @returns {import('@micropolis/pie').Item} */
	const shelfItem = (p) => {
		const out = shelf?.out(p.id) ?? true;
		return {
			label: out ? p.title : `＋ ${p.title}`,
			about: out ? p.hint : `Bring ${p.title} out into the outline${p.hint ? `: ${p.hint}` : ''}`,
			action: { goto: p.id },
			submenu: out && inside(p.id).length ? menuFor(p.id, p.title) : undefined
		};
	};

	/** The shelf's menu: what matters first, then the groups, each a submenu (one of one place is that place). */
	function shelfMenu() {
		if (!shelf) return menuFor(null, 'Places');
		/** @param {import('@micropolis/pie').Item[]} list @param {string} label */
		const make = (list, label) => fromList(list, { label, labels: { radius: 70 } });
		const { direct, groups } = shelf.menu();
		/** The whole outline at once, and back to the start: with this page's own places, or at the top if it has none. */
		const whole = [
			{ label: 'Everything out', about: 'Bring every place of this page out into the outline at once', action: { shelf: 'all' } },
			{ label: 'Back to the start', about: 'Put away all but what this machine and program start with', action: { shelf: 'reset' } }
		];
		const hasPage = groups.some((g) => g.id === 'page');
		const items = [
			...direct.map(shelfItem),
			...groups.map((g) => {
				const list = [...g.places.map(shelfItem), ...(g.id === 'page' ? whole : [])];
				return list.length === 1 ? list[0] : { label: g.title, about: g.about, submenu: make(withMore(list, 8, 'More…', (rest) => make(rest, `More of ${g.title}`)), g.title) };
			}),
			...(hasPage ? [] : whole)
		];
		return make(withMore(items, 8, 'More…', (rest) => make(rest, 'More places')), 'Places');
	}

	const menu = $derived(at ? shelfMenu() : null);

	const SIDE = new Set([3, 4]);

	/** A right press on the page's background: not on something that takes the mouse itself. @param {MouseEvent} e */
	const onBackground = (e) => e.button === 2 && !e.shiftKey && e.target instanceof Element && !e.target.closest('canvas, input, textarea, select, button, a, [contenteditable], .pie, .console, pre');

	/** @param {MouseEvent} e */
	function side(e) {
		if (!onSide || !(SIDE.has(e.button) || onBackground(e))) return;
		e.preventDefault();
		if (e.type === 'mousedown' && !at) {
			pressed = true;
			at = { x: e.clientX, y: e.clientY };
		}
	}

	/** @param {PointerEvent} e */
	function fromButton(e) {
		e.preventDefault();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		pressed = true;
		at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	}

	/** Enter or Space on the button: the pie, up to be picked in with the keypad or the pointer. @param {KeyboardEvent} e */
	function fromKey(e) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		e.stopPropagation();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		pressed = false;
		at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	}

	/** @param {string} _id @param {import('@micropolis/pie').Item | undefined} item */
	function chose(_id, item) {
		at = null;
		const act = /** @type {{ goto?: string, shelf?: string } | undefined} */ (item?.action);
		if (act?.shelf === 'all') return shelf?.bringAll();
		if (act?.shelf === 'reset') return shelf?.reset();
		const to = act?.goto;
		if (!to) return;
		if (shelf && !shelf.out(to)) shelf.bring(to);
		goTo(to);
	}
</script>

<svelte:window onmousedown={side} onmouseup={side} onauxclick={side} oncontextmenu={(e) => onSide && onBackground(e) && e.preventDefault()} />

{#if button}
	<button type="button" class={['places', { compact }]} title="The page's places as pie menus: press, flick toward one, let go. The mouse's side buttons open it anywhere" onpointerdown={fromButton} onkeydown={fromKey}>☰ Places</button>
{/if}

{#if at && menu}
	<PieMenu pie={menu} {at} {pressed} policy={{ showDelay: 150 }} onchoose={chose} oncancel={() => (at = null)} />
{/if}

<style>
	.places {
		font: inherit;
		white-space: nowrap;
	}
	.places.compact {
		font-size: 0.8rem;
	}
</style>
