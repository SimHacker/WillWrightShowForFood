<script>
	/**
	 * Two MacLisps on ITS, the console's and MERLIN's on a terminal of its own, casting changes of
	 * number base at each other (lisp-duel.svelte.js). Each side shows what its Lisp counts in,
	 * read out of its memory; a spell is typed at the other's terminal, and so is anything you write.
	 */
	import Outline from './Outline.svelte';
	import TextConsole from './TextConsole.svelte';
	import { COUNTER, LispDuel, SPELLS, SUM, WEAK } from './lisp-duel.svelte.js';
	import { pdp10 } from './pdp10.svelte.js';

	/** @type {{ move?: (id: string, to: string | number) => void }} */
	let { move } = $props();

	const duel = new LispDuel();
	const sides = [
		{ me: duel.here, other: duel.there },
		{ me: duel.there, other: duel.here }
	];
	let lines = $state(['', '']);
	const summary = $derived(duel.ready ? sides.map(({ me }) => `${me.name}: reads ${me.ibase}, prints ${me.base}`).join(' · ') : '');

	/** @param {number} i */
	function send(i) {
		const text = lines[i].trim();
		if (!text) return;
		sides[i].other.type(`${text}\r`);
		lines[i] = '';
	}

	/** Watch while the panel is open. */
	function watched() {
		pdp10.watch('duel', { worlds: true });
		return () => {
			duel.stop();
			pdp10.watch('duel', null);
		};
	}
</script>

<Outline id="pdp10-duel" {move} title="Lisp Duel" hint="Two Lisps on two terminals of one PDP-10, casting changes of number base at each other" {summary}>
	<div {@attach watched}>
		<p class="note">
			MacLisp reads numbers in the base <code>IBASE</code> and prints them in the base <code>BASE</code>, and any program can change either. A spell here is a line typed at the other Lisp's terminal, for it to
			evaluate. The way back has a catch: 10 is always the base it is read in.
		</p>
		{#if !pdp10.running}
			<p class="note">The KA10 is not running.</p>
		{:else if !duel.terminal}
			<p><button type="button" disabled={!duel.here.world} onclick={() => duel.summon()}>🧙 Summon a second Lisp</button> <span class="note">{duel.here.world ? 'MERLIN logs in on TTY 1 of the same ITS' : 'when the console is at its Lisp'}</span></p>
		{:else}
			{#if duel.terminal.phase}<p class="note" role="status">{duel.terminal.phase}…</p>{/if}
			<div class="sides">
				{#each sides as { me, other }, i (me.tty)}
					<section class:cursed={me.cursed} aria-label={me.name}>
						<h4>{me.name} <span class="note">{me.tty ? `TTY ${me.tty}` : 'the console'}</span></h4>
						<dl>
							<div><dt>IBASE</dt><dd>{me.ibase || '–'}</dd><dd class="note">you type 10, it reads {me.hears}</dd></div>
							<div><dt>BASE</dt><dd>{me.base || '–'}</dd><dd class="note">ten prints as {me.says}</dd></div>
						</dl>
						<p class="note">Cast on {other.name}:</p>
						<div class="spells">
							{#each SPELLS as s (s.id)}<button type="button" disabled={!duel.ready || duel.dueling} title="{s.line}: {s.about}" onclick={() => duel.cast(me, other, s)}>{s.name}</button>{/each}
						</div>
						<p class="note">For itself:</p>
						<div class="spells">
							<button type="button" disabled={!duel.ready || duel.dueling} title="Add ten and ten, as it reads and prints them" onclick={() => me.type(`${SUM}\r`)}><code>{SUM}</code></button>
							{#each [WEAK, COUNTER] as s (s.id)}<button type="button" disabled={!duel.ready || duel.dueling} title="{s.name}: {s.about}" onclick={() => duel.cast(me, me, s)}><code>{s.line}</code></button>{/each}
						</div>
						<form
							onsubmit={(e) => {
								e.preventDefault();
								send(i);
							}}
						>
							<input bind:value={lines[i]} placeholder="(list base ibase)" aria-label="An expression for {other.name} to evaluate" autocapitalize="off" autocomplete="off" spellcheck="false" />
							<button type="submit" disabled={!duel.ready}>Eval in {other.name}</button>
						</form>
					</section>
				{/each}
			</div>
			<p>
				{#if duel.dueling}<button type="button" onclick={() => duel.stop()}>Stop the duel</button>
				{:else}<button type="button" disabled={!duel.ready} onclick={() => duel.duel()}>⚔️ Duel: they take turns</button>{/if}
			</p>
			{#if duel.log.length}
				<ol class="log" aria-live="polite">{#each duel.log.slice(-8) as l, i (duel.log.length - i)}<li>{l}</li>{/each}</ol>
			{/if}
			<TextConsole tty={duel.terminal.tty} label="{duel.there.name}'s terminal, TTY 1" look="paper" rows={12} wrap={false} speaks={false} heightKey="lisp-duel-tty" />
		{/if}
	</div>
</Outline>

<style>
	.note {
		opacity: 0.75;
	}
	.sides {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
		gap: 0.8rem;
		margin-bottom: 0.8rem;
	}
	section {
		padding: 0.6rem 0.8rem;
		border: 2px solid color-mix(in srgb, currentColor 30%, transparent);
		border-radius: 6px;
	}
	section.cursed {
		border-color: #c5f;
	}
	h4,
	p,
	dl {
		margin: 0 0 0.5rem;
	}
	dl div {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
	}
	dt {
		width: 4rem;
		font: bold 0.85rem ui-monospace, monospace;
	}
	dd {
		margin: 0;
	}
	dt + dd {
		min-width: 4rem;
		font: bold 1.3rem ui-monospace, monospace;
	}
	.spells {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 0.6rem;
	}
	form {
		display: flex;
		gap: 0.4rem;
	}
	input {
		flex: 1;
		min-width: 0;
		font-family: ui-monospace, monospace;
	}
	.log {
		margin: 0 0 0.6rem;
		padding-left: 1.4rem;
		font-size: 0.85rem;
	}
</style>
