<script>
	/**
	 * Arriving in MUD's Land, as Little Computer People's first disk asks who you are: a card over
	 * the console when MUD asks "By what name shall I call you?". A name, the persona's sex and a
	 * password, and how it sounds (GameSound.svelte): the music, and the two voices of the cast,
	 * yours and the narrator's, each with its speed and pitch to try. Enter gives them to the
	 * page, which types each answer as MUD asks for it.
	 */
	import { offerName } from './cast.svelte.js';
	import GameSound from './GameSound.svelte';

	/**
	 * @type {{
	 *   cast: import('./cast.svelte.js').Cast,
	 *   tty: import('./tty-voice.svelte.js').TtyVoice,
	 *   dance: import('./bus-dance.svelte.js').BusDance,
	 *   message?: string,
	 *   onenter: (a: { name: string, sex: string, password: string }) => void,
	 *   onskip: () => void
	 * }}
	 */
	let { cast, tty, dance, message = '', onenter, onskip } = $props();

	// Offered once as the card opens; editing it here is the card's own business.
	// svelte-ignore state_referenced_locally
	let name = $state(offerName(cast));
	let password = $state('');
	/** MUD's names are letters, and it reads only so many. */
	const NAME = /^[A-Za-z]{1,10}$/;
	const ok = $derived(NAME.test(name));

	/** @param {SubmitEvent} e */
	function submit(e) {
		e.preventDefault();
		if (!ok) return;
		onenter({ name, sex: cast.sex, password: password || name });
	}

	/** @param {HTMLElement} el */
	const focus = (el) => el.focus({ preventScroll: true });
</script>

<form class="arrival" aria-label="Arriving in MUD's Land" onsubmit={submit}>
	<h2>Who are you?</h2>
	<p class="lede">MUD asks before it lets you in. With Speech on you hear two voices: yours, saying what you type, and the narrator's, telling you what MUD says.</p>
	{#if message}<p class="message" role="alert">{message}</p>{/if}
	<div class="who">
		<label>Name <input {@attach focus} bind:value={name} maxlength="10" autocomplete="off" spellcheck="false" placeholder="Letters only" aria-invalid={!!name && !ok} /></label>
		<span class="sex" role="radiogroup" aria-label="Sex, as MUD asks it, so it can get the terms right: hero or heroine, witch or wizard">
			{#each [['m', 'Male'], ['f', 'Female']] as [v, label] (v)}
				<label><input type="radio" name="sex" value={v} checked={cast.sex === v} onchange={() => (cast.sex = v)} /> {label}</label>
			{/each}
		</span>
		<label>Password <input type="password" bind:value={password} maxlength="9" autocomplete="off" placeholder="Optional" aria-describedby="arrival-password" /></label>
		<span class="small" id="arrival-password">left empty, your name is the password</span>
	</div>
	<GameSound {dance} {tty} {cast} {name} />
	<div class="go">
		<button type="submit" class="enter" disabled={!ok}>▶ Enter the Land</button>
		<button type="button" class="skip" onclick={onskip}>I'll type it myself</button>
	</div>
</form>

<style>
	.arrival {
		--cast-accent: #f5c66a;
		/* In the console's own grid cell, over all of it, keys and all; the console grows to fit. */
		position: relative;
		grid-area: 1 / 1;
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
	.message {
		margin: 0;
		color: #f2a46b;
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 1rem;
	}
	.who input:not([type='radio']) {
		width: 8.5rem;
		font: inherit;
	}
	.sex {
		display: inline-flex;
		gap: 0.6rem;
	}
	.small {
		margin-left: -0.6rem;
		font-size: 0.8em;
		opacity: 0.7;
	}
	/* The call to action, as Zork's Play Zork: big, centered, with room above it. */
	.go {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.8rem;
		flex: none;
		padding-bottom: 1.2rem;
	}
	.enter {
		padding: 0.4em 1.6em;
		font: 700 1.15rem/1.2 system-ui, sans-serif;
		color: #1a1813;
		background: var(--cast-accent);
		border: none;
		border-radius: 8px;
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--cast-accent) 35%, transparent), 0 4px 14px rgb(0 0 0 / 0.5);
		cursor: pointer;
	}
	.enter:hover:enabled {
		filter: brightness(1.1);
	}
	.enter:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.enter:focus-visible,
	.skip:focus-visible {
		outline: 3px solid #fff;
		outline-offset: 3px;
	}
	/* The other way in: plainly a button, and plainly second. */
	.skip {
		padding: 0.3em 1.2em;
		font: 600 0.9rem/1.2 system-ui, sans-serif;
		color: var(--cast-accent);
		background: transparent;
		border: 1px solid var(--cast-accent);
		border-radius: 6px;
		cursor: pointer;
	}
	.skip:hover {
		background: color-mix(in srgb, var(--cast-accent) 15%, transparent);
	}
</style>
