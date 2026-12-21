<script>
	// One line over the machine about the snapshot the address asked for: fetching, opened, or why
	// it couldn't be. A snapshot from this browser's own shelf is only mentioned when it fails.
	import { SNAPSHOT_ASKED, sharedHash, snapshotAsked } from './snapshot-shelf.js';

	/** @type {{ state: 'loading' | 'loaded' | 'failed', name: string, message: string } | null} */
	let told = $state(null);
	const shown = $derived(told && (told.state === 'failed' || sharedHash(snapshotAsked())) ? told : null);

	/** @param {Event} e */
	const hear = (e) => (told = /** @type {CustomEvent} */ (e).detail);

	$effect(() => {
		addEventListener(SNAPSHOT_ASKED, hear);
		return () => removeEventListener(SNAPSHOT_ASKED, hear);
	});
</script>

<div role="status">
	{#if shown}
		<p class={{ failed: shown.state === 'failed' }}>
			{#if shown.state === 'loading'}Fetching the shared snapshot…
			{:else if shown.state === 'loaded'}Opened the shared snapshot “{shown.name}”. This is your own copy: nothing you do changes the original.
			{:else}Couldn't open the snapshot in this link. {shown.message}{/if}
			{#if shown.state !== 'loading'}<button type="button" aria-label="Dismiss" onclick={() => (told = null)}>✕</button>{/if}
		</p>
	{/if}
</div>

<style>
	p {
		margin: 0.25rem 1rem;
	}
	.failed {
		color: #e8c070;
	}
	button {
		font: inherit;
		background: none;
		border: 0;
		color: inherit;
		cursor: pointer;
	}
</style>
