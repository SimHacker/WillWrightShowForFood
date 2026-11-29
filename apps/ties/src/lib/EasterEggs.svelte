<script>
	/**
	 * Machine Room Preferences' Easter Eggs: a box for each, ticked while it is armed
	 * (easter-eggs.svelte.js). Shift-click hatches the egg now, and leaves its box as it was.
	 * Each box is the `data-home` a ⌘-click on a video's box goes to (`eggs.placed`).
	 */
	import { EGGS, EGG_TIP, eggHome, eggs } from './easter-eggs.svelte.js';

	/** @param {MouseEvent} e @param {string} id */
	function click(e, id) {
		if (!e.shiftKey) return;
		e.preventDefault();
		eggs.hatch(id, true);
	}
</script>

<fieldset class="eggs">
	<legend>Easter Eggs</legend>
	{#each EGGS as egg (egg.id)}
		<label data-home={eggHome(egg.id)} title="{EGG_TIP} Shift-click: hatch it now."
			><input type="checkbox" checked={eggs.armed(egg.id)} onclick={(e) => click(e, egg.id)} onchange={() => eggs.toggle(egg.id)} /> {egg.label}</label
		>
	{/each}
	<p class="how">Ticked, an egg hatches by itself when its moment comes. Shift-click one to hatch it now; its box stays as it was.</p>
</fieldset>

<style>
	.eggs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3em 1.2em;
		margin: 0.4em 0;
		border: 1px solid color-mix(in srgb, currentColor 25%, transparent);
		border-radius: 4px;
	}
	.eggs legend {
		font-weight: 600;
	}
	.how {
		flex-basis: 100%;
		margin: 0.2em 0 0;
		font-size: 0.9em;
		opacity: 0.75;
	}
</style>
