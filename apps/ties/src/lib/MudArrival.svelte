<script>
	/**
	 * Arriving in MUD's Land, as Little Computer People's first disk asks who you are: a card over
	 * the console when MUD asks "By what name shall I call you?". A name, the persona's sex and a
	 * password, and the two voices of the cast (cast.svelte.js), yours and the narrator's, each
	 * with its speed and pitch to try. Enter gives them to the page, which types each answer as MUD
	 * asks for it.
	 */
	import { onMount } from 'svelte';
	import { TONE, startVoices, voice } from './voice.svelte.js';
	import { offerName } from './cast.svelte.js';

	/**
	 * @type {{
	 *   cast: import('./cast.svelte.js').Cast,
	 *   message?: string,
	 *   onenter: (a: { name: string, sex: string, password: string }) => void,
	 *   onskip: () => void
	 * }}
	 */
	let { cast, message = '', onenter, onskip } = $props();

	onMount(startVoices);

	// Offered once as the card opens; editing it here is the card's own business.
	// svelte-ignore state_referenced_locally
	let name = $state(offerName(cast));
	let password = $state('');
	/** MUD's names are letters, and it reads only so many. */
	const NAME = /^[A-Za-z]{1,10}$/;
	const ok = $derived(NAME.test(name));

	/** @type {{ role: import('./cast.svelte.js').Role, legend: string, sample: () => string }[]} */
	const PARTS = [
		{ role: 'you', legend: 'Your voice', sample: () => `I am ${name || 'here'}. Look.` },
		{ role: 'narrator', legend: 'The narrator', sample: () => 'Welcome! By what name shall I call you?' }
	];
	const TUNE = /** @type {const} */ (['rate', 'pitch']);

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
		<label>Password <input type="password" bind:value={password} maxlength="9" autocomplete="off" placeholder="Your name" /></label>
	</div>
	<div class="parts">
		{#each PARTS as part (part.role)}
			<fieldset>
				<legend>{part.legend}</legend>
				{#if voice.voices.length}
					<select
						aria-label={part.legend}
						value={cast[part.role].name}
						onchange={(e) => {
							cast.set(part.role, { name: e.currentTarget.value });
							cast.sample(part.role, part.sample());
						}}
					>
						<option value="">Default ({(part.role === 'you' ? cast.defaultYou() : cast.defaultNarrator())?.name ?? 'none'})</option>
						{#each voice.voices as v (v.voiceURI)}<option value={v.name}>{v.name}</option>{/each}
					</select>
				{:else}
					<p class="none">This browser has no voices to speak with.</p>
				{/if}
				{#each TUNE as k (k)}
					{@const t = TONE[k]}
					<label class="tune">
						<span>{t.label}</span>
						<input
							type="range"
							min={t.min}
							max={t.max}
							step={t.step}
							value={cast[part.role][k]}
							oninput={(e) => cast.set(part.role, { [k]: Number(e.currentTarget.value) })}
							onchange={() => cast.sample(part.role, part.sample())}
						/>
						<output>{cast[part.role][k].toFixed(2)}</output>
					</label>
				{/each}
				<button type="button" class="hear" onclick={() => cast.sample(part.role, part.sample())}>▶ Hear</button>
			</fieldset>
		{/each}
	</div>
	<div class="go">
		<button type="submit" class="enter" disabled={!ok}>Enter the Land</button>
		<button type="button" onclick={onskip}>I'll type it myself</button>
	</div>
</form>

<style>
	.arrival {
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
		color: #f5c66a;
	}
	.lede,
	.none {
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
	.parts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 0.5rem;
	}
	fieldset {
		margin: 0;
		padding: 0.3rem 0.6rem 0.5rem;
		border: 1px solid rgb(241 233 210 / 0.3);
		border-radius: 4px;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	legend {
		padding: 0 0.3rem;
		color: #f5c66a;
	}
	select {
		max-width: 100%;
		font: inherit;
	}
	.tune {
		display: grid;
		grid-template-columns: 3.2rem minmax(0, 1fr) 2.6em;
		align-items: center;
		gap: 0.4rem;
	}
	.tune input {
		width: 100%;
	}
	output {
		font-variant-numeric: tabular-nums;
	}
	.hear {
		align-self: flex-start;
	}
	.go {
		display: flex;
		gap: 0.6rem;
		align-items: center;
	}
	.enter {
		font-weight: 600;
	}
</style>
