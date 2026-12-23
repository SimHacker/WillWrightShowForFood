<script>
	/**
	 * How a game sounds, on its start card: Music and Speech checkboxes, each showing its controls
	 * only while it is ticked. Checkboxes, not toggle buttons: a box says plainly whether it is on,
	 * and stays quieter than the card's call to action. Music is the bus dance (its volume, style and tempo); speech
	 * is the console read aloud, by the game's cast of two voices (CastVoices.svelte), or one
	 * voice for a game without a cast. Both are kept as the outline's Dance and Console nodes keep them.
	 */
	import CastVoices from './CastVoices.svelte';
	import VoicePicker from '@hyperties/ui/VoicePicker.svelte';
	import VoiceTone from '@hyperties/ui/VoiceTone.svelte';
	import { STYLES } from './bus-dance.svelte.js';
	import { TEMPOS } from './dance-player.js';

	/**
	 * @type {{
	 *   dance: import('./bus-dance.svelte.js').BusDance,
	 *   tty: import('./tty-voice.svelte.js').TtyVoice,
	 *   cast?: import('./cast.svelte.js').Cast | null,
	 *   name?: string
	 * }}
	 */
	let { dance, tty, cast = null, name = '' } = $props();
</script>

<div class="sound">
	<div class="switches">
		<label class="switch" title="Music: the machine at work, played as music">
			<input
				type="checkbox"
				checked={dance.on}
				onchange={(e) => {
					dance.toggle();
					e.currentTarget.checked = dance.on;
				}}
			/>
			<span aria-hidden="true">🎵</span> Music
		</label>
		<label class="switch" title="Speech: what you type, and what the game says, read aloud">
			<input
				type="checkbox"
				checked={tty.speak}
				onchange={(e) => {
					tty.setSpeak(e.currentTarget.checked);
					e.currentTarget.checked = tty.speak;
				}}
			/>
			<span aria-hidden="true">🗣️</span> Speech
		</label>
	</div>
	{#if dance.on}
		<fieldset>
			<legend>Music</legend>
			<div class="row">
				<label
					>Volume
					<input type="range" min="0" max="1" step="0.05" value={dance.volume} oninput={(e) => (dance.volume = Number(e.currentTarget.value))} />
					<span class="num">{Math.round(dance.volume * 100)}%</span></label
				>
				<label
					>Style
					<select value={dance.style} onchange={(e) => dance.setStyle(/** @type {import('@wwsff/cabinet/dance').Style} */ (e.currentTarget.value))}>
						{#each STYLES as s (s.id)}<option value={s.id}>{s.label}</option>{/each}
					</select></label
				>
				<label
					>Tempo
					<select value={String(dance.bpm)} onchange={(e) => (dance.bpm = Number(e.currentTarget.value))}>
						{#each TEMPOS as bpm (bpm)}<option value={String(bpm)}>{bpm} beats a minute</option>{/each}
					</select></label
				>
			</div>
		</fieldset>
	{/if}
	{#if tty.speak}
		{#if cast}<CastVoices {cast} {name} />{:else}<div class="row"><VoicePicker /><VoiceTone /></div>{/if}
	{/if}
</div>

<style>
	.sound {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}
	.switches {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}
	.switches {
		gap: 0.4rem 1.4rem;
	}
	.switch {
		cursor: pointer;
	}
	.switch input {
		margin: 0;
		accent-color: var(--cast-accent, #9fe8a0);
		cursor: pointer;
	}
	fieldset {
		margin: 0;
		padding: 0.3rem 0.6rem 0.5rem;
		border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
		border-radius: 4px;
	}
	legend {
		padding: 0 0.3rem;
		color: var(--cast-accent, inherit);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 1rem;
	}
	label {
		display: inline-flex;
		align-items: center;
		gap: 0.4em;
	}
	select {
		font: inherit;
	}
	.num {
		min-width: 4ch;
		font-variant-numeric: tabular-nums;
	}
</style>
