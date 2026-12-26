<script>
	// The base Snap! cartridge: Snap!, framed from this site's /snap/ (packages/cabinet/snap/SNAP.yml),
	// its web blocks pointed at the room's network: titan:// URLs (lib/snap/titan-xhr.js). Other
	// things plug into it: an entry's `runs.with` names the plug-ins (PLUGINS below), each mounted
	// beside Snap! in this page and put on the network under its own name, so Snap! talks to every
	// one of them the same way, by titan://NAME/. Micropolis is the first (titan://micropolis/).
	// From here the room's other machines open in tabs of their own (one emulator to a page).
	// Snap!'s own files are unchanged; the hooks go into its window from outside when it loads.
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
	import WebPanel from '$lib/WebPanel.svelte';
	import { stackFor } from '$lib/input-stack.js';
	import { pageArrangement } from '$lib/page-state.svelte.js';
	import { Shelf } from '$lib/shelf.svelte.js';
	import { toolbar } from '$lib/toolbar.svelte.js';
	import { webPanel } from '$lib/web-panel.svelte.js';
	import { fetchTitan, titanHosts } from '$lib/titan-hosts.js';
	import { installTitan } from '$lib/snap/titan-xhr.js';
	import SnapCloud from '$lib/snap/SnapCloud.svelte';
	import SnapshotsPanel from '$lib/SnapshotsPanel.svelte';
	import { MICROPOLIS_SITE, mountMicropolis, portCall, serveMicropolis } from '$lib/micropolis/host.js';

	/** @type {{ entry?: { runs?: { machine?: string, with?: string[] } } }} */
	let { entry } = $props();

	/** The plugged-in city's port, while it is mounted. @type {any} */
	let cityPort = null;

	/*
	 * A snapshot of the cartridge: the Snap! project as Snap! saves it, and with Micropolis plugged
	 * in, the city too, its own snapshot under programs/micropolis/, so one snapshot brings back
	 * the script and the city it was playing with.
	 */
	const SNAP_HEADER = 'format: snapshot\nversion: 1\nid: snap\nrequires:\n  program: snap\n';
	const PROJECT = 'programs/snap/project.xml';
	const CITY_HEADER = 'programs/micropolis/SNAPSHOT.yml';
	const utf8 = new TextEncoder();
	async function take() {
		const ide = snapIde();
		if (!ide?.getProjectXML) throw new Error('Snap! is still loading.');
		/** @type {[string, Uint8Array][]} */
		const files = [
			['SNAPSHOT.yml', utf8.encode(SNAP_HEADER)],
			[PROJECT, utf8.encode(ide.getProjectXML())]
		];
		if (cityPort) for (const [name, bytes] of cityPort.take().files) files.push([name === 'SNAPSHOT.yml' ? CITY_HEADER : name, bytes]);
		return { cycles: 0, files };
	}
	/** @param {Map<string, Uint8Array>} files */
	async function put(files) {
		const ide = snapIde();
		if (!ide?.loadProjectXML) throw new Error('Snap! is still loading.');
		const project = files.get(PROJECT);
		if (!project) throw new Error('This snapshot is not of Snap!.');
		ide.loadProjectXML(new TextDecoder().decode(project));
		const cityHead = files.get(CITY_HEADER);
		if (cityHead && cityPort) {
			/** @type {[string, Uint8Array][]} */
			const city = [['SNAPSHOT.yml', cityHead]];
			for (const [name, bytes] of files) if (name.startsWith('programs/micropolis/') && name !== CITY_HEADER) city.push([name, bytes]);
			cityPort.put(city);
		}
	}

	/** Snap!'s IDE in its frame, once it has loaded. @returns {any} */
	const snapIde = () => /** @type {any} */ (frame?.contentWindow)?.world?.children?.[0] ?? null;

	/**
	 * Keep Snap! global variables set to these values, adding any the project lacks (a project
	 * loaded later starts without them), and show them in its palette when they are new.
	 * @param {Record<string, unknown>} values
	 */
	function setSnapVariables(values) {
		const ide = snapIde();
		const vars = ide?.stage?.globalVariables?.();
		if (!vars) return;
		const have = new Set(vars.names());
		let added = false;
		for (const [name, value] of Object.entries(values)) {
			if (!have.has(name)) {
				vars.addVar(name, value);
				added = true;
			} else vars.setVar(name, value);
		}
		if (added) {
			ide.flushBlocksCache?.('variables');
			ide.refreshPalette?.();
		}
	}

	/**
	 * What can be plugged into Snap!: each mounts itself in a box beside it, serves its titan://
	 * host, tells Snap! what happens (broadcasts) and what it is (global variables), and gives
	 * back the function that takes it out again.
	 * @type {Record<string, { title: string, mount: (box: HTMLElement) => Promise<() => void> }>}
	 */
	const PLUGINS = {
		micropolis: {
			title: 'Micropolis',
			mount: async (box) => {
				const g = await mountMicropolis(box);
				cityPort = g.port;
				const call = portCall(g.port);
				const stop = serveMicropolis(call);
				// Each city message is a broadcast: its own words ("Fire reported!"), and
				// "micropolis" with them as its data; the latest is in the variable city message.
				const unhear = g.port.onMessage((/** @type {{ text: string }} */ m) => {
					const ide = snapIde();
					if (!ide?.broadcast) return;
					setSnapVariables({ 'city message': m.text });
					ide.broadcast(m.text);
					ide.broadcast('micropolis', null, m.text);
				});
				// The city's numbers as global variables, once a second.
				const tick = setInterval(async () => {
					const st = await call('stats').catch(() => null);
					if (st) setSnapVariables({ 'city population': st.population, 'city funds': st.funds, 'city year': st.year, 'city month': st.month, 'city name': st.name, 'city score': st.score });
				}, 1000);
				return () => {
					cityPort = null;
					clearInterval(tick);
					unhear();
					stop();
					g.unmount();
				};
			}
		}
	};
	/** What this cartridge plugs in: fixed for the page, as going to another machine starts a new one. */
	const plugged = untrack(() => entry?.runs?.with ?? []).filter((name) => name in PLUGINS);
	const withCity = plugged.includes('micropolis');

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/** @type {HTMLDivElement | null} */
	let box = $state(null);
	let snapReady = $state(false);
	let cityReady = $state(false);
	let trouble = $state('');
	/** Snap! beside the city, or one of them the whole width. @type {'both' | 'snap' | 'city'} */
	let wide = $state('both');
	/** How Snap! reaches its cloud: not at all, directly, or through the bridge (SnapCloud.svelte). @type {'off' | 'direct' | 'bridge'} */
	let cloud = $state('off');
	/**
	 * Snap!'s page, given to its frame as the frame's own document (srcdoc), with a base so its
	 * files are found under /snap/. A frame loaded by URL would be a separate agent to this page,
	 * which machine pages isolate (the server's Document-Isolation-Policy), and the page could not
	 * reach into it; a srcdoc frame is this page's own, as Sketchpad's is. Through the bridge, its
	 * cloud setting (snap-cloud-domain, read by its cloud.js) points at the bridge. Its page
	 * registers a service worker (sw.js) to work offline; here that is left out, so nothing caches
	 * an old Snap! over /snap/ after an update.
	 */
	let program = $state('');
	/** Counts reloads asked for (a saved Snap! Cloud login), so the frame's document changes and Snap! starts again. */
	let reloads = $state(0);
	$effect(() => {
		const again = reloads;
		const head = cloud === 'bridge' ? `<head><base href="/snap/"><meta name="snap-cloud-domain" location="${location.origin}/api/snapcloud">` : '<head><base href="/snap/">';
		fetch('/snap/snap.html')
			.then((r) => r.text())
			.then((t) => (program = t.replace('<head>', head).replace("navigator.serviceWorker.register('sw.js');", '/* no service worker in the Machine Room */') + (again ? `<!-- reload ${again} -->` : '')))
			.catch((e) => (trouble = `Snap! did not load: ${e.message}`));
	});

	/** Snap! has loaded: point its web blocks at the room's network. */
	function snapLoaded() {
		const win = /** @type {any} */ (frame?.contentWindow);
		if (!win?.XMLHttpRequest) return;
		installTitan(win, (req) => fetchTitan(req));
		snapReady = true;
	}

	// Each plug-in, mounted in its box, on the room's network under its own name.
	onMount(() => {
		if (!withCity || !box) return;
		/** @type {(() => void) | null} */
		let takeOut = null;
		let gone = false;
		PLUGINS.micropolis
			.mount(box)
			.then((out) => {
				if (gone) return out();
				takeOut = out;
				cityReady = true;
			})
			.catch((/** @type {Error} */ e) => (trouble = `Micropolis did not load: ${e.message}`));
		return () => {
			gone = true;
			takeOut?.();
		};
	});

	/**
	 * Demos that work without logging in to anything: Snap! projects served from this site
	 * (static/snap-demos/), opened into Snap! by its own API (src/api.js, loadProjectXML).
	 */
	const DEMOS = [
		{ file: 'city-watcher.xml', title: 'City watcher', hint: 'Says how many people live in the city, every second: the url block reading titan://micropolis/0/population', needs: 'micropolis' },
		{ file: 'fire-alarm.xml', title: 'Fire alarm', hint: 'Says every message the city sends, as it comes: a when I receive hat on the micropolis broadcast', needs: 'micropolis' },
		{ file: 'population-plot.xml', title: 'Population plot', hint: 'Draws the population as it grows, with the pen, from the variable city population', needs: 'micropolis' },
		{ file: 'road-turtle.xml', title: 'Road turtle', hint: 'The turtle wanders and Micropolis builds road wherever it goes: the url block running titan://micropolis/0/do/tool.apply', needs: 'micropolis' }
	];
	let demoSaid = $state('');
	/** @param {string} file @param {boolean} run */
	async function openDemo(file, run) {
		const ide = /** @type {any} */ (frame?.contentWindow)?.world?.children?.[0];
		if (!ide?.loadProjectXML) {
			demoSaid = 'Snap! is still loading.';
			return;
		}
		const xml = await fetch(`/snap-demos/${file}`).then((x) => x.text());
		ide.loadProjectXML(xml);
		demoSaid = '';
		if (run) setTimeout(() => ide.pressStart?.(), 600);
	}

	/** The room's other machines, each in a tab of its own. */
	const MACHINES = [
		{ path: 'machines/apple-ii', title: 'Apple II', hint: 'DOS 3.3, ProDOS, Apple Pascal, and the disks that boot themselves' },
		{ path: 'machines/sparcstation', title: 'SPARCstation', hint: 'SunOS and NeWS, HyperLook and SimCity for X11' },
		{ path: 'machines/pdp-7', title: 'PDP-7', hint: 'Paper tape, Forth and the first UNIX, with its 340 display' },
		{ path: 'machines/pdp-10', title: 'PDP-10', hint: 'ITS and TOPS-10: Zork, MACSYMA, MUD' }
	];

	const id = plugged.length ? `snap-${plugged.join('-')}` : 'snap';
	const bar = toolbar('snap');
	const shelf = new Shelf(`shelf:${id}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder(`${id}-outline-order`, [`${id}-viewer`, `${id}-guide`, `${id}-demos`, `${id}-snaps`, `${id}-cloud`, `${id}-machines`, `${id}-guide-room`, `${id}-pies`, `${id}-prefs`, `${id}-about`]);
	const plan = stackFor(`${id}-workstation`, undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: `${id}-guide`, name: 'Snap! Guide', shortName: 'Guide', title: 'Guide: Snap! in the Machine Room', hint: "What Snap! is, and how its blocks reach the room's machines", group: 'program' },
			{ id: `${id}-demos`, name: 'Demos', title: 'Demos', hint: 'Snap! projects that use the room, ready to open, no login', group: 'program', essential: true },
			{ id: `${id}-snaps`, title: 'Snapshots', hint: withCity ? 'Save the Snap! project and the city together, and come back to both' : 'Save the Snap! project in this browser, and come back to it', group: 'machine' },
			{ id: `${id}-cloud`, name: 'Snap! Cloud', title: 'Your Snap! Cloud projects', hint: 'Log in to the Snap! Cloud from here: what it takes, and your choice', group: 'program' },
			{ id: `${id}-machines`, name: 'Other Machines', title: 'The other machines', hint: 'The Apple II, the SPARCstation, the PDP-7 and the PDP-10, each in a tab of its own', group: 'machine' },
			{ id: `${id}-guide-room`, title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: `${id}-pies`, title: 'Pie menus', hint: 'How pie menus work, menus to try, and the code, notes, papers and videos behind them', group: 'guides' },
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
	const NODES = { [`${id}-viewer`]: viewerNode, [`${id}-guide`]: guideNode, [`${id}-demos`]: demosNode, [`${id}-snaps`]: snapsNode, [`${id}-cloud`]: cloudNode, [`${id}-machines`]: machinesNode, [`${id}-guide-room`]: roomGuideNode, [`${id}-pies`]: piesNode, [`${id}-prefs`]: prefsNode, [`${id}-about`]: aboutNode };
	pageArrangement(id, bar, shelf, outline);
	const PREF_KEYS = [new RegExp(`^shelf:${id}$`), new RegExp(`^toolbar-${id}$`), new RegExp(`^${id}-`), new RegExp(`^outline:${id}-`)];
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet guideNode()}
	<Outline id="{id}-guide" name="Snap! Guide" opened move={outline.move} href={guidePage('packages/cabinet/guides/snap.md')} title="Guide: Snap! in the Machine Room" hint="What Snap! is, and how its blocks reach the room's machines">
		<GuideDoc at="packages/cabinet/guides/snap.md" />
	</Outline>
{/snippet}
{#snippet demosNode()}
	<Outline id="{id}-demos" opened move={outline.move} title="Demos" hint="Snap! projects that use the room, ready to open, no login">
		<ul class="machines">
			{#each DEMOS as d (d.file)}
				<li>
					<b>{d.title}</b> <span>{d.hint}</span>
					<button type="button" onclick={() => openDemo(d.file, false)}>Open</button>
					<button type="button" onclick={() => openDemo(d.file, true)}>Open and run</button>
					{#if d.needs === 'micropolis' && !withCity}<span class="small">(needs Micropolis beside it: <a href="/machine/applications/snap-micropolis/">Snap! and Micropolis</a>)</span>{/if}
				</li>
			{/each}
		</ul>
		{#if demoSaid}<p class="note">{demoSaid}</p>{/if}
	</Outline>
{/snippet}
{#snippet snapsNode()}
	<Outline id="{id}-snaps" icon="📸" move={outline.move} detach title="Snapshots" hint={withCity ? 'Save the Snap! project and the city together, and come back to both' : 'Save the Snap! project in this browser, and come back to it'}>
		<SnapshotsPanel cartridge="snap" label="Snap!" suggest={withCity ? 'Snap! and Micropolis' : 'Snap!'} entry={withCity ? 'snap-micropolis' : 'snap'} live={snapReady} {take} {put} />
		<p class="note">{withCity ? 'A snapshot holds the Snap! project, as Snap! saves it, and the city beside it: its file, its screen and its view.' : 'A snapshot holds the Snap! project, as Snap! saves it.'}</p>
	</Outline>
{/snippet}
{#snippet cloudNode()}
	<Outline id="{id}-cloud" move={outline.move} title="Your Snap! Cloud projects" hint="Log in to the Snap! Cloud from here: what it takes, and your choice" summary={cloud === 'direct' ? 'direct' : cloud === 'bridge' ? 'through hyperties.org' : 'off'}>
		<SnapCloud bind:mode={cloud} onlogin={() => reloads++} />
	</Outline>
{/snippet}
{#snippet machinesNode()}
	<Outline id="{id}-machines" opened move={outline.move} title="The other machines" hint="The Apple II, the SPARCstation, the PDP-7 and the PDP-10, each in a tab of its own">
		<ul class="machines">
			{#each MACHINES as m (m.path)}
				<li><a href="/machine/{m.path}/" target="_blank" rel="noopener">{m.title}</a> <span>{m.hint}</span></li>
			{/each}
		</ul>
		<p class="note">Each machine is an emulator of its own, so each opens in a tab of its own. Reaching them from Snap! by titan:// comes with the room's network between tabs.</p>
	</Outline>
{/snippet}
{#snippet roomGuideNode()}
	<Outline id="{id}-guide-room" move={outline.move} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work: the outline, Places, the pies, the toolbar">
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
	<Outline id="{id}-prefs" move={outline.move} title="Machine Room Preferences" hint="Back to how this page first came: the toolbar, or everything the page keeps in this browser">
		<PagePrefs {bar} keys={PREF_KEYS} kept="your Snap! projects, if you saved them" pies="{id}-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine={id} move={outline.move} />
{/snippet}

<p class="by">
	<a href="https://snap.berkeley.edu/">Snap!</a> by Jens Mönig and Brian Harvey, University of California, Berkeley · <a href="https://github.com/jmoenig/Snap">source</a>, AGPL
	{#if withCity}· beside SimCity's simulator, <a href={MICROPOLIS_SITE} target="_blank" rel="noopener">Micropolis</a>{/if}
	{#if snapReady}<span class="ok">· titan:// on{#if cityReady}: try the url block with titan://micropolis/population{/if}</span>{/if}
	{#if trouble}<span class="trouble">{trouble}</span>{/if}
</p>
{#if withCity}
	<div class="views" role="group" aria-label="What takes the width">
		<button type="button" aria-pressed={wide === 'both'} onclick={() => (wide = 'both')}>Both</button>
		<button type="button" aria-pressed={wide === 'snap'} onclick={() => (wide = 'snap')}>Snap!</button>
		<button type="button" aria-pressed={wide === 'city'} onclick={() => (wide = 'city')}>Micropolis</button>
	</div>
{/if}
<div class={['work', { both: withCity && wide === 'both' }]}>
	{#key program}
		{#if program}
			<iframe class:hidden={withCity && wide === 'city'} bind:this={frame} srcdoc={program} title="Snap!" allow="autoplay; fullscreen; microphone; camera" onload={snapLoaded}></iframe>
		{:else}
			<p class="wait">Loading Snap!…</p>
		{/if}
	{/key}
	{#if withCity}<div class="box" class:hidden={wide === 'snap'} bind:this={box}></div>{/if}
</div>
<MachineToolbar {bar} label="Snap!'s toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="Snap!'s outline">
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
	.ok {
		margin-left: 0.4rem;
		color: #8e8;
	}
	.trouble {
		margin-left: 0.6rem;
		color: #f96;
	}
	.views {
		display: flex;
		gap: 0.3rem;
		margin: 0 0 0.3rem;
	}
	.work {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		height: max(30rem, 80dvh);
		background: #000;
	}
	.work.both {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 4px;
	}
	iframe,
	.box {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		background: #000;
	}
	.box {
		position: relative;
		overflow: hidden;
	}
	.hidden {
		display: none;
	}
	.panels {
		display: flex;
		flex-direction: column;
		margin-top: 0.6rem;
	}
	.machines {
		margin: 0;
		padding-left: 1.1rem;
	}
	.machines span {
		opacity: 0.7;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
</style>
