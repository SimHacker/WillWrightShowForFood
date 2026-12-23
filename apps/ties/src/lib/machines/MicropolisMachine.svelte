<script>
	// The machine for the catalog's Micropolis, two ways, the same game from the same deploy:
	// - framed (runs.machine micropolis): micropolisweb.com in an iframe, reached by message:
	//   micropolisPort.ts in MicropolisCore answers take, put, ticks, restart, step and dispatch from
	//   hyperties.org and localhost, and says when it is ready;
	// - mounted (runs.machine micropolis-mounted): the site's /embed/micropolis.js loaded into this
	//   page and mounted in a box (MicropolisCore src/embed.ts), its port called directly, sharing
	//   this page's memory with the engine.
	// Either way the Machine Room's shelf of snapshots is bound to the game's own, and the game
	// answers titan://micropolis/. CARTRIDGES.md §7b compares the two.
	import { onMount, setContext, untrack } from 'svelte';
	import AboutPanel from '$lib/AboutPanel.svelte';
	import GuideDoc from '$lib/GuideDoc.svelte';
	import { guidePage } from '$lib/repo-docs.js';
	import MachineToolbar from '$lib/MachineToolbar.svelte';
	import Outline from '$lib/Outline.svelte';
	import { OutlineOrder } from '$lib/outline-order.svelte.js';
	import PagePrefs from '$lib/PagePrefs.svelte';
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
	import { reply, serveTitan } from '$lib/titan-hosts.js';

	/** @type {{ entry?: { runs?: { machine?: string } } }} */
	let { entry } = $props();
	/** Fixed for the page: going to another machine starts a new one. */
	const mounted = untrack(() => entry?.runs?.machine) === 'micropolis-mounted';

	/** Where the game is: micropolisweb.com, or another copy given as ?micropolis=URL (a local build). */
	const GAME = (() => {
		if (typeof location === 'undefined') return 'https://micropolisweb.com/';
		const asked = new URLSearchParams(location.search).get('micropolis');
		try {
			const u = new URL(asked ?? '');
			if (u.protocol === 'https:' || u.hostname === 'localhost' || u.hostname === '127.0.0.1') return u.href;
		} catch {}
		return 'https://micropolisweb.com/';
	})();
	const ORIGIN = new URL(GAME).origin;

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/** Mounted: the box the game is in, and its port. @type {HTMLDivElement | null} */
	let box = $state(null);
	/** @type {any} */
	let port = null;
	let ready = $state(false);
	let trouble = $state('');
	let calls = 0;
	/** @type {Map<number, { done: (v: any) => void, fail: (e: Error) => void }>} */
	const waiting = new Map();

	/** Ask the game for something, and wait for its answer. @param {string} method @param {unknown[]} args */
	function call(method, ...args) {
		if (mounted) return callPort(method, args);
		const win = frame?.contentWindow;
		if (!win) return Promise.reject(new Error('Micropolis is not loaded yet.'));
		const id = ++calls;
		return new Promise((done, fail) => {
			waiting.set(id, { done, fail });
			win.postMessage({ micropolis: 'call', id, method, args }, ORIGIN);
			setTimeout(() => {
				if (waiting.delete(id)) fail(new Error(`Micropolis did not answer ${method}.`));
			}, 15000);
		});
	}

	/** Mounted: the same calls, on the port itself. @param {string} method @param {unknown[]} args */
	async function callPort(method, args) {
		if (!port) throw new Error('Micropolis is not loaded yet.');
		if (method === 'dispatch') return port.commands.dispatch(String(args[0]), { source: 'panel', .../** @type {object} */ (args[1] ?? {}) });
		if (typeof port[method] !== 'function') throw new Error(`no such call: ${method}`);
		return port[method](...args);
	}

	// Mounted: load the game's module from its site and mount it in the box.
	onMount(() => {
		if (!mounted || !box) return;
		/** @type {{ unmount(): void } | null} */
		let game = null;
		let gone = false;
		import(/* @vite-ignore */ new URL('embed/micropolis.js', GAME).href)
			.then((/** @type {any} */ m) => m.mount(box))
			.then((/** @type {any} */ g) => {
				if (gone) return g.unmount();
				game = g;
				port = g.port;
				ready = true;
			})
			.catch((/** @type {Error} */ e) => (trouble = `Micropolis did not load: ${e.message}`));
		return () => {
			gone = true;
			game?.unmount();
		};
	});

	onMount(() => {
		if (mounted) return;
		/** @param {MessageEvent} e */
		const heard = (e) => {
			if (e.origin !== ORIGIN || e.source !== frame?.contentWindow) return;
			const d = e.data;
			if (d?.micropolis === 'ready') ready = true;
			if (d?.micropolis !== 'reply') return;
			const w = waiting.get(d.id);
			if (!w) return;
			waiting.delete(d.id);
			if (d.ok) w.done(d.result);
			else w.fail(new Error(d.error));
		};
		window.addEventListener('message', heard);
		return () => window.removeEventListener('message', heard);
	});

	/** When the frame loads, ask until the game answers: its own "ready" may have come first. */
	async function loaded() {
		for (let i = 0; i < 30 && !ready; i++) {
			try {
				await call('ticks');
				ready = true;
			} catch {
				await new Promise((r) => setTimeout(r, 1000));
			}
		}
		trouble = ready ? '' : 'Micropolis did not answer. The game still plays; its snapshots cannot be saved here.';
	}

	/** The city file: the first part of the engine's save is SimCity's own .cty. */
	const CTY_BYTES = 27120;
	/** Micropolis on the room's network, `titan://micropolis/`, answered through its port. */
	$effect(() => {
		if (!ready) return;
		return serveTitan(
			'micropolis',
			async (req) => {
				const path = req.path.split('?')[0];
				if (req.method === 'POST' && path.startsWith('/command/')) {
					const id = decodeURIComponent(path.slice('/command/'.length));
					const context = req.body?.length ? JSON.parse(new TextDecoder().decode(req.body)) : {};
					return reply(200, JSON.stringify(await call('dispatch', id, context)), 'application/json');
				}
				if (req.method !== 'GET') return reply(405, 'GET, or POST to /command/ID\n');
				if (path === '/') return reply(200, ROUTES);
				if (path === '/ticks') return reply(200, `${await call('ticks')}\n`);
				const { files } = await take();
				const file = (/** @type {string} */ end) => files.find(([n]) => n.endsWith(end))?.[1];
				if (path === '/city.cty') return reply(200, /** @type {Uint8Array} */ (file('city.mop')).slice(0, CTY_BYTES), 'application/octet-stream');
				if (path === '/city.mop') return reply(200, /** @type {Uint8Array} */ (file('city.mop')), 'application/octet-stream');
				if (path === '/city.yml') return reply(200, /** @type {Uint8Array} */ (file('city.yml')), 'text/yaml; charset=utf-8');
				return reply(404, `No ${path} here.\n${ROUTES}`);
			},
			"SimCity's simulator, the city on this page"
		);
	});
	const ROUTES = [
		'Micropolis, on this page:',
		'  GET  /ticks         the simulator clock',
		"  GET  /city.cty      the city, as SimCity's own file",
		'  GET  /city.mop      the city with each tile’s tile set',
		'  GET  /city.yml      the screen, the view and the recent messages',
		'  POST /command/ID    run a command (JSON body: its context, such as {"args":{}})',
		''
	].join('\n');

	async function take() {
		const got = /** @type {{ cycles: number, files: [string, Uint8Array][] }} */ (await call('take'));
		return got;
	}
	/** @param {[string, Uint8Array][]} files */
	const put = (files) => call('put', files);

	const bar = toolbar('micropolis');
	const shelf = new Shelf('shelf:micropolis');
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder('micropolis-outline-order', ['micropolis-viewer', 'micropolis-guide', 'micropolis-snaps', 'micropolis-guide-room', 'micropolis-pies', 'micropolis-prefs', 'micropolis-about']);
	const plan = stackFor('micropolis-workstation', undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: 'micropolis-guide', name: 'Micropolis Guide', title: 'Guide: Micropolis', hint: 'What Micropolis is, a first city, and where things are', group: 'program' },
			{ id: 'micropolis-snaps', title: 'Snapshots', hint: 'Save the city and its whole screen as they are, and come back to them later', group: 'machine' },
			{ id: 'micropolis-guide-room', title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: 'micropolis-pies', title: 'Pie menus', hint: 'How pie menus work, menus to try, and the code, notes, papers and videos behind them', group: 'guides' },
			{ id: 'micropolis-viewer', title: 'The viewer', hint: 'Pages opened from links, beside the game', group: 'page', held: !!webPanel.view },
			{ id: 'micropolis-prefs', title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
			{ id: 'micropolis-about', title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
		];
		shelf.plan = plan?.on ? /** @type {import('$lib/shelf.svelte.js').ShelfPlan} */ (plan.params) : {};
	});
	$effect(() => {
		const off = [bar.offer('places', 'Places, as pie menus', placesButton, 'control', ['micropolis-prefs'])];
		return () => off.forEach((f) => f());
	});
	const NODES = { 'micropolis-viewer': viewerNode, 'micropolis-guide': guideNode, 'micropolis-snaps': snapsNode, 'micropolis-guide-room': roomGuideNode, 'micropolis-pies': piesNode, 'micropolis-prefs': prefsNode, 'micropolis-about': aboutNode };
	pageArrangement('micropolis', bar, shelf, outline);
	/** What this page keeps in this browser. The game keeps its own settings on its own site. */
	const PREF_KEYS = [/^shelf:micropolis$/, /^toolbar-micropolis$/, /^micropolis-/, /^outline:micropolis-/];
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet guideNode()}
	<Outline id="micropolis-guide" opened move={outline.move} href={guidePage('packages/cabinet/guides/micropolis.md')} title="Guide: Micropolis" hint="What Micropolis is, a first city, and where things are">
		<GuideDoc at="packages/cabinet/guides/micropolis.md" />
	</Outline>
{/snippet}
{#snippet snapsNode()}
	<Outline id="micropolis-snaps" icon="📸" move={outline.move} detach title="Snapshots" hint="Save the city and its whole screen as they are, and come back to them later">
		<SnapshotsPanel cartridge="micropolis" label="Micropolis" suggest="Micropolis" entry="micropolis" unit="ticks" live={ready} {take} {put} />
		<p class="note">A snapshot holds the city, as SimCity's own city file, and the game's screen as you had it: the panels, the tools, the overlay, the view and the speed.</p>
	</Outline>
{/snippet}
{#snippet roomGuideNode()}
	<Outline id="micropolis-guide-room" move={outline.move} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work: the outline, Places, the pies, the toolbar">
		<GuideDoc at="packages/cabinet/guides/machine-room.md" />
	</Outline>
{/snippet}
{#snippet viewerNode()}
	<WebPanel id="micropolis-viewer" move={outline.move} />
{/snippet}
{#snippet piesNode()}
	<PieGuide machine="micropolis" move={outline.move} />
{/snippet}
{#snippet prefsNode()}
	<Outline id="micropolis-prefs" move={outline.move} title="Machine Room Preferences" hint="Back to how this page first came: the toolbar, or everything the page keeps in this browser">
		<PagePrefs {bar} keys={PREF_KEYS} kept="your snapshots" pies="micropolis-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine="micropolis" move={outline.move} />
{/snippet}

<p class="by">
	SimCity by <a href="https://en.wikipedia.org/wiki/Will_Wright_(game_designer)">Will Wright</a>, released as Micropolis under the GPL · web edition by Don Hopkins · <a href="https://github.com/SimHacker/MicropolisCore">source</a> · <a href={GAME} target="_blank" rel="noopener">play on its own page</a>
	{#if trouble}<span class="trouble">{trouble}</span>{/if}
</p>
<div class="game">
	{#if mounted}
		<div class="box" bind:this={box}></div>
	{:else}
		<iframe bind:this={frame} src={GAME} title="Micropolis" allow="autoplay; fullscreen; pointer-lock" onload={loaded}></iframe>
	{/if}
</div>
<MachineToolbar {bar} label="Micropolis's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="Micropolis's outline">
	{#if shelf.has('micropolis-about') && !shelf.out('micropolis-about')}{@render aboutNode(true)}{/if}
	{#each outline.order.filter((k) => shelf.out(k)) as key (key)}
		{@render NODES[/** @type {keyof typeof NODES} */ (key)]?.()}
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
	.game {
		height: max(30rem, 80dvh);
		background: #000;
	}
	.box {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}
	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		background: #000;
	}
	.panels {
		display: flex;
		flex-direction: column;
		margin-top: 0.6rem;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
</style>
