<script>
	/**
	 * A browser of the objects in a running program: its globals, by name or type, what the garbage
	 * collector starts from, and what is inside any of them, as deep as you open it. It draws an
	 * ObjectView (packages/cabinet/src/objects.ts) and knows no language: whoever uses it reads the
	 * memory, and looks again when `ui.open`, what is open, changes. Read only.
	 */
	/** @typedef {import('@wwsff/cabinet/ka10').ObjectRow} Row */

	/** @type {{ view: import('@wwsff/cabinet/ka10').ObjectView, ui: import('./object-browser.svelte.js').BrowserState, example?: string }} */
	let { view, ui, example = '' } = $props();

	const MOST = 200;
	const all = $derived(view.globals ?? []);
	const types = $derived([...new Set(all.map((g) => g.type).filter(Boolean))].sort());
	const shown = $derived.by(() => {
		const f = ui.find.trim().toUpperCase();
		return all.filter((g) => (!ui.type || g.type === ui.type) && (!f || g.label.toUpperCase().includes(f)));
	});

	/** Globals whose value changed at the last look, in the same program. */
	let before = { ui: /** @type {unknown} */ (null), texts: new Map() };
	let changed = $state.raw(new Set());
	$effect(() => {
		const texts = new Map(all.map((g) => [g.key, g.text]));
		const was = before.ui === ui ? before.texts : new Map();
		changed = new Set([...texts].filter(([k, t]) => was.has(k) && was.get(k) !== t).map(([k]) => k));
		before = { ui, texts };
	});
</script>

{#snippet tri(/** @type {boolean} */ open)}<span class="tri" aria-hidden="true">{open ? '▾' : '▸'}</span>{/snippet}

{#snippet rows(/** @type {Row[]} */ list, /** @type {string[]} */ path)}
	{#each list as r (r.key)}
		{@const at = [...path, r.key]}
		{@const key = JSON.stringify(at)}
		{@const open = r.more && ui.open.includes(key)}
		<li class:fresh={path.length === 1 && path[0] === 'globals' && changed.has(r.key)}>
			{#if r.more}
				<button type="button" class="twist" aria-expanded={open} onclick={() => ui.toggle(key)}>{@render tri(open)}{r.label}</button>
			{:else}
				<span class="flat">{r.label}</span>
			{/if}
			{#if r.type}<span class="type">{r.type}</span>{/if}
			<span class="text">{r.text}</span>
			{#if open}{@render inside(at, key)}{/if}
		</li>
	{/each}
{/snippet}

{#snippet inside(/** @type {string[]} */ path, /** @type {string} */ key)}
	{@const list = view.opened[key]}
	<ul>
		{#if list?.length}{@render rows(list, path)}
		{:else}<li class="note">{list === undefined ? 'Looking…' : 'Not there now.'}</li>{/if}
	</ul>
{/snippet}

<div class="objects">
	<dl class="facts">
		{#each view.facts as f (f.label)}<div><dt>{f.label}</dt><dd>{f.text}</dd></div>{/each}
	</dl>

	<h4><button type="button" class="twist" aria-expanded={ui.globals} onclick={() => (ui.globals = !ui.globals)}>{@render tri(ui.globals)}Globals</button></h4>
	{#if ui.globals}
		<div class="bar">
			<input type="search" bind:value={ui.find} placeholder={example} aria-label="Find a global by name" />
			<select bind:value={ui.type} aria-label="Type">
				<option value="">every type</option>
				{#each types as t (t)}<option>{t}</option>{/each}
			</select>
			<span class="note">{shown.length > MOST ? `the first ${MOST} of ${shown.length}` : shown.length}</span>
		</div>
		<ul class="list globals">{@render rows(shown.slice(0, MOST), ['globals'])}</ul>
	{/if}

	<h4>What the garbage collector starts from</h4>
	<ul class="list roots">
		{#each view.roots as r (r.id)}
			{@const key = JSON.stringify([r.id])}
			{@const open = ui.open.includes(key)}
			<li>
				<button type="button" class="twist" aria-expanded={open} title={r.about} onclick={() => ui.toggle(key)}>{@render tri(open)}{r.title}</button>
				<span class="type">{r.count}</span>
				{#if open}
					<p class="note">{r.about}.</p>
					{@render inside([r.id], key)}
				{/if}
			</li>
		{:else}
			<li class="note">None found.</li>
		{/each}
	</ul>
</div>

<style>
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1rem;
		margin: 0 0 0.5rem;
		font-size: 0.8rem;
	}
	.facts div {
		display: flex;
		gap: 0.4rem;
	}
	dt {
		font-weight: bold;
	}
	dd {
		margin: 0;
	}
	h4 {
		margin: 0.6rem 0 0.3rem;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		margin-bottom: 0.3rem;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list {
		font: 0.8rem ui-monospace, monospace;
	}
	.globals {
		max-height: 24rem;
		overflow: auto;
	}
	/* Every label starts at the same place, after a column the triangles hang in, whatever their
	   glyph's width. What wraps, and what is inside, starts there too. */
	.objects {
		--tri: 1.3em;
	}
	li {
		padding-left: var(--tri);
		overflow-wrap: anywhere;
	}
	li > .twist {
		margin-left: calc(-1 * var(--tri));
	}
	.tri {
		display: inline-block;
		width: var(--tri);
	}
	.fresh {
		outline: 2px solid #d92;
		outline-offset: -2px;
	}
	.twist {
		all: unset;
		cursor: pointer;
		font-weight: bold;
	}
	.twist:focus-visible {
		outline: 2px solid currentColor;
	}
	.flat {
		font-weight: bold;
	}
	.type,
	.note {
		opacity: 0.7;
	}
	.type {
		margin: 0 0.6ch;
	}
	p.note {
		margin: 0.1rem 0 0.2rem;
		font-family: system-ui, sans-serif;
	}
</style>
