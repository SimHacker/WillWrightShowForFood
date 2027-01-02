<script>
	import HeightBar from './HeightBar.svelte';
	import { pagePart } from './page-state.svelte.js';
	import { getAllContexts, getContext, setContext, untrack } from 'svelte';
	import { openNodeWindow } from './node-window.js';
	import { pageWindows, inFrame } from './page-windows.svelte.js';
	import { reveal } from './outline-reveal.svelte.js';
	import { register } from './places.svelte.js';
	import PieMenu from '@hyperties/pie/PieMenu.svelte';
	import { CENTER, fromList, pie } from '@hyperties/pie';
	import { choosePlace, pieAllowed, placesMenu } from './places-menu.js';
	import { lockFor, pieProps, piePrefs } from './pie-prefs.svelte.js';
	import { placeName } from './place-names.js';
	/**
	 * One node of the machine pages' outline: a heading row that opens and closes the content
	 * under it, and the content, which holds more nodes. The row shows a triangle, the title,
	 * `summary` (open or closed, so the outline reads the same either way) and `actions`, buttons
	 * that work without opening the node; `end`, more of them, at the row's right end. Open and the content's height are kept per `id` in
	 * this browser. A bar under the content drags its height (`resize`, on unless turned off); a
	 * double click on the bar lets it take what it needs again. `opened` is how it starts the first time, before
	 * the person has opened or closed it. `move` lets the person reorder nodes: drag the grip onto
	 * another node's row to put this one there, or Alt+Up and Alt+Down on the title. `pin` names
	 * the panel this node's content is offered to the toolbar as: its row gets the 📌, lit while it is there.
	 * `detach` gives the row a ⧉ that moves the content into a tab of its own (node-window.js)
	 * and back; the row stays as its proxy. Only content that uses its own document, not the
	 * page's, can go (OUTLINE-AND-TOOLBAR.md, "A node in a window of its own"). `href` is for
	 * content with a page of its own, a guide: the ⧉ is then a plain link to it, in a new tab.
	 * `frame` lets the content come out into a window on the page itself (page-windows.svelte.js),
	 * overlapping or full frame: the ❐ on the row, the row pie's Window, or the grip or the ❐
	 * dragged off the outline, which puts the window where it is let go. The content's own
	 * elements move, still live, and the row stays, saying where they went; the window's tab
	 * shows the row again (⌖) and puts them back (↩). Top nodes can by default; a node inside
	 * another only when it says `frame`, until there is a way to find a deep one's place again.
	 *
	 * Everything the row's buttons and keys do is also on the row's pie, its view menu (WEBTOP.md,
	 * "The row's pie"), as PSIBER's frames had: opened by pressing the row's handle, the `icon` at
	 * its left, by a right press on the row, or by the Menu key (or Shift-F10) on its title, with
	 * the same directions on every row: up and down move it, left puts it away, right gives it a
	 * tab of its own, up and right pins it, down and left is the page's Places, and the centre
	 * opens or closes it. Down and right is kept for what is in the frame: `menu`, items its
	 * content publishes on its frame, as a submenu. A direction a row has nothing for stays empty.
	 */
	/** @typedef {import('svelte').Snippet} Snippet */
	/**
	 * @typedef {{ label: string, about?: string, run?: () => void, disabled?: boolean, whyDisabled?: string | (() => string), readout?: boolean, wrap?: boolean, items?: FrameItem[], ordered?: boolean }} FrameItem
	 * What the content publishes on its frame's view menu: a command (`run`), a readout of its
	 * state (`readout`, not a choice), or a submenu (`items`), to peek deeper. The pie is a way to
	 * look at a panel without opening it, as well as to work it. `ordered`: the submenu's items
	 * are a scale (speeds, sizes) and go clockwise from the top like a dial, one slice each.
	 * `wrap`: a readout that is text to read, drawn below the pie as its note.
	 * `ondismiss`: this node was opened for the moment (a property sheet); its ✕, and left on its
	 * pie, take it away again.
	 */
	/** @type {{ icon?: string, menu?: () => FrameItem[], id: string, title: string, name?: string, shortName?: string, hint?: string, summary?: string | Snippet, actions?: Snippet, end?: Snippet, resize?: boolean, open?: boolean, opened?: boolean, move?: (id: string, to: string | number, after?: boolean) => void, pin?: { bar: import('./toolbar.svelte.js').Toolbar, id: string }, detach?: boolean, frame?: boolean, href?: string, ondismiss?: () => void, children: Snippet }} */
	let { icon = '🥧', menu, id, title: heading, name, shortName, hint = '', summary, actions, end, resize = true, open = $bindable(), opened = false, move, pin, detach = false, frame, href = '', ondismiss, children } = $props();
	/** The row's heading level: under the page's h1, one deeper for each node it is in. */
	const level = Math.min(6, (getContext('outline-level') ?? 1) + 1);
	setContext('outline-level', level);
	/** The node this one is in, for the page's index of places (places.svelte.js). */
	const parent = /** @type {string | null} */ (getContext('outline-parent') ?? null);
	setContext('outline-parent', untrack(() => id));
	/** `name`, optional, is what this page calls it, in place of its name in place-names.js. `shortName`, optional, is what menus and buttons call it. What the row is called: a top node by its name in place-names.js; one inside another by its own title, up to a colon. */
	const title = $derived(parent === null ? placeName({ id, title: heading, name }) : heading.split(':')[0]);
	$effect(() => register({ id, title: heading, name, shortName, hint, parent }));
	/** The page's shelf, where a top node can be put away, to be brought back from Places (shelf.svelte.js). */
	const shelf = /** @type {import('./shelf.svelte.js').Shelf | undefined} */ (getContext('shelf'));
	const canPutAway = $derived(!!shelf && parent === null && shelf.has(id) && !shelf.place(id)?.held);
	const contexts = getAllContexts();
	const pinned = $derived(!!pin && pin.bar.has(pin.id));
	const pinLabel = $derived(pin ? (pin.bar.controls.get(pin.id)?.label ?? title) : '');

	const key = () => `outline:${id}`;
	const kept = (() => {
		try {
			return JSON.parse(globalThis.localStorage?.getItem(key()) ?? 'null');
		} catch {
			return null;
		}
	})();
	if (open === undefined) open = typeof kept?.open === 'boolean' ? kept.open : untrack(() => opened);
	/** The content's height in pixels when dragged; null takes what the content needs. */
	let height = $state(/** @type {number | null} */ (typeof kept?.height === 'number' ? kept.height : null));
	/** The content is in its own tab, or was when the page last went (a tab opens only on a click). */
	let outside = $state(untrack(() => detach) && kept?.outside === true);
	/** Whether the content can come out into a window on the page, and whether it is out. A page
	 * shown in a window's frame pulls nothing out: the page at the top keeps the windows. */
	const frameable = $derived(!inFrame && !href && !ondismiss && (frame ?? parent === null));
	let framed = $state(!inFrame && kept?.framed === true);
	const winId = `outline:${untrack(() => id)}`;
	/** @type {import('./node-window.js').NodeWindow | null} */
	let away = $state(null);

	function save() {
		try {
			globalThis.localStorage?.setItem(key(), JSON.stringify({ open, height, outside, framed: inFrame ? kept?.framed === true : framed }));
		} catch {
			/* Storage full or forbidden: the outline forgets. */
		}
	}

	$effect(() =>
		pagePart(
			`outline:${id}`,
			() => ({ open: !!open, height }),
			(v) => {
				open = !!v.open;
				height = typeof v.height === 'number' ? v.height : null;
			}
		)
	);

	// Opened from outside: on the way to a control's home (outline-reveal.svelte.js).
	$effect(() => {
		if (reveal.n && reveal.ids.includes(id) && !untrack(() => open)) {
			open = true;
			save();
		}
	});

	function toggle() {
		open = !open;
		save();
	}

	/** Where the row's pie is open, whether by a press (tracked until let go) or a key, and whether from the handle, where a click shows the menu rather than choosing its centre. @type {{ x: number, y: number, pressed: boolean, handle?: boolean, lock?: boolean } | null} */
	let rowPieAt = $state(null);
	/** The row's pie: eight directions that mean the same on every row, filled with what this row can do. */
	/** What the content publishes, read when the pie opens, by path ("2", "2.0"). @type {Map<string, FrameItem>} */
	let frameItems = new Map();
	/** The content's items as a pie, its submenus as pies, each at most eight with the rest behind More…. @param {FrameItem[]} list @param {string} label @param {string} at */
	function framePie(list, label, at, ordered = false) {
		// Wrapped readouts are text to read: the pie's note, below it, not slices.
		const note = list.filter((f) => f.wrap).map((f) => f.label).join('\n\n') || undefined;
		const items = list.filter((f) => !f.wrap).map((f, i) => {
				const path = at ? `${at}.${i}` : `${i}`;
				frameItems.set(path, f);
				return {
					label: f.label,
					about: f.about,
					disabled: f.disabled,
					whyDisabled: f.whyDisabled,
					readout: f.readout,
					wrap: f.wrap,
					action: f.run ? { frame: path } : undefined,
					submenu: f.items?.length ? framePie(f.items, f.label, path, !!f.ordered) : undefined
				};
			});
		const made = ordered ? pie({ count: items.length, center: { radius: 14 }, labels: { radius: items.length > 8 ? 104 : 70 }, label }, items) : fromList(items, { label, labels: { radius: 70 } });
		return note ? { ...made, note } : made;
	}
	/** The row's pie, made when it opens and kept while it is up, so a change in what the row
	 * shows (a demo starting) doesn't take it back to its top while it is being used. */
	const rowPie = $derived(rowPieAt ? untrack(makeRowPie) : null);
	function makeRowPie() {
		frameItems = new Map();
		const published = menu ? menu() : [];
		// From a right press the middle is the row's open and close; from the 🥧 handle it's nothing,
		// so a click there dismisses the pie.
		const handled = !!rowPieAt?.handle;
		return pie({ count: 8, center: { radius: 14, target: !handled }, labels: { radius: 64 }, label: handled ? title : `${title}: ${open ? 'close' : 'open'}` }, [
					move ? { label: 'Move up', about: `Move ${title} up the outline`, action: 'up' } : undefined,
					pin ? { label: pinned ? 'Unpin' : 'Pin', about: pinned ? `Take ${title} out of the toolbar` : `Put ${title} in the toolbar`, action: 'pin' } : undefined,
					detach ? { label: away ? 'Show tab' : 'New tab', about: `${title} live in a browser tab of its own`, action: 'tab' } : href ? { label: 'New tab', about: `${title}, a page of its own`, action: 'tab' } : undefined,
					published.length ? { label: 'Options', about: `What ${title} shows and offers`, submenu: framePie(published, title, '') } : undefined,
					move ? { label: 'Move down', about: `Move ${title} down the outline`, action: 'down' } : undefined,
					{ label: 'Go to', about: 'Any other part of this page', submenu: placesMenu(shelf) },
					ondismiss ? { label: 'Remove', about: `Take ${title} away`, action: 'dismiss' } : canPutAway ? { label: 'Hide', about: `Hide ${title}; the 🥧 menu brings it back`, action: 'away' } : undefined,
					frameable
						? framed
							? { label: 'Back here', about: `${title} out of its window, back under its row`, action: 'frame-back' }
							: {
									label: 'Window',
									about: `${title} in a window on this page, live, its row staying here`,
									submenu: pie({ count: 4, center: { radius: 14 }, labels: { radius: 64 }, label: `${title}: a window` }, [
										{ label: 'Overlapping', about: 'A window you move by its tab and size by its corner', action: 'frame' },
										{ label: 'Full frame', about: 'Filling the page; its tab switches it back', action: 'frame-full' },
										undefined,
										undefined
									])
								}
						: undefined
				]);
	}

	/** @param {string} choice @param {import('@hyperties/pie').Item | undefined} item */
	function rowChose(choice, item) {
		// The content's commands are read while the pie is open; take this one before closing it.
		const items = frameItems;
		// Opened from the 🥧 handle, the middle only dismisses the pie: a click there to close it must
		// not also open or close the row. From a right press on the row, the middle is the row's own
		// open and close, as its title says.
		const fromHandle = !!rowPieAt?.handle;
		rowPieAt = null;
		if (choice === CENTER) return fromHandle ? undefined : toggle();
		const a = item?.action;
		if (a && typeof a === 'object' && 'frame' in a) return items.get(/** @type {{ frame: string }} */ (a).frame)?.run?.();
		if (choosePlace(shelf, item)) return;
		if (a === 'up') move?.(id, -1);
		else if (a === 'down') move?.(id, 1);
		else if (a === 'pin') pin?.bar.toggle(pin.id);
		else if (a === 'tab') popOut();
		else if (a === 'frame') frameOut();
		else if (a === 'frame-full') frameOut(undefined, 'full');
		else if (a === 'frame-back') frameBack();
		else if (a === 'away') shelf?.putAway(id);
		else if (a === 'dismiss') ondismiss?.();
	}

	/** A right press on the row, not on one of its controls: the row's pie. Shift leaves the browser's own menu. @param {MouseEvent} e */
	function rowPress(e) {
		const t = /** @type {Element | null} */ (e.target);
		if (e.button !== 2 || e.shiftKey || !t?.closest || t.closest('a, input, select, textarea') || !pieAllowed(e)) return;
		e.preventDefault();
		e.stopPropagation();
		rowPieAt = { x: e.clientX, y: e.clientY, pressed: true, lock: lockFor(e) };
	}

	/** The Menu key or Shift-F10 on the title: the row's pie, to be picked in. @param {KeyboardEvent} e */
	function rowMenuKey(e) {
		if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
		e.preventDefault();
		e.stopPropagation();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		rowPieAt = { x: r.left + 40, y: r.top + r.height / 2, pressed: false };
	}

	/** The handle pressed: the view menu, tracked until let go (a press let go in place leaves it up). @param {PointerEvent} e */
	function handleDown(e) {
		if (e.button !== 0 && e.pointerType === 'mouse') return;
		e.preventDefault();
		e.stopPropagation();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		rowPieAt = { x: r.left + r.width / 2, y: r.top + r.height / 2, pressed: true, handle: true, lock: lockFor(e) };
	}

	/** Enter or Space on the handle: the view menu, to be picked in. @param {KeyboardEvent} e */
	function handleKey(e) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		e.stopPropagation();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		rowPieAt = { x: r.left + r.width / 2, y: r.top + r.height / 2, pressed: false };
	}

	/** Into a tab of its own, or to it if it is there. */
	function popOut() {
		if (href) return void window.open(href, '_blank', 'noopener');
		if (away) {
			away.focus();
			return;
		}
		const handle = openNodeWindow({
			name: `outline-${id}`,
			title,
			content: windowBody,
			context: contexts,
			onclose: (why) => {
				away = null;
				if (why === 'page') return;
				outside = false;
				save();
			}
		});
		if (!handle) return;
		away = handle;
		outside = true;
		save();
	}

	/** The row, for the window's ⌖: scrolled into the middle and lit for a moment. */
	let row = $state(/** @type {HTMLElement | null} */ (null));
	let lit = $state(false);
	function showRow() {
		row?.scrollIntoView({ block: 'center', behavior: 'smooth' });
		lit = true;
		setTimeout(() => (lit = false), 1400);
	}

	/** Out into a window on the page, or to its window if it is out. @param {{ x: number, y: number }} [at] @param {'overlap' | 'full'} [mode] */
	function frameOut(at, mode) {
		if (outside) bringBack();
		framed = true;
		save();
		pageWindows.open({
			id: winId,
			title,
			slot: true,
			mode,
			at,
			origin: { label: `the outline row ${title}`, show: showRow, back: frameBack },
			onclose: () => {
				framed = false;
				save();
			}
		});
	}

	/** Back under its row, from its window on the page. */
	function frameBack() {
		framed = false;
		save();
		pageWindows.close(winId);
	}

	// Out when the page last went: out again, now the outline is here.
	$effect(() => {
		if (untrack(() => framed && frameable) && !pageWindows.get(winId)) untrack(() => frameOut());
	});

	/** Where the content sits when it is under its row: just after this mark. */
	let homeMark = $state(/** @type {HTMLElement | null} */ (null));
	// The content's own elements, moved into the window's frame while it is out, and back.
	$effect(() => {
		const el = body;
		if (!el) return;
		const slot = framed ? pageWindows.slotOf(winId) : null;
		if (slot) {
			if (el.parentNode !== slot) slot.appendChild(el);
		} else if (homeMark && el.previousSibling !== homeMark) homeMark.after(el);
	});

	/** A drag of the grip or the ❐ let go off the outline: the window, where it was let go. @param {DragEvent} e @param {{ x: number, y: number }} from */
	function droppedOff(e, from) {
		if (!frameable || e.dataTransfer?.dropEffect !== 'none') return;
		if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 60 || (e.clientX === 0 && e.clientY === 0)) return;
		frameOut({ x: e.clientX, y: e.clientY });
	}
	let dragFrom = { x: 0, y: 0 };

	/** Back into the outline, from its window or from having been in one. */
	function bringBack() {
		outside = false;
		save();
		away?.close();
		away = null;
	}

	const DRAG = 'text/x-outline-node';
	/** A drag over this row: 'before' on its upper half, 'after' on its lower half, so a node can go last. @type {false | 'before' | 'after'} */
	let over = $state(false);
	/** Which half of the row the pointer is over. @param {DragEvent} e @returns {'before' | 'after'} */
	const half = (e) => {
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		return e.clientY > r.top + r.height / 2 ? 'after' : 'before';
	};

	/** @param {KeyboardEvent} e */
	function moveKey(e) {
		if (!move || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
		e.preventDefault();
		move(id, e.key === 'ArrowUp' ? -1 : 1);
		const el = /** @type {HTMLElement} */ (e.currentTarget);
		requestAnimationFrame(() => el.focus({ preventScroll: true }));
	}

	/** @type {HTMLElement | null} */
	let body = $state(null);
</script>

<section class={['node', { lit }]} aria-label={title} data-home={pin?.id} data-outline={id} bind:this={row}>
	<!-- The whole row opens and closes the node for a pointer, a target as wide as the page; the
	     keyboard has the twisty button, so the row itself needs no key handler. -->
	<div
		class={['head', { over: over === 'before', 'over-after': over === 'after' }]}
		role="presentation"
		onclick={(e) => {
			// Not instanceof Element: in a window of its own, the elements are that window's.
			const t = /** @type {Element | null} */ (e.target);
			if (!t?.closest || t.closest('button, a, input, select, textarea, label, .grip')) return;
			toggle();
		}}
		onmousedown={rowPress}
		oncontextmenu={(e) => !e.shiftKey && e.preventDefault()}
		ondragover={(e) => {
			if (!move || !e.dataTransfer?.types.includes(DRAG)) return;
			e.preventDefault();
			over = half(e);
		}}
		ondragleave={() => (over = false)}
		ondrop={(e) => {
			const where = half(e);
			over = false;
			const from = e.dataTransfer?.getData(DRAG);
			if (move && from && from !== id) {
				e.preventDefault();
				move(from, id, where === 'after');
			}
		}}
	>
		{#if move}
			<span
				class="grip"
				draggable="true"
				aria-hidden="true"
				title="Drag onto another row to move {title} there; or Alt+Up and Alt+Down on its title"
				ondragstart={(e) => {
					dragFrom = { x: e.clientX, y: e.clientY };
					e.dataTransfer?.setData(DRAG, id);
					if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
				}}
				ondragend={(e) => droppedOff(e, dragFrom)}>⠿</span
			>
		{/if}
		<button
			type="button"
			class="handle"
			aria-haspopup="menu"
			aria-label={`${title}: its menu`}
			title={`🥧 ${title}: press for its menu, flick toward an item and let go, or click and pick. Move it, put it away, give it a tab of its own, Places, and what ${title} offers`}
			onpointerdown={handleDown}
			onkeydown={handleKey}
			onclick={(e) => e.preventDefault()}>{icon}</button
		>
		<span class="heading" role="heading" aria-level={level}
			><button
				type="button"
				class="twisty"
				aria-expanded={open}
				aria-keyshortcuts={move ? 'Alt+ArrowUp Alt+ArrowDown ContextMenu Shift+F10' : 'ContextMenu Shift+F10'}
				aria-haspopup="menu"
				title={hint || (open ? `Close ${title}` : `Open ${title}`)}
				onclick={toggle}
				onkeydown={(e) => (moveKey(e), rowMenuKey(e))}
				><span class="tri" aria-hidden="true">{open ? '▾' : '▸'}</span><span class="title">{title}</span></button
			></span
		>
		{#if actions}<span class="actions">{@render actions()}</span>{/if}
		{#if typeof summary === 'string'}
			{#if summary}<span class="summary" title={summary}>{summary}</span>{/if}
		{:else if summary}
			<span class="summary">{@render summary()}</span>
		{/if}
		{#if end}<span class="end">{@render end()}</span>{/if}
		<!-- The same in every row, at its right end: in the toolbar or not, a tab of its own, away. -->
		<span class="tools">
			{#if pin?.bar.live && pin.bar.controls.has(pin.id)}
				<button
					type="button"
					class={['pin', { pinned }]}
					aria-pressed={pinned}
					aria-label={`${pinLabel} in the toolbar`}
					title={pinned ? `${pinLabel} is in the toolbar. Click to take it out` : `Put ${pinLabel} in the toolbar, under the row of controls`}
					onclick={() => pin.bar.toggle(pin.id)}>📌</button
				>
			{/if}
			{#if href}
				<a class="pin page" {href} target="_blank" rel="noopener" aria-label={`Open ${title} in a new tab`} title={`${title} in a new tab`}>⧉</a>
			{:else if detach}
				<button
					type="button"
					class={['pin', 'detach', { outside }]}
					aria-label={away ? `Show the tab ${title} is in` : `Open ${title} in a tab of its own`}
					title={away ? `Show the tab ${title} is in` : `${title} in a tab of its own, in front, live. Drag the tab out of the window for a window of its own, or onto another monitor; Full screen there fills that screen. Back to the page, or closing the tab, brings it back. (A ⌘-click or ⇧-click opens the same tab: the browser cuts off a tab opened that way from this page.)`}
					onclick={popOut}>⧉</button
				>
			{/if}
			{#if frameable}
				<button
					type="button"
					class={['pin', 'frame', { framed }]}
					draggable="true"
					aria-label={framed ? `${title} is in a window on this page: put it back` : `${title} in a window on this page`}
					title={framed
						? `${title} is in a window on this page. Click to put it back here`
						: `${title} in a window on this page, live, its row staying here. Drag it off the outline to put the window there; the window's tab makes it full frame, shows this row and puts it back`}
					ondragstart={(e) => {
						dragFrom = { x: e.clientX, y: e.clientY };
						e.dataTransfer?.setData('text/plain', title);
						if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
					}}
					ondragend={(e) => droppedOff(e, dragFrom)}
					onclick={() => (framed ? frameBack() : frameOut())}>❐</button
				>
			{/if}
			{#if ondismiss}
				<button type="button" class="pin dismiss" aria-label={`Dismiss ${title}`} title={`Dismiss ${title}`} onclick={ondismiss}>✕</button>
			{:else if canPutAway}
				<button type="button" class="pin dismiss" aria-label={`Put ${title} away`} title={`Put ${title} away, off the outline. Places (🥧, or a right click on the page) brings it back`} onclick={() => shelf?.putAway(id)}>✕</button>
			{/if}
		</span>
	</div>
	{#if outside}
		<p class="away">
			{#if away}
				In a tab of its own. <button type="button" onclick={popOut}>Show it</button>
			{:else}
				It was in a tab of its own. <button type="button" onclick={popOut}>Open it again</button>
			{/if}
			<button type="button" onclick={bringBack}>Bring it back here</button>
		</p>
	{:else if open || framed}
		{#if framed}
			<p class="away">
				In a window on this page.
				<button type="button" onclick={() => frameOut()}>Show it</button>
				<button type="button" onclick={() => pageWindows.setMode(winId, 'full')}>Full frame</button>
				<button type="button" onclick={frameBack}>Bring it back here</button>
			</p>
		{/if}
		<span class="home-mark" hidden bind:this={homeMark}></span>
		<div class={['body', { framed }]} class:sized={!framed && resize && height !== null} bind:this={body} style:height={!framed && resize && height !== null ? `${height}px` : null}>
			{@render children()}
		</div>
		{#if resize && !framed}
			<div class="bar"><HeightBar {title} of={() => body} bind:height onset={save} /></div>
		{/if}
	{/if}
</section>

{#if rowPieAt && rowPie}
	<PieMenu {...pieProps()} pie={rowPie} at={rowPieAt} pressed={rowPieAt.pressed} lock={!!rowPieAt.lock} policy={{ showDelay: piePrefs.delay, clickChoosesCenter: !rowPieAt.handle }} onchoose={rowChose} oncancel={() => (rowPieAt = null)} />
{/if}

{#snippet windowBody()}
	<div class="window-body">
		{@render children()}
	</div>
{/snippet}

<style>
	.node.lit > .head {
		outline: 2px solid var(--flash, #00f0d8);
		outline-offset: 2px;
		transition: outline-color 0.3s;
	}
	.body.framed {
		padding: 6px 8px;
	}
	.frame.framed {
		opacity: 1;
		color: var(--flash, #00f0d8);
	}
	.away {
		margin: 0.2rem 0 0.4rem 0.9rem;
		opacity: 0.85;
		font-family: system-ui, sans-serif;
	}
	.detach.outside {
		opacity: 0.9;
	}
	.window-body {
		box-sizing: border-box;
		padding: 0.5rem 0.75rem;
		font: 0.8rem ui-monospace, monospace;
	}
	.node {
		border-top: 1px solid color-mix(in srgb, currentColor 18%, transparent);
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 1.75rem;
		min-width: 0;
		cursor: pointer;
	}
	.head:hover {
		background: color-mix(in srgb, currentColor 5%, transparent);
	}
	.head.over {
		box-shadow: inset 0 2px 0 currentColor;
	}
	.head.over-after {
		box-shadow: inset 0 -2px 0 currentColor;
	}
	.handle {
		flex: none;
		font-size: 1.2rem;
		line-height: 1;
		min-width: 1.9rem;
		min-height: 1.9rem;
		padding: 0.1rem;
		border: none;
		border-radius: 0.4rem;
		background: none;
		cursor: context-menu;
		touch-action: none;
	}
	.handle:hover,
	.handle:focus-visible {
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.grip {
		flex: none;
		align-self: stretch;
		display: inline-flex;
		align-items: center;
		padding: 0 0.15rem;
		cursor: grab;
		opacity: 0.35;
		user-select: none;
	}
	.head:hover .grip {
		opacity: 0.8;
	}
	.heading {
		display: inline-flex;
		flex: 0 1 auto;
		min-width: 0;
		margin: 0;
	}
	.twisty {
		display: inline-flex;
		align-items: baseline;
		gap: 0.3rem;
		flex: 0 1 auto;
		min-width: 0;
		padding: 0.1rem 0.2rem 0.1rem 0;
		border: none;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		text-align: left;
	}
	.twisty:hover .title {
		text-decoration: underline;
	}
	.tri {
		display: inline-block;
		width: 0.8em;
		opacity: 0.7;
	}
	.pin {
		flex: none;
		padding: 0 0.1rem;
		border: none;
		background: none;
		font-size: 0.7rem;
		line-height: 1;
		opacity: 0.4;
		cursor: pointer;
	}
	/* Always at the row's right end, so no status text reads as their label. */
	.tools {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		margin-left: auto;
	}
	.tools:empty {
		display: none;
	}
	.end + .tools {
		margin-left: 0;
	}
	.dismiss {
		min-width: 1.75rem;
		min-height: 1.75rem;
		font-size: 0.85rem;
	}
	a.pin {
		color: inherit;
		text-decoration: none;
	}
	.pin:hover,
	.pin:focus-visible {
		opacity: 1;
	}
	/* The pin is a switch: gray while its copy is not in the toolbar, lit while it is. */
	.pin[aria-pressed='false'] {
		filter: grayscale(1);
	}
	.pin.pinned {
		opacity: 1;
	}
	.actions {
		display: inline-flex;
		gap: 0.3rem;
		flex: none;
	}
	.end {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		flex: none;
		margin-left: auto;
	}
	.summary {
		flex: 1 1 0;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		opacity: 0.7;
		font-size: 0.9em;
	}
	/* Tight: a level is under a centimeter in, so deep nodes keep the width. */
	.body {
		margin-left: 0.35rem;
		padding: 0.15rem 0 0.35rem 0.55rem;
		border-left: 1px solid color-mix(in srgb, currentColor 22%, transparent);
	}
	.body.sized {
		overflow: auto;
	}
	.bar {
		margin-left: 0.35rem;
	}
</style>
