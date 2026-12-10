<script>
	import { StorageMount } from '@wwsff/cabinet';
	import Outline from './Outline.svelte';
	import { decodeTransfer, encodeTransfer, isRingsYaml, packWords, readRings, readRingsYaml } from '@wwsff/pixie';
	/**
	 * A ring area's controls, above its tree and 3D view, working on the word picked in both, in
	 * four sub-panels of the outline, each kept open or closed under idBase.
	 * Navigate: a compass, as in an adventure game; each direction is a move through the outline,
	 * dim where there is nowhere to go, and arrow keys on it move too.
	 * Views: the tree's and the 3D view's, each kind its own list, made, copied, renamed, deleted.
	 * Import and export: the outline as YAML (what the tree shows, with its comments), the whole
	 * area or the picked row, and the words as YAML, JSON or PIX, to files and back; copy and
	 * paste; and Titan, ring files kept by name on tiny-titan's /browser mount, where device 24
	 * finds them, sent and loaded back.
	 * Edit: what editing there is.
	 */
	/** @typedef {import('./ring-outline.svelte.js').Move} Move */
	/**
	 * @type {{
	 *   outline: import('./ring-outline.svelte.js').RingOutline,
	 *   label: string,
	 *   titanDir: string,
 *   idBase: string,
	 *   name?: (addr: number) => string,
	 *   implant?: ((image: any) => any) | null,
	 *   poke?: ((words: Map<number, number>) => number) | null,
	 * }}
	 */
	let { outline, label, titanDir, idBase, name = () => '', implant = null, poke = null } = $props();
	const uid = $props.id();

	let note = $state('');
	let viewName = $state('');
	/** @type {HTMLInputElement | undefined} */
	let fileInput = $state();
	/** @type {{ kind: import('@wwsff/pixie').ViewKind, label: string, pane: string, start: string, loses: string }[]} */
	const VIEW_SORTS = [
		{ kind: 'tree', label: 'Tree', pane: 'tree', start: 'all open', loses: 'its opens and closes' },
		{ kind: '3d', label: '3D', pane: '3D view', start: 'turned as the panel starts', loses: 'its camera' }
	];
	const o = (/** @type {number} */ n, w = 5) => (n ?? 0).toString(8).padStart(w, '0');
	const here = $derived(outline.current);

	/** @type {{ move: Move, glyph: string, name: string, keys: string, shortcut: string }[]} */
	const compass = [
		{ move: 'top', glyph: '⇱', name: 'Top', keys: 'Home', shortcut: 'Home' },
		{ move: 'prev', glyph: '↑', name: 'Previous', keys: 'Up', shortcut: 'ArrowUp' },
		{ move: 'back', glyph: '↶', name: 'Back', keys: 'Backspace', shortcut: 'Backspace' },
		{ move: 'out', glyph: '←', name: 'Out', keys: 'Left', shortcut: 'ArrowLeft' },
		{ move: 'pick', glyph: '◉', name: 'Here', keys: 'Enter', shortcut: 'Enter' },
		{ move: 'in', glyph: '→', name: 'In', keys: 'Right', shortcut: 'ArrowRight' },
		{ move: 'bottom', glyph: '⇲', name: 'Bottom', keys: 'End', shortcut: 'End' },
		{ move: 'next', glyph: '↓', name: 'Next', keys: 'Down', shortcut: 'ArrowDown' },
		{ move: 'forward', glyph: '↷', name: 'Forward', keys: 'Shift+Backspace', shortcut: 'Shift+Backspace' }
	].map((c) => /** @type {any} */ (c));
	const what = {
		top: 'the first row',
		prev: 'the row before, at this level',
		back: 'where you were before',
		out: 'what this is in',
		pick: 'show it in memory and the 3D view',
		in: 'open it and go to its first row',
		bottom: 'the last row',
		next: 'the row after, at this level',
		forward: 'where you went next'
	};
	/** @param {string} m */
	function dest(m) {
		if (m === 'pick') return here && here.addr >= 0 && !here.ghost ? here : null;
		return outline.targetRow(/** @type {Move} */ (m));
	}
	/** @param {string} m */
	function act(m) {
		if (m === 'pick') {
			if (here) outline.go(outline.selIndex, 'click');
			return;
		}
		outline.move(/** @type {Move} */ (m), 'click');
	}
	/** @param {KeyboardEvent} e */
	function compassKey(e) {
		const m = e.altKey && e.key === 'ArrowLeft' ? 'back' : e.altKey && e.key === 'ArrowRight' ? 'forward' : e.key === 'Backspace' ? (e.shiftKey ? 'forward' : 'back') : { Home: 'top', End: 'bottom', ArrowUp: 'prev', ArrowDown: 'next', ArrowLeft: 'out', ArrowRight: 'in', Enter: 'pick' }[e.key];
		if (!m || (e.key === 'Enter' && e.target instanceof HTMLButtonElement)) return;
		e.preventDefault();
		act(m);
	}
	/** @param {string} m */
	function sayMove(m) {
		const r = dest(m);
		const c = compass.find((x) => x.move === m);
		return r ? `${c.name}: ${r.title}${r.addr >= 0 ? ` at ${o(r.addr)}` : ''}` : `${c.name}: nowhere to go`;
	}

	function download(text, type, file) {
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([text], { type }));
		a.download = file;
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
		note = `Saved ${file}.`;
	}
	const base = $derived(label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rings');
	/** @param {'outline' | 'node' | 'words' | 'json' | 'pix'} kind */
	function save(kind) {
		try {
			const img = outline.image;
			if (!img) throw new Error('No structure yet.');
			if (kind === 'outline') return download(outline.yaml({ label }), 'text/yaml', `${base}.outline.yml`);
			if (kind === 'node') return download(outline.yaml({ label, selected: true }), 'text/yaml', `${base}-${o(here?.addr ?? 0)}.yml`);
			if (kind === 'words')
				return download(
					[`beg: '${o(img.beg)}'`, `end: '${o(img.end)}'`, `savins: '${o(img.savins, 6)}'`, 'words:', ...img.words.map((w, i) => `  - '${o(w, 6)}'  # ${o(img.beg + i)}`), ''].join('\n'),
					'text/yaml',
					`${base}.words.yml`
				);
			if (kind === 'json') return download(`${JSON.stringify({ beg: o(img.beg), end: o(img.end), savins: o(img.savins, 6), words: img.words.map((w) => o(w, 6)) })}\n`, 'application/json', `${base}.json`);
			download(packWords(encodeTransfer(img)), 'application/octet-stream', `${base}.pix`);
		} catch (err) {
			note = err.message;
		}
	}

	/** Puts a ring file, of any kind we write, into the machine. @param {string | Uint8Array} input @param {string} from */
	function take(input, from) {
		const text = typeof input === 'string' ? input : new TextDecoder().decode(input.slice(0, 4096));
		if (isRingsYaml(text)) {
			const y = readRingsYaml(typeof input === 'string' ? input : new TextDecoder().decode(input));
			const warn = [y.conflicts.length ? `${y.conflicts.length} addresses listed twice, the last kept` : '', y.missing && y.kind === 'outline' ? `${o(y.missing, 0)} words of the area not listed, taken as 0` : ''].filter(Boolean).join('; ');
			if (y.kind === 'words') {
				if (!poke) throw new Error('This program has no ring area to write into.');
				const n = poke(y.words);
				note = `${from}: wrote ${o(n, 0)} words${warn ? `; ${warn}` : ''}.`;
				return;
			}
			if (!y.image) throw new Error('The YAML names no area.');
			if (!implant) throw new Error("This program can't take a ring file into core yet.");
			const placed = implant(y.image);
			outline.adoptViews(y.views);
			note = `${from}: ${o(placed.words.length, 0)} words at ${o(placed.beg)}${warn ? `; ${warn}` : ''}.`;
			return;
		}
		if (!implant) throw new Error("This program can't take a ring file into core yet.");
		const placed = implant(readRings(input));
		note = `${from}: ${o(placed.words.length, 0)} words at ${o(placed.beg)}.`;
	}
	/** @param {Event & { currentTarget: HTMLInputElement }} e */
	async function choose(e) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!file) return;
		try {
			take(new Uint8Array(await file.arrayBuffer()), file.name);
		} catch (err) {
			note = `${file.name}: ${err.message}`;
		}
	}
	/** @param {boolean} selected */
	async function copy(selected) {
		try {
			await navigator.clipboard.writeText(outline.yaml({ label, selected }));
			note = selected ? `Copied ${here?.title ?? 'the row'} and what's under it.` : 'Copied the whole outline.';
		} catch (err) {
			note = `Copy: ${err.message}`;
		}
	}
	async function paste() {
		try {
			take(await navigator.clipboard.readText(), 'Pasted');
		} catch (err) {
			note = `Paste: ${err.message}`;
		}
	}

	// Titan: tiny-titan's /browser mount, three bytes a word in local storage.
	const titan = new StorageMount(globalThis.localStorage);
	let titanName = $state('');
	/** @type {string[]} */
	let titanFiles = $state([]);
	let titanPick = $state('');
	async function titanList() {
		try {
			titanFiles = (await titan.list(titanDir)).filter((f) => f.endsWith('.pix'));
		} catch {
			titanFiles = [];
		}
	}
	$effect(() => {
		void titanDir;
		titanList();
	});
	const fileName = (/** @type {string} */ n) => `${n.trim().toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/\.pix$/, '')}.pix`;
	async function titanSend() {
		try {
			const img = outline.image;
			if (!img) throw new Error('No structure yet.');
			const file = fileName(titanName || base);
			await titan.write(`${titanDir}/${file}`, Uint32Array.from(encodeTransfer(img)));
			titanPick = file;
			await titanList();
			note = `Sent to Titan: /browser/${titanDir}/${file}, ${o(img.words.length, 0)} words.`;
		} catch (err) {
			note = `Titan: ${err.message}`;
		}
	}
	async function titanLoad() {
		try {
			const words = await titan.read(`${titanDir}/${titanPick}`);
			if (!words) throw new Error(`no file ${titanPick}`);
			if (!implant) throw new Error("This program can't take a ring file into core yet.");
			const placed = implant(decodeTransfer(Array.from(words)));
			note = `Loaded from Titan: ${titanPick}, ${o(placed.words.length, 0)} words at ${o(placed.beg)}.`;
		} catch (err) {
			note = `Titan: ${err.message}`;
		}
	}
	async function titanDelete() {
		try {
			await titan.delete(`${titanDir}/${titanPick}`);
			note = `Deleted ${titanPick} from Titan.`;
			titanPick = '';
			await titanList();
		} catch (err) {
			note = `Titan: ${err.message}`;
		}
	}
</script>

<div class="ring-controls">
	<Outline id="{idBase}-navigate" title="Navigate" hint="Move through the outline as in an adventure game: Up and Down along a level, Left out, Right in, Top, Bottom, Back and Forward" summary={here ? here.title : 'nothing picked'} opened>
		<div class="panel">
			<!-- Arrow keys on the compass move through the outline, as they do in the tree. -->
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<div class="compass" role="group" aria-label="Move through the outline" aria-describedby="{uid}-keys" onkeydown={compassKey}>
				{#each compass as c (c.move)}
					{@const r = dest(c.move)}
					<button type="button" class="chip dir {c.move}" disabled={!r} aria-label={sayMove(c.move)} aria-keyshortcuts={c.shortcut} title="{c.name}: {what[c.move]}{r ? `, ${r.title}` : ' (nowhere to go)'}. Key: {c.keys}" onclick={() => act(c.move)}
						><span aria-hidden="true">{c.glyph}</span><span class="dir-name">{c.name}</span></button
					>
				{/each}
			</div>
			<div class="move-side">
				<p class="here" aria-live="polite">
					{#if here}<b>{here.title}</b>{#if here.addr >= 0}<span class="addr">&nbsp;{o(here.addr)}{name(here.addr) ? ` ${name(here.addr)}` : ''}</span>{/if}<br /><span class="note">{here.note}</span>{:else}<span class="note">Nothing picked yet.</span>{/if}
				</p>
				<div class="bar">
					<button type="button" class="chip" disabled={!here?.expandable} title="Open everything under the picked row (Shift+Space in the tree)" onclick={() => here && outline.setAll(here, true)}>Open all under</button>
					<button type="button" class="chip" disabled={!here?.expandable} title="Close everything under the picked row" onclick={() => here && outline.setAll(here, false)}>Close all under</button>
				</div>
				<p id="{uid}-keys" class="note">Arrows on the compass or in the tree: Up and Down along a level, Left out, Right in. Home, End. Backspace goes back, Shift+Backspace forward.</p>
			</div>
		</div>
	</Outline>

	<Outline id="{idBase}-views" title="Views" hint="Named views of the structure: the tree's opens, closes and row, the 3D view's camera and pick" summary="Tree: {outline.shown.tree || 'as it starts'} · 3D: {outline.shown['3d'] || 'as it starts'}" opened>
		<div class="panel column">
			<div class="bar">
				<input class="view-name" bind:value={viewName} placeholder="Name" aria-label="Name for a new view, or for the view shown" />
			</div>
			{#each VIEW_SORTS as sort (sort.kind)}
				{@const views = outline.ofKind(sort.kind)}
				{@const shown = outline.shown[sort.kind]}
				<div class="bar" role="group" aria-label="{sort.label} views">
					<span class="lead">{sort.label}</span>
					<select aria-label="The view the {sort.pane} shows" value={shown} onchange={(e) => outline.show(e.currentTarget.value)} disabled={!views.length}>
						{#if !views.length}<option value="">As it starts: {sort.start}</option>{/if}
						{#each views as v (v.name)}<option value={v.name}>{v.name}</option>{/each}
					</select>
					<button type="button" class="chip" aria-label="New {sort.label} view" title="A new {sort.label} view, {sort.start}" onclick={() => outline.addView(sort.kind, viewName || sort.label)}>New</button>
					<button type="button" class="chip" aria-label="Copy the {sort.label} view" title="A new {sort.label} view, a copy of this one, to change without losing it" onclick={() => outline.addView(sort.kind, viewName || `${shown || sort.label} copy`, true)}>Copy</button>
					<button type="button" class="chip" aria-label="Rename the {sort.label} view" disabled={!shown || !viewName.trim()} title="Give the {sort.label} view shown the name typed" onclick={() => outline.renameView(shown, viewName)}>Rename</button>
					<button type="button" class="chip" aria-label="Delete the {sort.label} view" disabled={!shown} title="Delete the {sort.label} view shown: {sort.loses} go for good" onclick={() => outline.removeView(shown)}>Delete</button>
				</div>
			{/each}
			<p class="note">A tree view is what you opened and closed and the row picked; a 3D view is how you turned, zoomed and panned it, whether it spins, and the word picked. Each keeps itself as you go, and they all go out with Outline YAML and come back with it.</p>
		</div>
	</Outline>

	<Outline id="{idBase}-io" title="Import and export" hint="The ring area in and out: files in several formats, the clipboard, and Titan" summary={note || `files, clipboard, Titan${titanFiles.length ? ` (${titanFiles.length} kept)` : ''}`} opened>
		<div class="panel column">
			<div class="bar" role="group" aria-label="Export to a file">
				<span class="lead">Export</span>
				<button type="button" class="chip" title="The whole outline as YAML, as the tree shows it, with its comments, the words it doesn't show, and the views" onclick={() => save('outline')}>Outline YAML</button>
				<button type="button" class="chip" disabled={!here} title="The picked row and what's under it, as YAML; edit its words and import or paste it back" onclick={() => save('node')}>Picked row YAML</button>
				<button type="button" class="chip" title="The area's words, one a line, as YAML" onclick={() => save('words')}>Words YAML</button>
				<button type="button" class="chip" title="The area's words as JSON" onclick={() => save('json')}>JSON</button>
				<button type="button" class="chip" title="The PIX transfer stream, what the Titan link carries" onclick={() => save('pix')}>PIX</button>
			</div>
			<div class="bar" role="group" aria-label="Import from a file">
				<span class="lead">Import</span>
				<button type="button" class="chip" disabled={!implant && !poke} title={implant ? 'Read a ring file, outline YAML, words YAML, JSON or PIX, into the machine' : "This program can't take a ring file into core yet"} onclick={() => fileInput?.click()}>File…</button>
				<input bind:this={fileInput} type="file" accept=".yml,.yaml,.json,.pix" onchange={choose} hidden />
			</div>
			<div class="bar" role="group" aria-label="Clipboard">
				<span class="lead">Clipboard</span>
				<button type="button" class="chip" disabled={!here} title="Copy the picked row and what's under it as YAML" onclick={() => copy(true)}>Copy row</button>
				<button type="button" class="chip" title="Copy the whole outline as YAML" onclick={() => copy(false)}>Copy all</button>
				<button type="button" class="chip" disabled={!implant && !poke} title="Paste outline YAML: a row's words go back to their addresses, a whole outline replaces the area" onclick={paste}>Paste</button>
			</div>
			<div class="bar" role="group" aria-label="Titan">
				<span class="lead">Titan</span>
				<input class="titan-name" bind:value={titanName} placeholder={base} aria-label="Name to keep it under on Titan" />
				<button type="button" class="chip" title="Keep the ring area on Titan under this name: the PIX stream on tiny-titan's /browser mount, in this browser" onclick={titanSend}>Send</button>
				<select bind:value={titanPick} aria-label="Ring files on Titan">
					<option value="">{titanFiles.length ? 'Ring files on Titan…' : 'None on Titan yet'}</option>
					{#each titanFiles as f (f)}<option value={f}>{f}</option>{/each}
				</select>
				<button type="button" class="chip" disabled={!titanPick || !implant} title="Load the picked file from Titan into the machine's ring area" onclick={titanLoad}>Load</button>
				<button type="button" class="chip" disabled={!titanPick} title="Delete the picked file from Titan" onclick={titanDelete}>Delete</button>
				<button type="button" class="chip" disabled title="A Titan on a server, shared between browsers: planned (TINY-TITAN.md, A real server)">Server</button>
			</div>
			<p class="note">Titan keeps files at /browser/{titanDir}/ in this browser, where a program reaches them through tiny-titan's file device.</p>
			<p class="status" role="status">{note}</p>
		</div>
	</Outline>

	<Outline id="{idBase}-edit" title="Edit" hint="Change the words of the structure" summary="copy, edit, paste for now">
		<p class="note">For now: copy a row, change its words in the YAML, paste it back. An editor for the picked word, in the tree and the 3D view, comes next.</p>
	</Outline>
</div>

<style>
	.ring-controls {
		font: 0.75rem ui-monospace, monospace;
		display: grid;
		gap: 0.35rem;
	}
	.panel {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 0.8rem;
		align-items: flex-start;
		padding: 0.2rem 0;
	}
	.panel.column {
		flex-direction: column;
		align-items: stretch;
	}
	.compass {
		display: grid;
		grid-template-columns: repeat(3, 5.6em);
		gap: 2px;
	}
	.dir {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.1rem 0;
		line-height: 1.1;
	}
	.dir span[aria-hidden] {
		font-size: 1.05rem;
	}
	.dir-name {
		font-size: 0.65rem;
	}
	.dir:disabled {
		opacity: 0.28;
	}
	.dir.pick {
		color: #ff9800;
	}
	.move-side {
		flex: 1 1 18rem;
		min-width: 0;
	}
	.here {
		margin: 0 0 0.3rem;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
		flex: 1 1 auto;
	}
	.lead {
		width: 5.5em;
		opacity: 0.6;
	}
	.titan-name,
	.view-name {
		width: 12ch;
		font: inherit;
	}
	select {
		font: inherit;
	}
	.note {
		margin: 0.1rem 0;
		opacity: 0.55;
	}
	.addr {
		opacity: 0.6;
	}
	.status {
		margin: 0;
		min-height: 1.2em;
	}
</style>
