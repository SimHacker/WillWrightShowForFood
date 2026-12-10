<script>
	import { SvelteSet } from 'svelte/reactivity';
	/**
	 * The ring outliner: a ring structure as nested rows (ringTree in @wwsff/pixie), the same
	 * walk the 3D view draws. A chain opens to its cells; a cell opens to what its car leads to.
	 * A chain met again is a link back to where it was first shown. An address opens memory there.
	 */
	/** @typedef {import('@wwsff/pixie').RingTreeNode} RingTreeNode */
	/** @type {{ tree?: RingTreeNode[], name?: (addr: number) => string, onOpen?: (addr: number) => void }} */
	let { tree = [], name = () => '', onOpen } = $props();

	// Top-level chains start open, the rest closed; a click flips one from how it started.
	const flipped = new SvelteSet();
	const isOpen = (/** @type {RingTreeNode} */ n, /** @type {number} */ depth) => (depth === 0) !== flipped.has(n.key);
	function flip(/** @type {string} */ key) {
		if (flipped.has(key)) flipped.delete(key);
		else flipped.add(key);
	}
	const o = (/** @type {number | undefined} */ w) => (w ?? 0).toString(8).padStart(6, '0');
	const KIND = { ring: 'ring', list: 'list', block: 'block', forward: 'forward', outside: 'outside', cell: '' };
</script>

{#snippet row(/** @type {RingTreeNode} */ n, /** @type {number} */ depth)}
	{@const open = isOpen(n, depth)}
	<li>
		<span class="line">
			{#if n.children.length}
				<button type="button" class="twisty" aria-expanded={open} aria-label="{open ? 'Close' : 'Open'} {o(n.addr)}" onclick={() => flip(n.key)}>{open ? '▾' : '▸'}</button>
			{:else}
				<span class="twisty" aria-hidden="true"></span>
			{/if}
			<button type="button" class="addr" title="Open memory at {o(n.addr)}" onclick={() => onOpen?.(n.addr)}>{o(n.addr)}</button>
			{#if name(n.addr)}<span class="sym">{name(n.addr)}</span>{/if}
			{#if n.type === 'ref'}
				<span class="ref">↩ {KIND[n.kind] ?? n.kind}{n.text ? ` “${n.text}”` : ''}, shown above</span>
			{:else if n.type === 'chain'}
				<span class="kind {n.kind}">{KIND[n.kind] ?? n.kind}</span>
				{#if n.text}<span class="text">“{n.text}”</span>{/if}
				<span class="dim">{n.size} {n.kind === 'block' ? 'words' : n.size === 1 ? 'cell' : 'cells'}</span>
			{:else}
				{#if n.kind !== 'cell'}<span class="kind {n.kind}">{n.kind}</span>{/if}
				<span class="word">{o(n.word)}{#if n.cdrWord !== undefined}<span class="dim"> . {o(n.cdrWord)}</span>{/if}</span>
				{#if n.text}<span class="text">{n.text}</span>{/if}
			{/if}
		</span>
		{#if open && n.children.length}
			<ul>
				{#each n.children as c (c.key)}{@render row(c, depth + 1)}{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<div class="ring-tree">
	{#if tree.length}
		<ul class="top">
			{#each tree as n (n.key)}{@render row(n, 0)}{/each}
		</ul>
	{:else}
		<p class="dim">No structure to outline.</p>
	{/if}
</div>

<style>
	.ring-tree {
		font: 0.75rem ui-monospace, monospace;
		max-height: 32rem;
		overflow: auto;
	}
	ul {
		list-style: none;
		margin: 0;
		padding-left: 1.1em;
		border-left: 1px solid color-mix(in srgb, currentColor 15%, transparent);
	}
	ul.top {
		padding-left: 0;
		border-left: none;
	}
	.line {
		display: flex;
		gap: 0.6ch;
		align-items: baseline;
		white-space: nowrap;
	}
	.twisty {
		display: inline-block;
		width: 1.2em;
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		opacity: 0.7;
	}
	.addr {
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		opacity: 0.75;
	}
	.addr:hover {
		text-decoration: underline;
		opacity: 1;
	}
	.sym {
		color: #9fe8a0;
	}
	.kind {
		padding: 0 0.4ch;
		border: 1px solid currentColor;
		border-radius: 2px;
		font-size: 0.9em;
		opacity: 0.85;
	}
	.kind.ring {
		color: #9fe8a0;
	}
	.kind.block {
		color: #e8d49f;
	}
	.kind.forward,
	.kind.outside {
		color: #e89f9f;
	}
	.text {
		color: #cfe8ff;
	}
	.ref {
		font-style: italic;
		opacity: 0.7;
	}
	.dim {
		opacity: 0.55;
	}
</style>
