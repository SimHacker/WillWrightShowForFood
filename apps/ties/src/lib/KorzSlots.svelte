<script>
	// Which slots answer the machine where it is now, as the PDP-7's Slots panel shows them: the
	// opcode at the PC, each selector's chain of slots that run it and the slots ruled out with
	// why, the compiler's counts, and every slot of the sea by selector. Read-only; reread once a
	// second while Live is on. The view comes from @wwsff/cabinet/korz/inspect.

	/** @type {{ view: () => import('@wwsff/cabinet/korz/inspect').SlotsView | null, onOpen?: ((addr: number) => void) | null, none?: string }} */
	let { view, onOpen = null, none = 'No Korz sea: the switch-statement CPU has no slots.' } = $props();

	let tick = $state(0);
	let live = $state(true);

	$effect(() => {
		if (!live) return;
		const id = setInterval(() => (tick += 1), 1000);
		return () => clearInterval(id);
	});

	const v = $derived.by(() => {
		tick;
		return view();
	});

	const hex = (/** @type {number} */ n, /** @type {number} */ w) => n.toString(16).toUpperCase().padStart(w, '0');
</script>

<div class="slots">
	{#if !v}
		<p class="empty">{none}</p>
	{:else}
		<div class="bar">
			<label title="Reread once a second"><input type="checkbox" bind:checked={live} /> Live</label>
			{#if v.compiler}
				<span title="Runs of 6502 instructions compiled to JavaScript since boot, and blocks thrown away because a store changed a byte they were compiled from"
					><b>{v.compiler.built.toLocaleString('en')}</b> built · <b>{v.compiler.invalidated.toLocaleString('en')}</b> dropped</span
				>
			{/if}
		</div>
		<div class="at">
			{#if onOpen}
				<button type="button" class="pc" title="Show this instruction in the memory node" onclick={() => onOpen(v.pc)}>${hex(v.pc, 4)} {hex(v.op, 2)} <b>{v.name}</b></button>
			{:else}
				<span class="pc">${hex(v.pc, 4)} {hex(v.op, 2)} <b>{v.name}</b></span>
			{/if}
			<span class="hint">the next instruction, and the slots that answer it</span>
		</div>
		{#each v.why as w (w.selector)}
			<details class="why">
				<summary>
					<span class="sel" title="The selector: the question the machine asks">{w.selector}</span>
					{#each w.chain as l, i (i)}{#if i}<span class="dim next" title="If the slot before calls next(), this one runs">→</span>{/if}<b class="ran" title={l.reason}>{l.slot}</b>{/each}
					<span class="dim">{w.others.length} others ruled out</span>
				</summary>
				<ul>
					{#each w.others as o, i (i)}<li><span class="slot">{o.slot}</span> <span class="dim">{o.reason}</span></li>{/each}
				</ul>
			</details>
		{/each}
		{#each v.seas as sea (sea.name)}
			<details class="sea">
				<summary title="Every slot in this sea, by selector. A selector is one kind of question the machine asks, such as which code runs this opcode."
					>{sea.name} sea: <b>{sea.total}</b> slots, <b>{sea.selectors.length}</b> {sea.selectors.length === 1 ? 'selector' : 'selectors'}</summary
				>
				{#each sea.selectors as sel (sel.selector)}
					<details class="sel-list">
						<summary
							title={sel.table
								? 'Resolved, this selector is a table indexed by these dimensions: one entry per combination, each the chain of slots that answers there.'
								: 'A table over these dimensions would be too big to build, so the interpreter searches its slots on every call.'}
							><b>{sel.selector}</b> {sel.slots.length} slots · {sel.table ? 'table' : 'interpreted, a table would be'} {sel.size.toLocaleString('en')} over {sel.dims.join(' × ') ||
								'nothing'}</summary
						>
						{#each sel.slots as slot, i (i)}
							<div class="row">
								<span class="guard" title="The guard: the coordinates this slot answers for. A more specific guard wins.">{slot.guard}</span>
								{#if slot.layer !== 'machine'}<span class="layer" title="Observe and patch slots run before the machine's own, and can pass on to it with next().">{slot.layer}</span>{/if}
								<span class="slot">{slot.by}</span>
							</div>
						{/each}
					</details>
				{/each}
			</details>
		{/each}
	{/if}
</div>

<style>
	.slots {
		font: 12px ui-monospace, Menlo, monospace;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.bar,
	.at {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 1rem;
	}
	.bar label {
		display: inline-flex;
		align-items: center;
		gap: 0.3em;
	}
	.pc {
		font: inherit;
		color: inherit;
		background: none;
		border: 1px solid var(--term-edge);
		padding: 0 0.4em;
	}
	button.pc {
		cursor: pointer;
	}
	.hint,
	.dim,
	.empty {
		opacity: 0.6;
	}
	summary {
		cursor: pointer;
	}
	.sel {
		opacity: 0.7;
		margin-right: 0.5em;
	}
	.ran {
		color: var(--term-hot);
	}
	.next {
		margin: 0 0.4em;
	}
	.why summary .dim:last-child {
		margin-left: 1em;
	}
	ul {
		list-style: none;
		margin: 0.1rem 0 0.3rem 1.2rem;
		padding: 0;
		max-height: 12rem;
		overflow: auto;
	}
	.sel-list {
		margin-left: 1.2rem;
	}
	.row {
		display: flex;
		gap: 0.6em;
		margin-left: 1.2rem;
	}
	.guard {
		flex: none;
		min-width: 31ch;
		opacity: 0.8;
	}
	.layer {
		opacity: 0.6;
	}
</style>
