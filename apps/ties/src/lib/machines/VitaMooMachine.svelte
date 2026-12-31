<script>
	// The machine for the catalog's VitaMoo: micropolisweb.com/vitamoo/ mounted in this page, not
	// framed (vitamoo/host.js mountVitamoo, MicropolisCore apps/vitamoospace/src/embed.ts), so the
	// file picker, full screen and the camera work. Its port answers take, put, dispatch, commands,
	// state and values directly. As with the Micropolis cabinet, the Machine Room's shelf of
	// snapshots is bound to the show's own, and the show answers titan://vitamoo/.
	//
	// The Screens node opens the stage view in a window of its own, to put full screen on another
	// display: this page with ?view=stage, which shows the stage alone. It is on this site, as the
	// show here is, so the two stay in step: a command carried out in either is carried out in the
	// other.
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
	import WebPanel from '$lib/WebPanel.svelte';
	import { stackFor } from '$lib/input-stack.js';
	import { pageArrangement } from '$lib/page-state.svelte.js';
	import { Shelf } from '$lib/shelf.svelte.js';
	import { toolbar } from '$lib/toolbar.svelte.js';
	import { webPanel } from '$lib/web-panel.svelte.js';
	import { VITAMOO_SITE, mountVitamoo, serveVitamoo, stageViewUrl } from '$lib/vitamoo/host.js';

	const SITE = VITAMOO_SITE;
	/** The stage alone, full window: the stage view opened from Screens. */
	const stageOnly = typeof location !== 'undefined' && new URLSearchParams(location.search).get('view') === 'stage';

	/** @type {HTMLDivElement | null} */
	let box = $state(null);
	let ready = $state(false);
	let trouble = $state('');
	/** @type {((method: string, ...args: unknown[]) => Promise<any>) | null} */
	let showCall = null;

	/** Ask the show for something. @param {string} method @param {unknown[]} args */
	function call(method, ...args) {
		return showCall ? showCall(method, ...args) : Promise.reject(new Error('VitaMoo is not loaded yet.'));
	}

	onMount(() => {
		if (!box) return;
		let gone = false;
		/** @type {(() => void) | null} */
		let out = null;
		mountVitamoo(box)
			.then((m) => {
				if (gone) return m.unmount();
				out = m.unmount;
				showCall = m.call;
				ready = true;
			})
			.catch((/** @type {Error} */ e) => (trouble = `VitaMoo did not load: ${e.message}`));
		return () => {
			gone = true;
			showCall = null;
			out?.();
		};
	});

	/** VitaMoo on the room's network, `titan://vitamoo/`, answered through its port. */
	$effect(() => {
		if (!ready) return;
		return serveVitamoo(call);
	});

	const take = () => call('take');
	/** @param {Map<string, Uint8Array> | [string, Uint8Array][]} files */
	const put = (files) => call('put', files instanceof Map ? [...files] : files);

	/** Open the stage view in a window of its own, to drag to another display and make full screen. */
	function openStage() {
		window.open(stageViewUrl(), 'vitamoo-stage', 'popup,width=1280,height=760');
	}
	/** The show itself, full screen on this display. */
	function frameFullScreen() {
		void box?.requestFullscreen?.();
	}

	const bar = toolbar('vitamoo');
	const shelf = new Shelf('shelf:vitamoo');
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder('vitamoo-outline-order', ['vitamoo-screens', 'vitamoo-guide', 'vitamoo-snaps', 'vitamoo-viewer', 'vitamoo-guide-room', 'vitamoo-pies', 'vitamoo-prefs', 'vitamoo-about']);
	const plan = stackFor('micropolis-workstation', undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: 'vitamoo-screens', title: 'Screens', hint: 'Put the stage full screen on another display, linked to this one', group: 'machine' },
			{ id: 'vitamoo-guide', name: 'VitaMoo Guide', shortName: 'Guide', title: 'Guide: VitaMoo', hint: 'What VitaMoo is, a first production number, and where things are', group: 'program' },
			{ id: 'vitamoo-snaps', title: 'Snapshots', hint: 'Save the whole show as it is, and come back to it later', group: 'machine' },
			{ id: 'vitamoo-guide-room', title: 'Guide: the Machine Room', hint: 'How these pages work: the outline, Places, the pies, the toolbar', group: 'guides' },
			{ id: 'vitamoo-pies', title: 'Pie menus', hint: 'How pie menus work, menus to try, and the code, notes, papers and videos behind them', group: 'guides' },
			{ id: 'vitamoo-viewer', title: 'The viewer', hint: 'Pages opened from links, beside the show', group: 'page', held: !!webPanel.view },
			{ id: 'vitamoo-prefs', title: 'Machine Room Preferences', hint: 'Back to how this page first came', group: 'page' },
			{ id: 'vitamoo-about', title: 'About Machine Room', hint: 'What the Machine Room is, and the people and projects it stands on', group: 'page' }
		];
		shelf.plan = plan?.on ? /** @type {import('$lib/shelf.svelte.js').ShelfPlan} */ (plan.params) : {};
	});
	$effect(() => {
		const off = [bar.offer('places', 'Places, as pie menus', placesButton, 'control', ['vitamoo-prefs'])];
		return () => off.forEach((f) => f());
	});
	const NODES = { 'vitamoo-screens': screensNode, 'vitamoo-viewer': viewerNode, 'vitamoo-guide': guideNode, 'vitamoo-snaps': snapsNode, 'vitamoo-guide-room': roomGuideNode, 'vitamoo-pies': piesNode, 'vitamoo-prefs': prefsNode, 'vitamoo-about': aboutNode };
	pageArrangement('vitamoo', bar, shelf, outline);
	/** What this page keeps in this browser. VitaMoo keeps its own settings on its own site. */
	const PREF_KEYS = [/^shelf:vitamoo$/, /^toolbar-vitamoo$/, /^vitamoo-/, /^outline:vitamoo-/];
	// What "Reset this machine" on the base pie forgets (page-reset.svelte.js).
	$effect(() => keepsForReset({ keys: PREF_KEYS, kept: 'your snapshots' }));
	/** The app's height, dragged with the bar under it, kept in this browser; null for its own. */
	let appHeight = $state(/** @type {number | null} */ (Number(globalThis.localStorage?.getItem('app-height-vitamoo')) || null));
	const keepHeight = () => (appHeight ? localStorage.setItem('app-height-vitamoo', String(appHeight)) : localStorage.removeItem('app-height-vitamoo'));
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet screensNode()}
	<Outline id="vitamoo-screens" icon="🖥️" opened move={outline.move} title="Screens" hint="Put the stage full screen on another display, linked to this one">
		<p class="note">
			The stage view is the show alone: the dancers, the pie menus on them, and the panels pulled in from the corner only when you want them. Open it in a window of its own, drag the window to another display, and make it full screen. It stays in step with the show here: a command carried out in either window is carried out in the other, so you can dance on the stage with pie menus and orchestrate, record and take over from here.
		</p>
		<div class="buttons">
			<button type="button" onclick={openStage}>Open the stage on another screen</button>
			<button type="button" onclick={frameFullScreen}>This view full screen</button>
			<a href={stageViewUrl()} target="_blank" rel="noopener">The stage view's address</a>
		</div>
	</Outline>
{/snippet}
{#snippet guideNode()}
	<Outline id="vitamoo-guide" name="VitaMoo Guide" move={outline.move} href={guidePage('packages/cabinet/guides/vitamoo.md')} title="Guide: VitaMoo" hint="What VitaMoo is, a first production number, and where things are">
		<GuideDoc at="packages/cabinet/guides/vitamoo.md" />
	</Outline>
{/snippet}
{#snippet snapsNode()}
	<Outline id="vitamoo-snaps" icon="📸" move={outline.move} detach title="Snapshots" hint="Save the whole show as it is, and come back to it later">
		<SnapshotsPanel cartridge="vitamoo" label="VitaMoo" suggest="VitaMoo" entry="vitamoo" unit="frames" live={ready} {take} {put} />
		<p class="note">A snapshot holds the whole show: the crowd or the scene, the formation and how each of its parameters moves, the choreography, trails, scramble suits, the camera, the selection, and each dancer's character, dance, size, tempo and place.</p>
	</Outline>
{/snippet}
{#snippet roomGuideNode()}
	<Outline id="vitamoo-guide-room" move={outline.move} href={guidePage('packages/cabinet/guides/machine-room.md')} title="Guide: the Machine Room" hint="How these pages work: the outline, Places, the pies, the toolbar">
		<GuideDoc at="packages/cabinet/guides/machine-room.md" />
	</Outline>
{/snippet}
{#snippet viewerNode()}
	<WebPanel id="vitamoo-viewer" move={outline.move} />
{/snippet}
{#snippet piesNode()}
	<PieGuide machine="vitamoo" move={outline.move} />
{/snippet}
{#snippet prefsNode()}
	<Outline id="vitamoo-prefs" move={outline.move} title="Machine Room Preferences" hint="Back to how this page first came: the toolbar, or everything the page keeps in this browser">
		<PagePrefs {bar} keys={PREF_KEYS} kept="your snapshots" pies="vitamoo-pies" />
	</Outline>
{/snippet}
{#snippet aboutNode(away = false)}
	<AboutPanel {away} {bar} machine="vitamoo" move={outline.move} />
{/snippet}

<p class="by">
	The Sims' characters by Maxis, animated by VitaMoo, after The Sims' VitaBoy and SimShow · web edition by Don Hopkins · <a href="https://github.com/SimHacker/MicropolisCore/tree/main/apps/vitamoospace">source</a> · <a href={SITE} target="_blank" rel="noopener">on its own page</a> · <button type="button" class="link" onclick={openStage}>stage on another screen</button>
	{#if trouble}<span class="trouble">{trouble}</span>{/if}
</p>
<div class="show" class:stage-only={stageOnly} bind:this={box} style:height={appHeight ? `${appHeight}px` : null}></div>
<HeightBar title="VitaMoo" of={() => box} bind:height={appHeight} least={240} onset={keepHeight} />
<MachineToolbar {bar} label="VitaMoo's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="VitaMoo's outline">
	{#if shelf.has('vitamoo-about') && !shelf.out('vitamoo-about')}{@render aboutNode(true)}{/if}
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
	.link {
		background: none;
		border: 0;
		padding: 0;
		color: inherit;
		text-decoration: underline;
		cursor: pointer;
		font: inherit;
	}
	.show {
		height: max(30rem, 80dvh);
		background: #000;
	}
	.show {
		position: relative;
		overflow: hidden;
	}
	.show.stage-only {
		position: fixed;
		inset: 0;
		height: auto;
		z-index: 1000;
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
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
		margin-top: 0.5rem;
	}
</style>
