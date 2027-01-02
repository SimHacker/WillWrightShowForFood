<script>
	/**
	 * The windows on the page (page-windows.svelte.js), drawn over everything, once, from the root
	 * layout. Each is a body with a tab standing on its top edge at the left, like a folder's tab:
	 * the title, then its buttons. The window's shape is the tab and the body; the rest of the strip
	 * beside the tab is not the window, and clicks go through it. A tab wider than its window sticks
	 * out past the edge. Drag the tab to move it, the corner to size it; ▾ folds the window down to
	 * its tab, the tab then being the window's icon (▸, or a double click, opens it again); a double
	 * click on the tab, or ⤢, switches between overlapping and full frame.
	 * Its colors are CSS variables from pageWindows.colors (setColors to change them, the defaults in
	 * DEFAULT_COLORS); the sizing corner is the tab's color.
	 * A right press on the tab opens its pie: fold, full frame, put back, where from, a browser tab,
	 * close, the same commands as its buttons.
	 * Later (WEBTOP.md, "Tab windows"): the tab on any edge, at any place along it, pie menus on
	 * the tab, and commands that ask for a gesture after they are chosen. A part pulled out of an outline has ⌖, to show the row it came
	 * from, and ↩, to put it back there; its ✕ puts it back too. A link has ⧉, a browser tab of its
	 * own. Escape puts the window in front back, or closes it.
	 */
	import { onMount } from 'svelte';
	import PieMenu from '@hyperties/pie/PieMenu.svelte';
	import { pie } from '@hyperties/pie';
	import { pageWindows, pageWindowsPart } from './page-windows.svelte.js';
	import { lockFor, pieProps, piePrefs } from './pie-prefs.svelte.js';
	import { pieAllowed } from './places-menu.js';

	/** The tab's pie (WEBTOP.md, "Tab windows", 5): its window's commands, the same as its buttons, opened by a right press on the tab. @type {{ x: number, y: number, pressed: boolean, lock?: boolean, id: string } | null} */
	let tabPie = $state(null);
	const tabMenu = $derived.by(() => {
		const w = tabPie ? pageWindows.get(tabPie.id) : null;
		if (!w) return null;
		return pie({ count: 8, center: { radius: 14 }, labels: { radius: 74 }, label: w.title }, [
			{ label: w.folded ? 'Open' : 'Fold', about: w.folded ? 'Open the window out again' : 'Fold the window down to its tab', action: () => pageWindows.fold(w.id) },
			w.url ? { label: 'Browser tab', about: 'Open it in a browser tab of its own', action: () => window.open(w.url, '_blank', 'noopener') } : undefined,
			{ label: w.mode === 'full' ? 'Overlapping' : 'Full frame', about: w.mode === 'full' ? 'Make it an overlapping window again' : 'Fill the whole page with it', action: () => pageWindows.setMode(w.id) },
			undefined,
			{ label: 'Close', about: w.origin?.back ? `Close it, back into ${w.origin.label}` : 'Close the window', action: () => pageWindows.close(w.id) },
			undefined,
			w.origin?.back ? { label: 'Put back', about: `Back into ${w.origin.label}`, action: () => w.origin?.back?.() } : { label: 'Put back', about: 'Put it back where it came from', disabled: true, whyDisabled: 'It came from nowhere on this page: close it instead' },
			w.origin?.show ? { label: 'Where from', about: `Show where it came from: ${w.origin.label}`, action: () => w.origin?.show?.() } : undefined
		]);
	});
	/** @param {string} _c @param {any} item */
	function choseTab(_c, item) {
		tabPie = null;
		if (typeof item?.action === 'function') item.action();
	}
	/** A right press on a tab opens its pie. @param {MouseEvent} e @param {string} id */
	function tabPress(e, id) {
		if (e.button !== 2 || e.shiftKey || !pieAllowed(e)) return;
		e.preventDefault();
		e.stopPropagation();
		pageWindows.raise(id);
		tabPie = { x: e.clientX, y: e.clientY, pressed: true, lock: !!lockFor(e), id };
	}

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
	<div
		class="page-windows"
		class:dragging={!!drag}
		style:--win-tab={pageWindows.colors.tab}
		style:--win-tab-text={pageWindows.colors.tabText}
		style:--win-tab-hover={pageWindows.colors.tabHover}
		style:--win-border={pageWindows.colors.border}
		style:--win-body={pageWindows.colors.body}
		style:--win-body-text={pageWindows.colors.bodyText}
		style:--win-grip={pageWindows.colors.grip}
	>
		{#each pageWindows.list as w (w.id)}
			<div
				class={['page-window', w.mode, w.folded && 'folded']}
				role="dialog"
				aria-label={w.title}
				style:z-index={1000 + w.z}
				style:left={w.mode === 'full' ? null : `${w.rect.x}px`}
				style:top={w.mode === 'full' ? null : `${w.rect.y}px`}
				style:width={w.mode === 'full' ? null : `${w.rect.w}px`}
				style:height={w.mode === 'full' || w.folded ? null : `${w.rect.h}px`}
				style:--body-w={w.mode === 'full' ? '100vw' : `${w.rect.w}px`}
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
					onmousedown={(e) => tabPress(e, w.id)}
					oncontextmenu={(e) => !e.shiftKey && e.preventDefault()}
					ondblclick={(e) => !/** @type {Element} */ (e.target).closest('button, a') && (w.folded ? pageWindows.fold(w.id, false) : pageWindows.setMode(w.id))}
				>
					<span class="title">{w.title}</span>
					<button type="button" title={w.folded ? 'Open the window out again' : 'Fold the window down to its tab'} aria-label={w.folded ? 'Open the window' : 'Fold to its tab'} aria-expanded={!w.folded} onclick={() => pageWindows.fold(w.id)}>{w.folded ? '▸' : '▾'}</button>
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
				<div class="body">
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
			</div>
		{/each}
	</div>
{/if}

{#if tabPie && tabMenu}
	<PieMenu {...pieProps()} pie={tabMenu} at={tabPie} pressed={tabPie.pressed} lock={tabPie.lock} policy={{ showDelay: piePrefs.delay }} onchoose={choseTab} oncancel={() => (tabPie = null)} />
{/if}

<style>
	.page-windows {
		position: fixed;
		inset: 0;
		pointer-events: none;
		z-index: 1000;
	}
	/* The window's box is only where it is: the tab and the body take the clicks, and the strip
	   beside the tab is see-through and click-through. */
	.page-window {
		position: fixed;
		pointer-events: none;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		color: var(--win-body-text);
		font: 14px/1.4 system-ui, sans-serif;
		color-scheme: dark;
	}
	.page-window.full {
		inset: 0;
	}
	.tab,
	.body {
		pointer-events: auto;
	}
	/* A folder's tab, standing on the body's top edge: rounded at the top, open at the bottom, over
	   the body's border so the two are one shape. As wide as its title and buttons, even past the
	   window's edge. */
	.tab {
		position: relative;
		z-index: 1;
		flex: 0 0 auto;
		align-self: flex-start;
		width: max-content;
		display: flex;
		align-items: center;
		gap: 2px;
		margin-bottom: -1px;
		padding: 2px 4px 3px 10px;
		/* Dark text on a light green, so a tab is easy to tell from the window's dark body. */
		background: var(--win-tab);
		color: var(--win-tab-text);
		border: 1px solid var(--win-border);
		border-bottom: 0;
		border-radius: 8px 8px 0 0;
		cursor: grab;
		user-select: none;
		touch-action: none;
	}
	.full .tab {
		cursor: default;
		border-left: 0;
		border-top-left-radius: 0;
	}
	/* Where a tab is wider than its window and sticks out, its bottom edge past the window gets a
	   border of its own. */
	.tab::after {
		content: '';
		position: absolute;
		right: -1px;
		bottom: 0;
		width: max(0px, calc(100% + 2px - var(--body-w)));
		border-bottom: 1px solid var(--win-border);
		pointer-events: none;
	}
	.folded .tab::after {
		display: none;
	}
	/* Folded down to its tab: the tab alone is the window, its icon. */
	.folded .tab {
		border-bottom: 1px solid var(--win-border);
		border-radius: 8px;
		margin-bottom: 0;
		padding-bottom: 2px;
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.55);
	}
	.body {
		position: relative;
		flex: 1 1 auto;
		min-height: 0;
		display: flex;
		flex-direction: column;
		background: var(--win-body);
		border: 1px solid var(--win-border);
		box-shadow: 0 8px 30px rgb(0 0 0 / 0.6);
	}
	.full .body {
		border-left: 0;
		border-right: 0;
		border-bottom: 0;
		box-shadow: none;
	}
	.folded .body {
		display: none;
	}
	.title {
		white-space: nowrap;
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
		background: var(--win-tab-hover);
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
		background: linear-gradient(135deg, transparent 50%, var(--win-grip) 50%);
	}
</style>
