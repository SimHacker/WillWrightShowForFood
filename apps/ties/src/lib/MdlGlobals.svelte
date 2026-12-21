<script>
	/**
	 * The MDL globals browser: every global variable in the MDL the console is typing to, with its
	 * type and value, and what is inside, as deep as you open it. Read only. What is open is kept
	 * as a path from the global (ka10/mdl.ts, follow), since the garbage collector moves objects.
	 */
	import Outline from './Outline.svelte';
	import { pdp10 } from './pdp10.svelte.js';

	/** @type {{ move?: (id: string, to: string | number) => void }} */
	let { move } = $props();

	const MOST = 200;
	let find = $state('');
	let type = $state('');
	/** The paths open now, as JSON. @type {string[]} */
	let open = $state([]);

	const all = $derived(pdp10.mdl?.globals ?? []);
	const types = $derived([...new Set(all.map((g) => g.type))].sort());
	const shown = $derived.by(() => {
		const f = find.trim().toUpperCase();
		return all.filter((g) => (!type || g.type === type) && (!f || g.name.toUpperCase().includes(f)));
	});
	const summary = $derived(all.length ? `${all.length} globals in ${pdp10.mdl?.job}` : '');

	/** Values that changed at the last look. */
	let before = new Map();
	let changed = $state.raw(new Set());
	$effect(() => {
		const now = new Map(all.map((g) => [`${g.oblist} ${g.name}`, g.text]));
		if (before.size) changed = new Set([...now].filter(([k, t]) => before.has(k) && before.get(k) !== t).map(([k]) => k));
		before = now;
	});

	/** @param {string} key */
	function toggle(key) {
		open = open.includes(key) ? open.filter((k) => k !== key) : [...open, key];
		pdp10.watch({ open: [...open] });
	}

	/** Watch while the panel is open. */
	function watched() {
		pdp10.watch({ globals: true });
		return () => pdp10.watch({ globals: false });
	}
</script>

{#snippet value(/** @type {{ type: string, text: string, more: boolean }} */ row, /** @type {string} */ label, /** @type {(string | number)[]} */ path, /** @type {boolean} */ fresh)}
	{@const key = JSON.stringify(path)}
	<li class:fresh>
		{#if row.more}
			<button type="button" aria-expanded={open.includes(key)} onclick={() => toggle(key)}>{open.includes(key) ? '▾' : '▸'} {label}</button>
		{:else}
			<span class="flat">{label}</span>
		{/if}
		<span class="type">{row.type}</span>
		<span class="text">{row.text}</span>
		{#if row.more && open.includes(key)}
			{@const items = pdp10.mdl?.opened?.[key]}
			<ul>
				{#each items ?? [] as item, i (i)}{@render value(item, String(i + 1), [...path, i], false)}{:else}<li class="note">Not in core.</li>{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<Outline id="pdp10-mdl" {move} title="MDL Globals" hint="Every global variable in the running MDL, and what is inside it" {summary}>
	<div {@attach watched}>
		{#if pdp10.mdl?.none}
			<p class="note">{pdp10.mdl.job} is not an MDL program.</p>
		{:else if !all.length}
			<p class="note">{pdp10.running ? 'Waiting for the program to be at its prompt.' : 'The KA10 is not running.'}</p>
		{:else}
			<div class="bar">
				<input type="search" bind:value={find} placeholder="TROLL-FLAG" aria-label="Find a global by name" />
				<select bind:value={type} aria-label="Type">
					<option value="">every type</option>
					{#each types as t (t)}<option>{t}</option>{/each}
				</select>
				<span class="note">{shown.length > MOST ? `the first ${MOST} of ${shown.length}` : shown.length}</span>
			</div>
			<ul class="globals">
				{#each shown.slice(0, MOST) as g (`${g.oblist} ${g.name}`)}{@render value(g, g.name, [g.name, g.oblist], changed.has(`${g.oblist} ${g.name}`))}{/each}
			</ul>
			<p class="note">Read only. A value not in core is on a page the program has not used yet.</p>
		{/if}
	</div>
</Outline>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
	}
	ul {
		margin: 0;
		padding-left: 1.2rem;
		list-style: none;
	}
	.globals {
		max-height: 24rem;
		overflow: auto;
		padding: 0;
		font: 0.8rem ui-monospace, monospace;
	}
	li {
		overflow-wrap: anywhere;
	}
	.fresh {
		outline: 2px solid #d92;
	}
	button {
		all: unset;
		cursor: pointer;
		font-weight: bold;
	}
	button:focus-visible {
		outline: 2px solid currentColor;
	}
	.flat {
		padding-left: 1.6ch;
		font-weight: bold;
	}
	.type,
	.note {
		opacity: 0.7;
	}
	.type {
		margin: 0 0.6ch;
	}
</style>
