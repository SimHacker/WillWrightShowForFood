<script>
	// HyperCard in the Machine Room (packages/cabinet/HYPERCARD-PLAYER.md). The first player is HC-Web:
	// Patricia Benedetto's HC, written with Claude, a clean-room HyperCard in C99 (MIT), its kernel
	// compiled to WebAssembly, built from source at a pinned commit (packages/cabinet/scripts/
	// hypercard-packs.sh) and served unchanged from /packs/hypercard/hc-web/. It opens original
	// HyperCard stacks and runs their scripts as they are.
	//
	// It runs in a frame of this site, so its globals and key handlers stay there; the frame's address
	// names the stack (HC-Web's own ?stack=). The stacks and the players are listed in
	// packages/cabinet/hypercard/STACKS.yml. More players come: the Machine Room keeps several of a
	// kind, each with its own goals, and lets you switch to whichever plays a stack best.
	import { setContext, untrack } from 'svelte';
	import { load as loadYaml } from 'js-yaml';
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
	import stacksYaml from '../../../../../packages/cabinet/hypercard/STACKS.yml?raw';

	/** @typedef {{ id: string, file: string, player: string, title: string, about: string, group_name?: string, by?: string, kind?: string, after?: string, keywords?: string[] }} Stack */
	/** @typedef {{ id: string, name: string, by?: string, what: string, source?: string, site?: string, license?: string, served?: string, status?: string }} Player */
	const LIST = /** @type {{ stacks: Stack[], players: Player[] }} */ (loadYaml(stacksYaml));
	const STACKS = LIST.stacks;
	const PLAYERS = LIST.players;
	/** The library in its groups, in the order STACKS.yml gives (library.py: the showcase first). */
	const GROUPS = [...new Set(STACKS.map((s) => s.group_name ?? 'Stacks'))].map((name) => ({ name, stacks: STACKS.filter((s) => (s.group_name ?? 'Stacks') === name) }));
	let filter = $state('');
	const shown = (/** @type {Stack} */ s) => !filter || `${s.title} ${s.about} ${s.by ?? ''} ${s.kind ?? ''} ${s.after ?? ''} ${(s.keywords ?? []).join(' ')}`.toLowerCase().includes(filter.toLowerCase());

	/** @type {{ entry?: { id?: string, runs?: { machine?: string, stack?: string } } }} */
	let { entry } = $props();
	let current = $state(untrack(() => entry?.runs?.stack ?? 'home'));
	// Choosing another stack's room in the catalog while a stack is running opens that one.
	$effect(() => {
		const wanted = entry?.runs?.stack;
		if (wanted) untrack(() => (current = wanted));
	});
	const stack = $derived(STACKS.find((s) => s.id === current) ?? STACKS[0]);
	const player = $derived(PLAYERS.find((p) => p.id === stack.player) ?? PLAYERS[0]);

	/** A new address each time a stack opens, so each opens in a fresh player. */
	let generation = 0;
	const program = $derived(`${player.served}index.html?stack=${encodeURIComponent(stack.file)}&open=${++generation}`);

	/** @type {HTMLIFrameElement | null} */
	let frame = $state(null);
	/** Keys typed after a click on the card go to the stack. */
	const focusScreen = () => frame?.contentWindow?.focus();

	const id = 'hypercard';
	const bar = toolbar(id);
	const shelf = new Shelf(`shelf:${id}`);
	setContext('shelf', shelf);
	$effect(() => () => shelf.dispose());
	const outline = new OutlineOrder(`${id}-outline-order`, [`${id}-stacks`, `${id}-players`, `${id}-hypercard`, `${id}-viewer`, `${id}-guide-room`, `${id}-pies`, `${id}-prefs`, `${id}-about`]);
	const plan = stackFor(`${id}-workstation`, undefined, [], []).options.places;
	$effect(() => {
		shelf.places = [
			{ id: `${id}-stacks`, name: 'Stacks', title: 'Stacks to play', hint: 'Every stack here, one click each, in this page', group: 'program', essential: true },
			{ id: `${id}-players`, name: 'Players', title: 'The players: HC-Web, and more to come', hint: 'Who made the player this stack runs in, and the others', group: 'program', essential: true },
			{ id: `${id}-hypercard`, name: 'HyperCard', title: 'HyperCard, for people who have never heard of it', hint: 'What HyperCard was, and why it mattered', group: 'program' },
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
	const NODES = { [`${id}-stacks`]: stacksNode, [`${id}-players`]: playersNode, [`${id}-hypercard`]: hypercardNode, [`${id}-viewer`]: viewerNode, [`${id}-guide-room`]: roomGuideNode, [`${id}-pies`]: piesNode, [`${id}-prefs`]: prefsNode, [`${id}-about`]: aboutNode };
	pageArrangement(id, bar, shelf, outline);
	const PREF_KEYS = [new RegExp(`^shelf:${id}$`), new RegExp(`^toolbar-${id}$`), new RegExp(`^${id}-`), new RegExp(`^outline:${id}-`)];
	$effect(() => keepsForReset({ keys: PREF_KEYS }));
</script>

{#snippet placesButton(/** @type {boolean} */ compact)}
	<PlacesPie {compact} {shelf} />
{/snippet}
{#snippet stacksNode()}
	<Outline id="{id}-stacks" opened move={outline.move} title="Stacks to play" hint="The whole library: every stack, one click each, in this page">
		<input class="find" type="search" placeholder="Find a stack" bind:value={filter} aria-label="Find a stack" />
		{#each GROUPS as g (g.name)}
			{#if g.stacks.some(shown)}
				<h4>{g.name}</h4>
				<ul class="stacks">
					{#each g.stacks.filter(shown) as s (s.id)}
						<li class:on={s.id === current}>
							<button type="button" onclick={() => ((current = s.id), focusScreen())}>{s.title}</button>
							<span class="about">{s.about}</span>
						</li>
					{/each}
				</ul>
			{/if}
		{/each}
		<p class="note">{STACKS.length} stacks. Each opens in a fresh player; click the card first, so the keys go to the stack. The Internet Archive's HyperCard stacks come next.</p>
	</Outline>
{/snippet}
{#snippet playersNode()}
	<Outline id="{id}-players" opened move={outline.move} title="The players: HC-Web, and more to come" hint="Who made the player, and the others">
		{#each PLAYERS as p (p.id)}
			<p class="note">
				<strong>{p.name}</strong>{#if p.by}, by {p.by}{/if}{#if p.status}, {p.status}{/if}: {p.what}.
				{#if p.source}<a href={p.source}>Source</a>{/if}{#if p.site} · <a href={p.site}>its own site</a>{/if}{#if p.license} · {p.license}{/if}{#if p.served} · <a href="{p.served}VERSION">the version running here</a>{/if}
			</p>
		{/each}
		<p class="note">
			HC is a clean-room reimplementation: Apple never released HyperCard's source, so its behavior was measured in HyperCard 2.4.1 under the Basilisk II emulator, with more than 260 tests. It reads Apple's stack format from Pierre Lorenzi's and Andrew Plotkin's public descriptions, and its pictures with Rebecca Bettencourt's reverse engineering of the compression she named "Wrath of Bill Atkinson". It is MIT licensed, crediting Patricia Benedetto and Claude.
		</p>
	</Outline>
{/snippet}
{#snippet hypercardNode()}
	<Outline id="{id}-hypercard" move={outline.move} href={guidePage('characters/bill-atkinson/HYPERCARD.md')} title="HyperCard, for people who have never heard of it" hint="What HyperCard was, and why it mattered">
		<GuideDoc at="characters/bill-atkinson/HYPERCARD.md" />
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
	<a href="https://github.com/cleobuline/hc">HC</a> by Patricia Benedetto with Claude, as <a href="https://hc-web.labynet.fr">HC-Web</a> · after HyperCard, by Bill Atkinson, and HyperTalk, by Dan Winkler · {stack.title}
</p>
<div class="screen">
	{#key program}
		<iframe bind:this={frame} src={program} title="HC-Web: {stack.title}" allow="autoplay; fullscreen"></iframe>
	{/key}
</div>
<MachineToolbar {bar} label="HyperCard's toolbar">
	{#snippet lead()}<PlacesPie button={false} handle {shelf} />{/snippet}
</MachineToolbar>
<PlacesPie button={false} side={true} {shelf} />
<section class="panels" aria-label="HyperCard's outline">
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
	.screen {
		height: max(30rem, 80dvh);
		max-width: 100%;
		background: #fff;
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
	.find {
		width: 100%;
		box-sizing: border-box;
		margin: 0 0 0.4em;
	}
	h4 {
		margin: 0.6em 0 0.2em;
		font-size: 0.85em;
	}
	.stacks {
		margin: 0;
		padding-left: 0;
		list-style: none;
	}
	.stacks li {
		margin: 0.15rem 0;
	}
	.stacks li.on button {
		font-weight: bold;
	}
	.about {
		margin-left: 0.4rem;
		opacity: 0.85;
	}
	.note {
		margin: 0.4rem 0 0;
		font-size: 0.85rem;
	}
</style>
