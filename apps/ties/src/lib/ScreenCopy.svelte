<script>
	// Copy screen and Copy clip for any machine's screens (screen-copy.js). The first of
	// `screens` is the one Copy screen copies; Copy clip copies from whichever one is dragged on.
	import { copyClip, copyScreen } from './screen-copy.js';

	/** @type {{ screens: () => import('./screen-copy.js').Screen[], compact?: boolean }} */
	let { screens, compact = false } = $props();

	let said = $state('');
	let picking = $state(false);
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let timer;

	/** @param {string} text */
	function say(text) {
		said = text;
		clearTimeout(timer);
		timer = setTimeout(() => (said = ''), 2500);
	}

	/** @param {Promise<'image' | 'text'>} copied */
	function report(copied) {
		copied.then(
			(how) => say(how === 'image' ? 'Copied' : 'Copied as text'),
			(e) => say(`Not copied: ${e instanceof Error ? e.message : String(e)}`)
		);
	}

	function whole() {
		const s = screens()[0];
		if (!s) return say('No screen on the page to copy');
		report(copyScreen(s));
	}

	function clip() {
		const list = screens();
		if (!list.length) return say('No screen on the page to copy');
		picking = true;
		copyClip(list, (copied) => {
			picking = false;
			if (copied) report(copied);
		});
	}
</script>

<span class="copy"
	><button
	type="button"
	data-keep-focus
	aria-label="Copy screen"
	title="Copy the whole screen to the clipboard as a PNG, at the machine's own pixels"
	onmousedown={(e) => e.preventDefault()}
	onclick={whole}>{compact ? '📷' : '📷 Copy screen'}</button
><button
	type="button"
	data-keep-focus
	aria-label="Copy clip"
	aria-pressed={picking}
	title="Drag out a rectangle on the screen to copy that part to the clipboard as a PNG, at the machine's own pixels. Escape cancels."
	onmousedown={(e) => e.preventDefault()}
	onclick={clip}>{compact ? '✂️' : '✂️ Copy clip'}</button
	>{#if said}<span class="said" role="status">{said}</span>{/if}</span
>

<style>
	.copy {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}
	.said {
		font-size: 0.85em;
		opacity: 0.85;
		white-space: nowrap;
	}
</style>
