<script>
	/**
	 * The page's places as nested pie menus (WEBTOP.md, "Places"): the outline's top nodes in
	 * Blender's order, opposite pairs first, and each node with nodes in it a submenu whose first
	 * item goes to the node itself. Choosing a place opens the nodes on the way and brings it into
	 * view. A submenu has its way back pinned opposite the direction it was opened in.
	 *
	 * It opens on the mouse's side buttons (back and forward) anywhere on the page, kept from the
	 * browser's history while the page is open, or on its button (`button`) for a press, a flick
	 * and a release. The places are those drawn so far this visit (places.svelte.js), so the
	 * menus grow as the outline is explored.
	 */
	import PieMenu from '@micropolis/pie/PieMenu.svelte';
	import { fromList } from '@micropolis/pie';
	import { goTo, inside } from './places.svelte.js';

	/** `side`: this one opens on the mouse's side buttons; one per page. @type {{ button?: boolean, side?: boolean, compact?: boolean }} */
	let { button = true, side: onSide = false, compact = false } = $props();

	/** @type {{ x: number, y: number } | null} */
	let at = $state(null);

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
		return fromList(items, { label: title, labels: { radius: 70 } });
	}

	const menu = $derived(at ? menuFor(null, 'Places') : null);

	const SIDE = new Set([3, 4]);

	/** @param {MouseEvent} e */
	function side(e) {
		if (!onSide || !SIDE.has(e.button)) return;
		e.preventDefault();
		if (e.type === 'mousedown' && !at) at = { x: e.clientX, y: e.clientY };
	}

	/** @param {PointerEvent} e */
	function fromButton(e) {
		e.preventDefault();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	}

	/** @param {string} _id @param {import('@micropolis/pie').Item | undefined} item */
	function chose(_id, item) {
		at = null;
		const to = /** @type {{ goto?: string } | undefined} */ (item?.action)?.goto;
		if (to) goTo(to);
	}
</script>

<svelte:window onmousedown={side} onmouseup={side} onauxclick={side} />

{#if button}
	<button type="button" class={['places', { compact }]} title="The page's places as pie menus: press, flick toward one, let go. The mouse's side buttons open it anywhere" onpointerdown={fromButton}>◔ Places</button>
{/if}

{#if at && menu}
	<PieMenu pie={menu} {at} pressed={true} policy={{ showDelay: 150 }} onchoose={chose} oncancel={() => (at = null)} />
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
