<script>
	/**
	 * How a game sounds, on its start card: a Music switch and a Speech switch, each showing its
	 * controls only while it is on. Music is the bus dance (its volume, style and tempo); speech
	 * is the console read aloud, by the game's cast of two voices (CastVoices.svelte), or one
	 * voice for a game without a cast. Both are kept as the outline's Dance and Console nodes keep them.
	 */
	import CastVoices from './CastVoices.svelte';
	import VoicePicker from './VoicePicker.svelte';
	import VoiceTone from './VoiceTone.svelte';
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
		<button
			type="button"
			class="switch"
			aria-label="Music"
			aria-pressed={dance.on}
			title={dance.on ? 'Turn the music off' : 'Turn the music on: the machine at work, played as music'}
			onclick={() => dance.toggle()}
		>
			<span aria-hidden="true">🎵</span> Music <span class="state">{dance.on ? 'On' : 'Off'}</span>
		</button>
		<button
			type="button"
			class="switch"
			aria-label="Speech"
			aria-pressed={tty.speak}
			title={tty.speak ? 'Turn reading aloud off' : 'Turn reading aloud on: what you type, and what the game says'}
			onclick={() => tty.setSpeak(!tty.speak)}
		>
			<span aria-hidden="true">🗣️</span> Speech <span class="state">{tty.speak ? 'On' : 'Off'}</span>
		</button>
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
	/* The same size on or off. */
	.switch {
		box-sizing: border-box;
		min-width: 9.5em;
		padding: 0.35em 0.8em;
		font: inherit;
		font-weight: 600;
		text-align: left;
		border-radius: 4px;
		border: 1px solid color-mix(in srgb, currentColor 45%, transparent);
		background: transparent;
		color: inherit;
		cursor: pointer;
	}
	.switch[aria-pressed='true'] {
		background: var(--cast-accent, #9fe8a0);
		border-color: var(--cast-accent, #9fe8a0);
		color: #1a1813;
	}
	.state {
		display: inline-block;
		width: 2.2em;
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
