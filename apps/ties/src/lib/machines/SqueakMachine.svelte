<script>
	// SqueakJS in the Machine Room (packages/cabinet/SQUEAK.md): Vanessa Freudenberg's Squeak VM in
	// JavaScript, as she released it (static/squeakjs/), running one of the worlds of
	// packages/cabinet/squeak/WORLDS.yml from the packs (/packs/squeak/ID/).
	//
	// It runs in a frame of this page's own (srcdoc), so its globals, its key handlers and its
	// sizing to the window stay in the frame, and the page still reaches its VM through the frame
	// (frame.contentWindow.SqueakJS.vm): the library loads another world in the same frame, the
	// shelf takes the object memory as Squeak's own snapshot primitive does, and the internals
	// panel reads the object memory, the collector and the interpreter as they run.
	import HeightBar from '$lib/HeightBar.svelte';
	import { onMount, setContext, untrack } from 'svelte';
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
	import WebPanel from '$lib/WebPanel.svelte';
	import { stackFor } from '$lib/input-stack.js';
	import { pageArrangement } from '$lib/page-state.svelte.js';
	import { Shelf } from '$lib/shelf.svelte.js';
	import { toolbar } from '$lib/toolbar.svelte.js';
	import { webPanel } from '$lib/web-panel.svelte.js';

	/** @type {{ entry?: { id?: string, runs?: { machine?: string, world?: string } } }} */
	let { entry } = $props();

	/** @typedef {{ id: string, title: string, year: number, about?: string, by?: string, files?: string[], zip?: string[], templates?: Record<string, string>, options?: Record<string, any> }} World */
	/** @type {World[]} */
	let worlds = $state([]);
	/** The world running, by id: the entry's, or one picked in the library. */
	let current = $state(untrack(() => entry?.runs?.world ?? ''));
	const world = $derived(worlds.find((w) => w.id === current) ?? null);
	let trouble = $state('');
	let running = $state(false);

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/** The frame's document: a canvas and SqueakJS, nothing else. */
	const PAGE = `<!DOCTYPE html><html><head><base href="/squeakjs/"><meta charset="utf-8">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#sqCanvas{display:block;width:100%;height:100%;cursor:default}</style>
<script src="squeak_bundle.js"><\/script></head><body><canvas id="sqCanvas" tabindex="1"></canvas></body></html>`;
	/** A new document each time a world starts, so each starts in a fresh VM. */
	let program = $state('');
	let generation = 0;

	const win = () => /** @type {any} */ (frame?.contentWindow) ?? null;
	const vm = () => win()?.SqueakJS?.vm ?? null;

	onMount(async () => {
		try {
			worlds = await fetch('/squeakjs/worlds.json').then((r) => r.json());
		} catch (e) {
			trouble = `The list of worlds did not load: ${/** @type {Error} */ (e).message}`;
			return;
		}
		if (!current) current = 'squeak-3-8';
		start();
	});

	/** @type {{ blob: string, name: string } | null} */
	let restoring = null;
	/** Start the current world, or a snapshot of one, in a fresh frame. */
	function start() {
		running = false;
		program = PAGE + `<!-- ${++generation} -->`;
	}

	/** The frame has loaded SqueakJS: run the world in it. */
	function loaded() {
		const w = win();
		const it = world;
		if (!w?.SqueakJS || !it) return;
		const base = `${location.origin}/packs/squeak/${it.id}/`;
		/** @type {Record<string, any>} */
		const options = { ...(it.options ?? {}), url: base, files: it.files, zip: it.zip, templates: it.templates, fullscreen: false, embedded: true };
		if (options.root === undefined) options.root = `/${it.id}`;
		const canvas = w.document.getElementById('sqCanvas');
		// The canvas fills the frame by CSS, but SqueakJS takes Squeak's screen size from the
		// canvas's own pixels, which are 300 by 150 until set: so they are set to the frame's size.
		canvas.width = Math.max(640, canvas.clientWidth);
		canvas.height = Math.max(480, canvas.clientHeight);
		try {
			if (restoring) {
				options.files = (it.files ?? []).filter((f) => !f.endsWith('.image'));
				w.SqueakJS.runSqueak(restoring.blob, canvas, { ...options, url: base, image: undefined });
				restoring = null;
			} else {
				const image = (it.files ?? []).find((f) => f.endsWith('.image')) ?? null;
				w.SqueakJS.runSqueak(image, canvas, options);
			}
			running = true;
			trouble = '';
		} catch (e) {
			trouble = `${it.title} did not start: ${/** @type {Error} */ (e).message}`;
		}
	}

	/** The library: another world, in this page. @param {string} id */
	function open(id) {
		current = id;
		start();
	}

	// ---- The shelf: a snapshot is the object memory, taken as Squeak's own snapshot primitive
	// takes it (primitiveSnapshot in SqueakJS's vm.primitives.js): the registers stored, the
	// active process's context recorded, a full collection, the memory written out. Taken between
	// the VM's slices of work, so the world goes on as it was, and a snapshot loaded resumes there.
	const HEADER = (/** @type {string} */ id) => `format: snapshot\nversion: 1\nid: squeak\nrequires:\n  program: squeakjs\nworld: ${id}\n`;
	async function take() {
		const v = vm();
		const w = win();
		if (!v || !world) throw new Error('No world is running yet.');
		v.storeContextRegisters();
		v.primHandler.activeProcess().pointers[w.Squeak.Proc_suspendedContext] = v.activeContext;
		v.image.fullGC('Machine Room snapshot');
		const buffer = new Uint8Array(v.image.writeToBuffer());
		const utf8 = new TextEncoder();
		/** @type {[string, Uint8Array][]} */
		const files = [
			['SNAPSHOT.yml', utf8.encode(HEADER(world.id))],
			[`programs/squeak/${world.id}.image`, buffer]
		];
		return { cycles: v.byteCodeCount ?? 0, files };
	}
	/** @param {Map<string, Uint8Array>} files */
	async function put(files) {
		const head = new TextDecoder().decode(files.get('SNAPSHOT.yml') ?? new Uint8Array());
		const id = head.match(/^world: (.*)$/m)?.[1]?.trim();
		const image = [...files].find(([n]) => n.startsWith('programs/squeak/') && n.endsWith('.image'));
		if (!id || !image) throw new Error('This snapshot is not of a SqueakJS world.');
		current = id;
		restoring = { blob: URL.createObjectURL(new Blob([/** @type {BlobPart} */ (image[1])])), name: `${id}.image` };
		start();
	}

	// ---- Internals: the object memory, the collector and the interpreter, once a second.
	/** @type {Record<string, number | string>} */
	let stats = $state({});
	/** The last minute of object counts and collections, for the graphs. @type {{ t: number, old: number, gc: number, bytecodes: number }[]} */
	let history = $state([]);
	let jitted = $state(/** @type {number | null} */ (null));
	let stack = $state('');
	$effect(() => {
		const tick = setInterval(() => {
			const v = vm();
			if (!v?.image) return;
			const im = v.image;
			const prev = history[history.length - 1];
			const now = performance.now();
			const bc = v.byteCodeCount ?? 0;
			stats = {
				'old space objects': im.oldSpaceCount,
				'old space bytes': im.oldSpaceBytes,
				'new objects since the last collection': im.newSpaceCount,
				'young objects (partial collection)': im.youngSpaceCount ?? 0,
				'objects allocated': (im.allocationCount ?? 0) + im.newSpaceCount,
				'full collections': im.gcCount,
				'full collection time, ms': im.gcMilliseconds,
				'partial collections': im.pgcCount ?? 0,
				'partial collection time, ms': im.pgcMilliseconds ?? 0,
				'objects tenured': im.gcTenured ?? 0,
				'bytecodes executed': bc,
				'bytecodes a second': prev ? Math.round(((bc - prev.bytecodes) * 1000) / (now - prev.t)) : 0,
				'messages sent': v.sendCount ?? 0,
				'method cache entries': v.methodCacheSize ?? 0,
				'JIT': v.compiler ? v.compiler.constructor?.name || 'on' : 'off (interpreting)',
				'image format': im.formatVersion?.() ?? '',
				idle: v.isIdle ? 'yes' : 'no'
			};
			history = [...history.slice(-59), { t: now, old: im.oldSpaceCount, gc: im.gcCount, bytecodes: bc }];
		}, 1000);
		return () => clearInterval(tick);
	});
	const fmt = (/** @type {number | string} */ v) => (typeof v === 'number' ? v.toLocaleString() : v);
	/** A line graph of one measure over the last minute. @param {'old' | 'gc' | 'bytecodes'} key */
	function spark(key) {
		if (history.length < 2) return '';
		const vals = history.map((h) => h[key]);
		const lo = Math.min(...vals), hi = Math.max(...vals);
		return vals.map((v, i) => `${((i / 59) * 200).toFixed(1)},${(38 - ((v - lo) / (hi - lo || 1)) * 36).toFixed(1)}`).join(' ');
	}
	function collect(/** @type {boolean} */ full) {
		const v = vm();
		if (!v?.image) return;
		if (full) v.image.fullGC('Machine Room internals panel');
		else v.image.partialGC?.('Machine Room internals panel');
	}
	function countJitted() {
		const v = vm();
		if (!v) return;
		let n = 0;
		v.allMethodsDo((/** @type {any} */ _cls, /** @type {any} */ method) => {
			if (method?.compiled) n++;
		});
		jitted = n;
	}
	function showStack() {
		const v = vm();
		if (!v) return;
		try {
			stack = v.printStack(null, 40);
		} catch (e) {
			stack = /** @type {Error} */ (e).message;
		}
	}

	// ---- Files: what the image's FileList sees, kept in this browser.
	/** @type {{ path: string, size: number }[]} */
	let files = $state([]);
	function listFiles() {
		const S = win()?.Squeak;
		if (!S?.dirList) return;
		/** @type {{ path: string, size: number }[]} */
		const out = [];
		const walk = (/** @type {string} */ dir, /** @type {number} */ depth) => {
			const entries = S.dirList(dir) ?? {};
			for (const name of Object.keys(entries)) {
				const e = entries[name];
				const path = `${dir === '/' ? '' : dir}/${name}`;
				if (e[3]) { if (depth < 4) walk(path, depth + 1); }
				else out.push({ path, size: e[4] });
			}
		};
		walk('/', 0);
		files = out.sort((a, b) => a.path.localeCompare(b.path));
	}
	/** @param {string} path */
	function download(path) {
		const S = win()?.Squeak;
		S?.fileGet(path, (/** @type {ArrayBuffer} */ data) => {
			const a = document.createElement('a');
			a.href = URL.createObjectURL(new Blob([data]));
			a.download = path.split('/').pop() ?? 'file';
			a.click();
		});
	}
	/** @param {Event} e */
	async function upload(e) {
		const S = win()?.Squeak;
		const input = /** @type {HTMLInputElement} */ (e.currentTarget);
		if (!S || !input.files || !world) return;
		const root = world.options?.root ?? `/${world.id}`;
		for (const f of input.files) S.filePut(`${root}/${f.name}`, await f.arrayBuffer());
		listFiles();
	}

	const id = 'squeak';
	const bar = toolbar(id);
	const shelf = new Shelf(`shelf:${id}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder(`${id}-outline-order`, [`${id}-library`, `${id}-internals`, `${id}-guide`, `${id}-snaps`, `${id}-files`, `${id}-vanessa`, `${id}-viewer`, `${id}-guide-room`, `${id}-pies`, `${id}-prefs`, `${id}-about`]);
	const plan = stackFor(`${id}-workstation`, undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: `${id}-library`, name: 'Worlds', title: 'Worlds SqueakJS runs', hint: 'Every Squeak world here, one click each, in this page', group: 'program', essential: true },
			{ id: `${id}-internals`, name: 'Internals', title: 'Inside the VM', hint: 'The object memory, the garbage collector and the interpreter, live', group: 'machine' },
			{ id: `${id}-guide`, name: 'Squeak Guide', shortName: 'Guide', title: 'Guide: Squeak in the Machine Room', hint: 'What these worlds are and how to get around in them', group: 'program' },
			{ id: `${id}-snaps`, title: 'Snapshots', hint: 'Save the whole world as it is, and come back to it', group: 'machine' },
			{ id: `${id}-files`, name: 'Files', title: "The image's files", hint: 'What its FileList sees, kept in this browser: bring files in, take them out', group: 'machine' },
			{ id: `${id}-vanessa`, name: 'Vanessa Freudenberg', title: 'Vanessa Freudenberg and SqueakJS', hint: 'Who made SqueakJS, and her bet on JavaScript', group: 'program' },
			{ id: `${id}-guide-room`, title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: `${id}-pies`, title: 'Pie menus', hint: 'How pie menus work, menus to try', group: 'guides' },
			{ id: `${id}-viewer`, title: 'The viewer', hint: 'Pages opened from links, beside the work', group: 'page', held: !!webPanel.view },
			{ id: `${id}-prefs`, title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
			{ id: `${id}-about`, title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
		];
		shelf.plan = plan?.on ? /** @type {import('$lib/shelf.svelte.js').ShelfPlan} */ (plan.params) : {};
	});
	$effect(() => {
		const off = [bar.offer('places', 'Places, as pie menus', placesButton, 'control', [`${id}-prefs`])];
		return () => off.forEach((f) => f());
	});
	const NODES = { [`${id}-library`]: libraryNode, [`${id}-internals`]: internalsNode, [`${id}-guide`]: guideNode, [`${id}-snaps`]: snapsNode, [`${id}-files`]: filesNode, [`${id}-vanessa`]: vanessaNode, [`${id}-viewer`]: viewerNode, [`${id}-guide-room`]: roomGuideNode, [`${id}-pies`]: piesNode, [`${id}-prefs`]: prefsNode, [`${id}-about`]: aboutNode };
	pageArrangement(id, bar, shelf, outline);
	const PREF_KEYS = [new RegExp(`^shelf:${id}$`), new RegExp(`^toolbar-${id}$`), new RegExp(`^${id}-`), new RegExp(`^outline:${id}-`)];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS, kept: 'your snapshots' }));
	const GUIDE = 'packages/cabinet/guides/squeak.md';
	/** The app's height, dragged with the bar under it, kept in this browser; null for its own. */
	let appHeight = $state(/** @type {number | null} */ (Number(globalThis.localStorage?.getItem('app-height-squeak')) || null));
	/** @type {HTMLElement | undefined} */
	let heightEl = $state();
	const keepHeight = () => (appHeight ? localStorage.setItem('app-height-squeak', String(appHeight)) : localStorage.removeItem('app-height-squeak'));
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet libraryNode()}
	<Outline id="{id}-library" opened move={outline.move} title="Worlds SqueakJS runs" hint="Every Squeak world here, one click each, in this page">
		<ul class="worlds">
			{#each worlds as w (w.id)}
				<li class:on={w.id === current}>
					<button type="button" onclick={() => open(w.id)} disabled={w.id === current && running}>{w.title}</button>
					<span class="year">{w.year}</span>
					{#if w.about}<span class="about">{w.about}</span>{/if}
				</li>
			{/each}
		</ul>
		<p class="note">Each starts afresh from the image as it was released. To come back to one as you left it, save a snapshot.</p>
	</Outline>
{/snippet}
{#snippet internalsNode()}
	<Outline id="{id}-internals" opened move={outline.move} title="Inside the VM" hint="The object memory, the garbage collector and the interpreter, live">
		<table class="stats">
			<tbody>
				{#each Object.entries(stats) as [k, v] (k)}
					<tr><td>{k}</td><td class="n">{fmt(v)}</td></tr>
				{/each}
			</tbody>
		</table>
		<div class="graphs">
			<figure><svg viewBox="0 0 200 40" width="200" height="40" aria-hidden="true"><polyline points={spark('old')} /></svg><figcaption>objects in old space, the last minute</figcaption></figure>
			<figure><svg viewBox="0 0 200 40" width="200" height="40" aria-hidden="true"><polyline points={spark('bytecodes')} /></svg><figcaption>bytecodes executed</figcaption></figure>
		</div>
		<div class="buttons">
			<button type="button" onclick={() => collect(true)} title="Mark and sweep the whole object memory now, as Smalltalk garbageCollect does">Full collection</button>
			<button type="button" onclick={() => collect(false)} title="Collect only the objects made since the last collection, as Smalltalk garbageCollectMost does">Partial collection</button>
			<button type="button" onclick={countJitted} title="Walk every method and count those the JIT has turned into JavaScript">Count JIT'd methods{jitted !== null ? `: ${jitted.toLocaleString()}` : ''}</button>
			<button type="button" onclick={showStack} title="The active process's stack of contexts, innermost first">Show the stack</button>
		</div>
		{#if stack}<pre class="stack">{stack}</pre>{/if}
		<p class="note">SqueakJS keeps Squeak's objects as JavaScript objects: new objects live in the browser's own heap until a collection makes them old, so the full collection here is Squeak's mark and sweep over the old space, and the browser's collector frees the rest.</p>
	</Outline>
{/snippet}
{#snippet guideNode()}
	<Outline id="{id}-guide" name="Squeak Guide" move={outline.move} href={guidePage(GUIDE)} title="Guide: Squeak in the Machine Room" hint="What these worlds are and how to get around in them">
		<GuideDoc at={GUIDE} />
	</Outline>
{/snippet}
{#snippet snapsNode()}
	<Outline id="{id}-snaps" icon="📸" move={outline.move} detach title="Snapshots" hint="Save the whole world as it is, and come back to it">
		<SnapshotsPanel cartridge="squeak" label="SqueakJS" suggest={world?.title ?? 'Squeak'} entry={entry?.id ?? 'squeakjs'} live={running} unit="bytecodes" {take} {put} />
		<p class="note">A snapshot is the world's whole object memory, taken as Squeak's own snapshot primitive takes it, while it runs: loaded again, it carries on from there.</p>
	</Outline>
{/snippet}
{#snippet filesNode()}
	<Outline id="{id}-files" move={outline.move} title="The image's files" hint="What its FileList sees, kept in this browser">
		<div class="buttons">
			<button type="button" onclick={listFiles}>List the files</button>
			<label class="upload">Put files in <input type="file" multiple onchange={upload} /></label>
		</div>
		<ul class="files">
			{#each files as f (f.path)}
				<li><button type="button" class="linkish" onclick={() => download(f.path)} title="Download it">{f.path}</button> <span class="year">{f.size.toLocaleString()} bytes</span></li>
			{/each}
		</ul>
	</Outline>
{/snippet}
{#snippet vanessaNode()}
	<Outline id="{id}-vanessa" move={outline.move} title="Vanessa Freudenberg and SqueakJS" hint="Who made SqueakJS, and her bet on JavaScript">
		<p class="note">
			SqueakJS is Vanessa Freudenberg's Squeak virtual machine in plain JavaScript, first shown on 20 December 2013, after she saw Dan Ingalls's Smalltalk-72 emulator at the Hackers conference, and 1.0 seven years later to the day. It runs every Squeak from 1996 on, Etoys, Scratch, Cuis, Pharo and Croquet, and with Dan she revived Smalltalk-78 on it. She bet on JavaScript: "do as little as necessary to leverage the enormous engineering achievements in modern JS runtimes". Squeak's objects are JavaScript objects, the browser's collector does most of the work, and her JIT writes JavaScript for the browser's own JIT to compile. The Machine Room's emulators make the same bet, and its Korz machines generate JavaScript for the same reason. She died in October 2025.
		</p>
		<p class="note">
			<a href="https://github.com/codefrau/SqueakJS">SqueakJS</a> ·
			<a href="https://squeak.js.org/">squeak.js.org</a> ·
			<a href="https://github.com/SimHacker/WillWrightShowForFood/tree/main/characters/vanessa-freudenberg">Vanessa Freudenberg in the Machine Room's people</a> ·
			<a href="https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/vanessa-freudenberg/sources/Freudenberg-2014-SqueakJS-memorial-edition.pdf">the SqueakJS paper (2014)</a> ·
			<a href="https://smalltalkzoo.computerhistory.org/">the Smalltalk Zoo</a>
		</p>
	</Outline>
{/snippet}
{#snippet roomGuideNode()}
	<Outline id="{id}-guide-room" move={outline.move} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work">
		<GuideDoc at="packages/cabinet/guides/machine-room.md" />
	</Outline>
{/snippet}
{#snippet viewerNode()}
	<WebPanel id="{id}-viewer" move={outline.move} />
{/snippet}
{#snippet piesNode()}
	<PieGuide machine={id} move={outline.move} />
{/snippet}
{#snippet prefsNode()}
	<Outline id="{id}-prefs" move={outline.move} title="Machine Room Preferences" hint="Back to how this page first came">
		<PagePrefs {bar} keys={PREF_KEYS} kept="your snapshots" pies="{id}-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine={id} move={outline.move} />
{/snippet}

<p class="by">
	<a href="https://github.com/codefrau/SqueakJS">SqueakJS</a> by Vanessa Freudenberg{#if world} · {world.title} ({world.year}){/if}
	{#if trouble}<span class="trouble">{trouble}</span>{/if}
</p>
<div class="screen" bind:this={heightEl} style:height={appHeight ? `${appHeight}px` : null}>
	{#key program}
		{#if program}<iframe bind:this={frame} srcdoc={program} title="SqueakJS" allow="autoplay; fullscreen" onload={loaded}></iframe>{/if}
	{/key}
</div>
<HeightBar title="SqueakJS" of={() => heightEl} bind:height={appHeight} least={240} onset={keepHeight} />
<MachineToolbar {bar} label="SqueakJS's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="SqueakJS's outline">
	{#if shelf.has(`${id}-about`) && !shelf.out(`${id}-about`)}{@render aboutNode(true)}{/if}
	{#each outline.order.filter((k) => shelf.out(k)) as key (key)}
		{@render NODES[key]?.()}
	{/each}
	<ShelfNote {shelf} />
</section>

<style>
	.by {
		margin: 0.2rem 0 0.4rem;
		font-size: 0.85rem;
	}
	.trouble {
		margin-left: 0.6rem;
		color: #f96;
	}
	.screen {
		height: max(30rem, 80dvh);
		background: #000;
	}
	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
	}
	.panels {
		display: flex;
		flex-direction: column;
		margin-top: 0.6rem;
	}
	.worlds,
	.files {
		margin: 0;
		padding-left: 0;
		list-style: none;
	}
	.worlds li {
		margin: 0.15rem 0;
	}
	.worlds li.on button {
		font-weight: bold;
	}
	.year {
		opacity: 0.7;
		margin-left: 0.3rem;
	}
	.about {
		margin-left: 0.4rem;
		opacity: 0.85;
	}
	.stats td {
		padding: 0 0.6rem 0 0;
	}
	.stats td.n {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.graphs {
		display: flex;
		gap: 1rem;
		flex-wrap: wrap;
	}
	.graphs figure {
		margin: 0.3rem 0;
	}
	.graphs polyline {
		fill: none;
		stroke: #7fdcff;
		stroke-width: 1.3;
	}
	.graphs figcaption {
		font-size: 0.75rem;
		opacity: 0.8;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin: 0.3rem 0;
	}
	.stack {
		max-height: 16rem;
		overflow: auto;
		font-size: 0.75rem;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
	.linkish {
		background: none;
		border: 0;
		padding: 0;
		color: inherit;
		text-decoration: underline;
		cursor: pointer;
		font: inherit;
	}
</style>
