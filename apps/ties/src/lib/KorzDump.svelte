<script>
	// The two dump buttons of every Korz panel. Copy puts the whole Korz tree, every branch open,
	// on the clipboard as one YAML document. Dump downloads it as a directory in a zip: a manifest,
	// the tree, a file per node's text, and the machine's snapshot when the page can take one
	// (packages/cabinet/KORZ-DUMP.md).
	import { dumpYaml, dumpZip } from '@wwsff/cabinet/korz/dump';

	/**
	 * machine names the dump: pdp7, apple2, ka10. info() adds what the page knows to the
	 * manifest. snapshot(), if given, is the page's Snapshots take.
	 * @typedef {{ cycles?: number, files: [string, Uint8Array][] }} Taken
	 * @type {{ machine: string, roots: () => import('@wwsff/cabinet/korz/inspect').KorzNode[], info?: (() => Record<string, unknown>) | null, snapshot?: (() => Taken | Promise<Taken>) | null }}
	 */
	let { machine, roots, info = null, snapshot = null } = $props();

	let busy = $state(false);
	let said = $state('');

	/** @param {number} n */
	const size = (n) => (n < 1024 ? `${n} bytes` : n < 1 << 20 ? `${(n / 1024).toFixed(1)} KB` : `${(n / (1 << 20)).toFixed(1)} MB`);

	/** @param {string} doing @param {() => Promise<string>} f */
	async function act(doing, f) {
		if (busy) return;
		busy = true;
		said = doing;
		try {
			said = await f();
		} catch (e) {
			said = `Failed: ${e instanceof Error ? e.message : String(e)}`;
		} finally {
			busy = false;
		}
	}

	// The walk runs before the first await, so the click still counts as the person's for the clipboard.
	const copy = () =>
		act('Walking the tree…', () => {
			const text = dumpYaml({ machine, roots: roots(), info: info?.() ?? {} });
			return navigator.clipboard.writeText(text).then(() => `Copied ${size(new TextEncoder().encode(text).length)} of YAML.`);
		});

	const download = () =>
		act('Packing the dump…', async () => {
			/** @type {Record<string, unknown>} */
			const extra = { ...info?.() };
			/** @type {Taken | null} */
			let snap = null;
			if (snapshot) {
				try {
					snap = await snapshot();
				} catch (e) {
					extra.snapshot_error = e instanceof Error ? e.message : String(e);
				}
			}
			const zip = await dumpZip({ machine, roots: roots(), info: extra, snapshot: snap });
			const url = URL.createObjectURL(new Blob([/** @type {BlobPart} */ (zip.bytes)], { type: 'application/zip' }));
			const a = document.createElement('a');
			a.href = url;
			a.download = zip.name;
			a.click();
			URL.revokeObjectURL(url);
			return `Downloaded ${zip.name}, ${size(zip.bytes.length)}.`;
		});
</script>

<span class="dump">
	<button type="button" disabled={busy} title="Copy the whole Korz tree, every branch open, to the clipboard as one YAML document" onclick={copy}>Copy YAML</button>
	<button
		type="button"
		disabled={busy}
		title="Download the Korz tree as a debug dump: a zip of manifest.yml, tree.yml, a file per node (the generated JavaScript as .js) and the machine's snapshot when there is one"
		onclick={download}>Dump</button
	>
	{#if said}<span class="said" aria-live="polite">{said}</span>{/if}
</span>

<style>
	.dump {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 0.5rem;
	}
	button {
		font: inherit;
		color: inherit;
		background: none;
		padding: 0 0.4em;
		border: 1px solid var(--term-edge, currentColor);
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.5;
		cursor: progress;
	}
	.said {
		opacity: 0.6;
	}
</style>
