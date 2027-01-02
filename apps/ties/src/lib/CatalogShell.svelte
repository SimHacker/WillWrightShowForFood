<script>
	/**
	 * One page for everything the cabinet runs (packages/cabinet/CARTRIDGES.md §7a): the catalog
	 * as a tree, a list or by facet, beside the entry it is showing. An entry with `runs` gets
	 * its machine, imported when first needed; going to an entry on another machine reloads the
	 * page, so only one emulator is ever loaded.
	 */
	import { untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { afterNavigate, goto } from '$app/navigation';
	import { byTitle, parseLaunch, effectiveValues, launchUrl, showAll } from '@wwsff/catalog';
	import { appleApps, catalog, CATALOG_BASE, entryForProgram, pictureCredit, startOf } from './catalog.js';
	import { machineFor } from './machines.js';
	import GuideDoc from './GuideDoc.svelte';
	import { githubUrl, guidePage } from './repo-docs.js';
	import { reloadForNewBuild, staleBuild } from './new-build.js';
	import { SHELF_CHANGED, cartridgeOf, snapshotAsked, snapshotShelf } from './snapshot-shelf.js';
	import SnapshotNotice from './SnapshotNotice.svelte';
	import CraftSpaceView from './craftspace/CraftSpaceView.svelte';
	import { bestFacet, catalogCollection, entryThing } from '@wwsff/craftspace';

	/** @typedef {import('@wwsff/catalog').CatalogNode} CatalogNode */
	/** @typedef {import('@wwsff/catalog').Entry} Entry */

	/** An Apple app with a screen angel shows its guide in the angel, under the screen; the SPARCstation, in its outline. @param {Entry} e */
	const guideInPage = (e) => (e.runs?.machine === 'apple2' && !!appleApps.get(String(e.runs?.app ?? ''))?.angel) || e.runs?.machine === 'sparc';

	/** @type {{ path: string, redirect?: string | null, home?: boolean }} */
	let { path, redirect = null, home = false } = $props();

	/** The folders open in the tree, kept across visits; the current entry's folders open on arrival. */
	const OPENED = 'cabinet-tree-open';
	const opened = new SvelteSet();
	let restored = false;

	/** @param {string} at */
	function openTo(at) {
		const parts = at.split('/').filter(Boolean);
		for (let i = 1; i < parts.length; i++) opened.add(parts.slice(0, i).join('/'));
	}

	/** @param {string} at @param {boolean} open */
	function remember(at, open) {
		if (filtering || view !== 'tree' || open === opened.has(at)) return;
		if (open) opened.add(at);
		else opened.delete(at);
		localStorage.setItem(OPENED, JSON.stringify([...opened]));
	}

	let search = $state('');
	afterNavigate(() => {
		if (!restored) {
			restored = true;
			width = Math.max(SIDE_MIN, Number(localStorage.getItem(WIDTH)) || width);
			try {
				for (const at of JSON.parse(localStorage.getItem(OPENED) ?? '[]')) opened.add(String(at));
			} catch {
				localStorage.removeItem(OPENED);
			}
		}
		openTo(path);
		peek = null;
		search = location.search;
		const query = new URLSearchParams(search);
		solo = query.has('solo');
		if (solo) sidebar = false;
		// `?map`: a link that shows a folder's MachineSpace first, open and in view. Without it
		// the Map starts closed, so a first visit is not a wall of moving things.
		if (query.has('map')) {
			mapOpen = true;
			requestAnimationFrame(() => mapEl?.scrollIntoView({ block: 'start' }));
		}
		document.documentElement.classList.remove('solo');
		const program = home ? query.get('program') : null;
		const old = program ? entryForProgram(program) : undefined;
		if (old) {
			query.delete('program');
			goto(launchUrl(old, {}, { base: CATALOG_BASE }) + (query.size ? `?${query}` : ''), { replaceState: true });
		} else if (redirect) {
			goto(`${CATALOG_BASE}${redirect}/${search}`, { replaceState: true });
		}
	});

	/** `?all`: the lists show the entries that are not enabled yet, and the links keep the `?all`. */
	const all = $derived(showAll(search));
	/** @param {string} href */
	const keep = (href) => (all ? `${href}${href.includes('?') ? '&' : '?'}all` : href);

	const launch = $derived(parseLaunch(catalog, path, search, { base: '' }));
	/** Parameters the entry takes but whose values didn't fit. Unknown ones go unmentioned. */
	const badValues = $derived(launch?.ignored.filter((i) => !i.unknown) ?? []);
	const entry = $derived(launch?.entry);
	const folder = $derived(entry ? undefined : catalog.tree(path, { all }));
	/** What every page's title ends with, and what a link to one says it is from. */
	const SITE = 'HyperTIES Machine Room';
	/** What a link to this page shows under its title: the entry's or the folder's description. */
	const about = $derived(entry?.description ?? folder?.folder?.description ?? '');
	const values = $derived(entry ? effectiveValues(entry, launch?.values) : {});
	const machine = $derived(machineFor(/** @type {string | undefined} */ (entry?.runs?.machine)));
	const title = $derived(entry?.title ?? (folder?.title || SITE));
	const how = $derived(startOf(entry));

	/** The machine this page has started; another one needs a fresh page. */
	/** @type {string | undefined} */
	let runningNow = $state();

	/** The entry's machine adapter, imported once; this page is that machine's from then on. */
	/** @param {NonNullable<ReturnType<typeof machineFor>>} m */
	const start = (m) =>
		m.adapter().then((mod) => {
			runningNow = m.name;
			return mod;
		});

	/** The whole catalog as CraftSpace things, once. */
	/** The map's Favorites magnets (every machine among them): the same as the CraftSpace app's, its RUNS.yml. */
	const mapFavorites = /** @type {import('./craftspace/pies.js').Favorite[]} */ (catalog.entries.find((e) => e.runs?.machine === 'craftspace' && e.runs?.favorites)?.runs?.favorites ?? []);
	const catalogThings = catalogCollection(catalog, {
		base: CATALOG_BASE,
		guideUrl: (g) => guidePage(g) || githubUrl(g),
		generalGuides: ['packages/cabinet/guides/machine-room.md']
	}).things;

	/**
	 * Every entry under a folder, its subfolders' and the ones listed in it too, once each, as
	 * CraftSpace things, for the folder's space.
	 * @param {CatalogNode} node
	 */
	function folderThings(node) {
		/** @type {Map<string, import('@wwsff/catalog').Entry>} */
		const found = new Map();
		/** @param {CatalogNode} n */
		const walk = (n) => {
			if (n.entry) found.set(n.entry.id, n.entry);
			for (const c of n.children) walk(c);
		};
		walk(node);
		return [...found.values()].map((e) => entryThing(catalog, e, { base: CATALOG_BASE }));
	}

	/** The Map above a folder's page: closed at first, then as the reader leaves it. */
	let mapOpen = $state(false);
	/** @type {HTMLDetailsElement | undefined} */
	let mapEl = $state();

	let view = $state(/** @type {'tree' | 'list' | 'facet'} */ ('tree'));
	let text = $state('');
	/** @type {Record<string, string>} */
	let picked = $state({});
	let facet = $state('machine');
	// Opened at an entry's address, the page is that machine: the catalog starts closed. At a
	// folder or the root it starts open. After that it stays as the reader leaves it.
	let sidebar = $state(untrack(() => !catalog.resolve(path)?.entry));
	/** `?solo`: the machine and its guide, the catalog closed and the entry's notes and tags left out. */
	let solo = $state(false);

	/** The catalog column's width in px, dragged by its edge and kept across visits. */
	const WIDTH = 'cabinet-sidebar-width';
	const SIDE_MIN = 180;
	/** Released narrower than this, the column closes; while dragged there it ghosts out. */
	const SIDE_CLOSE = 120;
	let width = $state(272);
	let dragAt = $state(/** @type {number | null} */ (null));
	let viewW = $state(1024);
	let viewH = $state(768);
	/**
	 * The picture being pointed at, shown large beside the pointer with its title and description,
	 * since it covers the item they are written on. `aspect` is its width over its height.
	 * @type {{ src: string, title?: string, description?: string, x: number, y: number, width: number, aspect: number } | null}
	 */
	let enlarged = $state(null);
	/** The enlarged figure's height with its words, measured, to keep it inside the window. */
	let enlargedH = $state(0);
	/** Height kept for the title and description when sizing the picture. */
	const CAPTION_ROOM = 170;
	/** @param {PointerEvent & { currentTarget: HTMLImageElement }} ev @param {string} src @param {string} [title] @param {string} [description] */
	const enlarge = (ev, src, title, description) => {
		const img = ev.currentTarget;
		enlarged = {
			src,
			title,
			description,
			x: ev.clientX,
			y: ev.clientY,
			width: img.naturalWidth || 1152,
			aspect: img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1152 / 900
		};
	};
	/** Where the enlarged picture goes: beside the pointer on the side with more room, inside the window, no bigger than it is. */
	const enlargedBox = $derived.by(() => {
		if (!enlarged) return null;
		const room = enlarged.title || enlarged.description ? CAPTION_ROOM : 0;
		const w = Math.max(160, Math.min(enlarged.width, viewW * 0.55, (viewH - 16 - room) * enlarged.aspect));
		const h = enlargedH || w / enlarged.aspect + room;
		const beside = enlarged.x < viewW / 2 ? enlarged.x + 24 : enlarged.x - 24 - w;
		const left = Math.max(8, Math.min(beside, viewW - w - 8));
		const top = Math.max(8, Math.min(enlarged.y - h / 2, viewH - h - 8));
		return { left, top, w };
	});
	const ghost = $derived(dragAt !== null && dragAt < SIDE_CLOSE);
	const shownWidth = $derived(dragAt === null ? width : Math.max(24, Math.min(dragAt, viewW * 0.6)));

	/** @param {PointerEvent} ev */
	function grab(ev) {
		if (ev.button !== 0) return;
		try {
			/** @type {HTMLElement} */ (ev.currentTarget).setPointerCapture(ev.pointerId);
		} catch {
			/* A pointer the browser does not know, from a script: drag without capture. */
		}
		dragAt = ev.clientX;
	}
	/** @param {PointerEvent} ev */
	function drag(ev) {
		if (dragAt !== null) dragAt = ev.clientX;
	}
	function drop() {
		if (dragAt === null) return;
		if (ghost) sidebar = false;
		else {
			width = Math.round(Math.max(SIDE_MIN, shownWidth));
			localStorage.setItem(WIDTH, String(width));
		}
		dragAt = null;
	}

	const filtering = $derived(text.trim() !== '' || Object.keys(picked).length > 0);
	const found = $derived(catalog.find({ text: text.trim() || undefined, tags: picked, all }));
	const foundIds = $derived(new Set(found.map((e) => e.id)));
	/** Every tag in the catalog, so the chips stay put while the counts follow the filter. */
	const allFacets = $derived(catalog.facets(catalog.find({ all })));
	const facetNames = $derived(Object.keys(allFacets).sort());
	const counts = $derived(catalog.facets(found));

	/** A folder holding one thing is that thing: no one opens a folder to find a single entry. The
	 * shelves (folders with an `order`) stay shelves, so the room's map doesn't change with what is on them,
	 * and so do saved filters, whose name (who made it, the machine) is what the entry is filed under.
	 * The By view's groups stay too: there the folder's name is the answer. */
	/** @param {CatalogNode} node @returns {CatalogNode} */
	const alone = (node) =>
		!node.entry && node.children.length === 1 && node.folder?.order === undefined && !node.folder?.query
			? alone(/** @type {CatalogNode} */ (node.children[0]))
			: node;

	/** A level's own pages, then its folders: a page after a folder reads as if it were inside it. @param {CatalogNode[]} children */
	const pagesFirst = (children) => {
		const isPage = (/** @type {CatalogNode} */ c) => !!(view === 'facet' ? c : alone(c)).entry;
		return [...children.filter(isPage), ...children.filter((c) => !isPage(c))];
	};

	/** The tree with only the branches that hold a found entry. */
	/** @param {CatalogNode} node @returns {CatalogNode | undefined} */
	function prune(node) {
		if (node.entry) return foundIds.has(node.entry.id) ? node : undefined;
		const children = node.children.map(prune).filter((c) => c !== undefined);
		return children.length || !filtering ? { ...node, children } : undefined;
	}
	const tree = $derived(view === 'facet' ? catalog.byFacet(facet, found) : catalog.tree('', { all }));
	const shown = $derived(tree ? (filtering ? prune(tree) : tree) : undefined);

	/** @param {CatalogNode} node */
	const hrefOf = (node) =>
		keep(node.entry ? launchUrl(node.entry, {}, { base: CATALOG_BASE }) : node.path ? `${CATALOG_BASE}${node.path}/` : CATALOG_BASE);

	/** The snapshots saved in this browser, newest first. @type {import('@wwsff/cabinet').SnapshotInfo[]} */
	let saved = $state([]);
	$effect(() => {
		const read = () =>
			snapshotShelf()
				.then(({ lib }) => lib.list())
				.then((rows) => (saved = rows))
				.catch(() => (saved = []));
		read();
		addEventListener(SHELF_CHANGED, read);
		return () => removeEventListener(SHELF_CHANGED, read);
	});
	/**
	 * Each snapshot under the entry it was saved from, or, saved before snapshots said, under the
	 * first entry that keeps its cartridge, one that boots rather than resumes if there is one.
	 */
	const savedUnder = $derived.by(() => {
		/** @type {Record<string, import('@wwsff/cabinet').SnapshotInfo[]>} */
		const under = {};
		const listed = catalog.entries.filter((e) => e.enabled !== false || all);
		for (const row of saved) {
			const from = row.entry ? listed.find((e) => e.id === row.entry && cartridgeOf(e) === row.cartridge) : undefined;
			const same = listed.filter((e) => cartridgeOf(e) === row.cartridge);
			const home = from ?? same.find((e) => !e.runs?.snapshot) ?? same[0];
			if (home) (under[home.id] ??= []).push(row);
		}
		return under;
	});
	/** @param {CatalogNode} node @param {string} slug */
	const snapHref = (node, slug) => {
		const at = hrefOf(node);
		return `${at}${at.includes('?') ? '&' : '?'}snapshot=${encodeURIComponent(slug)}`;
	};
	const when = (/** @type {number} */ ms) => (ms ? new Date(ms).toLocaleString() : '');

	/** A link to an entry on another machine than the one running reloads the page, as does another entry on a machine that reboots for each. */
	/** @param {Entry | undefined} target */
	const reloads = (target) => {
		const other = /** @type {string | undefined} */ (target?.runs?.machine);
		// While its code is still loading, the page is already the entry's machine's.
		const running = runningNow ?? machine?.name;
		if (running === undefined || other === undefined) return false;
		const m = machineFor(other);
		return other !== running ? m?.fresh === true : m?.reboot === true && target !== entry;
	};

	/**
	 * The entry being looked at. A click on an entry shows it over the page without leaving the
	 * one running; a double click, or Run, goes there. A click on a folder goes straight there.
	 * @type {CatalogNode | null}
	 */
	let peek = $state(null);
	const peekHere = $derived(!!peek && (peek.entry ? peek.entry === entry : !entry && peek.path === path));

	/** @param {MouseEvent} ev @param {CatalogNode} node */
	function look(ev, node) {
		if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
		ev.preventDefault();
		if (!node.entry) go(node);
		else if (ev.detail < 2) peek = node;
	}

	/**
	 * Show an entry in the catalog without leaving the page: the tree opened down to it and
	 * scrolled to it, and its description shown over the page as a click on it shows it.
	 * @param {string} id
	 */
	function showInCatalog(id) {
		const e = catalog.entry(id);
		if (!e) return;
		sidebar = true;
		openTo(e.path);
		peek = { path: e.path, slug: e.path.split('/').pop() ?? e.id, title: e.title, entry: e, children: [] };
		requestAnimationFrame(() => document.querySelector('.peeked')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
	}

	/** @param {CatalogNode} node */
	function go(node) {
		peek = null;
		// An entry opens with the catalog put away, as a page loaded on an entry does.
		if (node.entry) sidebar = false;
		const href = hrefOf(node);
		if (reloads(node.entry)) location.assign(href);
		else goto(href);
	}

	/** @param {KeyboardEvent} ev */
	function onkeydown(ev) {
		if (ev.key === 'Escape' && peek) {
			ev.preventDefault();
			ev.stopPropagation();
			peek = null;
		}
	}

	/** @param {string} at */
	const crumbsOf = (at) =>
		at
			.split('/')
			.filter(Boolean)
			.map((_, i, all) => all.slice(0, i + 1).join('/'))
			.map((p) => ({ path: p, title: catalog.tree(p)?.title ?? p }));

	/** @param {string} name @param {string} value */
	function pick(name, value) {
		if (picked[name] === value) delete picked[name];
		else picked[name] = value;
	}

	const crumbs = $derived(crumbsOf(path));
</script>

<svelte:head>
	<title>{path ? `${how ? `${how.glyph} ` : ''}${title} — ${SITE}` : title}</title>
	<meta property="og:site_name" content={SITE} />
	<meta property="og:title" content={path ? title : SITE} />
	{#if about}
		<meta name="description" content={about} />
		<meta property="og:description" content={about} />
	{/if}
	<!-- Prerendered pages cannot see the query, so ?solo is applied by class until the script runs. -->
	{@html `<script>if (/[?&]solo(?:[=&]|$)/.test(location.search)) document.documentElement.classList.add('solo')</script>`}
</svelte:head>

{#snippet support()}
	<!-- Always in the top left corner, catalog open or closed: where to read the posts, follow, or support. -->
	<a
		class="support"
		href="https://www.patreon.com/DonHopkins"
		target="_blank"
		rel="noopener"
		title="Support the Machine Room on Patreon, or just read the posts there for free. Everything is free, whether you support it, follow along, or neither: this is where to find out more, and to tell me what you'd like me to do next."
		>🙏 Support ❤️</a
	>
{/snippet}

{#snippet link(/** @type {CatalogNode} */ node)}
	{#if !node.entry && view === 'facet'}
		<span>{node.title}</span>
	{:else}
		{@render anchor(node)}
	{/if}
{/snippet}

{#snippet anchor(/** @type {CatalogNode} */ node)}
	<a
		href={hrefOf(node)}
		class={{ entry: !!node.entry, also: node.link, peeked: peek?.path === node.path && peek?.entry === node.entry }}
		aria-current={(node.entry ? node.entry === entry : !entry && !node.link && node.path === path) ? 'page' : undefined}
		data-sveltekit-reload={reloads(node.entry) ? '' : undefined}
		title={node.entry?.description}
		onclick={(ev) => look(ev, node)}
		ondblclick={(ev) => (ev.preventDefault(), go(node))}
		>{@render started(node.entry)}{@render picture(node.entry?.picture, 'icon', node.title, node.entry?.description)}{node.title}{@render startSaid(node.entry)}</a
	>
{/snippet}

{#snippet card(/** @type {CatalogNode} */ node)}
	{#if node.entry?.picture}
		<a
			href={hrefOf(node)}
			tabindex="-1"
			aria-hidden="true"
			data-sveltekit-reload={reloads(node.entry) ? '' : undefined}
			onclick={(ev) => look(ev, node)}
			ondblclick={(ev) => (ev.preventDefault(), go(node))}>{@render picture(node.entry.picture, 'card', node.title, node.entry.description)}</a
		>
	{/if}
{/snippet}

{#snippet picture(
	/** @type {string | undefined} */ src,
	/** @type {'icon' | 'card'} */ size,
	/** @type {string | undefined} */ title,
	/** @type {string | undefined} */ description
)}
	{#if src}
		<img
			class={['picture', size]}
			{src}
			alt=""
			title=""
			loading="lazy"
			onpointerenter={(ev) => enlarge(ev, src, title, description)}
			onpointermove={(ev) => enlarge(ev, src, title, description)}
			onpointerleave={() => (enlarged = null)}
		/>
	{/if}
{/snippet}

{#snippet started(/** @type {Entry | undefined} */ e)}
	{@const s = startOf(e)}
	{#if s}<span class="start" aria-hidden="true">{s.glyph}</span>{/if}
{/snippet}

{#snippet startSaid(/** @type {Entry | undefined} */ e)}
	{@const s = startOf(e)}
	{#if s}<span class="sr-only">, {s.says}</span>{/if}
{/snippet}

{#snippet chips(/** @type {Entry} */ e)}
	<p class="tags">
		{#each Object.entries(e.tags) as [name, vs] (name)}
			{#each vs as v (v)}
				<button class="chip" onclick={() => ((sidebar = true), pick(name, v))} title="Show everything tagged {name}: {v}"
					>{name}: {v}</button
				>
			{/each}
		{/each}
	</p>
{/snippet}

{#snippet notYet()}
	<p class="ignored">Not working yet. The catalog lists it only when the address ends in <code>?all</code>.</p>
{/snippet}

{#snippet contents(/** @type {CatalogNode} */ node)}
	{@const picks = catalog.featured(node.folder, { all })}
	{#if picks.length}
		<h2 class="section">Start here</h2>
		<ul class="contents featured">
			{#each picks as e (e.id)}
				{@const node = { path: e.path, slug: '', title: e.title, entry: e, children: [] }}
				<li>
					{@render card(node)}
					{@render link(node)}
					{#if e.description}<span class="note">{e.description}</span>{/if}
				</li>
			{/each}
		</ul>
		<h2 class="section">Everything</h2>
	{/if}
	<ul class="contents">
		{#each pagesFirst(node.children).map(alone) as child (child.path + (child.link ? '@' : ''))}
			<li>
				{@render card(child)}
				{@render link(child)}
				{#if child.entry?.description ?? child.folder?.description}
					<span class="note">{child.entry?.description ?? child.folder?.description}</span>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet branch(/** @type {CatalogNode} */ folder)}
	{@const node = view === 'facet' ? folder : alone(folder)}
	{#if node.entry}
		{@const snaps = view === 'tree' ? (savedUnder[node.entry.id] ?? []) : []}
		<li class="leaf">
			{@render link(node)}
			{#if snaps.length}
				<ul class="saved" aria-label="Snapshots of {node.title} saved in this browser">
					{#each snaps as row (row.slug)}
						<li class="leaf">
							<a
								href={snapHref(node, row.slug)}
								class="snap"
								aria-current={node.entry === entry && snapshotAsked() === row.slug ? 'page' : undefined}
								title="Saved in this browser {when(row.time)}. Click to run {node.title} from it."
								onclick={(ev) => {
									if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
									ev.preventDefault();
									location.assign(snapHref(node, row.slug));
								}}><span class="start" aria-hidden="true">📸</span>{@render picture(row.picture, 'icon', row.name, `${node.title}, saved in this browser ${when(row.time)}`)}{row.name}<span class="sr-only">, resumes a snapshot saved in this browser</span></a
							>
						</li>
					{/each}
				</ul>
			{/if}
		</li>
	{:else}
		<li>
			<details open={filtering || view === 'facet' || opened.has(node.path)} ontoggle={(ev) => remember(node.path, ev.currentTarget.open)}>
				<summary>{@render link(node)}</summary>
				<ul>
					{#each pagesFirst(node.children) as child (child.path + (child.link ? '@' : ''))}
						{@render branch(child)}
					{/each}
				</ul>
			</details>
		</li>
	{/if}
{/snippet}

<svelte:window bind:innerWidth={viewW} bind:innerHeight={viewH} onkeydowncapture={onkeydown} />

{#if enlarged && enlargedBox}
	<figure
		class="enlarged"
		aria-hidden="true"
		bind:offsetHeight={enlargedH}
		style:left="{enlargedBox.left}px"
		style:top="{enlargedBox.top}px"
		style:width="{enlargedBox.w}px"
	>
		{#if enlarged.title}<h1>{enlarged.title}</h1>{/if}
		<img src={enlarged.src} alt="" />
		{#if enlarged.description}<figcaption><span>{enlarged.description}</span></figcaption>{/if}
	</figure>
{/if}

<div class={['catalog', { closed: !sidebar, dragging: dragAt !== null }]} style:--side="{shownWidth}px" style:--kept="{width}px">
	{#if sidebar}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class={['edge', { ghost }]}
			title="Drag to resize; drag narrow and let go to hide"
			onpointerdown={grab}
			onpointermove={drag}
			onpointerup={drop}
			onpointercancel={() => (dragAt = null)}
		></div>
		<aside class={{ ghost }}>
			<div class="bar">
				<!-- First, where the › that opened the catalog was: a second click in the same place closes it. -->
				<button class="toggle" onclick={() => (sidebar = false)} aria-expanded="true" aria-label="Hide the catalog" title="Hide the catalog">‹</button>
				<span class="brand">Machine Room:</span>
				{@render support()}
			</div>
			<input type="search" placeholder="Search titles and notes" bind:value={text} />
			<div class="views" role="group" aria-label="View">
				{#each /** @type {const} */ (['tree', 'list', 'facet']) as v (v)}
					<button class={{ on: view === v }} aria-pressed={view === v} onclick={() => (view = v)}
						>{v === 'facet' ? 'By' : v === 'tree' ? 'Tree' : 'List'}</button
					>
				{/each}
				{#if view === 'facet'}
					<select bind:value={facet} aria-label="Facet">
						{#each facetNames as f (f)}<option value={f}>{f}</option>{/each}
					</select>
				{/if}
			</div>
			<!-- The tags open only when you open them: a search is of the titles and notes, and while one
			     is on, only the tags its results have are shown (and any tag you picked), none greyed out. -->
			<details class="facets">
				<summary>Tags{#if filtering}: {found.length} found{/if}</summary>
				{#each facetNames as name (name)}
					{@const values = Object.keys(allFacets[name] ?? {})
						.sort()
						.filter((value) => !filtering || (counts[name]?.[value] ?? 0) > 0 || picked[name] === value)}
					{#if values.length}
						<div class="facet">
							<span class="name">{name}</span>
							{#each values as value (value)}
								{@const n = counts[name]?.[value] ?? 0}
								<button
									class={['chip', { on: picked[name] === value, none: n === 0 }]}
									aria-pressed={picked[name] === value}
									onclick={() => pick(name, value)}>{value} <span class="num">{n}</span></button
								>
							{/each}
						</div>
					{/if}
				{/each}
				<button class="clear" disabled={!filtering} onclick={() => ((text = ''), (picked = {}))}>Clear</button>
			</details>
			<nav aria-label="Catalog">
				{#if view === 'list'}
					<ul class="flat">
						{#each [...found].filter((e) => e.runs).sort((a, b) => byTitle({ title: a.title, entry: a }, { title: b.title, entry: b })) as e (e.id)}
							<li class="leaf">{@render link({ path: e.path, slug: '', title: e.title, entry: e, children: [] })}</li>
						{/each}
					</ul>
				{:else if shown && view === 'tree'}
					<ul class="tree">
						<li class="root">
							{@render anchor({ ...shown, title: shown.title || SITE })}
							<ul>
								{#each pagesFirst(shown.children) as child (child.path + (child.link ? '@' : ''))}
									{@render branch(child)}
								{/each}
							</ul>
						</li>
					</ul>
				{:else if shown}
					<ul class="tree">
						{#each pagesFirst(shown.children) as child (child.path + (child.link ? '@' : ''))}
							{@render branch(child)}
						{/each}
					</ul>
				{/if}
				{#if filtering && found.length === 0}<p class="none">Nothing matches.</p>{/if}
			</nav>
		</aside>
	{/if}

	<main>
		<header>
			<div class="titlebar">
				{#if !sidebar}
					<button class="toggle" onclick={() => (sidebar = true)} aria-expanded="false" aria-label="Show the catalog" title="Show the catalog">›</button>
					<a class="brand" href={keep(CATALOG_BASE)} title="Everything in the Machine Room">Machine Room:</a>
				{/if}
				{#if crumbs.length > 1}
					<span class="crumbs"
						>{#each crumbs.slice(0, -1) as c, i (c.path)}{#if i}/{/if}<a href={keep(`${CATALOG_BASE}${c.path}/`)}>{c.title}</a>{/each}:</span
					>
				{/if}
				<h1>{@render started(entry)}{title}{@render startSaid(entry)}</h1>
				{#if !sidebar}{@render support()}{/if}
			</div>
			{#if !solo && (entry?.description ?? folder?.folder?.description)}
				<p class="about">{entry?.description ?? folder?.folder?.description}</p>
			{/if}
			{#if !solo && !entry && folder?.folder?.guide}
				<!-- A hub's guide: the stories of what it gathers (the Emacs Exploratorium's). -->
				<details class="guide">
					<summary>Stories</summary>
					<GuideDoc at={folder.folder.guide} />
				</details>
			{/if}
			<!-- A page that runs a machine keeps its height for the machine; the tags are in the catalog's lists. -->
			{#if entry && !solo && !machine}{@render chips(entry)}{/if}
			{#if entry?.enabled === false}{@render notYet()}{/if}
			{#if badValues.length}
				<p class="ignored">
					Ignored: {#each badValues as i, n (n)}<code>{i.param}={i.value}</code> ({i.reason}){n < badValues.length - 1 ? ', ' : ''}{/each}
				</p>
			{/if}
		</header>

		{#if entry && machine}
			<SnapshotNotice />
			<div class="machine">
				{#key machine}
					{#await start(machine)}
						<p class="wait">Loading the {machine.title}…</p>
					{:then mod}
						<mod.default {entry} {values} />
					{:catch e}
						{#if staleBuild(e) && reloadForNewBuild()}
							<p class="wait">A newer version of the site is here: loading it…</p>
						{:else}
							<p class="wait">The {machine.title} did not load: {e instanceof Error ? e.message : e}</p>
						{/if}
					{/await}
				{/key}
			</div>
			{#if entry.guide && !guideInPage(entry)}
				<details class="guide" open>
					<summary>Guide</summary>
					<GuideDoc at={entry.guide} />
				</details>
			{/if}
		{:else if entry && !entry.runs}
			<!-- A room with no machine (Emacs the cat): its picture, large, and its guide. -->
			{#if entry.picture}<img class="still" src={entry.picture} alt={entry.title} />{/if}
			{#if entry.guide}
				<details class="guide" open>
					<summary>Guide</summary>
					<GuideDoc at={entry.guide} />
				</details>
			{/if}
		{:else if entry}
			<p class="wait">No machine runs <code>{String(entry.runs?.machine ?? 'nothing')}</code> yet.</p>
		{:else if folder}
			{@const here = folderThings(folder)}
			{@const ids = new Set(here.map((t) => t.id))}
			<!-- The Map: one space for the whole catalog, every folder a view of it, what is elsewhere
			     shrunk to dots. Closed at first, so the page reads as it always has; it stays open
			     from folder to folder once opened, and is built only when open. -->
			<details class="space" bind:open={mapOpen} bind:this={mapEl}>
				<summary title="The whole catalog as a space you move around in, arranged by magnets: MachineSpace, in HyperTIES CraftSpace">MachineSpace</summary>
				{#if mapOpen}
				<CraftSpaceView
					things={catalogThings}
					id="catalog"
					visible={folder.path ? (t) => ids.has(t.id) : null}
					facet={folder.path ? (bestFacet(here, folder.path.startsWith('people') ? ['system', 'machine', 'topic', 'year', 'folder'] : ['system', 'machine', 'topic', 'by', 'year', 'folder']) ?? 'folder') : 'machine'}
					height="62vh"
					onopen={(t) => t.opens && window.open(keep(t.opens), '_blank', 'noopener')}
					onplace={(url) => goto(keep(url))}
					favorites={mapFavorites}
					thingItemsLabel="Catalog"
					thingItems={(t) => {
						const parent = t.opens?.replace(/[^/]+\/$/, '');
						const guide = t.links.find((l) => l.rel === 'guide');
						return [
							t.opens ? { label: 'Run here', about: 'Open it in this tab, its machine running', action: () => goto(keep(/** @type {string} */ (t.opens))) } : undefined,
							{ label: 'Show in catalog', about: 'Show it in the catalog tree, with its description, without leaving this page', action: () => showInCatalog(t.id) },
							parent ? { label: 'Its folder', about: 'Go to the folder it lives in', action: () => goto(keep(parent)) } : undefined,
							guide ? { label: 'Guide here', about: 'Open its guide in this tab', action: () => goto(guide.url) } : undefined,
							t.facets.by?.[0] ? { label: `By ${t.facets.by[0]}`, about: 'Everything by the same people', action: () => goto(keep(`${CATALOG_BASE}people/${t.facets.by?.[0]}/`)) } : undefined
						];
					}}
				/>
				{/if}
			</details>
			<div class="folder">{@render contents(folder)}</div>
		{/if}

		{#if peek}
			{@const p = peek}
			{@const m = machineFor(/** @type {string | undefined} */ (p.entry?.runs?.machine))}
			{@const where = crumbsOf(p.path).slice(0, -1)}
			<div class="peek" role="dialog" aria-label="About {p.title}">
				<div class="peekbar">
					<button class="run" disabled={peekHere} onclick={() => go(p)} title={peekHere ? 'This is the page you are on' : 'Double-click in the tree does the same'}
						>{peekHere ? 'Running' : 'Run'}</button
					>
					<span class="where">{#each where as c, i (c.path)}{#if i}/{/if}{c.title}{/each}{#if where.length}:{/if}</span>
					<button class="close" onclick={() => (peek = null)} title="Close (Escape)" aria-label="Close">✕</button>
				</div>
				<div class="peekbody">
					<h2>{p.title}</h2>
					{#if p.entry?.picture}
						{@const credit = pictureCredit(p.entry.picture)}
						<button class="shot" disabled={peekHere} onclick={() => go(p)} title={peekHere ? 'This is the page you are on' : 'Run it'}
							><img src={p.entry.picture} alt="{p.title}, as it starts" /></button
						>
						{#if credit}<p class="credit"><a href={credit.source} target="_blank" rel="noopener">{credit.says}</a></p>{/if}
					{/if}
					{#if p.entry?.description ?? p.folder?.description}
						<p class="about">{p.entry?.description ?? p.folder?.description}</p>
					{/if}
					{#if p.entry}
						{@render chips(p.entry)}
						{#if p.entry.enabled === false}{@render notYet()}{/if}
						{#if !peekHere}
							<p class="runs">
								{#if m}Runs on the {m.title}.{:else}No machine runs <code>{String(p.entry.runs?.machine ?? 'nothing')}</code> yet.{/if}
								{#if reloads(p.entry)}Running it reloads the page, which stops what is running now.{:else if entry}Running it replaces what is running now.{/if}
							</p>
						{/if}
						{#if p.entry.guide}<GuideDoc at={p.entry.guide} />{/if}
					{:else if p.children.length}
						{@render contents(p)}
					{/if}
				</div>
			</div>
		{/if}
	</main>
</div>

<style>
	:global(html:has(.catalog)),
	:global(body:has(.catalog)) {
		background: #000;
		color-scheme: dark;
		scrollbar-color: #2f5a30 #000;
	}
	.catalog {
		display: grid;
		grid-template-columns: var(--side, 17rem) minmax(0, 1fr);
		min-height: 100vh;
		color: #d8e8d8;
		font: 14px/1.4 system-ui, sans-serif;
	}
	.catalog.closed,
	:global(html.solo) .catalog {
		grid-template-columns: minmax(0, 1fr);
	}
	:global(html.solo) .catalog > :is(.edge, aside),
	:global(html.solo) :is(.about, .tags) {
		display: none;
	}
	.catalog.dragging {
		cursor: col-resize;
		user-select: none;
	}
	aside {
		position: sticky;
		top: 0;
		align-self: start;
		height: 100vh;
		overflow: auto;
		padding: 0.5rem;
		border-right: 1px solid #1f3a20;
		box-sizing: border-box;
		transition: opacity 0.15s, filter 0.15s;
	}
	aside.ghost {
		opacity: 0.25;
		filter: grayscale(1) blur(1px);
		overflow: hidden;
	}
	aside.ghost > * {
		min-width: calc(var(--kept) - 1rem);
	}
	.edge {
		position: fixed;
		top: 0;
		bottom: 0;
		left: calc(var(--side, 17rem) - 4px);
		width: 8px;
		z-index: 10;
		cursor: col-resize;
		touch-action: none;
	}
	.edge:hover,
	.dragging .edge {
		background: linear-gradient(90deg, transparent 3px, #4f9a50 3px, #4f9a50 5px, transparent 5px);
	}
	.edge.ghost {
		background: linear-gradient(90deg, transparent 3px, #3a3a3a 3px, #3a3a3a 5px, transparent 5px);
	}
	/* Its ‹ in line with the page's ›: the aside's padding and this together are the header's 1rem. */
	.bar {
		display: flex;
		gap: 0.4rem;
		align-items: center;
		padding-left: 0.5rem;
		margin-bottom: 0.4rem;
	}
	.brand {
		font-weight: 600;
		font-size: 1.15rem;
		white-space: nowrap;
	}
	a.brand {
		color: inherit;
	}
	/* Right-justified at the end of the top line: the catalog's bar, or the title when it is closed. */
	a.support {
		margin-left: auto;
		align-self: center;
		white-space: nowrap;
		font-size: 0.85rem;
		font-weight: 600;
		padding: 0.15rem 0.55rem;
		border-radius: 999px;
		border: 1px solid #9fd89f;
		color: #9fd89f;
	}
	.bar {
		padding-right: 0.5rem;
		gap: 0.3rem;
	}
	.bar .brand {
		font-size: 1.05rem;
	}
	.bar a.support {
		font-size: 0.75rem;
		padding: 0.1rem 0.4rem;
	}
	a.support:hover,
	a.support:focus-visible {
		background: #9fd89f;
		color: #111;
	}
	a {
		color: #9fd89f;
		text-decoration: none;
	}
	a:hover {
		text-decoration: underline;
	}
	a[aria-current='page'] {
		color: #000;
		background: #9fd89f;
		padding: 0 0.25rem;
	}
	a.also {
		font-style: italic;
	}
	a:not(.entry) {
		color: #d8e8d8;
	}
	button,
	select,
	input {
		font: inherit;
		color: inherit;
		background: #0c160c;
		border: 1px solid #2f5a30;
		border-radius: 3px;
	}
	button {
		cursor: pointer;
		padding: 0 0.4rem;
	}
	button.on {
		background: #2f5a30;
	}
	.toggle {
		align-self: center;
		width: 1.6rem;
		height: 1.6rem;
		padding: 0;
		font-size: 1rem;
		line-height: 1;
	}
	input[type='search'] {
		width: 100%;
		box-sizing: border-box;
		padding: 0.2rem 0.4rem;
	}
	.views {
		display: flex;
		gap: 0.25rem;
		margin: 0.4rem 0;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0 0 0 0.9rem;
	}
	nav > ul {
		padding: 0;
	}
	summary {
		cursor: pointer;
	}
	li {
		margin: 0.1rem 0;
	}
	/* The dot is drawn as wide as a folder's triangle and in the same column, so pages and folders of one level line up. */
	li.leaf {
		--dot: 0.5em;
		--before: 0.85rem;
		padding-left: var(--before);
	}
	li.leaf::before {
		content: '';
		display: inline-block;
		box-sizing: border-box;
		width: var(--dot);
		height: var(--dot);
		margin: 0 calc(var(--before) - var(--dot) - 0.06em) 0 calc(0.06em - var(--before));
		border-radius: 50%;
		background: #7fc080;
		vertical-align: 0.12em;
	}
	/* A runnable entry's 🥾 or 📸 hangs between the bullet and the title, so a wrapped title lines up under its first word. */
	li.leaf:has(> a > .start) {
		--before: calc(0.85rem + 1.4em);
	}
	.start {
		display: inline-block;
		width: 1.4em;
		font-style: normal;
	}
	li.leaf > a > .start {
		margin-left: -1.4em;
	}
	li.leaf > a[aria-current='page'] > .start {
		margin-left: calc(-1.4em - 0.25rem);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	ul.saved {
		padding-left: 0.2rem;
	}
	ul.saved li.leaf::before {
		border: 1.5px solid #7fc080;
		background: none;
	}
	a.snap {
		color: #e8d89f;
	}
	a.snap[aria-current='page'] {
		color: #000;
		background: #e8d89f;
	}
	.none {
		opacity: 0.7;
	}
	.facets {
		margin: 0.4rem 0 0.6rem;
		border-bottom: 1px solid #1f3a20;
		padding-bottom: 0.4rem;
	}
	.facet {
		margin: 0.3rem 0;
	}
	.facet .name {
		display: block;
		opacity: 0.7;
		font-size: 12px;
	}
	.chip {
		font-size: 12px;
		margin: 0 0.2rem 0.2rem 0;
	}
	.num {
		opacity: 0.6;
	}
	.chip.none {
		opacity: 0.4;
	}
	.clear {
		margin-top: 0.3rem;
	}
	main {
		min-width: 0;
	}
	.peek {
		position: fixed;
		top: 0;
		bottom: 0;
		left: var(--side, 17rem);
		right: 0;
		z-index: 5;
		display: flex;
		flex-direction: column;
		background: rgb(0 0 0 / 0.94);
		backdrop-filter: blur(3px);
		border-left: 1px solid #1f3a20;
	}
	.closed .peek {
		left: 0;
	}
	.peekbar {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.6rem 1rem;
		border-bottom: 1px solid #1f3a20;
	}
	.peekbar .run {
		min-width: 8rem;
		padding: 0.35rem 1.2rem;
		font-size: 1.15rem;
		font-weight: 600;
		background: #2f5a30;
		border-color: #4f9a50;
	}
	.peekbar .run:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.peekbar .where {
		flex: 1;
		opacity: 0.7;
	}
	.peekbar .close {
		width: 2rem;
		height: 2rem;
		padding: 0;
		font-size: 1.1rem;
	}
	.peekbody {
		overflow: auto;
		padding: 0.5rem 1rem 2rem;
	}
	.peekbody h2 {
		margin: 0.3rem 0;
		font-size: 1.4rem;
	}
	.runs {
		opacity: 0.85;
	}
	a.peeked:not([aria-current='page']) {
		outline: 1px solid #4f9a50;
		outline-offset: 1px;
	}
	header {
		padding: 0.5rem 1rem 0;
	}
	.still {
		display: block;
		max-width: min(100%, 48rem);
		height: auto;
		margin: 0.5rem 0;
	}
	.guide {
		margin-top: 1rem;
		border-top: 1px solid #1f3a20;
		padding: 0.4rem 1rem 1.5rem;
	}
	.guide > :global(*) {
		max-width: 52rem;
	}
	.guide > summary {
		cursor: pointer;
		font-weight: 600;
	}
	.titlebar {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
		font-size: 1.15rem;
	}
	h1 {
		font-size: inherit;
		margin: 0;
	}
	.about,
	.ignored {
		margin: 0.25rem 0;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 0.35rem;
		margin: 0.25rem 0 0;
	}
	.tags .chip {
		margin: 0;
	}
	.about {
		max-width: 50rem;
		opacity: 0.85;
	}
	.ignored {
		color: #e8c070;
	}
	.machine {
		padding: 0.25rem 1rem 1rem;
	}
	.machine :global(.cabinet-applet) {
		margin-top: 0;
	}
	.wait {
		margin: 0;
		padding: 0.75rem 0;
	}
	.contents {
		padding: 0.5rem 1rem;
	}
	.folder {
		padding: 0 1rem;
	}
	.space {
		padding: 0 1rem 0.5rem;
	}
	.space summary {
		cursor: pointer;
		font-weight: 600;
		margin: 0.25rem 0;
	}
	.folder .contents {
		padding: 0.25rem 0 0.75rem;
	}
	.section {
		margin: 0.75rem 0 0.1rem;
		font-size: 0.95rem;
		font-weight: 600;
		opacity: 0.75;
	}
	li.root > a {
		font-weight: 600;
	}
	.contents li {
		margin: 0.35rem 0;
	}
	.note {
		display: block;
		opacity: 0.7;
		font-size: 13px;
		max-width: 50rem;
	}
	.picture {
		border: 1px solid #1f3a20;
		background: #000;
		cursor: zoom-in;
	}
	/* One size in the lists, cropped to fill; a machine's picture is cut around its name. */
	.picture.icon {
		width: 1.7em;
		height: 1.3em;
		object-fit: cover;
		margin-right: 0.35em;
		vertical-align: -0.3em;
	}
	.contents li:has(.picture.card) .picture.icon {
		display: none;
	}
	.contents li:has(.picture.card) {
		display: flow-root;
	}
	/* Above the text that wraps it, whose boxes run under the float and would take the pointer. */
	.picture.card {
		position: relative;
		z-index: 1;
		float: left;
		width: 7rem;
		height: 5.5rem;
		object-fit: cover;
		margin: 0.1rem 0.75rem 0.25rem 0;
	}
	/* The ones to start with: pictures in a grid, each over its name and the start of its note. */
	.contents.featured {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(13rem, 100%), 1fr));
		gap: 1.1rem 1rem;
		padding-bottom: 1rem;
	}
	.contents.featured li {
		margin: 0;
	}
	.featured .picture.card {
		display: block;
		float: none;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		margin: 0 0 0.35rem;
		cursor: pointer;
	}
	.featured .note {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		overflow: hidden;
	}
	.enlarged {
		position: fixed;
		z-index: 20;
		margin: 0;
		pointer-events: none;
		border: 1px solid #4f9a50;
		background: #000;
		color: #d8e8d8;
		box-shadow: 0 0.5rem 2rem rgb(0 0 0 / 0.8);
	}
	.enlarged h1 {
		color: #9fd89f;
		margin: 0;
		padding: 0.35rem 0.6rem 0.4rem;
		font-size: 1.9rem;
		line-height: 1.15;
	}
	.enlarged img {
		display: block;
		width: 100%;
	}
	.enlarged figcaption {
		padding: 0.45rem 0.6rem 0.55rem;
		font-size: 15px;
		line-height: 1.35;
		opacity: 0.85;
	}
	.enlarged figcaption span {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 5;
		line-clamp: 5;
		overflow: hidden;
	}
	.shot {
		display: block;
		max-width: 52rem;
		margin: 0.4rem 0 0.6rem;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
	.shot:disabled {
		cursor: default;
	}
	.credit {
		margin: -0.4rem 0 0.6rem;
		font-size: 12px;
		opacity: 0.7;
	}
	.shot img {
		display: block;
		max-width: 100%;
		max-height: 45vh;
		border: 1px solid #1f3a20;
	}
	@media (max-width: 700px) {
		.catalog,
		.catalog.closed {
			grid-template-columns: 1fr;
		}
		.edge {
			display: none;
		}
		.peek {
			left: 0;
		}
		aside {
			position: static;
			height: auto;
			border-right: 0;
			border-bottom: 1px solid #1f3a20;
		}
	}
</style>
