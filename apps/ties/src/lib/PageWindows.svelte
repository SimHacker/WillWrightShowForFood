<script>
	/**
	 * The windows on the page (page-windows.svelte.js), drawn over everything, once, from the root
	 * layout. Each is a frame with a tab at its top left: the title, then its buttons. Drag the tab
	 * to move it, the corner to size it; a double click on the tab, or ⤢, switches between
	 * overlapping and full frame. A part pulled out of an outline has ⌖, to show the row it came
	 * from, and ↩, to put it back there; its ✕ puts it back too. A link has ⧉, a browser tab of its
	 * own. Escape puts the window in front back, or closes it.
	 */
	import { onMount } from 'svelte';
	import { pageWindows, pageWindowsPart } from './page-windows.svelte.js';

	/** A window being moved or sized: which, how, and from where. @type {{ id: string, how: 'move' | 'size', x: number, y: number, r: import('./page-windows.svelte.js').Rect } | null} */
	let drag = $state(null);

	$effect(() => pageWindowsPart());
	onMount(() => pageWindows.restoreLinks());

	/** @param {PointerEvent} e @param {import('./page-windows.svelte.js').PageWindow} w @param {'move' | 'size'} how */
	function start(e, w, how) {
		if (e.button !== 0) return;
		const t = /** @type {Element} */ (e.target);
		if (how === 'move' && t.closest('button, a')) return;
		pageWindows.raise(w.id);
		if (w.mode === 'full' && how === 'move') return;
		e.preventDefault();
		/** @type {HTMLElement} */ (e.currentTarget).setPointerCapture(e.pointerId);
		drag = { id: w.id, how, x: e.clientX, y: e.clientY, r: { ...w.rect } };
	}

	/** @param {PointerEvent} e */
	function moved(e) {
		if (!drag) return;
		const w = pageWindows.get(drag.id);
		if (!w) return;
		const dx = e.clientX - drag.x;
		const dy = e.clientY - drag.y;
		w.rect = drag.how === 'move' ? { ...drag.r, x: drag.r.x + dx, y: drag.r.y + dy } : { ...drag.r, w: Math.max(240, drag.r.w + dx), h: Math.max(140, drag.r.h + dy) };
	}

	function done() {
		if (!drag) return;
		const w = pageWindows.get(drag.id);
		if (w) pageWindows.place(w.id, w.rect);
		drag = null;
	}

	/** The window in front, for Escape. */
	const front = $derived(pageWindows.list.reduce((/** @type {any} */ a, w) => (!a || w.z > a.z ? w : a), null));

	/** @param {KeyboardEvent} e */
	function key(e) {
		if (e.key !== 'Escape' || !front) return;
		const t = /** @type {Element | null} */ (e.target);
		if (!t?.closest?.('.page-window')) return;
		e.preventDefault();
		pageWindows.close(front.id);
	}

	/** Hand the window's frame to the part that fills it. @param {HTMLElement} el @param {import('./page-windows.svelte.js').PageWindow} w */
	function slot(el, w) {
		const mine = pageWindows.get(w.id);
		if (mine) mine.el = el;
		return {
			destroy() {
				const now = pageWindows.get(w.id);
				if (now && now.el === el) now.el = null;
			}
		};
	}
</script>

<svelte:window onkeydown={key} />

{#if pageWindows.list.length}
	<div class="page-windows" class:dragging={!!drag}>
		{#each pageWindows.list as w (w.id)}
			<div
				class={['page-window', w.mode]}
				role="dialog"
				aria-label={w.title}
				style:z-index={1000 + w.z}
				style:left={w.mode === 'full' ? null : `${w.rect.x}px`}
				style:top={w.mode === 'full' ? null : `${w.rect.y}px`}
				style:width={w.mode === 'full' ? null : `${w.rect.w}px`}
				style:height={w.mode === 'full' ? null : `${w.rect.h}px`}
				onpointerdown={() => pageWindows.raise(w.id)}
			>
				<div
					class="tab"
					role="toolbar"
					tabindex="-1"
					aria-label={`${w.title}: its window`}
					title={w.mode === 'full' ? `${w.title}. Double click, or ⤢, for an overlapping window` : `${w.title}. Drag to move; double click, or ⤢, for full frame`}
					onpointerdown={(e) => start(e, w, 'move')}
					onpointermove={moved}
					onpointerup={done}
					onpointercancel={done}
					ondblclick={(e) => !/** @type {Element} */ (e.target).closest('button, a') && pageWindows.setMode(w.id)}
				>
					<span class="title">{w.title}</span>
					<button type="button" title={w.mode === 'full' ? 'An overlapping window' : 'Full frame'} aria-label={w.mode === 'full' ? 'Overlapping window' : 'Full frame'} onclick={() => pageWindows.setMode(w.id)}>{w.mode === 'full' ? '❐' : '⤢'}</button>
					{#if w.origin?.show}
						<button type="button" title={`Show where it came from: ${w.origin.label}`} aria-label="Show where it came from" onclick={() => w.origin?.show?.()}>⌖</button>
					{/if}
					{#if w.origin?.back}
						<button type="button" title={`Back into ${w.origin.label}`} aria-label="Put it back where it came from" onclick={() => w.origin?.back?.()}>↩</button>
					{/if}
					{#if w.url}
						<a href={w.url} target="_blank" rel="noopener" title="In a browser tab of its own" aria-label="Open in a new tab">⧉</a>
					{/if}
					<button type="button" class="close" title={w.origin?.back ? `Close: back into ${w.origin.label}` : 'Close'} aria-label="Close" onclick={() => pageWindows.close(w.id)}>✕</button>
				</div>
				<div class="frame">
					{#if w.url}
						<iframe src={w.url} title={w.title}></iframe>
					{:else}
						<div class="slot" use:slot={w}></div>
					{/if}
				</div>
				{#if w.mode === 'overlap'}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<div class="grip" title="Drag to size the window" onpointerdown={(e) => start(e, w, 'size')} onpointermove={moved} onpointerup={done} onpointercancel={done}></div>
				{/if}
			</div>
		{/each}
	</div>
{/if}

<style>
	.page-windows {
		position: fixed;
		inset: 0;
		pointer-events: none;
		z-index: 1000;
	}
	.page-window {
		position: fixed;
		pointer-events: auto;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		background: #000;
		color: #d8e8d8;
		border: 1px solid #3c6e3d;
		box-shadow: 0 8px 30px rgb(0 0 0 / 0.6);
		font: 14px/1.4 system-ui, sans-serif;
		color-scheme: dark;
	}
	.page-window.full {
		inset: 0;
		border: 0;
		box-shadow: none;
	}
	.tab {
		flex: 0 0 auto;
		align-self: flex-start;
		display: flex;
		align-items: center;
		gap: 2px;
		max-width: calc(100% - 8px);
		margin: -1px 0 0 -1px;
		padding: 2px 4px 2px 10px;
		background: #17331a;
		border: 1px solid #3c6e3d;
		border-bottom: 0;
		border-radius: 0 0 8px 0;
		cursor: grab;
		user-select: none;
		touch-action: none;
	}
	.full .tab {
		margin: 0;
		cursor: default;
	}
	.title {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-weight: 600;
		margin-right: 6px;
	}
	.tab button,
	.tab a {
		flex: 0 0 auto;
		min-width: 1.7em;
		padding: 0 4px;
		border: 0;
		border-radius: 4px;
		background: none;
		color: inherit;
		font: inherit;
		text-align: center;
		text-decoration: none;
		cursor: pointer;
	}
	.tab button:hover,
	.tab a:hover {
		background: #2f5a30;
	}
	.frame {
		flex: 1 1 auto;
		min-height: 0;
		overflow: auto;
	}
	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		background: #fff;
	}
	.dragging iframe {
		pointer-events: none;
	}
	.slot {
		min-height: 100%;
	}
	.grip {
		position: absolute;
		right: 0;
		bottom: 0;
		width: 16px;
		height: 16px;
		cursor: nwse-resize;
		touch-action: none;
		background: linear-gradient(135deg, transparent 50%, #3c6e3d 50%);
	}
</style>
