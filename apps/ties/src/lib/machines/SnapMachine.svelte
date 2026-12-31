<script>
	// The base Snap! cartridge: Snap!, framed from this site's /snap/ (packages/cabinet/snap/SNAP.yml),
	// its web blocks pointed at the room's network: titan:// URLs (lib/snap/titan-xhr.js). Other
	// things plug into it: an entry's `runs.with` names the plug-ins (PLUGINS below), each mounted
	// beside Snap! in this page and put on the network under its own name, so Snap! talks to every
	// one of them the same way, by titan://NAME/: Micropolis (titan://micropolis/) and VitaMoo
	// (titan://vitamoo/). Each also talks by Snap!'s own messages, both ways: what happens in the
	// machine is a broadcast Snap! hears, and a broadcast named for one of the machine's commands
	// runs it, with the broadcast's data as its arguments (guides/snap-micropolis.md,
	// guides/snap-vitamoo.md; every name in packages/cabinet/vocabulary/).
	// From here the room's other machines open in tabs of their own (one emulator to a page).
	// Snap!'s own files are unchanged; the hooks go into its window from outside when it loads.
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
	import { VITAMOO_SITE, mountVitamoo, serveVitamoo } from '$lib/vitamoo/host.js';

	/** @type {{ entry?: { runs?: { machine?: string, with?: string[] } } }} */
	let { entry } = $props();

	/** The plugged-in machine while it is mounted: its snapshot's take and put. @type {{ take(): Promise<{ files: [string, Uint8Array][] }>, put(files: [string, Uint8Array][]): Promise<void> } | null} */
	let mounted = null;

	/*
	 * A snapshot of the cartridge: the Snap! project as Snap! saves it, and with Micropolis plugged
	 * in, the city too, its own snapshot under programs/micropolis/, so one snapshot brings back
	 * the script and the city it was playing with.
	 */
	const SNAP_HEADER = 'format: snapshot\nversion: 1\nid: snap\nrequires:\n  program: snap\n';
	const PROJECT = 'programs/snap/project.xml';
	/** Where the machine's own snapshot goes in the cartridge's. */
	const machineDir = () => `programs/${plugged[0]}/`;
	const utf8 = new TextEncoder();
	async function take() {
		const ide = snapIde();
		if (!ide?.getProjectXML) throw new Error('Snap! is still loading.');
		/** @type {[string, Uint8Array][]} */
		const files = [
			['SNAPSHOT.yml', utf8.encode(SNAP_HEADER)],
			[PROJECT, utf8.encode(ide.getProjectXML())]
		];
		if (mounted) for (const [name, bytes] of (await mounted.take()).files) files.push([name === 'SNAPSHOT.yml' ? `${machineDir()}SNAPSHOT.yml` : name, bytes]);
		return { cycles: 0, files };
	}
	/** @param {Map<string, Uint8Array>} files */
	async function put(files) {
		const ide = snapIde();
		if (!ide?.loadProjectXML) throw new Error('Snap! is still loading.');
		const project = files.get(PROJECT);
		if (!project) throw new Error('This snapshot is not of Snap!.');
		ide.loadProjectXML(new TextDecoder().decode(project));
		const head = files.get(`${machineDir()}SNAPSHOT.yml`);
		if (head && mounted) {
			/** @type {[string, Uint8Array][]} */
			const own = [['SNAPSHOT.yml', head]];
			for (const [name, bytes] of files) if (name.startsWith(machineDir()) && !name.endsWith('/SNAPSHOT.yml')) own.push([name, bytes]);
			await mounted.put(own);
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
	 * A Snap! broadcast's data as a command's arguments: a list is its items in order (nested lists
	 * too), nothing is none, anything else is one argument.
	 * @param {any} data @returns {unknown[]}
	 */
	function argsOf(data) {
		const plain = (/** @type {any} */ v) => (typeof v?.itemsArray === 'function' ? v.itemsArray().map(plain) : typeof v === 'string' && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v);
		if (data === '' || data === undefined || data === null) return [];
		return typeof data?.itemsArray === 'function' ? data.itemsArray().map(plain) : [plain(data)];
	}

	/**
	 * Snap! broadcasts to a machine: a broadcast named for one of its commands runs it. Listeners
	 * go on Snap!'s stage, and a project loaded later has a new stage, so this is called every
	 * second and puts them on again when the stage has changed.
	 * @param {string} name the machine @param {string[]} ids its commands
	 * @param {(id: string, args: unknown[]) => Promise<string>} run runs one, answering in words
	 */
	function hearCommands(name, ids, run) {
		const ide = snapIde();
		const stage = ide?.stage;
		if (!stage?.messageCallbacks || stage.messageCallbacks[`__${name}`]) return;
		stage.messageCallbacks[`__${name}`] = [];
		for (const cmd of ids)
			ide.addMessageListener(cmd, (/** @type {any} */ data) => {
				run(cmd, argsOf(data))
					.then((said) => setSnapVariables({ [`${name} answer`]: said }))
					.catch((/** @type {Error} */ e) => setSnapVariables({ [`${name} answer`]: e.message }));
			});
	}

	/** Tell Snap!: a broadcast of `message`, with `data` for a when I receive hat's data. @param {string} message @param {unknown} [data] */
	function tellSnap(message, data) {
		const ide = snapIde();
		if (ide?.broadcast) ide.broadcast(message, null, data);
	}

	/**
	 * What can be plugged into Snap!: each mounts itself in a box beside it, serves its titan://
	 * host, tells Snap! what happens (broadcasts) and what it is (global variables), runs its
	 * commands when Snap! broadcasts their names, and gives back the function that takes it out.
	 * @type {Record<string, { title: string, site: string, mount: (box: HTMLElement) => Promise<() => void> }>}
	 */
	const PLUGINS = {
		micropolis: {
			title: 'Micropolis',
			site: MICROPOLIS_SITE,
			mount: async (box) => {
				const g = await mountMicropolis(box);
				mounted = { take: async () => g.port.take(), put: async (files) => void g.port.put(files) };
				const call = portCall(g.port);
				const stop = serveMicropolis(call);
				// Each city message is a broadcast: its own words ("Fire reported!"), and
				// "micropolis" with them as its data; the latest is in the variable city message.
				const unhear = g.port.onMessage((/** @type {{ text: string }} */ m) => {
					setSnapVariables({ 'city message': m.text });
					tellSnap(m.text);
					tellSnap('micropolis', m.text);
				});
				// Every command the city carries out, whoever asked: "micropolis command", its id as data.
				const unwatch = g.port.commands.subscribe?.((/** @type {any} */ e) => {
					if (e.result?.handled === false) return;
					setSnapVariables({ 'city command': e.command.id });
					tellSnap('micropolis command', e.command.id);
				}) ?? (() => {});
				// Snap! to the city: a broadcast named for a command runs it, the data's items as
				// its arguments in the order the command lists them (tool.apply: tool, x, y).
				const cmds = g.port.commands.list();
				const names = Object.fromEntries(cmds.map((/** @type {any} */ c) => [c.id, (c.args ?? []).map((/** @type {any} */ a) => a.name)]));
				/** @param {string} id @param {unknown[]} a */
				const run = async (id, a) => {
					const args = Object.fromEntries(names[id].map((/** @type {string} */ n, /** @type {number} */ i) => [n, a[i]]).filter((/** @type {[string, unknown]} */ [, v]) => v !== undefined));
					const out = await call('dispatch', id, { args, source: 'snap' });
					return out?.message ?? (out?.handled === false ? 'not done' : 'done');
				};
				// The city's numbers as global variables, once a second; the listeners checked too.
				const tick = setInterval(async () => {
					hearCommands('micropolis', Object.keys(names), run);
					const st = await call('stats').catch(() => null);
					if (st) setSnapVariables({ 'city population': st.population, 'city funds': st.funds, 'city year': st.year, 'city month': st.month, 'city name': st.name, 'city score': st.score });
				}, 1000);
				return () => {
					mounted = null;
					clearInterval(tick);
					unhear();
					unwatch();
					stop();
					g.unmount();
				};
			}
		},
		vitamoo: {
			title: 'VitaMoo',
			site: VITAMOO_SITE,
			mount: async (box) => {
				const v = await mountVitamoo(box);
				mounted = { take: async () => v.call('take'), put: async (files) => void (await v.call('put', files)) };
				const stop = serveVitamoo(v.call);
				// Every command the show carries out, whoever asked (a pie, a key, a script): a
				// broadcast of its id, and "vitamoo" with the id as its data.
				const unwatch = v.port.onCommand((/** @type {{ command: string, args: { a?: unknown[] }, source: string }} */ e) => {
					setSnapVariables({ 'vitamoo command': e.command, 'vitamoo arguments': JSON.stringify(e.args?.a ?? []) });
					if (e.source !== 'snap') tellSnap(e.command, JSON.stringify(e.args?.a ?? []));
					tellSnap('vitamoo', e.command);
				});
				// Snap! to the show: a broadcast named for a command runs it, the data's items as its
				// arguments in order (vitamoo.setCrowdSize: n; vitamoo.setFormation: id).
				const ids = /** @type {{ id: string }[]} */ (await v.call('commands')).map((c) => c.id);
				/** @param {string} id @param {unknown[]} a */
				const run = async (id, a) => {
					const out = await v.call('dispatch', id, { args: { a }, source: 'snap' });
					return out?.message ?? (out?.handled === false ? 'not done' : 'done');
				};
				// The show as global variables, once a second; the listeners checked too.
				const tick = setInterval(async () => {
					hearCommands('vitamoo', ids, run);
					const st = await v.call('state').catch(() => null);
					if (!st) return;
					const energy = await v.call('get', 'music.energy').catch(() => undefined);
					setSnapVariables({
						'vitamoo people': st.count,
						'vitamoo formation': st.formation?.id ?? '',
						'vitamoo choreography': st.choreography ?? '',
						'vitamoo bpm': st.beat?.bpm ?? 0,
						'vitamoo trails': !!st.trails?.on,
						'vitamoo energy': energy ?? 0
					});
				}, 1000);
				return () => {
					mounted = null;
					clearInterval(tick);
					unwatch();
					stop();
					v.unmount();
				};
			}
		}
	};
	/** What this cartridge plugs in: fixed for the page, as going to another machine starts a new one. */
	const plugged = untrack(() => entry?.runs?.with ?? []).filter((name) => name in PLUGINS);
	const withCity = plugged.includes('micropolis');
	/** This cartridge's guide: Snap! alone, or Snap! with the machine plugged in. */
	const GUIDE = plugged.length ? `packages/cabinet/guides/snap-${plugged[0]}.md` : 'packages/cabinet/guides/snap.md';
	/** The machine beside Snap!, if one is plugged in. */
	const machine = plugged.length ? PLUGINS[plugged[0]] : null;

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/** @type {HTMLDivElement | null} */
	let box = $state(null);
	let snapReady = $state(false);
	let cityReady = $state(false);
	/** The share of the width Snap! has beside the machine, kept in this browser. */
	let split = $state(Number(globalThis.localStorage?.getItem('snap-split')) || 0.5);
	let dragging = $state(false);
	/** Drag the bar between Snap! and the machine. @param {PointerEvent} e */
	function dragSplit(e) {
		const work = /** @type {HTMLElement} */ (e.currentTarget).parentElement;
		if (!work) return;
		e.preventDefault();
		dragging = true;
		const r = work.getBoundingClientRect();
		const move = (/** @type {PointerEvent} */ m) => (split = Math.min(0.9, Math.max(0.1, (m.clientX - r.left) / r.width)));
		const up = () => {
			dragging = false;
			localStorage.setItem('snap-split', String(split));
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
	}
	let trouble = $state('');
	/** Snap! beside the city, or one of them the whole width. @type {'both' | 'snap' | 'city'} */
	let wide = $state('both');
	/** Who is signed in to hyperties.org, and so to its Snap! Cloud (SnapCloud.svelte): their name, or ''. */
	let cloud = $state('');
	/**
	 * Snap!'s page, given to its frame as the frame's own document (srcdoc), with a base so its
	 * files are found under /snap/. A frame loaded by URL would be a separate agent to this page,
	 * which machine pages isolate (the server's Document-Isolation-Policy), and the page could not
	 * reach into it; a srcdoc frame is this page's own, as Sketchpad's is. Its cloud setting
	 * (snap-cloud-domain, read by its cloud.js) points at hyperties.org's own Snap! Cloud. Its page
	 * registers a service worker (sw.js) to work offline; here that is left out, so nothing caches
	 * an old Snap! over /snap/ after an update.
	 */
	let program = $state('');
	$effect(() => {
		// Snap!'s cloud is hyperties.org's own (lib/server/snapcloud.js), on this site.
		const head = `<head><base href="/snap/"><meta name="snap-cloud-domain" location="${location.origin}/api/snapcloud">`;
		fetch('/snap/snap.html')
			.then((r) => r.text())
			.then((t) => (program = t.replace('<head>', head).replace("navigator.serviceWorker.register('sw.js');", '/* no service worker in the Machine Room */')))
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
		if (!machine || !box) return;
		/** @type {(() => void) | null} */
		let takeOut = null;
		let gone = false;
		machine
			.mount(box)
			.then((out) => {
				if (gone) return out();
				takeOut = out;
				cityReady = true;
			})
			.catch((/** @type {Error} */ e) => (trouble = `${machine.title} did not load: ${e.message}`));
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
		{ file: 'road-turtle.xml', title: 'Road turtle', hint: 'The turtle wanders and Micropolis builds road wherever it goes: the url block running titan://micropolis/0/do/tool.apply', needs: 'micropolis' },
		{ file: 'arsonist.xml', title: 'Arsonist', hint: 'Sets a fire every so many seconds, as its slider sets (5 to 300, a minute to start): a broadcast of disaster.fire, and a when I receive hat on Fire reported!', needs: 'micropolis' },
		{ file: 'city-broadcaster.xml', title: 'Build by broadcast', hint: 'A row of road and a power plant, built by broadcasts: tool.apply with the list tool, x, y as its data', needs: 'micropolis' },
		{ file: 'vitamoo-watcher.xml', title: 'Show watcher', hint: 'Says the crowd, the formation and the choreography every second, from the variables vitamoo people, vitamoo formation, vitamoo choreography', needs: 'vitamoo' },
		{ file: 'vitamoo-caller.xml', title: 'Formation caller', hint: 'Calls the formations one after another: a broadcast of vitamoo.setFormation with the formation as its data', needs: 'vitamoo' },
		{ file: 'vitamoo-pulse.xml', title: 'Crowd pulse', hint: 'The crowd grows and shrinks at random: a broadcast of vitamoo.setCrowdSize with a number as its data', needs: 'vitamoo' },
		{ file: 'vitamoo-echo.xml', title: 'What you do', hint: 'Says each command VitaMoo carries out, whoever asked: a when I receive hat on the vitamoo broadcast', needs: 'vitamoo' }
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
			{ id: `${id}-snaps`, title: 'Snapshots', hint: machine ? `Save the Snap! project and ${machine.title} together, and come back to both` : 'Save the Snap! project in this browser, and come back to it', group: 'machine' },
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
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS, kept: 'your Snap! projects, if you saved them' }));
	/** The work's height, Snap! and what is beside it, dragged with the bar under it, kept in this browser; null for its own. */
	let appHeight = $state(/** @type {number | null} */ (Number(globalThis.localStorage?.getItem('app-height-snap')) || null));
	/** @type {HTMLElement | undefined} */
	let heightEl = $state();
	const keepHeight = () => (appHeight ? localStorage.setItem('app-height-snap', String(appHeight)) : localStorage.removeItem('app-height-snap'));
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet guideNode()}
	<Outline id="{id}-guide" name="Snap! Guide" opened move={outline.move} href={guidePage(GUIDE)} title={machine ? `Guide: Snap! with ${machine.title}` : 'Guide: Snap! in the Machine Room'} hint={machine ? `How Snap! and ${machine.title} talk: broadcasts both ways, variables, titan:// URLs, and the demos` : "What Snap! is, and how its blocks reach the room's machines"}>
		<GuideDoc at={GUIDE} />
	</Outline>
{/snippet}
{#snippet demosNode()}
	<Outline id="{id}-demos" opened move={outline.move} title="Demos" hint="Snap! projects that use the room, ready to open, no login">
		<ul class="machines">
			{#each DEMOS.filter((d) => !plugged.length || plugged.includes(d.needs)) as d (d.file)}
				<li>
					<b>{d.title}</b> <span>{d.hint}</span>
					<button type="button" onclick={() => openDemo(d.file, false)}>Open</button>
					<button type="button" onclick={() => openDemo(d.file, true)}>Open and run</button>
					{#if !plugged.includes(d.needs)}<span class="small">(needs {PLUGINS[d.needs].title} beside it: <a href="/machine/applications/snap-{d.needs}/">Snap! and {PLUGINS[d.needs].title}</a>)</span>{/if}
				</li>
			{/each}
		</ul>
		{#if demoSaid}<p class="note">{demoSaid}</p>{/if}
	</Outline>
{/snippet}
{#snippet snapsNode()}
	<Outline id="{id}-snaps" icon="📸" move={outline.move} detach title="Snapshots" hint={machine ? `Save the Snap! project and ${machine.title} together, and come back to both` : 'Save the Snap! project in this browser, and come back to it'}>
		<SnapshotsPanel cartridge="snap" label="Snap!" suggest={machine ? `Snap! and ${machine.title}` : 'Snap!'} entry={machine ? `snap-${plugged[0]}` : 'snap'} live={snapReady} {take} {put} />
		<p class="note">{withCity ? 'A snapshot holds the Snap! project, as Snap! saves it, and the city beside it: its file, its screen and its view.' : machine ? `A snapshot holds the Snap! project, as Snap! saves it, and ${machine.title}'s own snapshot beside it.` : 'A snapshot holds the Snap! project, as Snap! saves it.'}</p>
	</Outline>
{/snippet}
{#snippet cloudNode()}
	<Outline id="{id}-cloud" move={outline.move} title="Your Snap! Cloud projects" hint="Snap!'s cloud here is hyperties.org's own: sign in to save your projects" summary={cloud ? `signed in as ${cloud}` : 'not signed in'}>
		<SnapCloud bind:who={cloud} />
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
	{#if withCity}· beside SimCity's simulator, <a href={MICROPOLIS_SITE} target="_blank" rel="noopener">Micropolis</a>{:else if machine}· beside The Sims' characters in <a href={machine.site} target="_blank" rel="noopener">{machine.title}</a>{/if}
	{#if snapReady}<span class="ok">· titan:// on{#if cityReady}: try the url block with titan://{plugged[0]}/{/if}</span>{/if}
	{#if trouble}<span class="trouble">{trouble}</span>{/if}
</p>
{#if machine}
	<div class="views" role="group" aria-label="What takes the width">
		<button type="button" aria-pressed={wide === 'both'} onclick={() => (wide = 'both')}>Both</button>
		<button type="button" aria-pressed={wide === 'snap'} onclick={() => (wide = 'snap')}>Snap!</button>
		<button type="button" aria-pressed={wide === 'city'} onclick={() => (wide = 'city')}>{machine.title}</button>
	</div>
{/if}
<div class={['work', { both: !!machine && wide === 'both', dragging }]} bind:this={heightEl} style={(machine && wide === 'both' ? `grid-template-columns: minmax(0, ${split}fr) 8px minmax(0, ${1 - split}fr);` : '') + (appHeight ? `height: ${appHeight}px;` : '')}>
	{#key program}
		{#if program}
			<iframe class:hidden={!!machine && wide === 'city'} bind:this={frame} srcdoc={program} title="Snap!" allow="autoplay; fullscreen; microphone; camera" onload={snapLoaded}></iframe>
		{:else}
			<p class="wait">Loading Snap!…</p>
		{/if}
	{/key}
	{#if machine && wide === 'both'}<div class="split" role="separator" aria-orientation="vertical" aria-label="Drag to share the width between Snap! and {machine.title}" title="Drag to share the width between Snap! and {machine.title}" onpointerdown={dragSplit}></div>{/if}
	{#if machine}<div class="box" class:hidden={wide === 'snap'} bind:this={box}></div>{/if}
</div>
<HeightBar title="Snap!{machine ? ` and ${machine.title}` : ''}" of={() => heightEl} bind:height={appHeight} least={240} onset={keepHeight} />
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
	.split {
		cursor: col-resize;
		background: #556;
		border-left: 2px solid #889;
		border-right: 2px solid #334;
		touch-action: none;
	}
	.split:hover,
	.dragging .split {
		background: #8ab;
	}
	/* While dragging, the frames would take the pointer's moves: they let them through. */
	.dragging iframe,
	.dragging .box {
		pointer-events: none;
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
	.machines li {
		margin: 0.2rem 0;
		line-height: 1.6;
	}
	.machines button {
		padding: 0.1rem 0.5rem;
	}
	.machines span {
		opacity: 0.7;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
</style>
