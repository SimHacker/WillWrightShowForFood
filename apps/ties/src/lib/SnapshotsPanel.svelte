<script>
	// Snapshots of one machine: save, save and download, load, rename, replace, delete, download and upload, on the
	// shelf the machine pages share. The machine comes in through `take`, which hands over its
	// snapshot directory, and `put`, which loads one, so a machine in a worker fits as well as one
	// on the page.
	import { SHELF_CHANGED, snapshotShelf } from './snapshot-shelf.js';
	import { asParent, continueFrom, parentOf } from './snapshot-parent.js';

	/**
	 * @typedef {{ cycles: number, files: [string, Uint8Array][] }} Taken
	 * suggest: the name a save takes when the box is empty; label otherwise. entry: the catalog
	 * entry a save is listed under in the tree. picture: what the console or screen shows now, as
	 * PICTURE.svg or PICTURE.png, saved with the snapshot for the tree to show.
	 * @type {{ cartridge: string, label: string, suggest?: string, entry?: string, live: boolean, take: () => Promise<Taken>, put: (files: Map<string, Uint8Array>) => Promise<void>, picture?: () => Promise<[string, Uint8Array] | null>, unit?: string }}
	 */
	let { cartridge, label, suggest = '', entry = '', live, take, put, picture, unit = 'instructions' } = $props();

	/** The machine's snapshot directory, and its picture when it can draw one. */
	async function taken() {
		const got = await take();
		const pic = await picture?.().catch(() => null);
		return pic ? { cycles: got.cycles, files: [...got.files.filter(([path]) => !path.startsWith('PICTURE.')), pic] } : got;
	}

	/** @type {import('@wwsff/cabinet').SnapshotInfo[]} */
	let rows = $state([]);
	let name = $state('');
	let sel = $state('');
	let note = $state('');
	let where = $state('');
	let busy = $state(false);
	/** @type {HTMLInputElement | null} */
	let file = $state(null);

	/** A machine as the library sees one: it writes the files it was handed. @param {Taken} taken */
	const handed = (taken) => ({
		cycles: taken.cycles,
		/** @param {import('@wwsff/cabinet').MemoryStore} store */
		saveSnapshot(store) {
			for (const [path, bytes] of taken.files) store.put(path, bytes);
		},
		loadSnapshot() {}
	});

	async function lib() {
		const shelf = await snapshotShelf();
		where = shelf.where;
		return shelf.lib;
	}

	async function refresh() {
		const want = cartridge;
		const list = await (await lib()).list(want);
		if (want !== cartridge) return;
		rows = list;
		if (!list.some((r) => r.slug === sel)) sel = list[0]?.slug ?? '';
	}

	$effect(() => {
		void cartridge;
		refresh().catch((e) => (note = e?.message ?? String(e)));
	});

	/** Run one action, a note for what it did or what went wrong. @param {string} doing @param {() => Promise<string>} act */
	async function run(doing, act) {
		if (busy) return;
		busy = true;
		note = doing;
		try {
			note = await act();
			await refresh();
			dispatchEvent(new Event(SHELF_CHANGED));
		} catch (e) {
			note = e?.message ?? String(e);
		} finally {
			busy = false;
		}
	}

	/** The machine now, a new snapshot on the shelf, selected. */
	async function shelve() {
		const info = await (await lib()).create(handed(await taken()), { name: name || suggest || label, cartridge, entry, from: parentOf(cartridge) });
		continueFrom(cartridge, asParent(info));
		sel = info.slug;
		name = info.name;
		return info;
	}

	const save = () => run('Saving…', async () => `Saved ${(await shelve()).name}.`);

	const load = () =>
		run('Loading…', async () => {
			/** @type {import('@wwsff/cabinet').MemoryStore | null} */
			let got = null;
			const info = await (await lib()).load(sel, { cycles: 0, saveSnapshot() {}, loadSnapshot: (store) => (got = store) });
			if (!got) throw new Error('The snapshot is empty.');
			await put(/** @type {import('@wwsff/cabinet').MemoryStore} */ (got).files);
			continueFrom(cartridge, asParent(info));
			return `Loaded ${info.name}.`;
		});

	const rename = () =>
		run('Renaming…', async () => {
			const info = await (await lib()).rename(sel, name);
			sel = info.slug;
			name = info.name;
			return `Renamed to ${info.name}.`;
		});

	const replace = () =>
		run('Saving…', async () => {
			const info = await (await lib()).replace(sel, handed(await taken()), parentOf(cartridge));
			continueFrom(cartridge, asParent(info));
			return `Replaced ${info.name}.`;
		});

	function remove() {
		const row = rows.find((r) => r.slug === sel);
		if (!row || !confirm(`Delete snapshot “${row.name}”?`)) return;
		run('Deleting…', async () => {
			await (await lib()).remove(row.slug);
			return `Deleted ${row.name}.`;
		});
	}

	/** The browser's download of one snapshot's zip. @param {string} slug */
	async function deliver(slug) {
		const zip = await (await lib()).exportZip(slug);
		const url = URL.createObjectURL(new Blob([/** @type {BlobPart} */ (zip.bytes)], { type: 'application/zip' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = zip.name;
		a.click();
		URL.revokeObjectURL(url);
		return zip.name;
	}

	const download = () => run('Packing the zip…', async () => `Downloaded ${await deliver(sel)}.`);

	const saveDownload = () =>
		run('Saving…', async () => {
			const info = await shelve();
			note = 'Packing the zip…';
			return `Saved ${info.name}, downloaded ${await deliver(info.slug)}.`;
		});

	/** @param {Event & { currentTarget: HTMLInputElement }} event */
	function upload(event) {
		const input = event.currentTarget;
		const picked = input.files?.[0];
		input.value = '';
		if (!picked) return;
		run('Reading the zip…', async () => {
			const info = await (await lib()).importZip(new Uint8Array(await picked.arrayBuffer()), cartridge);
			sel = info.slug;
			name = info.name;
			return info.cartridge === cartridge ? `Uploaded ${info.name}.` : `Uploaded ${info.name}, a snapshot of ${info.cartridge}, so it is listed there.`;
		});
	}

	/** @param {import('@wwsff/cabinet').SnapshotInfo} row */
	function pick(row) {
		sel = row.slug;
		name = row.name;
		note = '';
	}

	const when = (/** @type {number} */ ms) => (ms ? new Date(ms).toLocaleString() : '');
</script>

<div class="snaps" role="group" aria-label="Snapshots">
	<div class="bar">
		<input class="name" bind:value={name} placeholder={suggest || label} aria-label="Snapshot name" />
		<button type="button" title="Save the machine now as a new snapshot" disabled={!live || busy} onclick={save}>Save</button>
		<button type="button" title="Save the machine now as a new snapshot, and download it as a zip" disabled={!live || busy} onclick={saveDownload}>Save + Download</button>
		<button type="button" title="Load the selected snapshot into this machine" disabled={!sel || !live || busy} onclick={load}>Load</button>
		<button type="button" title="Rename the selected snapshot to the name in the box" disabled={!sel || busy} onclick={rename}>Rename</button>
		<button type="button" title="Overwrite the selected snapshot with the machine now" disabled={!sel || !live || busy} onclick={replace}>Replace</button>
		<button type="button" title="Delete the selected snapshot" disabled={!sel || busy} onclick={remove}>Delete</button>
		<button type="button" title="Download the selected snapshot as a zip" disabled={!sel || busy} onclick={download}>Download</button>
		<button type="button" title="Upload a snapshot zip" disabled={busy} onclick={() => file?.click()}>Upload</button>
		<input bind:this={file} class="file" type="file" accept=".zip,application/zip" onchange={upload} />
	</div>
	<p class="note">{where}{note ? ` ${note}` : ''}</p>
	<ul class="list">
		{#each rows as row (row.slug)}
			<li>
				<button type="button" class={['snap', { on: sel === row.slug }]} aria-pressed={sel === row.slug} onclick={() => pick(row)}>
					{#if row.picture}<img class="picture" src={row.picture} alt="" />{/if}
					<span class="title">{row.name}</span>
					<span class="meta">{row.slug} · {when(row.time)} · {row.cycles.toLocaleString()} {unit}</span>
				</button>
			</li>
		{:else}
			<li class="note">No snapshots of {label} yet.</li>
		{/each}
	</ul>
</div>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
	}
	.name {
		width: 16em;
		font: inherit;
	}
	.file {
		display: none;
	}
	.note {
		margin: 0.3rem 0;
		opacity: 0.8;
		font-family: system-ui, sans-serif;
	}
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: 14em;
		overflow-y: auto;
	}
	.snap {
		display: flex;
		gap: 1em;
		align-items: baseline;
		width: 100%;
		text-align: left;
		font: inherit;
		background: none;
		color: inherit;
		border: 1px solid transparent;
		padding: 0.15rem 0.3rem;
		cursor: pointer;
	}
	.snap.on {
		border-color: currentColor;
	}
	.title {
		font-weight: bold;
	}
	.picture {
		align-self: center;
		width: 3.2em;
		height: 2.4em;
		object-fit: cover;
		object-position: left top;
		border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
	}
	.meta {
		opacity: 0.7;
	}
</style>
