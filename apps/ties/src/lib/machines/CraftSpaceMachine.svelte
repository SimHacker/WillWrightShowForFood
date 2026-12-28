<script>
	// CraftSpace as an app of the Machine Room's browser system: the whole catalog as a space
	// (packages/craftspace), arranged by magnets and physics, every thing opening its entry.
	import { goto } from '$app/navigation';
	import { catalogCollection } from '@wwsff/craftspace';
	import { catalog, CATALOG_BASE } from '$lib/catalog.js';
	import { guidePage } from '$lib/repo-docs.js';
	import CraftSpaceView from '$lib/craftspace/CraftSpaceView.svelte';

	let { entry } = $props();
	const collection = catalogCollection(catalog, { base: CATALOG_BASE, guideUrl: guidePage });
	const things = collection.things.filter((t) => t.id !== entry?.id);
</script>

<div class="craftspace-machine">
	<CraftSpaceView {things} id="machine-room" facet="system" height="calc(100vh - 160px)" onopen={(t) => t.opens && goto(t.opens)} />
	<p class="hint">
		Drag things and magnets; flick to throw; click a picture to open it. Wheel or pinch to zoom, drag the background to pan, double click it to fit.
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
