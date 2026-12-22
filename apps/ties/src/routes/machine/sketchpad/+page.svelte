<script>
	// Alex Warth's Sketchpad beside its own data structures, live: the program in a frame, what is
	// in its memory as a list and as a map of what refers to what, and labels over the drawing.
	// Pointing at anything in one lights it in the others (lib/sketchpad/read.js does the reading).
	import { onMount } from 'svelte';
	import { exportState, importState, look, movePoint, openDrawing, pointAt } from '$lib/sketchpad/read.js';

	/** @typedef {import('$lib/sketchpad/read.js').Node} Node */

	const GROUPS = /** @type {const} */ ([
		['instance', 'Instances'],
		['line', 'Lines'],
		['arc', 'Arcs'],
		['point', 'Points'],
		['constraint', 'Constraints']
	]);
	const ROW = 18;

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/** @type {import('$lib/sketchpad/read.js').Look | null} */
	let now = $state.raw(null);
	let pointed = $state('');
	let picked = $state('');
	let labels = $state(true);
	let trouble = $state('');
	/** What changed at the last look, by key. @type {Set<string>} */
	let changed = $state.raw(new Set());
	/** @type {Map<string, string>} */
	let before = new Map();

	const win = () => /** @type {any} */ (frame?.contentWindow);
	const nodes = $derived(new Map((now?.nodes ?? []).map((n) => [n.key, n])));
	const lit = $derived(pointed || picked);
	/** The lit node and everything it refers to or that refers to it. */
	const near = $derived.by(() => {
		const n = nodes.get(lit);
		if (!n) return new Set();
		const refs = (now?.nodes ?? []).filter((m) => m.points.includes(lit) || m.things.includes(lit)).map((m) => m.key);
		return new Set([lit, ...n.points, ...n.things, ...refs]);
	});
	const groups = $derived(GROUPS.map(([kind, title]) => ({ kind, title, list: (now?.nodes ?? []).filter((n) => n.kind === kind) })).filter((g) => g.list.length));
	const pickedNode = $derived(nodes.get(picked));
	const usedBy = $derived((now?.nodes ?? []).filter((m) => m.points.includes(picked) || m.things.includes(picked)));

	/** The map's columns: what is drawn, the points it is drawn between, and what must be true of them. */
	const map = $derived.by(() => {
		/** @type {Map<string, { x: number, y: number }>} */
		const at = new Map();
		const cols = [(/** @type {Node} */ n) => n.kind !== 'point' && n.kind !== 'constraint', (/** @type {Node} */ n) => n.kind === 'point', (/** @type {Node} */ n) => n.kind === 'constraint'];
		let most = 1;
		cols.forEach((is, c) => {
			const list = (now?.nodes ?? []).filter(is);
			most = Math.max(most, list.length);
			list.forEach((n, i) => at.set(n.key, { x: [90, 215, 340][c], y: (i + 1) * ROW }));
		});
		const links = (now?.nodes ?? []).flatMap((n) => [...n.points, ...n.things].map((to) => ({ from: n.key, to })));
		return { at, links, height: (most + 1) * ROW };
	});

	onMount(() => {
		const id = setInterval(() => {
			if (document.hidden) return;
			try {
				now = look(win());
			} catch (e) {
				trouble = e instanceof Error ? e.message : String(e);
				return;
			}
			const texts = new Map((now?.nodes ?? []).map((n) => [n.key, n.text]));
			changed = new Set([...texts].filter(([k, t]) => before.get(k) !== t).map(([k]) => k));
			before = texts;
		}, 100);
		return () => clearInterval(id);
	});

	/**
	 * The program's page, given to the frame as its own document so that it takes this page's
	 * isolation policy. Fetched by the frame itself, the two could differ, and the browser would
	 * then keep this page from reading it.
	 */
	let program = $state('');
	$effect(() => {
		fetch('/sketchpad/index.html')
			.then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status}`))))
			.then((t) => (program = t))
			.catch((e) => (program = `<p>Sketchpad did not load: ${e.message}</p>`));
	});

	/** Keys go to the program while the pointer is over it. It keeps a press from giving its frame the keyboard. */
	function giveKeys() {
		if (!(document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'number')) win()?.focus();
	}

	function save() {
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([exportState(win())], { type: 'application/json' }));
		a.download = 'sketchpad.json';
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	}
	/** @param {Event & { currentTarget: HTMLInputElement }} e */
	async function open(e) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!file) return;
		try {
			importState(win(), await file.text());
			trouble = '';
		} catch (err) {
			trouble = err instanceof Error ? err.message : String(err);
		}
	}
	/** @param {string} key */
	const pick = (key) => (picked = picked === key ? '' : key);
</script>

<svelte:head>
	<title>Sketchpad, Live · Machine Room</title>
	<meta name="description" content="Alex Warth's reimplementation of Ivan Sutherland's Sketchpad, beside its own data structures as you draw." />
</svelte:head>

{#snippet ref(/** @type {string} */ key)}
	{@const n = nodes.get(key)}
	{#if n}<button type="button" class="ref" onpointerenter={() => (pointed = key)} onpointerleave={() => (pointed = '')} onclick={() => (picked = key)}>{n.name}</button>{/if}
{/snippet}

<main>
	<header>
		<h1>Sketchpad</h1>
		<span>by <a href="https://alexwarth.github.io/">Alex Warth</a>, after Ivan Sutherland, 1963 · <a href="https://github.com/alexwarth/sutherland">source</a> · <a href="https://github.com/alexwarth/sutherland#controls-for-desktop">controls</a> · <a href="/machine/">Machine Room</a></span>
	</header>
	<div class="screen">
		<iframe bind:this={frame} srcdoc={program} title="Sketchpad, by Alex Warth" onpointerenter={giveKeys} onload={giveKeys}></iframe>
		<svg class="over" aria-hidden="true">
			{#each now?.nodes ?? [] as n (n.key)}
				{#if n.kind === 'constraint' && near.has(n.key)}
					{#each [...n.points, ...n.things] as to (to)}
						{@const p = nodes.get(to)?.at}
						{#if p}<line x1={n.at.x} y1={n.at.y} x2={p.x} y2={p.y} class="constraint" />{/if}
					{/each}
				{/if}
				{#if near.has(n.key)}<circle cx={n.at.x} cy={n.at.y} r={n.key === lit ? 14 : 9} class={n.kind} />{/if}
				{#if near.has(n.key) || (labels && n.kind === 'point')}<text x={n.at.x + 11} y={n.at.y - 8} class={n.kind}>{n.kind === 'point' ? n.name.slice(6) : n.name}</text>{/if}
			{/each}
		</svg>
	</div>
	<section class="data" aria-label="Live data">
		<div class="bar">
			{#each now?.drawings ?? [] as d (d.id)}
				<button type="button" aria-pressed={d.id === now?.drawing} title="Drawing {d.id}: {d.count} things" onclick={() => openDrawing(win(), d.id)}>{d.id}{d.count ? '•' : ''}</button>
			{/each}
			<label><input type="checkbox" bind:checked={labels} /> Labels</label>
			<button type="button" title="Save every drawing and its constraints to a file" onclick={save}>Export</button>
			<label class="file" title="Open a file saved here">Import<input type="file" accept=".json,application/json" onchange={open} /></label>
		</div>
		{#if trouble}<p class="trouble">{trouble}</p>{/if}

		{#if pickedNode}
			<div class="picked">
				<strong>{pickedNode.name}</strong> {pickedNode.text}
				{#if pickedNode.kind === 'point'}
					{@const p = pointAt(picked)}
					<label>x <input type="number" step="1" value={p?.x.toFixed(1)} onchange={(e) => movePoint(picked, 'x', e.currentTarget.valueAsNumber)} /></label>
					<label>y <input type="number" step="1" value={p?.y.toFixed(1)} onchange={(e) => movePoint(picked, 'y', e.currentTarget.valueAsNumber)} /></label>
				{/if}
				{#if pickedNode.master}{@const m = pickedNode.master}<button type="button" onclick={() => openDrawing(win(), m)}>Open its master</button>{/if}
				{#if pickedNode.points.length || pickedNode.things.length}<div>Refers to {#each [...pickedNode.points, ...pickedNode.things] as k (k)}{@render ref(k)}{/each}</div>{/if}
				{#if usedBy.length}<div>Used by {#each usedBy as n (n.key)}{@render ref(n.key)}{/each}</div>{/if}
			</div>
		{/if}

		{#if !now}
			<p>Starting…</p>
		{:else if !now.nodes.length}
			<p>Nothing drawn yet. Hold ⌘ (or the Windows key) and click in the drawing to draw lines. Then point at a line and press H to make it level or upright, and hold Space to solve.</p>
		{:else}
			<h2>Map</h2>
			<svg class="map" viewBox="0 0 430 {map.height}" role="img" aria-label="What refers to what: things, their points, and constraints">
				{#each map.links as l, i (i)}
					{@const a = map.at.get(l.from)}
					{@const b = map.at.get(l.to)}
					{#if a && b}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class={{ lit: lit && (l.from === lit || l.to === lit) }} />{/if}
				{/each}
				{#each now.nodes as n (n.key)}
					{@const p = map.at.get(n.key)}
					{#if p}
						<!-- The list below has the same nodes as buttons, for the keyboard. -->
						<g class={[n.kind, { dim: lit && !near.has(n.key), fresh: changed.has(n.key) }]} role="presentation" onpointerenter={() => (pointed = n.key)} onpointerleave={() => (pointed = '')} onclick={() => pick(n.key)}>
							<circle cx={p.x} cy={p.y} r={n.error === undefined ? 5 : 4 + Math.min(4, n.error)} />
							<text x={p.x + (n.kind === 'constraint' ? 11 : n.kind === 'point' ? 9 : -9)} y={p.y + 4} text-anchor={n.kind === 'constraint' || n.kind === 'point' ? 'start' : 'end'}>{n.kind === 'point' ? n.name.slice(6) : n.name}</text>
						</g>
					{/if}
				{/each}
			</svg>
			{#each groups as g (g.kind)}
				<details open>
					<summary>{g.title} <span class="count">{g.list.length}</span>{#if g.kind === 'constraint'} <span class="count">off by {now.error.toFixed(1)} in all</span>{/if}</summary>
					<ul>
						{#each g.list as n (n.key)}
							<li>
								<button type="button" class={['row', { lit: near.has(n.key), picked: picked === n.key, fresh: changed.has(n.key) }]} aria-pressed={picked === n.key} onpointerenter={() => (pointed = n.key)} onpointerleave={() => (pointed = '')} onclick={() => pick(n.key)}><b class={n.kind}>{n.name}</b> {n.text}</button>
							</li>
						{/each}
					</ul>
				</details>
			{/each}
		{/if}
	</section>
</main>

<style>
	main {
		--instance: #d9f;
		--line: #8cf;
		--arc: #6db;
		--point: #fd5;
		--constraint: #f96;
		display: grid;
		grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) minmax(18rem, 27rem);
		height: 100dvh;
		background: #111;
		color: #ddd;
		font: 0.85rem system-ui, sans-serif;
	}
	header {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.7rem;
		padding: 0.25rem 0.6rem;
	}
	h1 {
		margin: 0;
		font-size: 1.1rem;
	}
	h2,
	summary {
		margin: 0.4rem 0 0.2rem;
		font-size: 0.9rem;
		font-weight: bold;
	}
	a {
		color: #9cf;
	}
	.screen {
		position: relative;
		min-height: 0;
	}
	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		background: #000;
	}
	.over {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
	.over text {
		font: 12px ui-monospace, monospace;
	}
	.over circle {
		stroke-width: 2;
	}
	.data {
		overflow: auto;
		padding: 0.3rem 0.6rem;
		border-left: 1px solid #333;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
	}
	button,
	.file {
		padding: 0.15rem 0.45rem;
		border: 1px solid #555;
		border-radius: 0.3rem;
		background: #222;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		border-color: #9cf;
	}
	.file:focus-within {
		outline: 2px solid #9cf;
	}
	.file input {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
	}
	input[type='number'] {
		width: 5.5rem;
		background: #000;
		color: inherit;
		border: 1px solid #555;
	}
	.picked {
		position: sticky;
		top: -0.3rem;
		z-index: 1;
		margin: 0.4rem 0;
		padding: 0.4rem;
		border: 1px solid #9cf;
		background: #181c22;
	}
	.ref {
		margin: 0.1rem;
	}
	.map {
		display: block;
		width: 100%;
	}
	.map line {
		stroke: #555;
	}
	.map line.lit {
		stroke: #fff;
		stroke-width: 2;
	}
	.map g {
		cursor: pointer;
	}
	.map text {
		fill: #ddd;
		font: 11px ui-monospace, monospace;
	}
	.map .dim {
		opacity: 0.3;
	}
	.map .fresh circle {
		stroke: #fff;
		stroke-width: 2;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.row {
		width: 100%;
		border-color: transparent;
		background: none;
		font: 0.8rem ui-monospace, monospace;
		text-align: left;
	}
	.row.fresh {
		background: #332a10;
	}
	.row.lit {
		background: #234;
	}
	.count {
		opacity: 0.7;
		font-weight: normal;
	}
	.trouble {
		color: #f99;
	}
	b.instance { color: var(--instance); }
	b.line { color: var(--line); }
	b.arc { color: var(--arc); }
	b.point { color: var(--point); }
	b.constraint { color: var(--constraint); }
	.map .instance circle { fill: var(--instance); }
	.map .line circle { fill: var(--line); }
	.map .arc circle { fill: var(--arc); }
	.map .point circle { fill: var(--point); }
	.map .constraint circle { fill: var(--constraint); }
	.over circle { fill: none; stroke: #fff; }
	.over circle.instance { stroke: var(--instance); }
	.over circle.line { stroke: var(--line); }
	.over circle.arc { stroke: var(--arc); }
	.over circle.point { stroke: var(--point); }
	.over circle.constraint { stroke: var(--constraint); }
	.over line { stroke: var(--constraint); stroke-dasharray: 4 3; }
	.over text { fill: #ddd; }
	.over text.constraint { fill: var(--constraint); }
	@media (max-width: 700px) {
		main {
			grid-template: auto 55dvh minmax(0, 1fr) / minmax(0, 1fr);
		}
		.data {
			border-left: 0;
			border-top: 1px solid #333;
		}
	}
</style>
