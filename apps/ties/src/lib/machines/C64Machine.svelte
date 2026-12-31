<script>
	// The Commodore 64 in the Machine Room (apps/ties/C64.md): VirtualC64, Dirk W. Hoffmann's
	// cycle-exact C64 emulator, as vc64web, its WebAssembly port by mithrendal (GPL v3), its built
	// site served unchanged from static/vc64web/ with Commodore's own ROMs beside it.
	//
	// It runs in a frame of this site, so its globals and key handlers stay in the frame. The frame's
	// address says what to do, in vc64web's own way (a JSON object after #): the disk to put in
	// drive 8, the ROMs, and no menus or dialogs. vc64web puts the disk in; this page then types
	// LOAD"*",8,1 as a person would, through vc64web's own wasm_auto_type, and the program starts.
	import { setContext, untrack } from 'svelte';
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

	/**
	 * A disk this C64 loads: /packs/c64/disks/<id>.d64 (packages/cabinet/scripts/c64-disks.sh).
	 * `ready` says, from the C64's memory, when the program is up: until then the C64 runs at full
	 * speed, so a load that took a minute at the 1541's pace takes seconds.
	 * @typedef {{ id: string, title: string, year: number, about: string, load?: string, ready?: (peek: (addr: number) => number) => boolean }} Disk
	 */
	/** @type {Disk[]} */
	const DISKS = [
		{
			id: 'simcity-c64',
			title: 'SimCity for the Commodore 64',
			year: 1989,
			about: "Will Wright's SimCity as Maxis shipped it for the C64, disk SIMCITY1.1, with its eight scenarios. The cursor keys choose a tool; a joystick in port 2 moves the map.",
			// The border ($D020) is red while SimCity loads and builds its map, black on its edit screen.
			ready: (peek) => (peek(0xd020) & 15) === 0
		}
	];

	/** @type {{ entry?: { id?: string, runs?: { machine?: string, disk?: string } } }} */
	let { entry } = $props();
	let current = $state(untrack(() => entry?.runs?.disk ?? DISKS[0].id));
	const disk = $derived(DISKS.find((d) => d.id === current) ?? DISKS[0]);

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/** What the page is doing, shown above the screen until the program runs. */
	let status = $state('');

	/**
	 * The arrow keys: the joystick in port 2 (with Space its fire button), which moves SimCity's map
	 * box and its cursor, or the C64's own cursor keys, which choose a tool. Tab switches between
	 * them, as does the toolbar's button, at once: vc64web reads its `port2` on every key, so no
	 * reload. Kept in this browser.
	 */
	const JOYSTICK = 'c64-joystick';
	let joystick = $state(globalThis.localStorage?.getItem(JOYSTICK) !== 'off');
	const arrowsSay = () => (joystick ? 'Arrows and Space: the joystick in port 2. Tab: the arrows choose a tool.' : 'Arrows: the C64 cursor keys, choosing a tool. Tab: the arrows are the joystick.');
	/** @param {boolean} on */
	function setJoystick(on) {
		joystick = on;
		globalThis.localStorage?.setItem(JOYSTICK, on ? 'on' : 'off');
		const win = /** @type {any} */ (frame?.contentWindow);
		if (win) win.port2 = on ? 'keys' : 'none';
		status = arrowsSay();
	}
	/** In the frame: Tab switches what the arrows do, and stays in the C64 instead of moving the focus. */
	function wireFrame() {
		const win = /** @type {any} */ (frame?.contentWindow);
		if (!win) return;
		win.port2 = joystick ? 'keys' : 'none';
		win.addEventListener(
			'keydown',
			(/** @type {KeyboardEvent} */ e) => {
				if (e.key !== 'Tab' || e.repeat) return;
				e.preventDefault();
				e.stopImmediatePropagation();
				setJoystick(!joystick);
			},
			true
		);
		win.focus();
	}

	/** A new address each time a disk loads, so each loads into a fresh C64. */
	let program = $state('');
	let generation = 0;
	function boot() {
		const settings = { url: `/packs/c64/disks/${disk.id}.d64`, roms_zip_url: '/vc64web/roms/commodore.zip', navbar: false, dialog_on_disk: false, dialog_on_missing_roms: false };
		program = `/vc64web/index.html?boot=${++generation}#${encodeURIComponent(JSON.stringify(settings))}`;
		status = `Turning on the C64 and putting ${disk.title} in drive 8.`;
	}
	$effect(() => {
		void current;
		untrack(boot);
	});

	// Once vc64web has its ROMs and the disk, type the LOAD a person would, then leave the C64 be.
	$effect(() => {
		if (!frame || !program) return;
		const win = /** @type {any} */ (frame.contentWindow);
		const load = disk.load ?? 'load"*",8,1\n';
		let ready = 0;
		let done = false;
		const timer = setInterval(() => {
			if (done || !win?.wasm_auto_type || win.required_roms_loaded !== true) return;
			// A few seconds after the ROMs, the drive has the disk and BASIC says READY.
			if (++ready < 4) return;
			done = true;
			status = `Typing ${load.trim().toUpperCase()}, as you would on a C64, and running it at full speed until ${disk.title.replace(/ for the .*/, '')} is ready.`;
			// VirtualC64's warp modes: 0 while the drive works, 1 never, 2 always.
			win.wasm_configure?.('OPT_C64_WARP_MODE', disk.ready ? 2 : 0);
			win.wasm_auto_type(load);
			const started = Date.now();
			const watch = setInterval(() => {
				const up = disk.ready?.((a) => win.wasm_peek(a)) ?? true;
				if (!up && Date.now() - started < 120000) return;
				clearInterval(watch);
				win.wasm_configure?.('OPT_C64_WARP_MODE', 0);
				status = up ? `Ready, in ${Math.round((Date.now() - started) / 1000)} seconds. ${arrowsSay()}` : arrowsSay();
			}, 250);
			stops.push(() => clearInterval(watch));
		}, 1000);
		/** @type {(() => void)[]} */
		const stops = [];
		return () => (clearInterval(timer), stops.forEach((f) => f()));
	});

	/** @param {string} id */
	function open(id) {
		current = id;
	}
	/** Keys typed after a click on the screen go to the C64. */
	const focusScreen = () => frame?.contentWindow?.focus();

	const id = 'c64';
	const bar = toolbar(id);
	const shelf = new Shelf(`shelf:${id}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder(`${id}-outline-order`, [`${id}-disks`, `${id}-simcity`, `${id}-vc64`, `${id}-viewer`, `${id}-guide-room`, `${id}-pies`, `${id}-prefs`, `${id}-about`]);
	const plan = stackFor(`${id}-workstation`, undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: `${id}-disks`, name: 'Disks', title: 'Disks this C64 loads', hint: 'Every disk here, one click each, in this page', group: 'program', essential: true },
			{ id: `${id}-simcity`, name: 'SimCity on the C64', title: 'SimCity on the Commodore 64', hint: 'How to play it, what the C64 version is, and who made it', group: 'program', essential: true },
			{ id: `${id}-vc64`, name: 'VirtualC64 and vc64web', title: 'Dirk W. Hoffmann, mithrendal and VirtualC64', hint: 'Who made the emulator this C64 runs on', group: 'program' },
			{ id: `${id}-guide-room`, title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: `${id}-pies`, title: 'Pie menus', hint: 'How pie menus work, menus to try', group: 'guides' },
			{ id: `${id}-viewer`, title: 'The viewer', hint: 'Pages opened from links, beside the work', group: 'page', held: !!webPanel.view },
			{ id: `${id}-prefs`, title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
			{ id: `${id}-about`, title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
		];
		shelf.plan = plan?.on ? /** @type {import('$lib/shelf.svelte.js').ShelfPlan} */ (plan.params) : {};
	});
	$effect(() => {
		const off = [bar.offer('places', 'Places, as pie menus', placesButton, 'control', [`${id}-prefs`]), bar.offer('joystick', 'The joystick', joystickButton, 'control', [`${id}-disks`])];
		return () => off.forEach((f) => f());
	});
	const NODES = { [`${id}-disks`]: disksNode, [`${id}-simcity`]: simcityNode, [`${id}-vc64`]: vc64Node, [`${id}-viewer`]: viewerNode, [`${id}-guide-room`]: roomGuideNode, [`${id}-pies`]: piesNode, [`${id}-prefs`]: prefsNode, [`${id}-about`]: aboutNode };
	pageArrangement(id, bar, shelf, outline);
	const PREF_KEYS = [new RegExp(`^shelf:${id}$`), new RegExp(`^toolbar-${id}$`), new RegExp(`^${id}-`), new RegExp(`^outline:${id}-`)];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS }));
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet joystickButton(/** @type {boolean} */ compact)}
	<button type="button" aria-pressed={joystick} title={joystick ? 'The arrow keys and Space are the joystick in port 2. Click, or press Tab on the screen, to have the arrows choose a tool' : "The arrow keys are the C64's cursor keys, choosing a tool. Click, or press Tab on the screen, to have them be the joystick"} onclick={(e) => (setJoystick(!joystick), e.currentTarget.blur(), focusScreen())}>🕹{compact ? '' : joystick ? ' Joystick' : ' Keys'}</button>
{/snippet}
{#snippet disksNode()}
	<Outline id="{id}-disks" opened move={outline.move} title="Disks this C64 loads" hint="Every disk here, one click each, in this page">
		<ul class="disks">
			{#each DISKS as d (d.id)}
				<li class:on={d.id === current}>
					<button type="button" onclick={() => (d.id === current ? boot() : open(d.id))}>{d.title}</button>
					<span class="year">{d.year}</span>
					<span class="about">{d.about}</span>
				</li>
			{/each}
		</ul>
		<p class="note">Each goes in drive 8 of a fresh C64, a 1541 with Commodore's own drive ROM, and loads as it did, track by track, but at full speed until the program is ready. Click the screen first, and the keys go to the C64.</p>
		<label class="check"><input type="checkbox" checked={joystick} onchange={(e) => (setJoystick(e.currentTarget.checked), focusScreen())} /> The arrow keys and Space are the joystick in port 2 (Tab on the screen switches)</label>
	</Outline>
{/snippet}
{#snippet simcityNode()}
	<Outline id="{id}-simcity" opened move={outline.move} title="SimCity on the Commodore 64" hint="What the C64 version is, how to play it, and who made it">
		<p class="note">
			Will Wright began SimCity on the Commodore 64, as Micropolis, out of the terrain editor he wrote for his first game, Raid on Bungeling Bay (1984). Maxis shipped the Macintosh and Amiga versions first, in 1989, and the C64 version later that year. It is a smaller SimCity: no police or fire stations, no stadiums, no meltdowns and no evaluation screen.
		</p>
		<p class="note">
			This disk is SIMCITY1.1, as the Internet Archive's C64 software library keeps it, with the scenarios Bern, Boston, Detroit, Dullsville, Hamburg, Rio de Janeiro, San Francisco and Tokyo. Its city files are the same cities the other versions load, in the C64's own format: one more stop for the Time Capsule (packages/cabinet/ROADMAP.md, §19).
		</p>
		<p class="note"><strong>How to play.</strong> Click the screen first, so the keys go to the C64. Tab switches what the arrow keys do; the line above the screen says which it is now.</p>
		<ul class="note howto">
			<li><strong>The edit screen</strong> shows the whole map with a white box. With the arrows as the joystick, move the box to where you want to build, and tap Space, the fire button, to zoom into the map screen there. Tap it, don't hold it: held, it acts again on the map screen and takes you back out.</li>
			<li><strong>The icons</strong> along the bottom of the edit screen: press Tab so the arrows are the C64's cursor keys, and right and left choose one; its name shows above the bar. Return on the edit screen zooms in too, and stays.</li>
			<li><strong>The map screen</strong> shows a part of the city up close, your funds and the building tools. With the arrows as the joystick, they scroll the map.</li>
		</ul>
		<p class="note">
			<a href="https://archive.org/details/d64_Sim_City_1989_Maxis">The disk at the Internet Archive</a> ·
			<a href="https://www.c64-wiki.com/wiki/Sim_City">C64-Wiki: Sim City</a> ·
			<a href="https://en.wikipedia.org/wiki/SimCity_(1989_video_game)">SimCity on Wikipedia</a> ·
			<a href="https://github.com/SimHacker/WillWrightShowForFood/tree/main/characters/will-wright">Will Wright</a>
		</p>
	</Outline>
{/snippet}
{#snippet vc64Node()}
	<Outline id="{id}-vc64" move={outline.move} title="Dirk W. Hoffmann, mithrendal and VirtualC64" hint="Who made the emulator this C64 runs on">
		<p class="note">
			VirtualC64 is Dirk W. Hoffmann's Commodore 64 emulator, begun in 2006 as a program for the Mac: cycle-exact, with the VIC-II, the SID, both CIAs and a 1541 drive emulated down to the drive's own 6502. vc64web is mithrendal's port of it to WebAssembly, which runs it in a browser, a phone or a tablet. This page runs vc64web as mithrendal publishes it, under the GNU General Public License, version 3, with Commodore's KERNAL, BASIC, character and 1541 ROMs as the VICE team ships them.
		</p>
		<p class="note">
			<a href="https://dirkwhoffmann.github.io/virtualc64/">VirtualC64</a> ·
			<a href="https://github.com/dirkwhoffmann/virtualc64">VirtualC64 on GitHub</a> ·
			<a href="https://vc64web.github.io/">vc64web</a> ·
			<a href="https://github.com/vc64web/virtualc64web">vc64web on GitHub</a> ·
			<a href="https://www.gnu.org/licenses/gpl-3.0.html">GPL v3</a> ·
			<a href="https://vice-emu.sourceforge.io/">VICE</a>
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
		<PagePrefs {bar} keys={PREF_KEYS} pies="{id}-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine={id} move={outline.move} />
{/snippet}

<p class="by">
	<a href="https://dirkwhoffmann.github.io/virtualc64/">VirtualC64</a> by Dirk W. Hoffmann, <a href="https://vc64web.github.io/">vc64web</a> by mithrendal · Commodore 64, 1541 · {disk.title} ({disk.year})
</p>
<!-- Always there, one line high, so the screen doesn't move when the status comes and goes. -->
<p class="status" aria-live="polite">{status}</p>
<div class="screen">
	{#key program}
		{#if program}<iframe bind:this={frame} src={program} title="vc64web: Commodore 64" allow="autoplay; fullscreen; gamepad" onload={wireFrame}></iframe>{/if}
	{/key}
</div>
<MachineToolbar {bar} label="The Commodore 64's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="The Commodore 64's outline">
	{#if shelf.has(`${id}-about`) && !shelf.out(`${id}-about`)}{@render aboutNode(true)}{/if}
	{#each outline.order.filter((k) => shelf.out(k)) as key (key)}
		{@render NODES[key]?.()}
	{/each}
	<ShelfNote {shelf} />
</section>

<style>
	.by,
	.status {
		margin: 0.2rem 0 0.4rem;
		font-size: 0.85rem;
	}
	.status {
		min-height: 1.3em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.screen {
		aspect-ratio: 4 / 3;
		max-height: 85dvh;
		max-width: 100%;
		margin: 0 auto;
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
	.disks {
		margin: 0;
		padding-left: 0;
		list-style: none;
	}
	.disks li {
		margin: 0.15rem 0;
	}
	.disks li.on button {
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
	.check {
		display: block;
		margin: 0.3rem 0 0;
	}
	.howto {
		margin: 0.3rem 0 0;
		padding-left: 1.2rem;
	}
	.howto li {
		margin: 0.2rem 0;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
</style>
