<script>
	/**
	 * What a job with a Lisp or an MDL in it offers, on its row in the jobs table: its data, in the
	 * browser of globals (LispsPanel), and for Zork's own job the map and the dashboard. Press the
	 * handle, or press right anywhere on the row.
	 */
	import PieMenu from '@micropolis/pie/PieMenu.svelte';
	import { pie } from '@micropolis/pie';
	import { lisps } from './LispsPanel.svelte';
	import { lockFor, pieProps, piePrefs } from './pie-prefs.svelte.js';
	import { pieAllowed } from './places-menu.js';
	import { goTo } from './places.svelte.js';

	/** `zork`: this page has Zork's map and dashboard, and this is Zork's job. @type {{ world: import('./pdp10.svelte.js').ItsWorld, zork?: boolean }} */
	let { world, zork = false } = $props();

	const who = $derived(`${world.uname} ${world.jname}`);
	const data = $derived(`${world.language === 'MDL' ? 'MDL' : 'Lisp'} Data`);
	/** @type {{ x: number, y: number, pressed: boolean, lock?: boolean } | null} */
	let at = $state(null);
	const menu = $derived(
		pie({ count: 4, center: { radius: 14 }, labels: { radius: 64 }, label: who }, [
			{ label: data, about: `The variables and objects of ${who}, live`, action: 'data' },
			zork ? { label: 'Map', about: 'The dungeon, drawn as you find it', action: 'map' } : undefined,
			zork ? { label: 'Dashboard', about: 'Where everyone is and what they carry. It gives the game away', action: 'dashboard' } : undefined,
			undefined
		])
	);

	/** @param {string} _choice @param {import('@micropolis/pie').Item | undefined} item */
	function chose(_choice, item) {
		at = null;
		if (item?.action === 'data') {
			lisps.picked = world.job;
			goTo('pdp10-lisps');
		} else if (item?.action === 'map') goTo('pdp10-zork-map');
		else if (item?.action === 'dashboard') goTo('pdp10-zork');
	}

	/** The handle's middle, for a menu opened from it. @param {Event} e */
	const middle = (e) => {
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
	};
	/** @param {PointerEvent} e */
	function down(e) {
		if (e.button !== 0 && e.pointerType === 'mouse') return;
		e.preventDefault();
		e.stopPropagation();
		at = { ...middle(e), pressed: true, lock: !!lockFor(e) };
	}
	/** @param {KeyboardEvent} e */
	function key(e) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		at = { ...middle(e), pressed: false };
	}
	/** A right press anywhere on the row. @param {HTMLElement} el */
	function onRow(el) {
		const tr = el.closest('tr');
		if (!tr) return;
		/** @param {MouseEvent} e */
		const press = (e) => {
			if (e.button !== 2 || e.shiftKey || !pieAllowed(e)) return;
			e.preventDefault();
			e.stopPropagation();
			at = { x: e.clientX, y: e.clientY, pressed: true, lock: !!lockFor(e) };
		};
		/** @param {MouseEvent} e */
		const no = (e) => {
			if (!e.shiftKey) (e.preventDefault(), e.stopPropagation());
		};
		tr.addEventListener('mousedown', press);
		tr.addEventListener('contextmenu', no);
		return () => {
			tr.removeEventListener('mousedown', press);
			tr.removeEventListener('contextmenu', no);
		};
	}
</script>

<button type="button" aria-haspopup="menu" aria-label="{who}: its menu" title="🥧 {who}: press for its menu, flick toward an item and let go, or click and pick" onpointerdown={down} onkeydown={key} {@attach onRow}>🥧 {world.language}</button>
{#if at}
	<PieMenu {...pieProps()} pie={menu} {at} pressed={at.pressed} lock={!!at.lock} policy={{ showDelay: piePrefs.delay }} onchoose={chose} oncancel={() => (at = null)} />
{/if}

<style>
	button {
		border: none;
		border-radius: 0.3rem;
		background: none;
		color: inherit;
		font: inherit;
		padding: 0 0.3rem;
		cursor: context-menu;
		touch-action: none;
	}
	button:hover,
	button:focus-visible {
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
</style>
