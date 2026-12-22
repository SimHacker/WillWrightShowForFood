<script>
	// Record, replay, keep and download, for any machine page's MachineTape (machine-tape.svelte.js).
	import { packZip, MemoryStore } from '@wwsff/cabinet';
	import { SHELF_CHANGED, snapshotShelf } from './snapshot-shelf.js';
	import { pageReplay } from './page-state.svelte.js';

	/**
	 * cartridge, entry: as SnapshotsPanel has them. name: what a recording is called when the box
	 * is empty. picture: what the screen shows, for the shelf.
	 * @type {{ tape: import('./machine-tape.svelte.js').MachineTape, cartridge: string, entry?: string, name: string, live: boolean, why?: string }}
	 */
	let { tape, cartridge, entry = '', name, live, why = '' } = $props();

	let called = $state('');
	let busy = $state(false);
	const title = $derived(called.trim() || name);
	const recording = $derived(tape.mode === 'recording');
	const playing = $derived(tape.mode === 'playing');

	/** @param {() => Promise<string>} act */
	async function run(act) {
		busy = true;
		try {
			tape.note = await act();
		} catch (e) {
			tape.note = e instanceof Error ? e.message : String(e);
		} finally {
			busy = false;
		}
	}

	const keep = () =>
		run(async () => {
			const files = tape.files;
			const { lib } = await snapshotShelf();
			const info = await lib.create(
				{
					cycles: tape.have?.recording.length ?? 0,
					saveSnapshot: (/** @type {MemoryStore} */ store) => files.forEach(([path, bytes]) => store.put(path, bytes)),
					loadSnapshot() {}
				},
				{ name: title, cartridge, entry }
			);
			dispatchEvent(new Event(SHELF_CHANGED));
			return `Kept as ${info.name}, in Snapshots. Loading it brings the recording back.`;
		});

	const download = () =>
		run(async () => {
			const store = new MemoryStore();
			for (const [path, bytes] of tape.files) store.put(path, bytes);
			const url = URL.createObjectURL(new Blob([/** @type {BlobPart} */ (await packZip(store))], { type: 'application/zip' }));
			const a = document.createElement('a');
			a.href = url;
			a.download = `${title.replace(/[^\w-]+/g, '-').toLowerCase()}.zip`;
			a.click();
			URL.revokeObjectURL(url);
			return `Downloaded ${a.download}. Upload it in Snapshots, then Load.`;
		});
</script>

{#if why}
	<p class="note">{why}</p>
{:else}
	<div class="tape">
		<p class="keys" data-demo-control>
			<button type="button" class:rec={recording} disabled={!recording && (!live || tape.mode !== 'idle')} onclick={() => (recording ? tape.stop() : tape.record(title))}
				>{recording ? '⏹ Stop recording' : '⏺ Record'}</button
			>
			<button type="button" disabled={!playing && (!live || tape.mode !== 'idle' || !tape.have)} onclick={() => (playing ? tape.stop() : tape.replay())}>{playing ? '⏹ Stop' : '▶ Replay'}</button>
			<button type="button" disabled={busy || tape.mode !== 'idle' || !tape.have} onclick={keep}>Keep</button>
			<button type="button" disabled={busy || tape.mode !== 'idle' || !tape.have} onclick={download}>Download</button>
		</p>
		<p class="keys">
			<label>Name <input type="text" bind:value={called} placeholder={name} /></label>
			<label title="On, a replay shows the page as it was recorded, and puts yours back at the end. Off, it plays the machine alone."
				><input type="checkbox" checked={pageReplay.follow} onchange={(e) => pageReplay.setFollow(e.currentTarget.checked)} /> Replay page changes</label
			>
		</p>
		<p class="note" aria-live="polite">{tape.note || 'A recording starts from the machine as it is now, and keeps what you do to it and to this page.'}{tape.have && tape.mode === 'idle' ? ` In hand: ${tape.about}.` : ''}</p>
	</div>
{/if}

<style>
	.tape {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.keys {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
		margin: 0;
	}
	.note {
		margin: 0;
		opacity: 0.8;
	}
	.rec {
		color: #ff8a80;
	}
</style>
