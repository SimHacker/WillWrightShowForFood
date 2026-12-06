<script>
	// The sun4c MMU's map of one context, read from its segment map and page map entry groups
	// without touching them, once a second while the node is open: each range of pages contiguous
	// in virtual memory with the same kind of frame and the same protection, in one piece of
	// physical memory or in several, and the kernel symbol it starts at. A click on an address
	// shows it in the memory node.
	import { PTE_ACCESSED, PTE_MODIFIED, PTE_NOCACHE, PTE_SYSTEM, PTE_WRITE } from '@wwsff/cabinet/sparc';
	import { untrack } from 'svelte';
	import { hex8 } from './sparc-inspect.svelte.js';

	/** @type {{ inspect: import('./sparc-inspect.svelte.js').SparcInspect }} */
	let { inspect } = $props();

	/** The context shown, or null for the one running now. @type {number | null} */
	let ctx = $state(null);
	/** Show the kernel's pages too: the same in every context. */
	let kernel = $state(false);

	$effect(() => {
		const c = ctx;
		const ask = () => inspect.askMap(c);
		untrack(ask);
		const id = setInterval(ask, 1000);
		return () => clearInterval(id);
	});

	const map = $derived(inspect.map);
	/** Bits that make a range: the frame's kind (RAM, I/O), supervisor, writable, not cached. */
	const KIND = PTE_SYSTEM | PTE_WRITE | PTE_NOCACHE | (3 << 26);
	/** The worker's runs (contiguous in both), joined where only the physical side breaks. */
	const ranges = $derived.by(() => {
		/** @type {(import('./sparc-inspect.svelte.js').SparcRun & { pieces: number })[]} */
		const out = [];
		for (const r of map?.runs ?? []) {
			const last = out.at(-1);
			if (last && ((last.pte ^ r.pte) & KIND) === 0 && (last.va + last.pages * 4096) >>> 0 === r.va >>> 0) {
				last.pages += r.pages;
				last.pte |= r.pte;
				last.pieces++;
			} else out.push({ ...r, pieces: 1 });
		}
		return out;
	});
	const runs = $derived(ranges.filter((r) => kernel || !(r.pte & PTE_SYSTEM)));
	$effect(() => {
		if (kernel) untrack(() => inspect.askSymbols());
	});
	const pages = (/** @type {boolean} */ sys) => (map?.runs ?? []).filter((r) => !!(r.pte & PTE_SYSTEM) === sys).reduce((n, r) => n + r.pages, 0);
	const userPages = $derived(pages(false));
	const kernelPages = $derived(pages(true));

	/** @param {number} n pages */
	const size = (n) => (n * 4 >= 1024 ? `${((n * 4) / 1024).toFixed(n * 4 >= 10240 ? 0 : 1)} MB` : `${n * 4} KB`);
	/** Where a range's frames are: RAM, the boot PROM, an SBus slot, or the board's I/O. @param {import('./sparc-inspect.svelte.js').SparcRun & { pieces: number }} r */
	function where(r) {
		const pa = r.pa * 4096;
		if (((r.pte >>> 26) & 3) === 0) return r.pieces > 1 ? `RAM, ${r.pieces} pieces from ${hex8(pa)}` : `RAM ${hex8(pa)}`;
		if (pa < 0x80000) return `PROM ${hex8(pa)}`;
		const io = (0xf0000000 + pa) >>> 0;
		return io >= 0xf8000000 ? `SBus slot ${(io - 0xf8000000) >>> 25} +${((io & 0x1ffffff) >>> 0).toString(16)}` : `I/O ${hex8(io)}`;
	}
	/** @param {number} pte */
	const bits = (pte) =>
		[pte & PTE_SYSTEM ? 'S' : 'U', pte & PTE_WRITE ? 'W' : 'R', pte & PTE_NOCACHE ? 'NC' : '', pte & PTE_ACCESSED ? 'a' : '', pte & PTE_MODIFIED ? 'm' : ''].filter(Boolean).join(' ');
</script>

<div class="map">
	<div class="map-bar">
		<select aria-label="Context" title="Each process has a context of its own while it has one; the kernel's pages are in all of them" value={ctx === null ? '' : String(ctx)} onchange={(e) => (ctx = e.currentTarget.value === '' ? null : Number(e.currentTarget.value))}>
			<option value="">context now{map ? ` (${map.context})` : ''}</option>
			{#each Array.from({ length: map?.contexts ?? 0 }, (_, i) => i) as c (c)}
				<option value={String(c)}>context {c}</option>
			{/each}
		</select>
		<label title="The kernel's pages, marked S, are mapped the same in every context"><input type="checkbox" bind:checked={kernel} /> the kernel's too</label>
		{#if map}
			<span class="map-hint">user {size(userPages)}, kernel {size(kernelPages)}, in {ranges.length} ranges</span>
		{/if}
	</div>
	{#if !map}
		<p class="map-hint">Asking the SPARCstation…</p>
	{:else if !runs.length}
		<p class="map-hint">Nothing {kernel ? '' : "but the kernel's pages "}mapped in this context.</p>
	{:else}
		<table>
			<thead><tr><th>virtual</th><th>size</th><th>maps</th><th title="S supervisor, U user; W writable, R read only; NC not cached; a accessed, m modified (any page of the range)">bits</th><th title="The kernel symbol the range starts in, from /vmunix">at</th></tr></thead>
			<tbody>
				{#each runs as r (r.va)}
					<tr>
						<td><button type="button" class="map-go" title="Show {hex8(r.va)} in the memory node" onclick={() => inspect.show(r.va >>> 0, map?.ctx ?? null)}>{hex8(r.va)}</button>–{hex8(r.va + r.pages * 4096 - 1)}</td>
						<td>{size(r.pages)}</td>
						<td>{where(r)}</td>
						<td>{bits(r.pte)}</td>
						<td>{r.pte & PTE_SYSTEM ? inspect.name(r.va) : ''}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
</div>

<style>
	.map {
		font: 0.8rem ui-monospace, monospace;
	}
	.map-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6em;
		margin-bottom: 0.3em;
	}
	.map-bar select {
		font: inherit;
		background: var(--term-bg);
		color: var(--term-ink);
		border: 1px solid var(--term-edge);
	}
	.map-hint {
		opacity: 0.6;
	}
	table {
		border-collapse: collapse;
	}
	th {
		text-align: left;
		font-weight: 400;
		opacity: 0.6;
		padding-right: 1.5ch;
	}
	td {
		padding: 0 1.5ch 0 0;
		white-space: nowrap;
	}
	.map-go {
		all: unset;
		cursor: pointer;
		text-decoration: underline dotted;
	}
	.map-go:hover {
		background: var(--term-hover);
	}
</style>
