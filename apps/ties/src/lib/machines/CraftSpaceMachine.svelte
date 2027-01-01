<script>
	// CraftSpace as an app of the Machine Room's browser system (packages/craftspace). With no
	// collection named, the collection is the catalog itself, every thing opening its entry. An
	// entry can name a pack instead (runs.collection, a /packs/craftspace/<id>/ directory with
	// things.json and arrangement.json, made by packages/craftspace/scripts/spacecraft-export.mjs):
	// then the space starts from the pack's arrangement. A thing opens in a new tab, so the space
	// stays as it is. Or it names a source built in (runs.source): zork-map is Zork's rooms and exits
	// from its source, drawn as a map (packages/craftspace/MAPS.md), with no game running. The page's URL can set the view: ?show=, &magnet=, &center=, &facet=
	// (craftspace/view-url.js).
	import { catalogCollection } from '@wwsff/craftspace';
	import { catalog, CATALOG_BASE } from '$lib/catalog.js';
	import { guidePage } from '$lib/repo-docs.js';
	import CraftSpaceView from '$lib/craftspace/CraftSpaceView.svelte';
	import { openLinkWindow } from '$lib/page-windows.svelte.js';

	let { entry } = $props();
	// Everything follows the entry, so choosing another CraftSpace in the catalog while one is
	// running loads the new one (and the view below is remade for it, keyed by the entry's id).
	const pack = $derived(/** @type {string | undefined} */ (entry?.runs?.collection));
	const source = $derived(/** @type {string | undefined} */ (entry?.runs?.source));
	const facet = $derived(/** @type {string} */ (entry?.runs?.facet ?? (pack || source ? '' : 'system')));
	/** The facets "Magnets for" offers: the entry's own list (runs.facets), else the view's defaults. */
	const facets = $derived(/** @type {string[] | undefined} */ (entry?.runs?.facets));

	/** A pack's things, its arrangement if it has one, and its thumbnail atlas if it has one
	 * (packages/craftspace/scripts/atlas.mjs), its sheets' urls made whole. */
	/** @type {Promise<{ things: import('@wwsff/craftspace').Thing[], initial: any, atlas: any, map?: any, facetOrder?: Record<string, string[]> }>} */
	const loaded = $derived(load(source, pack, entry?.id));

	/** @param {string | undefined} source @param {string | undefined} pack @param {string | undefined} self */
	function load(source, pack, self) {
		return source === 'zork-map'
		? Promise.all([import('$lib/zork-space.js'), import('$lib/zork-map.svelte.js')]).then(([{ zorkSpace }, { ZorkMapState }]) => ({ ...zorkSpace(new ZorkMapState()), atlas: null, map: { compass: true } }))
		: pack
		? Promise.all([
				fetch(`${pack}things.json`).then((r) => r.json()),
				fetch(`${pack}arrangement.json`).then((r) => (r.ok ? r.json() : null)),
				fetch(`${pack}atlas.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
			]).then(([c, a, t]) => ({
				things: c.things,
				facetOrder: c.facetOrder ?? {},
				initial: a,
				atlas: t && { ...t, sheets: t.sheets.map((/** @type {string[]} */ l) => l.map((u) => pack + u)) }
			}))
		: Promise.resolve({
				things: catalogCollection(catalog, { base: CATALOG_BASE, guideUrl: guidePage }).things.filter((t) => t.id !== self),
				initial: null,
				atlas: null
			});
	}

	/** A thing opens in a new tab. @param {import('@wwsff/craftspace').Thing} t */
	function open(t) {
		if (t.opens) window.open(t.opens, '_blank', 'noopener');
	}
</script>

<div class="craftspace-machine">
	{#key entry?.id}
	{#await loaded}
		<p class="hint">Loading the collection…</p>
	{:then { things, initial, atlas, map, facetOrder }}
		<CraftSpaceView
			{map}
			facetOrder={facetOrder ?? {}}
			favorites={entry?.runs?.favorites ?? []}
			{things}
			{initial}
			{atlas}
			{facet}
			{...facets ? { facets } : {}}
			id={entry?.id ?? 'machine-room'}
			height="calc(100vh - 160px)"
			onopen={open}
			url
			thingItemsLabel={pack ? (facets ? 'More' : 'Archive') : 'Catalog'}
			thingItems={(t, ctx) =>
				pack
					? [
							t.opens ? { label: 'Read it', about: 'Open it in a window over the space', action: () => openLinkWindow(/** @type {string} */ (t.opens), t.label ?? t.title, 'overlap') } : undefined,
							...(facets ?? ['creator', 'year', 'subject'])
								.filter((f) => t.facets[f]?.[0])
								.slice(0, 6)
								.map((f) => ({ label: `Same ${f}`, about: `A magnet for ${t.facets[f]?.[0]}`, action: () => ctx.addMagnet(t.facets[f]?.[0] ?? '', f) }))
						]
					: [
							t.opens ? { label: 'Run here', about: 'Open it in this tab, its machine running', action: () => (location.href = /** @type {string} */ (t.opens)) } : undefined,
							t.opens ? { label: 'Show in catalog', about: 'Go to the catalog folder it is in', action: () => (location.href = /** @type {string} */ (t.opens).replace(/[^/]+\/$/, '')) } : undefined
						]}
		/>
	{:catch e}
		<p class="hint">The collection did not load: {e.message}</p>
	{/await}
	{/key}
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
