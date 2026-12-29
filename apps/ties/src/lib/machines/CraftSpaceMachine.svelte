<script>
	// CraftSpace as an app of the Machine Room's browser system (packages/craftspace). With no
	// collection named, the collection is the catalog itself, every thing opening its entry. An
	// entry can name a pack instead (runs.collection, a /packs/craftspace/<id>/ directory with
	// things.json and arrangement.json, made by packages/craftspace/scripts/spacecraft-export.mjs):
	// then the space starts from the pack's arrangement. A thing opens in a new tab, so the space
	// stays as it is. The page's URL can set the view: ?show=, &magnet=, &center=, &facet=
	// (craftspace/view-url.js).
	import { catalogCollection } from '@wwsff/craftspace';
	import { catalog, CATALOG_BASE } from '$lib/catalog.js';
	import { guidePage } from '$lib/repo-docs.js';
	import CraftSpaceView from '$lib/craftspace/CraftSpaceView.svelte';

	let { entry } = $props();
	const pack = /** @type {string | undefined} */ (entry?.runs?.collection);
	const facet = /** @type {string} */ (entry?.runs?.facet ?? (pack ? '' : 'system'));

	/** @type {Promise<{ things: import('@wwsff/craftspace').Thing[], initial: any }>} */
	const loaded = pack
		? Promise.all([fetch(`${pack}things.json`).then((r) => r.json()), fetch(`${pack}arrangement.json`).then((r) => (r.ok ? r.json() : null))]).then(([c, a]) => ({ things: c.things, initial: a }))
		: Promise.resolve({
				things: catalogCollection(catalog, { base: CATALOG_BASE, guideUrl: guidePage }).things.filter((t) => t.id !== entry?.id),
				initial: null
			});

	/** A thing opens in a new tab. @param {import('@wwsff/craftspace').Thing} t */
	function open(t) {
		if (t.opens) window.open(t.opens, '_blank', 'noopener');
	}
</script>

<div class="craftspace-machine">
	{#await loaded}
		<p class="hint">Loading the collection…</p>
	{:then { things, initial }}
		<CraftSpaceView
			{things}
			{initial}
			{facet}
			id={entry?.id ?? 'machine-room'}
			height="calc(100vh - 160px)"
			onopen={open}
			url
			thingItemsLabel={pack ? 'Archive' : 'Catalog'}
			thingItems={(t, ctx) =>
				pack
					? [
							t.opens ? { label: 'Read it', about: 'Open the book at the Internet Archive', action: () => open(t) } : undefined,
							t.facets.creator?.[0] ? { label: 'Same author', about: `A magnet for ${t.facets.creator[0]}`, action: () => ctx.addMagnet(t.facets.creator?.[0] ?? '', 'creator') } : undefined,
							t.facets.year?.[0] ? { label: `Same year`, about: `A magnet for ${t.facets.year[0]}`, action: () => ctx.addMagnet(t.facets.year?.[0] ?? '', 'year') } : undefined,
							t.facets.subject?.[0] ? { label: 'Same subject', about: `A magnet for ${t.facets.subject[0]}`, action: () => ctx.addMagnet(t.facets.subject?.[0] ?? '', 'subject') } : undefined
						]
					: [
							t.opens ? { label: 'Run here', about: 'Open it in this tab, its machine running', action: () => (location.href = /** @type {string} */ (t.opens)) } : undefined,
							t.opens ? { label: 'Show in catalog', about: 'Go to the catalog folder it is in', action: () => (location.href = /** @type {string} */ (t.opens).replace(/[^/]+\/$/, '')) } : undefined
						]}
		/>
	{:catch e}
		<p class="hint">The collection did not load: {e.message}</p>
	{/await}
	<p class="hint">
		Drag things and magnets; flick to throw; click a picture to open it, shift-click to select it. Wheel or pinch to zoom, drag the background to pan, double click it to fit.
		<a href={guidePage('packages/cabinet/guides/craftspace.md')}>How it works</a>
	</p>
</div>

<style>
	.craftspace-machine {
		padding: 6px;
	}
	.hint {
		font-size: 0.85em;
		opacity: 0.75;
		margin: 4px 0 0;
	}
</style>
