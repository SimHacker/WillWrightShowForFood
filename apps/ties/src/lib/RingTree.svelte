<script>
	import { tick } from 'svelte';
	/**
	 * The ring outliner: a ring area read as RSPPIX reads it, as rows (outlineRows in
	 * @wwsff/pixie), drawn from a RingOutline the ring's controls share. It starts all open,
	 * each structure where it is first met. What the person opens and closes is kept by path;
	 * a path that goes away stays as a ghost until the person forgets it, and comes back live.
	 * One word is picked across the outline, the 3D view and memory, and one is pointed at.
	 * Keys: arrows move and open, Home and End, Page Up and Down, Space opens or closes,
	 * Shift+Space opens or closes everything under, Enter picks, Delete forgets a ghost,
	 * Alt+Left and Alt+Right go back and forward.
	 */
	/** @typedef {import('@wwsff/pixie').OutlineRow} OutlineRow */
	/** @type {{ outline: import('./ring-outline.svelte.js').RingOutline, name?: (addr: number) => string, focus?: number, hoverAt?: number, onHover?: (addr: number | null) => void }} */
	let { outline, name = () => '', focus = -1, hoverAt = -1, onHover } = $props();
	const uid = $props.id();

	/** @type {HTMLElement | null} */
	let listEl = $state(null);

	// Wherever the selection goes, from a key, a button or another view, it is scrolled to.
	$effect(() => {
		void outline.sel;
		tick().then(() => listEl?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }));
	});

	/** @param {KeyboardEvent} e */
	function key(e) {
		const row = outline.current;
		if (!row) return;
		const i = outline.selIndex;
		/** @type {Record<string, () => unknown>} */
		const moves = {
			ArrowDown: () => outline.go(i + 1),
			ArrowUp: () => outline.go(i - 1),
			Home: () => outline.go(0),
			End: () => outline.go(outline.rows.length - 1),
			PageDown: () => outline.go(i + 15),
			PageUp: () => outline.go(i - 15),
			ArrowRight: () => (e.altKey ? outline.move('forward') : row.expandable && !row.open ? outline.setOpen(row, true) : row.open ? outline.go(i + 1) : undefined),
			ArrowLeft: () => (e.altKey ? outline.move('back') : row.open ? outline.setOpen(row, false) : outline.move('out')),
			' ': () => (e.shiftKey ? outline.setAll(row, !row.open) : outline.setOpen(row, !row.open)),
			Enter: () => outline.go(i, 'click'),
			Delete: () => row.ghost && outline.forget(row),
			Backspace: () => row.ghost && outline.forget(row)
		};
		const act = moves[e.key];
		if (!act) return;
		e.preventDefault();
		act();
	}

	const o = (/** @type {number} */ n, w = 5) => n.toString(8).padStart(w, '0');
</script>

<div class="ring-tree">
	{#if outline.rows.length}
		<div
			class="rows"
			role="tree"
			tabindex="0"
			aria-label="Ring structure, as an outline"
			aria-activedescendant={outline.current ? `${uid}-${outline.selIndex}` : undefined}
			bind:this={listEl}
			onkeydown={key}
			onpointerleave={() => onHover?.(null)}
		>
			{#each outline.rows as row, i (row.path)}
				<!-- The tree holds the keyboard focus and moves through rows with aria-activedescendant. -->
				<!-- svelte-ignore a11y_click_events_have_key_events -->
				<div
					id="{uid}-{i}"
					role="treeitem"
					tabindex="-1"
					aria-label="{row.title}, {row.note}"
					aria-level={row.depth + 1}
					aria-expanded={row.expandable ? row.open : undefined}
					aria-selected={i === outline.selIndex}
					class={['row', row.kind, { ghost: row.ghost, picked: row.addr >= 0 && row.addr === focus, hovered: row.addr >= 0 && row.addr === hoverAt }]}
					style:padding-left="{row.depth * 1.1}em"
					onpointerenter={() => onHover?.(row.addr >= 0 && !row.ghost ? row.addr : null)}
					onclick={() => outline.go(i, 'click')}
					ondblclick={() => outline.setOpen(row, !row.open)}
				>
					{#if row.expandable}
						<button
							type="button"
							class="twisty"
							tabindex="-1"
							aria-label="{row.open ? 'Close' : 'Open'} {row.title}"
							onclick={(e) => {
								e.stopPropagation();
								outline.sel = row.path;
								if (e.shiftKey) outline.setAll(row, !row.open);
								else outline.setOpen(row, !row.open);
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
								outline.forget(row);
							}}>×</button
						>
					{/if}
				</div>
			{/each}
		</div>
		<div class="inspect" aria-live="polite">
			{#if outline.current?.ghost}
				<p>{outline.current.title}: {outline.current.note}. Kept because you opened or closed something here; it comes back when the structure does. × or Delete forgets it.</p>
			{:else if outline.current}
				<p><b>{outline.current.title}</b> <span class="note">{outline.current.note}</span></p>
				{#each outline.explain as line, k (k)}<p>{line}</p>{/each}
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
