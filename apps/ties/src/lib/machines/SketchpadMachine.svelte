<script>
	// The machine for the catalog's Sketchpad: Alex Warth's Sketchpad beside its own data structures, live: the program in a frame, what is
	// in its memory as a list and as a map of what refers to what, and labels over the drawing.
	// Pointing at anything in one lights it in the others (lib/sketchpad/read.js does the reading).
	import HeightBar from '$lib/HeightBar.svelte';
	import { onMount, setContext } from 'svelte';
	import AboutPanel from '$lib/AboutPanel.svelte';
	import GuideDoc from '$lib/GuideDoc.svelte';
	import { guidePage } from '$lib/repo-docs.js';
	import MachineToolbar from '$lib/MachineToolbar.svelte';
	import Outline from '$lib/Outline.svelte';
	import { OutlineOrder } from '$lib/outline-order.svelte.js';
	import PagePrefs from '$lib/PagePrefs.svelte';
	import { keepsForReset } from '$lib/page-reset.svelte.js';
	import PieGuide from '$lib/PieGuide.svelte';
	import PlacesPie from '$lib/PlacesPie.svelte';
	import ShelfNote from '$lib/ShelfNote.svelte';
	import SnapshotsPanel from '$lib/SnapshotsPanel.svelte';
	import TapePanel from '$lib/TapePanel.svelte';
	import VideoSeries from '$lib/VideoSeries.svelte';
	import WebPanel from '$lib/WebPanel.svelte';
	import { stackFor } from '$lib/input-stack.js';
	import { pageArrangement, pagePart } from '$lib/page-state.svelte.js';
	import { Shelf } from '$lib/shelf.svelte.js';
	import { toolbar } from '$lib/toolbar.svelte.js';
	import { webPanel } from '$lib/web-panel.svelte.js';
	import { SvelteSet } from 'svelte/reactivity';
	import PieMenu from '@hyperties/pie/PieMenu.svelte';
	import { lockFor, piePrefs, pieProps } from '$lib/pie-prefs.svelte.js';
	import { rootPie, thingPie } from '$lib/sketchpad/pies.js';
	import { META, SHOWS, TOOLS, toolOf } from '$lib/sketchpad/tools.js';
	import { TOUR } from '$lib/sketchpad/videos.js';
	import { Port } from '$lib/sketchpad/port.svelte.js';
	import { look, pointAt } from '$lib/sketchpad/read.js';

	/** @typedef {import('$lib/sketchpad/read.js').Node} Node */

	const GROUPS = /** @type {const} */ ([
		['line', 'Lines'],
		['point', 'Points'],
		['arc', 'Arcs'],
		['instance', 'Instances'],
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
	/** His settings, for the buttons that turn them on and off. @type {Record<string, any>} */
	let settings = $state.raw({});
	const tool = $derived(toolOf(port.tool));
	/** What changed at the last look, by key. @type {Set<string>} */
	let changed = $state.raw(new Set());
	/** @type {Map<string, string>} */
	let before = new Map();

	const win = () => /** @type {any} */ (frame?.contentWindow);
	/** Told when the program next loads. */
	let whenLoaded = () => {};
	let loads = $state(0);
	const port = new Port(
		() =>
			new Promise((done) => {
				whenLoaded = () => done(undefined);
				loads += 1;
			})
	);
	const nodes = $derived(new Map((now?.nodes ?? []).map((n) => [n.key, n])));
	const lit = $derived(pointed || picked);
	/** The lit node and everything it refers to or that refers to it. */
	const near = $derived.by(() => {
		const n = nodes.get(lit);
		if (!n) return new Set();
		const refs = (now?.nodes ?? []).filter((m) => m.points.includes(lit) || m.things.includes(lit)).map((m) => m.key);
		return new Set([lit, ...n.points, ...n.things, ...refs]);
	});
	const groups = $derived(GROUPS.map(([kind, title]) => ({ kind, title, list: (now?.nodes ?? []).filter((n) => n.kind === kind) })));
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
				const seen = look(win());
				if (seen || !port.loading) now = seen;
				if (seen) settings = { ...win().config() };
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
	 * then keep this page from reading it. The port gets its window first.
	 */
	let program = $state('');
	$effect(() => {
		/** @type {any} */ (window).sketchpadPort = port;
		fetch('/sketchpad/index.html')
			.then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status}`))))
			.then((t) => (program = t.replace('<script type="module"', '<script>parent.sketchpadPort.install(window)<\/script>$&')))
			.catch((e) => (program = `<p>Sketchpad did not load: ${e.message}</p>`));
	});

	/** Keys go to the program while the pointer is over it. It keeps a press from giving its frame the keyboard. */
	function giveKeys() {
		if (!(document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'number')) win()?.focus();
	}

	function save() {
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([port.command('exportState')], { type: 'application/json' }));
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
			port.command('importState', await file.text());
			trouble = '';
		} catch (err) {
			trouble = err instanceof Error ? err.message : String(err);
		}
	}
	/** What is selected, for a menu to act on together. */
	const chosen = new SvelteSet();
	/** @param {string} key */
	const toggle = (key) => void (chosen.delete(key) || chosen.add(key));
	$effect(() => {
		for (const key of chosen) if (now && !nodes.has(String(key))) chosen.delete(key);
	});

	/** What Mister T or Mister NIL is saying, over the drawing and not in it. @type {{ text: string } | null} */
	let popped = $state.raw(null);
	/** @param {string} text */
	const pop = (text) => void (popped = { text });

	/** The pie menu that is up. @type {{ x: number, y: number, pie: import('@hyperties/pie').Pie, pressed: boolean, lock: boolean } | null} */
	let menu = $state.raw(null);
	/**
	 * Open the pie for a thing, or for the background when `key` is ''.
	 * @param {string} key @param {{ x: number, y: number }} page where, on this page @param {{ x: number, y: number } | null} at where in the drawing @param {boolean} pressed @param {boolean} lock
	 */
	function openPie(key, page, at, pressed, lock) {
		if (!now) return;
		const context = { act: (/** @type {string} */ name, /** @type {any[]} */ ...args) => port.command(name, ...args), now, settings: win()?.config() ?? settings, at, chosen, show: (/** @type {string} */ k) => (picked = k), toggle, clear: () => chosen.clear(), trouble: (/** @type {string} */ why) => (trouble = why), pop };
		pointed = key;
		menu = { ...page, pie: key ? thingPie(key, context) : rootPie(context), pressed, lock };
	}
	function closePie() {
		menu = null;
		pointed = '';
	}
	/** @param {string} _id @param {import('@hyperties/pie').Item | undefined} item */
	function chose(_id, item) {
		closePie();
		trouble = '';
		if (typeof item?.action === 'function') item.action();
	}
	/** A right press in the data: the menu of what is under it. Shift leaves the browser's own. @param {MouseEvent} e */
	function dataPress(e) {
		if (e.button !== 2 || e.shiftKey || (e.target instanceof Element && e.target.closest('input'))) return;
		e.preventDefault();
		e.stopPropagation();
		const key = e.target instanceof Element ? (e.target.closest('[data-key]')?.getAttribute('data-key') ?? '') : '';
		openPie(key, { x: e.clientX, y: e.clientY }, null, true, lockFor(e));
	}
	/** The Menu key, or Shift-F10, on a row. @param {KeyboardEvent} e @param {string} key */
	function rowKey(e, key) {
		if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
		e.preventDefault();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		openPie(key, { x: r.left + 40, y: r.top + r.height / 2 }, null, false, false);
	}

	/**
	 * The right button in the drawing is ours and every other is the program's, which would drag with
	 * any of them. While the button is down the browser gives the pointer to the frame, so the
	 * menu, which is on this page, is told about it from here.
	 */
	function listen() {
		giveKeys();
		const w = win();
		if (!w?.document) return;
		port.loaded();
		whenLoaded();
		let held = false;
		/** @param {PointerEvent} e */
		const onPage = (e) => {
			const r = /** @type {HTMLIFrameElement} */ (frame).getBoundingClientRect();
			return { x: r.left + e.clientX, y: r.top + e.clientY };
		};
		/** @param {Event} e */
		const keep = (e) => (e.preventDefault(), e.stopImmediatePropagation());
		w.addEventListener(
			'pointerdown',
			(/** @type {PointerEvent} */ e) => {
				if (e.button !== 2 || e.shiftKey) return;
				keep(e);
				held = true;
				const at = { x: e.clientX, y: e.clientY };
				window.focus();
				openPie(port.command('aim', at), onPage(e), at, true, false);
			},
			true
		);
		for (const type of ['pointermove', 'pointerup'])
			w.addEventListener(
				type,
				(/** @type {PointerEvent} */ e) => {
					if (!held) return;
					keep(e);
					if (type === 'pointerup') held = false;
					const { x, y } = onPage(e);
					window.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: e.button, buttons: e.buttons, pointerId: e.pointerId, pointerType: e.pointerType, movementX: e.movementX, movementY: e.movementY, bubbles: true }));
				},
				true
			);
		w.addEventListener('contextmenu', (/** @type {MouseEvent} */ e) => !e.shiftKey && keep(e), true);
	}

	/** The data beside the drawing, or the drawing with the whole width. */
	let showData = $state(true);

	const bar = toolbar('sketchpad');
	const shelf = new Shelf('shelf:sketchpad');
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder('sketchpad-outline-order', ['sketchpad-viewer', 'sketchpad-guide', 'sketchpad-videos', 'sketchpad-tape', 'sketchpad-snaps', 'sketchpad-guide-room', 'sketchpad-pies', 'sketchpad-prefs', 'sketchpad-about']);
	const plan = stackFor('sketchpad-workstation', undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: 'sketchpad-guide', name: 'Sketchpad Guide', shortName: 'Guide', title: 'Guide: Sketchpad', hint: 'What Sketchpad was, who made it and this one, and a first drawing to follow', group: 'program' },
			{ id: 'sketchpad-videos', title: 'Videos', hint: "Alex Warth's A Guided Tour of Sketchpad, every part of it", group: 'program' },
			{ id: 'sketchpad-tape', title: 'Record and replay', hint: 'Record what you do to the drawing and this page, and play it back', group: 'machine' },
			{ id: 'sketchpad-snaps', title: 'Snapshots', hint: 'Save every drawing as it is, and come back to it later', group: 'machine' },
			{ id: 'sketchpad-guide-room', title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: 'sketchpad-pies', title: 'Pie menus', hint: 'How pie menus work, menus to try, and the code, notes, papers and videos behind them', group: 'guides' },
			{ id: 'sketchpad-viewer', title: 'The viewer', hint: 'Pages opened from links, beside the drawing', group: 'page', held: !!webPanel.view },
			{ id: 'sketchpad-prefs', title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
			{ id: 'sketchpad-about', title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
		];
		shelf.plan = plan?.on ? /** @type {import('$lib/shelf.svelte.js').ShelfPlan} */ (plan.params) : {};
	});
	$effect(() => {
		const off = [bar.offer('live-data', 'Live Data', dataButton, 'control', []), bar.offer('places', 'Places, as pie menus', placesButton, 'control', ['sketchpad-prefs'])];
		return () => off.forEach((f) => f());
	});
	const NODES = { 'sketchpad-viewer': viewerNode, 'sketchpad-guide': guideNode, 'sketchpad-videos': videosNode, 'sketchpad-tape': tapeNode, 'sketchpad-snaps': snapsNode, 'sketchpad-guide-room': roomGuideNode, 'sketchpad-pies': piesNode, 'sketchpad-prefs': prefsNode, 'sketchpad-about': aboutNode };
	pageArrangement('sketchpad', bar, shelf, outline);
	// What is picked and selected, by its place in the drawing: its name may differ in a replay.
	$effect(() =>
		pagePart(
			'sketchpad:data',
			() => {
				const keys = (now?.nodes ?? []).map((n) => n.key);
				return { labels, showData, tool: port.tool, picked: keys.indexOf(picked), chosen: [...chosen].map((k) => keys.indexOf(String(k))).filter((i) => i >= 0) };
			},
			(v) => {
				const keys = (look(win())?.nodes ?? []).map((n) => n.key);
				({ labels, showData } = v);
				port.tool = v.tool ?? '';
				picked = keys[v.picked] ?? '';
				chosen.clear();
				for (const i of v.chosen) if (keys[i]) chosen.add(keys[i]);
			}
		)
	);
	async function take() {
		if (port.reel.mode !== 'idle') throw new Error('Stop the recording first.');
		return { cycles: 0, files: port.snapshot() };
	}
	let room = $state({ w: 0, h: 0 });
	/** A replay's window is the size it was recorded at, scaled to fit. */
	const fit = $derived(port.sheet ? `width: ${port.sheet.w}px; height: ${port.sheet.h}px; transform: scale(${Math.min(room.w / port.sheet.w, room.h / port.sheet.h)})` : '');
	/** What this page keeps in this browser. */
	const PREF_KEYS = [/^shelf:sketchpad$/, /^toolbar-sketchpad$/, /^sketchpad-/, /^outline:sketchpad-/];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS, kept: 'your drawings, if you exported them' }));

	/** @param {string} key */
	const pick = (key) => (picked = picked === key ? '' : key);
	/** The app's height, dragged with the bar under it, kept in this browser; null for its own. */
	let appHeight = $state(/** @type {number | null} */ (Number(globalThis.localStorage?.getItem('app-height-sketchpad')) || null));
	/** @type {HTMLElement | undefined} */
	let heightEl = $state();
	const keepHeight = () => (appHeight ? localStorage.setItem('app-height-sketchpad', String(appHeight)) : localStorage.removeItem('app-height-sketchpad'));
</script>

{#snippet ref(/** @type {string} */ key)}
	{@const n = nodes.get(key)}
	{#if n}<button type="button" class="ref" data-key={key} onpointerenter={() => (pointed = key)} onpointerleave={() => (pointed = '')} onclick={() => (picked = key)}>{n.name}</button>{/if}
{/snippet}

{#snippet dataButton()}
	<button type="button" aria-pressed={showData} title="Show what is in Sketchpad's memory beside the drawing" onclick={() => (showData = !showData)}>Live Data</button>
{/snippet}
{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet guideNode()}
	<Outline id="sketchpad-guide" name="Sketchpad Guide" opened move={outline.move} href={guidePage('packages/cabinet/guides/sketchpad.md')} title="Guide: Sketchpad" hint="What Sketchpad was, who made it and this one, and a first drawing to follow">
		<GuideDoc at="packages/cabinet/guides/sketchpad.md" />
	</Outline>
{/snippet}
{#snippet videosNode()}
	<Outline id="sketchpad-videos" opened move={outline.move} title="Videos" hint="Alex Warth's A Guided Tour of Sketchpad, every part of it" summary="{TOUR.videos.length} parts">
		<VideoSeries series={TOUR} />
	</Outline>
{/snippet}
{#snippet tapeNode()}
	<Outline id="sketchpad-tape" icon="📼" move={outline.move} detach title="Record and replay" hint="Record what you do to the drawing and this page, and play it back" summary={port.reel.mode === 'recording' ? 'recording' : port.reel.mode === 'playing' ? 'replaying' : ''}>
		<TapePanel tape={port.reel} cartridge="sketchpad" entry="sketchpad" name="Sketchpad recording" live={!!now} />
		<p class="note">
			The pen, the keys, the menus' commands and the size of the drawing are recorded, and how much the solver did. The menus themselves are not shown again. Starting one loads Sketchpad afresh with your drawings in it, so its history (T) begins there.
			{#if port.mine && port.reel.mode === 'idle'}<button type="button" onclick={() => port.putBack()}>Put My Drawings Back</button>{/if}
		</p>
	</Outline>
{/snippet}
{#snippet snapsNode()}
	<Outline id="sketchpad-snaps" icon="📸" move={outline.move} detach title="Snapshots" hint="Save every drawing as it is, and come back to it later">
		<SnapshotsPanel cartridge="sketchpad" label="Sketchpad" suggest="Sketchpad" entry="sketchpad" live={!!now} take={take} put={(files) => port.restore(files)} />
	</Outline>
{/snippet}
{#snippet roomGuideNode()}
	<Outline id="sketchpad-guide-room" move={outline.move} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work: the outline, Places, the pies, the toolbar">
		<GuideDoc at="packages/cabinet/guides/machine-room.md" />
	</Outline>
{/snippet}
{#snippet viewerNode()}
	<WebPanel id="sketchpad-viewer" move={outline.move} />
{/snippet}
{#snippet piesNode()}
	<PieGuide machine="sketchpad" move={outline.move} />
{/snippet}
{#snippet prefsNode()}
	<Outline id="sketchpad-prefs" move={outline.move} title="Machine Room Preferences" hint="Back to how this page first came: the toolbar, or everything the page keeps in this browser">
		<PagePrefs {bar} keys={PREF_KEYS} kept="your drawings, if you exported them" pies="sketchpad-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine="sketchpad" move={outline.move} />
{/snippet}

<p class="by">
	By <a href="https://alexwarth.github.io/">Alex Warth</a> at <a href="https://www.inkandswitch.com/project/sketchpad/">Ink &amp; Switch</a>, after Ivan Sutherland's Sketchpad of 1963 · <a href="https://github.com/alexwarth/sutherland">source</a>, MIT licence · <a href="https://github.com/alexwarth/sutherland#controls-for-desktop">controls</a>
</p>
<div class={['work', { wide: !showData }]} bind:this={heightEl} style:height={appHeight ? `${appHeight}px` : null}>
	<div class="tools" role="toolbar" aria-label="Drawing tools">
		<div class="kit"><button type="button" aria-pressed={!port.tool} title="Drag things, as his program does with no key held (Esc)" onclick={() => port.take('')}>Drag</button></div>
		{#each TOOLS as g (g.title)}
			<div class="kit" role="group" aria-label={g.title}>
				<span>{g.title}</span>
				{#each g.tools as t (t.id)}
					<button type="button" aria-pressed={port.tool === t.id} title="{t.help} Key: {t.keys}" onclick={() => port.take(port.tool === t.id ? '' : t.id)}>{t.label}</button>
				{/each}
			</div>
		{/each}
		<div class="kit" role="group" aria-label="Solve">
			<button type="button" title="Make the constraints true. Key: hold the space bar" onclick={() => port.command('solve')}>Solve</button>
			<button type="button" aria-pressed={!!settings.autoSolve} title="Solve all the time. Key: Shift-S" onclick={() => port.command('general', 'toggleAutoSolve', null)}>Keep Solving</button>
		</div>
		<div class="kit" role="group" aria-label="View">
			<button type="button" title="Zoom in. Pinch, or Control and scroll" onclick={() => port.command('zoom', -22)}>Zoom In</button>
			<button type="button" title="Zoom out. Pinch, or Control and scroll" onclick={() => port.command('zoom', 22)}>Zoom Out</button>
			<details>
				<summary>Show</summary>
				<div class="shows">
					{#each SHOWS as s (s.label)}
						<button type="button" aria-pressed={s.is ? !!settings[s.is] : undefined} title="Key: {s.keys}" onclick={() => port.command('tap', s.key, s.code, null)}>{s.label} <kbd>{s.keys}</kbd></button>
					{/each}
				</div>
			</details>
		</div>
		<p class="help" aria-live="polite">
			{#if tool}<b>{tool.label}:</b> {tool.help} Without the button: <kbd>{tool.keys}</kbd>{:else}<b>Drag</b> anything to move it. To draw, choose Lines, or hold <kbd>{META}</kbd> and click. Right press a thing for its menu.{/if}
		</p>
	</div>
	<div class="screen" bind:clientWidth={room.w} bind:clientHeight={room.h}>
		<div class="sheet" style={fit}>
		<iframe bind:this={frame} srcdoc={program && `${program}<!-- ${loads} -->`} title="Sketchpad, by Alex Warth" class={{ under: menu }} onpointerenter={giveKeys} onload={listen}></iframe>
		{#key popped}{#if popped}<p class="pop" role="status" onanimationend={() => (popped = null)}>{popped.text}</p>{/if}{/key}
		<svg class="over" aria-hidden="true">
			{#each now?.nodes ?? [] as n (n.key)}
				{#if n.kind === 'constraint' && near.has(n.key)}
					{#each [...n.points, ...n.things] as to (to)}
						{@const p = nodes.get(to)?.at}
						{#if p}<line x1={n.at.x} y1={n.at.y} x2={p.x} y2={p.y} class="constraint" />{/if}
					{/each}
				{/if}
				{#if near.has(n.key)}<circle cx={n.at.x} cy={n.at.y} r={n.key === lit ? 14 : 9} class={n.kind} />{/if}
				{#if chosen.has(n.key)}<rect x={n.at.x - 7} y={n.at.y - 7} width="14" height="14" />{/if}
				{#if near.has(n.key) || (labels && n.kind === 'point')}<text x={n.at.x + 11} y={n.at.y - 8} class={n.kind}>{n.kind === 'point' ? n.name.slice(6) : n.name}</text>{/if}
			{/each}
		</svg>
		</div>
	</div>
	<!-- Every part has a place of its own that nothing else moves: what changes scrolls inside it. -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<section class="data" aria-label="Live data" hidden={!showData} onmousedown={dataPress} oncontextmenu={(e) => !e.shiftKey && e.preventDefault()}>
		<div class="bar">
			{#each now?.drawings ?? [] as d (d.id)}
				<button type="button" aria-pressed={d.id === now?.drawing} title="Drawing {d.id}: {d.count} things" onclick={() => port.command('openDrawing', d.id)}>{d.id}{d.count ? '•' : ''}</button>
			{/each}
			<label><input type="checkbox" bind:checked={labels} /> Labels</label>
			<button type="button" title="Save every drawing and its constraints to a file" onclick={save}>Export</button>
			<label class="file" title="Open a file saved here">Import<input type="file" accept=".json,application/json" onchange={open} /></label>
		</div>
		<div class="mapbox">
			{#if now?.nodes.length}
				<svg class="map" viewBox="0 0 510 {map.height}" role="img" aria-label="What refers to what: things, their points, and constraints">
					{#each map.links as l, i (i)}
						{@const a = map.at.get(l.from)}
						{@const b = map.at.get(l.to)}
						{#if a && b}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} class={{ lit: lit && (l.from === lit || l.to === lit) }} />{/if}
					{/each}
					{#each now.nodes as n (n.key)}
						{@const p = map.at.get(n.key)}
						{#if p}
							<!-- The list below has the same nodes as buttons, for the keyboard. -->
							<g data-key={n.key} class={[n.kind, { dim: lit && !near.has(n.key), fresh: changed.has(n.key), chosen: chosen.has(n.key) }]} role="presentation" onpointerenter={() => (pointed = n.key)} onpointerleave={() => (pointed = '')} onclick={() => pick(n.key)}>
								<circle cx={p.x} cy={p.y} r={n.error === undefined ? 5 : 4 + Math.min(4, n.error)} />
								<text x={p.x + (n.kind === 'constraint' ? 11 : n.kind === 'point' ? 9 : -9)} y={p.y + 4} text-anchor={n.kind === 'constraint' || n.kind === 'point' ? 'start' : 'end'}>{n.kind === 'point' ? n.name.slice(6) : n.name}</text>
							</g>
						{/if}
					{/each}
				</svg>
			{/if}
		</div>
		<div class="lists">
			{#each groups as g (g.kind)}
				<section class={['list', g.kind]} aria-label={g.title}>
					<h2>{g.title} <span class="count">{g.list.length}{#if g.kind === 'constraint' && now?.nodes.length}, off by {now.error.toFixed(1)} in all{/if}</span></h2>
					<ul>
						{#each g.list as n (n.key)}
							<li>
								<button
									type="button"
									data-key={n.key}
									class={['row', { lit: near.has(n.key), picked: picked === n.key, fresh: changed.has(n.key), chosen: chosen.has(n.key) }]}
									aria-pressed={picked === n.key}
									aria-keyshortcuts="ContextMenu Shift+F10"
									title="{n.name}: {n.text}"
									onpointerenter={() => (pointed = n.key)}
									onpointerleave={() => !menu && (pointed = '')}
									onkeydown={(e) => rowKey(e, n.key)}
									onclick={(e) => (e.metaKey || e.ctrlKey ? toggle(n.key) : pick(n.key))}><b class={n.kind}>{n.name}</b> {n.text}</button
								>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</div>
		<div class="details" aria-live="polite">
			{#if trouble}<p class="trouble">{trouble}</p>{/if}
			{#if pickedNode}
				<strong>{pickedNode.name}</strong> {pickedNode.text}
				{#if pickedNode.kind === 'point'}
					{@const p = pointAt(picked)}
					<label>x <input type="number" step="1" value={p?.x.toFixed(1)} onchange={(e) => port.command('movePoint', picked, 'x', e.currentTarget.valueAsNumber)} /></label>
					<label>y <input type="number" step="1" value={p?.y.toFixed(1)} onchange={(e) => port.command('movePoint', picked, 'y', e.currentTarget.valueAsNumber)} /></label>
				{/if}
				{#if pickedNode.points.length || pickedNode.things.length}<div>Refers to {#each [...pickedNode.points, ...pickedNode.things] as k (k)}{@render ref(k)}{/each}</div>{/if}
				{#if usedBy.length}<div>Used by {#each usedBy as n (n.key)}{@render ref(n.key)}{/each}</div>{/if}
			{:else if !now}
				Starting…
			{:else if !now.nodes.length}
				Nothing drawn yet. Choose Lines, or hold {META}, and click in the drawing. Right press anything for its menu.
			{:else}
				Click anything above for its details. Right press it, or the drawing, for its menu.
			{/if}
		</div>
	</section>
</div>
<HeightBar title="Sketchpad" of={() => heightEl} bind:height={appHeight} least={240} onset={keepHeight} />
{#if menu}
	<PieMenu {...pieProps()} pie={menu.pie} at={menu} pressed={menu.pressed} lock={menu.lock} policy={{ showDelay: piePrefs.delay }} onchoose={chose} oncancel={closePie} />
{/if}
<MachineToolbar {bar} label="Sketchpad's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="Sketchpad's outline">
	{#if shelf.has('sketchpad-about') && !shelf.out('sketchpad-about')}{@render aboutNode(true)}{/if}
	{#each outline.order.filter((k) => shelf.out(k)) as key (key)}
		{@render NODES[/** @type {keyof typeof NODES} */ (key)]?.()}
	{/each}
	<ShelfNote {shelf} />
</section>

<style>
	.work {
		--instance: #d9f;
		--line: #8cf;
		--arc: #6db;
		--point: #fd5;
		--constraint: #f96;
		display: grid;
		grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) minmax(16rem, 24rem);
		height: max(26rem, 72dvh);
		background: #111;
		color: #ddd;
		font: 0.85rem system-ui, sans-serif;
	}
	.work.wide {
		grid-template-columns: minmax(0, 1fr);
	}
	.tools {
		display: flex;
		grid-column: 1 / -1;
		flex-wrap: wrap;
		gap: 0.3rem 0.9rem;
		padding: 0.35rem 0.6rem;
		border-bottom: 1px solid #333;
	}
	.kit {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
	}
	.kit > span {
		opacity: 0.7;
	}
	.help {
		flex-basis: 100%;
		min-height: 1.4em;
		margin: 0;
	}
	details {
		position: relative;
	}
	summary {
		cursor: pointer;
	}
	.shows {
		display: grid;
		position: absolute;
		z-index: 5;
		right: 0;
		gap: 0.25rem;
		width: 13rem;
		padding: 0.4rem;
		border: 1px solid #555;
		background: #111;
	}
	.by {
		margin: 0.2rem 0 0.4rem;
		font-size: 0.85rem;
	}
	.panels {
		display: flex;
		flex-direction: column;
		margin-top: 0.6rem;
	}
	.data h2 {
		margin: 0.3rem 0 0.1rem;
		font-size: 0.85rem;
	}
	.screen {
		position: relative;
		min-height: 0;
	}
	.sheet {
		position: relative;
		width: 100%;
		height: 100%;
		transform-origin: 0 0;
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
	.pop {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		margin: 0;
		color: #fff;
		font: 700 clamp(1.6rem, 6vw, 4rem) ui-monospace, monospace;
		text-align: center;
		text-shadow: 0 0 0.4em #8cf;
		pointer-events: none;
		animation: pop 2.6s ease-out forwards;
	}
	@keyframes pop {
		0% { transform: scale(0.2) rotate(-6deg); opacity: 0; }
		12% { transform: scale(1.12) rotate(2deg); opacity: 1; }
		20%, 75% { transform: none; opacity: 1; }
		100% { opacity: 0; }
	}
	@media (prefers-reduced-motion: reduce) {
		@keyframes pop {
			0%, 75% { opacity: 1; }
			100% { opacity: 0; }
		}
	}
	.over text {
		font: 12px ui-monospace, monospace;
	}
	.over rect {
		fill: none;
		stroke: #fff;
	}
	.map .chosen circle {
		stroke: #fff;
	}
	.over circle {
		stroke-width: 2;
	}
	/* While a menu is up the page has the pointer, over the drawing too. */
	iframe.under {
		pointer-events: none;
	}
	.data {
		display: grid;
		grid-template-rows: auto 7rem minmax(0, 1fr) 7.5rem;
		min-height: 0;
		padding: 0.3rem 0.6rem;
		border-left: 1px solid #333;
	}
	.data[hidden] {
		display: none;
	}
	.mapbox,
	.list ul,
	.details {
		overflow: auto;
		scrollbar-gutter: stable;
	}
	/* An edge, and a scrollbar that is always there when there is more: a Mac hides its own, and what is cut off looks as if it went on under the next thing. */
	.mapbox,
	.list ul {
		border: 1px solid #333;
		border-radius: 0.2rem;
	}
	.mapbox::-webkit-scrollbar,
	.list ul::-webkit-scrollbar,
	.details::-webkit-scrollbar {
		width: 9px;
		height: 9px;
	}
	.mapbox::-webkit-scrollbar-thumb,
	.list ul::-webkit-scrollbar-thumb,
	.details::-webkit-scrollbar-thumb {
		border-radius: 5px;
		background: #777;
	}
	.lists {
		display: grid;
		grid-template: minmax(0, 3fr) minmax(0, 2fr) minmax(0, 3fr) / minmax(0, 1fr) minmax(0, 1fr);
		gap: 0 0.5rem;
		min-height: 0;
	}
	.list {
		display: flex;
		flex-direction: column;
		min-height: 0;
	}
	.list ul {
		flex: 1;
	}
	.list.constraint {
		grid-column: 1 / -1;
	}
	.details {
		margin-top: 0.3rem;
		padding: 0.3rem 0.4rem;
		border-top: 1px solid #555;
	}
	.details p {
		margin: 0;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem;
	}
	.work button,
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
		background: light-dark(#cfe3ff, #234);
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
		font: 0.75rem ui-monospace, monospace;
		text-align: left;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.row.fresh {
		background: #332a10;
	}
	.row.chosen {
		box-shadow: inset 3px 0 #fff;
	}
	.row.picked {
		border-color: #9cf;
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
		.work {
			height: auto;
			grid-template: auto 60dvh 34rem / minmax(0, 1fr);
		}
		.data {
			border-left: 0;
			border-top: 1px solid #333;
		}
	}
</style>
