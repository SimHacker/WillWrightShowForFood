<script>
	/**
	 * Zork's state, read out of its memory while it waits for a command (ka10/zork.ts): who is
	 * where with what, each way out of the room and the flag it asks, and the troll beside
	 * TROLL-FLAG, the exits' own idea of him. It reads only; nothing here changes the game.
	 */
	import Outline from './Outline.svelte';
	import { pdp10 } from './pdp10.svelte.js';

	/** @type {{ move?: (id: string, to: string | number) => void }} */
	let { move } = $props();

	const z = $derived(pdp10.mdl?.zork ?? null);
	const troll = $derived(z?.villains.find((v) => v.name === 'troll'));
	const guard = $derived(z?.guards.find((g) => g.flag === 'TROLL-FLAG'));
	const me = $derived(z?.actors.find((a) => a.winner));
	const others = $derived(z?.actors.filter((a) => !a.winner) ?? []);
	const summary = $derived(z?.here ? `${z.here.name} · ${z.score} of ${z.scoreMax} · ${z.moves} moves` : '');
	let find = $state('');
	const found = $derived.by(() => {
		const f = find.trim().toLowerCase();
		return (z?.things ?? []).filter((t) => (f ? t.name.toLowerCase().includes(f) || t.words.some((w) => w.toLowerCase().startsWith(f)) : t.room || t.inside));
	});
	/** @param {string[]} l */
	const list = (l) => l.join(', ') || 'nothing';
	/** @param {NonNullable<typeof troll>} t */
	const mood = (t) => (!t.room ? 'gone' : t.out ? 'out cold' : t.fighting ? 'fighting' : 'on guard');

	/** Watch while the panel is open. */
	function watched() {
		pdp10.watch({ zork: true });
		return () => pdp10.watch({ zork: false });
	}
</script>

<Outline id="pdp10-zork" {move} title="Zork Dashboard" hint="Where everyone is and what they carry, read out of Zork's memory. It gives the game away" {summary}>
	<div class="zork" {@attach watched}>
		{#if !z?.here}
			<p class="note">{pdp10.running ? 'Waiting for Zork to be at its prompt.' : 'The KA10 is not running.'}</p>
		{:else}
			{#if troll && guard}
				<section class="troll" class:wrong={!guard.agree} aria-label="The troll and TROLL-FLAG">
					<div class="side">
						<h4>The troll</h4>
						<p class="big">{mood(troll)}</p>
						<p>{troll.room ?? 'in no room'} · strength {troll.strength} · {troll.carrying.length ? `has ${list(troll.carrying)}` : 'unarmed'}</p>
					</div>
					<div class="side">
						<h4>TROLL-FLAG</h4>
						<p class="big"><span class="lamp" class:lit={guard.flagClear}></span>{guard.flagClear ? 'T' : '<>'}</p>
						<p>{guard.flagClear ? 'the exits let you by' : 'the exits say he fends you off'}</p>
					</div>
					<p class="verdict" role="status">
						{#if guard.agree}The flag and the troll agree.{:else if guard.villainClear}The troll is out of the way, and the exits still think he is guarding them.{:else}The troll is on guard, and the exits think he is out of the way.{/if}
					</p>
				</section>
			{/if}

			<h4>{z.here.name} <span class="id">{z.here.id}</span></h4>
			<p>Here: {list(z.here.objects)}</p>
			<table>
				<thead><tr><th>Way</th><th>To</th><th>Asks</th><th>Now</th></tr></thead>
				<tbody>
					{#each z.here.exits as e, i (i)}
						<tr class:shut={!e.open}>
							<td>{e.direction}</td>
							<td>{e.to || (e.to === '' ? 'not in core yet' : '')}</td>
							<td>{e.flag ?? ''}</td>
							<td>{e.open ? 'open' : (e.refusal ?? 'shut')}</td>
						</tr>
					{/each}
				</tbody>
			</table>

			<h4>Characters</h4>
			<table>
				<thead><tr><th>Who</th><th>Where</th><th>Strength</th><th>Has</th></tr></thead>
				<tbody>
					{#if me}<tr class="me"><td>{me.name}, you</td><td>{me.room}</td><td>{me.strength}</td><td>{list(me.carrying)}</td></tr>{/if}
					{#each z.villains as v (v.name)}
						<tr class:near={v.here}>
							<td>{v.name}</td>
							<td>{v.room ?? 'nowhere'}{v.unseen ? ', unseen' : ''}</td>
							<td>{v.strength}{v.out ? ', out cold' : ''}</td>
							<td>{list([...v.carrying, ...v.loot])}</td>
						</tr>
					{/each}
					{#each others as a (a.id)}<tr><td>{a.name}</td><td>{a.room ?? 'nowhere'}</td><td>{a.strength}</td><td>{list(a.carrying)}</td></tr>{/each}
				</tbody>
			</table>
			{#if z.actorsAway}<p class="note">{z.actorsAway} more not in core: ITS brings in a page of Zork when the game first uses it.</p>{/if}

			<h4>Things</h4>
			<input type="search" bind:value={find} placeholder="Find a thing" aria-label="Find a thing" />
			<div class="things">
				<table>
					<tbody>
						{#each found as t, i (i)}<tr><td>{t.name}</td><td>{t.inside ? `in the ${t.inside}` : (t.room ?? 'in no room')}</td></tr>{/each}
					</tbody>
				</table>
			</div>
			<p class="note">{z.rooms.length} rooms and {z.things.length} things in core so far, {z.rooms.filter((r) => r.seen).length} rooms seen.</p>
		{/if}
	</div>
</Outline>

<style>
	h4 {
		margin: 0.6rem 0 0.2rem;
	}
	p {
		margin: 0.15rem 0;
	}
	.id,
	.note {
		opacity: 0.7;
		font-weight: normal;
	}
	.troll {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.2rem 1rem;
		padding: 0.4rem 0.6rem;
		border: 2px solid currentColor;
		border-radius: 6px;
	}
	.troll h4 {
		margin-top: 0;
	}
	.big {
		font-size: 1.4rem;
		font-weight: bold;
	}
	.lamp {
		display: inline-block;
		width: 0.8em;
		height: 0.8em;
		margin-right: 0.4em;
		border: 2px solid currentColor;
		border-radius: 50%;
	}
	.lamp.lit {
		background: #3c3;
	}
	.verdict {
		grid-column: 1 / -1;
	}
	.wrong {
		border-color: #d22;
	}
	.wrong .verdict {
		font-weight: bold;
	}
	th,
	td {
		padding: 0.1rem 0.8rem 0.1rem 0;
		text-align: left;
		vertical-align: top;
	}
	.shut td:last-child {
		font-style: italic;
	}
	.me,
	.near {
		font-weight: bold;
	}
	.things {
		max-height: 14rem;
		overflow: auto;
	}
</style>
