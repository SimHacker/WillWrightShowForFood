<script>
	import { tick, untrack } from 'svelte';
	import { RspGraph, explainWord, outlineRows, pathTo } from '@wwsff/pixie';
	/**
	 * The ring outliner: a ring area read as RSPPIX reads it, as rows (outlineRows in
	 * @wwsff/pixie). It starts all open, each structure where it is first met. What the person
	 * opens and closes is an overlay kept by path in this browser, per program and ring area;
	 * a path that goes away stays as a ghost until the person forgets it, and comes back live.
	 * One word is picked across the outline, the 3D view and memory, and one is pointed at.
	 * Keys: arrows move and open, Home and End, Page Up and Down, Space opens or closes,
	 * Enter picks, Delete forgets a ghost.
	 */
	/** @typedef {import('@wwsff/pixie').OutlineRow} OutlineRow */
	/** @typedef {import('@wwsff/pixie').Overlay} Overlay */
	/** @type {{ image?: any, roots?: import('@wwsff/pixie').OutlineRoot[], storeKey: string, name?: (addr: number) => string, focus?: number, hoverAt?: number, onFocus?: (addr: number, how: 'click' | 'key') => void, onHover?: (addr: number | null) => void }} */
	let { image = null, roots = [], storeKey, name = () => '', focus = -1, hoverAt = -1, onFocus, onHover } = $props();
	const uid = $props.id();

	const KEY = () => `pixie-outline:${storeKey}`;
	/** @returns {Overlay} */
	function load() {
		try {
			return JSON.parse(globalThis.localStorage?.getItem(KEY()) ?? '{}') ?? {};
		} catch {
			return {};
		}
	}
	/** @type {Overlay} */
	let overlay = $state.raw(untrack(load));
	/** @param {Overlay} next */
	function keep(next) {
		overlay = next;
		try {
			globalThis.localStorage?.setItem(KEY(), JSON.stringify(next));
		} catch {
			/* Storage full or forbidden: the overlay lasts this page. */
		}
	}

	const graph = $derived(image ? new RspGraph(image) : null);
	const rows = $derived(graph ? outlineRows(graph, roots, overlay) : []);
	let sel = $state('');
	const selIndex = $derived(Math.max(0, rows.findIndex((r) => r.path === sel)));
	const current = $derived(rows[selIndex] ?? null);
	/** @type {HTMLElement | null} */
	let listEl = $state(null);

	/** @param {OutlineRow} row @param {boolean} open */
	function setOpen(row, open) {
		if (!row.expandable || row.open === open) return;
		const was = overlay[row.path];
		keep({ ...overlay, [row.path]: { open, label: row.ghost ? (was?.label ?? row.title) : row.title, addr: row.ghost ? (was?.addr ?? row.addr) : row.addr, at: row.ghost ? (was?.at ?? Date.now()) : Date.now() } });
	}
	/** A ghost and everything kept under it, gone for good. @param {OutlineRow} row */
	function forget(row) {
		const next = { ...overlay };
		for (const p of Object.keys(next)) if (p === row.path || p.startsWith(`${row.path}/`)) delete next[p];
		keep(next);
	}
	/** @param {number} i @param {'click' | 'key'} how */
	function goTo(i, how = 'key') {
		const row = rows[Math.max(0, Math.min(rows.length - 1, i))];
		if (!row) return;
		sel = row.path;
		if (row.addr >= 0 && !row.ghost) onFocus?.(row.addr, how);
		reveal();
	}
	function reveal() {
		tick().then(() => listEl?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }));
	}
	/** @param {KeyboardEvent} e */
	function key(e) {
		const row = current;
		if (!row) return;
		const i = selIndex;
		const parent = () => rows.findLastIndex((r, k) => k < i && r.depth < row.depth);
		const moves = {
			ArrowDown: () => goTo(i + 1),
			ArrowUp: () => goTo(i - 1),
			Home: () => goTo(0),
			End: () => goTo(rows.length - 1),
			PageDown: () => goTo(i + 15),
			PageUp: () => goTo(i - 15),
			ArrowRight: () => (row.expandable && !row.open ? setOpen(row, true) : row.open ? goTo(i + 1) : undefined),
			ArrowLeft: () => (row.open ? setOpen(row, false) : parent() >= 0 ? goTo(parent()) : undefined),
			' ': () => setOpen(row, !row.open),
			Enter: () => goTo(i, 'click'),
			Delete: () => row.ghost && forget(row),
			Backspace: () => row.ghost && forget(row)
		};
		const act = moves[/** @type {keyof typeof moves} */ (e.key)];
		if (!act) return;
		e.preventDefault();
		act();
	}

	// Picked in another view: find its row, opening the way to it if it is closed off.
	$effect(() => {
		const want = focus;
		const g = graph;
		if (want < 0 || !g) return;
		untrack(() => {
			if (current?.addr === want) return;
			let row = rows.find((r) => r.addr === want && !r.ghost);
			if (!row) {
				const path = pathTo(g, roots, want);
				if (!path) return;
				const next = { ...overlay };
				for (const p of path.slice(0, -1)) {
					const r = rows.find((x) => x.path === p);
					if (!r?.open) next[p] = { open: true, label: r?.title ?? p, addr: r?.addr ?? -1, at: Date.now() };
				}
				keep(next);
				sel = path.at(-1) ?? '';
			} else sel = row.path;
			reveal();
		});
	});

	const o = (/** @type {number} */ n, w = 5) => n.toString(8).padStart(w, '0');
	const explain = $derived(current && graph && !current.ghost && current.addr >= 0 ? explainWord(graph, current.addr) : []);
</script>

<div class="ring-tree">
	{#if rows.length}
		<div
			class="rows"
			role="tree"
			tabindex="0"
			aria-label="Ring structure, as an outline"
			aria-activedescendant={current ? `${uid}-${selIndex}` : undefined}
			bind:this={listEl}
			onkeydown={key}
			onpointerleave={() => onHover?.(null)}
		>
			{#each rows as row, i (row.path)}
				<!-- The tree holds the keyboard focus and moves through rows with aria-activedescendant. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<div
					id="{uid}-{i}"
					role="treeitem"
					tabindex="-1"
					aria-label="{row.title}, {row.note}"
					aria-level={row.depth + 1}
					aria-expanded={row.expandable ? row.open : undefined}
					aria-selected={i === selIndex}
					class={['row', row.kind, { ghost: row.ghost, picked: row.addr >= 0 && row.addr === focus, hovered: row.addr >= 0 && row.addr === hoverAt }]}
					style:padding-left="{row.depth * 1.1}em"
					onpointerenter={() => onHover?.(row.addr >= 0 && !row.ghost ? row.addr : null)}
					onclick={() => goTo(i, 'click')}
					ondblclick={() => setOpen(row, !row.open)}
				>
					{#if row.expandable}
						<button
							type="button"
							class="twisty"
							tabindex="-1"
							aria-label="{row.open ? 'Close' : 'Open'} {row.title}"
							onclick={(e) => {
								e.stopPropagation();
								sel = row.path;
								setOpen(row, !row.open);
							}}>{row.open ? '▾' : '▸'}</button
						>
					{:else}
						<span class="twisty" aria-hidden="true"></span>
					{/if}
					<span class="title">{row.title}</span>
					{#if row.repeat && !row.cycle}<span class="badge" title="Opened where it was first met, above; open it here too if you like">↥ above</span>{/if}
					{#if row.cycle}<span class="badge" title="One of its own ancestors: opening it goes round once more">↻ cycle</span>{/if}
					<span class="note">{row.note}</span>
					{#if row.addr >= 0}<span class="addr">{o(row.addr)}{name(row.addr) ? ` ${name(row.addr)}` : ''}</span>{/if}
					{#if row.ghost}
						<button
							type="button"
							class="forget"
							tabindex="-1"
							title="Forget this ghost and what was kept under it"
							onclick={(e) => {
								e.stopPropagation();
								forget(row);
							}}>×</button
						>
					{/if}
				</div>
			{/each}
		</div>
		<div class="inspect" aria-live="polite">
			{#if current?.ghost}
				<p>{current.title}: {current.note}. Kept because you opened or closed something here; it comes back when the structure does. × or Delete forgets it.</p>
			{:else if current}
				<p><b>{current.title}</b> <span class="note">{current.note}</span></p>
				{#each explain as line, k (k)}<p>{line}</p>{/each}
			{/if}
		</div>
	{:else}
		<p class="note">No structure to outline yet.</p>
	{/if}
</div>

<style>
	.ring-tree {
		font: 0.75rem ui-monospace, monospace;
	}
	.rows {
		max-height: 26rem;
		overflow: auto;
		outline: none;
	}
	.rows:focus-within {
		box-shadow: inset 0 0 0 1px #9fe8a0;
	}
	.row {
		display: flex;
		gap: 0.7ch;
		align-items: baseline;
		white-space: nowrap;
		cursor: pointer;
		line-height: 1.45;
	}
	.row:hover,
	.row.hovered {
		background: color-mix(in srgb, currentColor 9%, transparent);
	}
	.row.picked {
		background: color-mix(in srgb, #ff9800 22%, transparent);
	}
	.row[aria-selected='true'] {
		box-shadow: inset 2px 0 0 #ff9800;
	}
	.rows:focus-within .row[aria-selected='true'] {
		outline: 1px solid #ff9800;
		outline-offset: -1px;
	}
	.twisty {
		display: inline-block;
		flex: none;
		width: 1.2em;
		padding: 0;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		opacity: 0.7;
	}
	.title {
		flex: none;
	}
	.row.root .title,
	.row.element .title {
		font-weight: 600;
	}
	.row.element .title,
	.row.text .title,
	.row.atname .title {
		color: #cfe8ff;
	}
	.row.ring .title {
		color: #9fe8a0;
	}
	.row.block .title {
		color: #e8d49f;
	}
	.row.end .title {
		color: #e89f9f;
	}
	.note {
		opacity: 0.55;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.addr {
		margin-left: auto;
		padding-left: 1ch;
		opacity: 0.5;
	}
	.badge {
		flex: none;
		padding: 0 0.4ch;
		border: 1px solid currentColor;
		border-radius: 2px;
		font-size: 0.9em;
		opacity: 0.6;
	}
	.row.ghost {
		opacity: 0.45;
		font-style: italic;
	}
	.forget {
		padding: 0 0.4ch;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	.inspect {
		margin-top: 0.3rem;
		padding-top: 0.25rem;
		border-top: 1px solid color-mix(in srgb, currentColor 18%, transparent);
		min-height: 3.2em;
	}
	.inspect p {
		margin: 0 0 0.15rem;
		white-space: normal;
	}
</style>
