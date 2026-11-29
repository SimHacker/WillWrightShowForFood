<script>
	/**
	 * Arriving in MUD's Land, as Little Computer People's first disk asks who you are: a card over
	 * the console when MUD asks "By what name shall I call you?". A name, the persona's sex and a
	 * password, and the two voices of the cast (CastVoices.svelte), yours and the narrator's, each
	 * with its speed and pitch to try. Enter gives them to the page, which types each answer as MUD
	 * asks for it.
	 */
	import { offerName } from './cast.svelte.js';
	import CastVoices from './CastVoices.svelte';

	/**
	 * @type {{
	 *   cast: import('./cast.svelte.js').Cast,
	 *   tty: import('./tty-voice.svelte.js').TtyVoice,
	 *   message?: string,
	 *   onenter: (a: { name: string, sex: string, password: string }) => void,
	 *   onskip: () => void
	 * }}
	 */
	let { cast, tty, message = '', onenter, onskip } = $props();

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
	<p class="lede">MUD asks before it lets you in. You will hear two voices: yours, saying what you type, and the narrator's, telling you what MUD says.</p>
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
	<CastVoices {cast} {name} />
	<div class="go">
		<button type="submit" class="enter" disabled={!ok}>Enter the Land</button>
		<button type="button" onclick={onskip}>I'll type it myself</button>
		<label class="speak"><input type="checkbox" checked={tty.speak} onchange={(e) => tty.setSpeak(e.currentTarget.checked)} /> Speak aloud</label>
	</div>
</form>

<style>
	.arrival {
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
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		align-items: center;
	}
	.enter {
		font-weight: 600;
	}
	.speak {
		margin-left: auto;
	}
</style>
