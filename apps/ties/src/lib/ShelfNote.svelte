<script>
	/**
	 * The line under a machine page's outline while parts of the page are hidden: the menu's
	 * button first, then what it does and what is in there.
	 */
	import PlacesPie from './PlacesPie.svelte';

	/** @type {{ shelf: import('./shelf.svelte.js').Shelf }} */
	let { shelf } = $props();

	/** The menu's groups with something hidden in them, as words. */
	const kinds = $derived(
		shelf
			.menu()
			.groups.filter((g) => g.places.some((p) => !shelf.out(p.id)))
			.map((g) => g.title.toLowerCase())
	);
	const listed = $derived(kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} and ${kinds.at(-1)}` : (kinds[0] ?? ''));
</script>

{#if shelf.away}
	<p>
		<PlacesPie {shelf} /> Press this menu to see more of this page. {shelf.away} more {shelf.away === 1 ? 'part is' : 'parts are'} hidden{listed ? `: ${listed}` : ''}. Right-clicking the page's background opens the same menu.
	</p>
{/if}

<style>
	p {
		margin: 0.8rem 0.4rem;
		opacity: 0.85;
	}
</style>
