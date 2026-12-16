<script>
	/**
	 * Zork's start card, over the console while ITS boots and types :zork, as MUD's arrival card
	 * (MudArrival.svelte) is over MUD's: how it sounds (GameSound.svelte), and Play Zork, which
	 * puts the card away and gives the console the keys. A letter typed on the card does the same
	 * and goes to Zork.
	 */
	import GameSound from './GameSound.svelte';

	/**
	 * @type {{
	 *   cast: import('./cast.svelte.js').Cast,
	 *   tty: import('./tty-voice.svelte.js').TtyVoice,
	 *   dance: import('./bus-dance.svelte.js').BusDance,
	 *   ready: boolean,
	 *   onplay: (e?: KeyboardEvent) => void
	 * }}
	 */
	let { cast, tty, dance, ready, onplay } = $props();

	/** @param {HTMLElement} el */
	const focus = (el) => el.focus({ preventScroll: true });

	/** @param {KeyboardEvent} e */
	function onkeydown(e) {
		if (e.key === 'Escape') return onplay();
		const t = /** @type {HTMLElement} */ (e.target);
		if (t.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.key === ' ') return;
		e.preventDefault();
		onplay(e);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="start" aria-label="Starting Zork" {onkeydown}>
	<h2>Zork</h2>
	<p class="lede">
		The original Zork, written in MDL (<a href="https://github.com/MITDDC/zork" target="_blank" rel="noopener noreferrer">source on GitHub</a>). While the PDP-10 boots and starts it, choose how it sounds: the music is the machine at work, and with Speech on you hear
		two voices, yours saying what you type and the narrator's reading what Zork says.
	</p>
	<GameSound {dance} {tty} {cast} />
	<div class="go">
		<button type="button" class="play" {@attach focus} onclick={() => onplay()}>▶ Play Zork</button>
		<span class="ready" role="status">{ready ? 'Zork is waiting at West of House.' : 'ITS is starting Zork…'}</span>
	</div>
</section>

<style>
	.start {
		--cast-accent: #f5c66a;
		position: absolute;
		/* Over the console, short of its height grip. */
		inset: 0 0 0.75rem;
		z-index: 2;
		box-sizing: border-box;
		overflow: auto;
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.7rem 0.9rem;
		background: #1a1813;
		color: #f1e9d2;
		font: 0.85rem/1.3 system-ui, sans-serif;
		border-radius: 4px;
	}
	h2 {
		margin: 0;
		font-size: 1.15rem;
		color: var(--cast-accent);
	}
	.lede {
		margin: 0;
		opacity: 0.85;
	}
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
	}
	.play {
		font-weight: 600;
	}
	.ready {
		opacity: 0.8;
	}
</style>
