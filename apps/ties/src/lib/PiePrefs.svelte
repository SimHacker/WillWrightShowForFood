<script>
	/**
	 * The pie menu settings a person is likely to want, under Machine Room Preferences on every
	 * machine page. They are kept in this browser and shared by every page (pie-prefs.svelte.js);
	 * a change shows on the next pie opened. Right-click anywhere on the page to try one.
	 */
	import { COLOR_PROFILES } from '@micropolis/pie';
	import { goTo } from './places.svelte.js';
	import { PIE_DEFAULTS, PIE_MARKS, piePrefs, resetPiePrefs, setPieLock, setPiePref } from './pie-prefs.svelte.js';

	/** The page's Pie menus node (how to use them, and menus to try), when it has one. @type {{ pies?: string }} */
	let { pies } = $props();
</script>

<fieldset class="pies">
	<legend>Pie menus</legend>
	<label title="While a pie opened by a mouse press is up, it takes the pointer and draws a cursor of its own, so it can be drawn wherever it fits; the pointer comes back where you pressed when it closes">
		<input type="checkbox" checked={piePrefs.lock} onchange={(e) => setPieLock(e.currentTarget.checked)} /> Pies hold the pointer
	</label>
	<label title="The menu's name, large, above it">
		<input type="checkbox" checked={piePrefs.title} onchange={(e) => setPiePref('title', e.currentTarget.checked)} /> Show the menu's title
	</label>
	<label title="Below the menu: what the item under the pointer does, or what the whole menu is for while nothing is selected">
		<input type="checkbox" checked={piePrefs.describe} onchange={(e) => setPiePref('describe', e.currentTarget.checked)} /> Show descriptions
	</label>
	<label title="When a menu opens too near the window's edge, it slides into view, carrying the cursor with it, instead of appearing already moved in">
		<input type="checkbox" checked={piePrefs.slide} onchange={(e) => setPiePref('slide', e.currentTarget.checked)} /> Slide in from the window's edge
	</label>
	<label title="In a submenu, a slice opposite the way you came in goes back to the menu before. Releasing in the centre always goes back either way">
		<input type="checkbox" checked={piePrefs.backSlice} onchange={(e) => setPiePref('backSlice', e.currentTarget.checked)} /> A back slice in submenus
	</label>
	<label title="Each item and the list under it grow away from the centre: above the centre they stand on their point, below it they hang from it, at the sides they are centred on it">
		<input type="checkbox" checked={piePrefs.away} onchange={(e) => setPiePref('away', e.currentTarget.checked)} /> Lists grow away from the centre
	</label>
	<label title="The small mark at the end of a label that opens another menu: a pie for a pie menu, lines for a list">
		Submenu marks
		<select value={piePrefs.marks} onchange={(e) => setPiePref('marks', e.currentTarget.value)}>
			{#each Object.entries(PIE_MARKS) as [key, set] (key)}
				<option value={key}>{set.name}{'pie' in set ? ` ${set.pie} ${set.menu}` : ''}</option>
			{/each}
		</select>
	</label>
	<label title="The colours of every pie: noir is a dark shadow with black labels on white; paper a light shadow; pastel and deep are tinted">
		Colours
		<select value={piePrefs.colors} onchange={(e) => setPiePref('colors', e.currentTarget.value)}>
			{#each Object.keys(COLOR_PROFILES) as name (name)}<option value={name}>{name}</option>{/each}
		</select>
	</label>
	<label class="range" title="How long the pointer must stay still before the menu is drawn. Moving at once chooses by direction without waiting for it, which is fastest once you know where items are">
		Wait before drawing the menu
		<input type="range" min="0" max="600" step="25" value={piePrefs.delay} oninput={(e) => setPiePref('delay', Number(e.currentTarget.value))} />
		<span class="value">{piePrefs.delay} ms</span>
	</label>
	<label class="range" title="How dark the shadow behind the labels is, so they stand out against what is behind the menu">
		Shadow darkness
		<input type="range" min="0" max="1" step="0.05" value={piePrefs.shadow} oninput={(e) => setPiePref('shadow', Number(e.currentTarget.value))} />
		<span class="value">{Math.round(piePrefs.shadow * 100)}%</span>
	</label>
	<p class="note">
		Kept in this browser for every page. Right-click anywhere to try a pie{pies ? ', or' : '.'}
		{#if pies}<button type="button" title="🥧 How pie menus work, and a set of menus to try" onclick={() => goTo(pies)}>Try them</button>{/if}
		<button type="button" title={`Put the pie settings back: title and descriptions on, no slide or back slice, emoji marks, lists hanging from their labels, noir colours, ${PIE_DEFAULTS.delay} ms, ${Math.round(PIE_DEFAULTS.shadow * 100)}% shadow, pies holding the pointer`} onclick={resetPiePrefs}>Defaults</button>
	</p>
</fieldset>

<style>
	.pies {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		margin: 0 0 0.6rem;
		padding: 0.4rem 0.6rem 0.5rem;
		border: 1px solid rgb(255 255 255 / 0.2);
		border-radius: 0.3rem;
	}
	legend {
		padding: 0 0.3rem;
		font-weight: 600;
	}
	label {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.range input {
		width: 10rem;
	}
	.value {
		min-width: 3.5rem;
		font-variant-numeric: tabular-nums;
		opacity: 0.8;
	}
	.note {
		margin: 0.2rem 0 0;
		opacity: 0.75;
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
</style>
