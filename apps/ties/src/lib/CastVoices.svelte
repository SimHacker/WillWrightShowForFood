<script>
	/**
	 * A game's two voices (cast.svelte.js), side by side: yours, saying what you type, and the
	 * narrator's, saying what the game prints; each its voice, and a Hear button left of its speed
	 * and pitch.
	 * On MUD's arrival card, and in the PDP-10's Console node while MUD or Zork runs.
	 */
	import { onMount } from 'svelte';
	import { TONE, startVoices, voice } from '@hyperties/ui/voice.svelte.js';

	/** @type {{ cast: import('./cast.svelte.js').Cast, name?: string }} */
	let { cast, name = '' } = $props();

	onMount(startVoices);

	/** @type {{ role: import('./cast.svelte.js').Role, legend: string, sample: () => string }[]} */
	const PARTS = [
		{ role: 'you', legend: 'Your voice', sample: () => (name || cast.player ? `I am ${name || cast.player}. Look.` : cast.sampleLine('you')) },
		{ role: 'narrator', legend: 'The narrator', sample: () => cast.sampleLine('narrator') }
	];
	const TUNE = /** @type {const} */ (['rate', 'pitch']);
</script>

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
			<div class="tunes">
				<button type="button" class="hear" onclick={() => cast.sample(part.role, part.sample())}>▶ Hear</button>
				{#each TUNE as k (k)}
					{@const t = TONE[k]}
					{@const normal = cast.normal(part.role)[k]}
					<label class="tune" title="{t.label}, {t.min} to {t.max}; {normal} is normal. Double-click to set it back.">
						<span>{t.label}</span>
						<input
							type="range"
							min={t.min}
							max={t.max}
							step={t.step}
							value={cast[part.role][k]}
							oninput={(e) => cast.set(part.role, { [k]: Number(e.currentTarget.value) })}
							onchange={() => cast.sample(part.role, part.sample())}
							ondblclick={() => {
								cast.set(part.role, { [k]: normal });
								cast.sample(part.role, part.sample());
							}}
						/>
						<output>{cast[part.role][k].toFixed(2)}</output>
					</label>
				{/each}
			</div>
		</fieldset>
	{/each}
</div>

<style>
	.parts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
		gap: 0.5rem;
	}
	fieldset {
		margin: 0;
		padding: 0.3rem 0.6rem 0.5rem;
		border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
		border-radius: 4px;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	legend {
		padding: 0 0.3rem;
		color: var(--cast-accent, inherit);
	}
	select {
		max-width: 100%;
		font: inherit;
	}
	.none {
		margin: 0;
		opacity: 0.85;
	}
	/* Hear to the left of both sliders, as tall as the two, so a part is three rows high. */
	.tunes {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.25rem 0.5rem;
	}
	.tune {
		grid-column: 2;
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
		grid-column: 1;
		grid-row: 1 / span 2;
	}
</style>
