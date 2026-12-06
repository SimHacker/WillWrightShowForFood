<script>
	// SunOS as `uptime`, `vmstat` and `ps -axl` would show it, read from the running kernel's memory
	// by /vmunix's symbols (packages/cabinet/src/sparc/sunos.ts), once a second while the node is
	// open, with nothing run on the machine. The CPU's split and the disks' transfers are the change
	// in the kernel's counters since the last look; the kernel's own rates are over its last few
	// seconds. A process whose u area is swapped out has no name here: ps reads that from swap.
	// A click on what a process is asleep on shows it in the memory node.
	import { untrack } from 'svelte';
	import { hex8 } from './sparc-inspect.svelte.js';

	/** @type {{ inspect: import('./sparc-inspect.svelte.js').SparcInspect }} */
	let { inspect } = $props();

	/** Show the processes swapped out, as ps -ax does. */
	let all = $state(true);

	$effect(() => {
		const ask = () => inspect.askSunos();
		untrack(ask);
		const id = setInterval(ask, 1000);
		return () => clearInterval(id);
	});

	const now = $derived(inspect.sunos);
	const st = $derived(now?.stats ?? null);
	const delta = $derived(inspect.sunosDelta);

	const procs = $derived([...(now?.procs ?? [])].filter((p) => all || p.loaded).sort((a, b) => a.pid - b.pid));

	/** @param {number} s */
	function uptime(s) {
		const d = Math.floor(s / 86400);
		const h = Math.floor((s % 86400) / 3600);
		const m = Math.floor((s % 3600) / 60);
		const sec = Math.floor(s % 60);
		return `${d ? `${d} day${d > 1 ? 's' : ''}, ` : ''}${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
	}
	/** @param {number} pages */
	const mb = (pages) => `${((pages * 4) / 1024).toFixed(1)} MB`;
	/** @param {number} f */
	const pct = (f) => `${Math.round(f * 100)}%`;
	const CPU = ['user', 'nice', 'system', 'idle'];
	/** The STAT column's letter, as ps -l has it. @param {import('@wwsff/cabinet/sparc').SunosProc} p */
	const stat = (p) => ({ sleeping: 'S', waiting: 'W', running: 'R', starting: 'I', zombie: 'Z', stopped: 'T' })[p.state] ?? '?';
</script>

<div class="os">
	{#if !now}
		<p class="os-hint">Asking the SPARCstation…</p>
	{:else if !st}
		<p class="os-hint">{now.note || 'The kernel is not up yet.'}</p>
	{:else}
		<div class="os-head">
			<span><b>{st.hostname || 'no hostname yet'}</b> up {uptime(st.uptime)}</span>
			<span>load {st.load.map((l) => l.toFixed(2)).join(', ')}</span>
			<span>memory {mb(st.freemem)} free of {mb(st.physmem)}</span>
		</div>
		<div class="os-version">{st.version.split('\n')[0]}</div>
		{#if delta}
			<div class="os-cpu" role="img" aria-label="The CPU in the last second: {CPU.map((n, i) => `${n} ${pct(delta?.cpu[i] ?? 0)}`).join(', ')}">
				{#each CPU as n, i (n)}
					{#if (delta.cpu[i] ?? 0) > 0}
						<span class="os-{n}" style:flex-grow={delta.cpu[i]} title="{n} {pct(delta.cpu[i] ?? 0)}">{(delta.cpu[i] ?? 0) >= 0.12 ? `${n} ${pct(delta.cpu[i] ?? 0)}` : ''}</span>
					{/if}
				{/each}
			</div>
		{/if}
		<div class="os-rates" title="The kernel's rate, its last few seconds; the totals are since it booted">
			<span><b>context switches</b> {st.rate.swtch}/s</span>
			<span><b>system calls</b> {st.rate.syscall}/s</span>
			<span><b>traps</b> {st.rate.trap}/s</span>
			<span><b>interrupts</b> {st.rate.intr}/s</span>
			<span><b>page faults</b> {st.rate.faults}/s</span>
			<span><b>pages in</b> {st.rate.pgin}/s, {st.sum.pgin} in all</span>
			<span><b>pages out</b> {st.rate.pgout}/s, {st.sum.pgout} in all</span>
			<span><b>disk transfers</b> {st.diskXfers.map((x, i) => `${x}${delta ? ` (${(delta.disks[i] ?? 0).toFixed(0)}/s)` : ''}`).slice(0, Math.max(1, st.diskXfers.findLastIndex((x) => x > 0) + 1)).join(', ')}</span>
			<span><b>tty</b> {st.ttyIn} in, {st.ttyOut} out</span>
		</div>
		{#if now.procs}
			<div class="os-bar">
				<span class="os-hint">{now.procs.length} processes, {now.procs.filter((p) => p.loaded).length} in memory</span>
				<label title="Processes asleep long enough are swapped out: their u areas, and so their names, are on the swap partition"><input type="checkbox" bind:checked={all} /> swapped out too</label>
			</div>
			<table>
				<thead>
					<tr>
						<th class="n">PID</th>
						<th class="n">PPID</th>
						<th class="n">UID</th>
						<th title="S sleeping, R running, T stopped, Z zombie, I starting">S</th>
						<th class="n" title="Priority, lower first">PRI</th>
						<th class="n">NI</th>
						<th class="n" title="Text, data and stack">SZ</th>
						<th class="n" title="Resident in memory">RSS</th>
						<th class="n">%CPU</th>
						<th>WCHAN</th>
						<th>COMMAND</th>
					</tr>
				</thead>
				<tbody>
					{#each procs as p (p.addr)}
						<tr class:swapped={!p.loaded} class:running={p.state === 'running'}>
							<td class="n">{p.pid}</td>
							<td class="n">{p.ppid}</td>
							<td class="n">{p.uid}</td>
							<td>{stat(p)}{p.loaded ? '' : 'W'}</td>
							<td class="n">{p.pri}</td>
							<td class="n">{p.nice}</td>
							<td class="n">{p.size * 4}K</td>
							<td class="n">{p.rss * 4}K</td>
							<td class="n">{(p.cpu * 100).toFixed(1)}</td>
							<td>
								{#if p.wchan}
									<button type="button" class="os-go" title="Show {hex8(p.wchan)} in the memory node" onclick={() => inspect.show(p.wchan, null)}>{p.wchanName}</button>
								{/if}
							</td>
							<td>{p.comm || (p.loaded ? '' : '(swapped out)')}{p.system ? ' (kernel)' : ''}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	{/if}
</div>

<style>
	.os {
		font: 0.8rem ui-monospace, monospace;
	}
	.os-hint {
		opacity: 0.6;
		margin: 0;
	}
	.os-head,
	.os-bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4em 1.5ch;
		align-items: center;
	}
	.os-version {
		opacity: 0.6;
		margin: 0.1em 0 0.3em;
	}
	.os-cpu {
		display: flex;
		height: 1.3em;
		border: 1px solid var(--term-edge);
		margin-bottom: 0.3em;
		overflow: hidden;
	}
	.os-cpu span {
		flex-basis: 0;
		overflow: hidden;
		white-space: nowrap;
		padding: 0 0.3em;
		color: #000;
	}
	.os-user {
		background: #7ec87e;
	}
	.os-nice {
		background: #a7d6e8;
	}
	.os-system {
		background: #e8a86e;
	}
	.os-idle {
		background: var(--term-bg);
		color: var(--term-ink) !important;
		opacity: 0.6;
	}
	.os-rates {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(26ch, 1fr));
		gap: 0 1.5ch;
		margin-bottom: 0.4em;
	}
	.os-rates b {
		font-weight: 400;
		opacity: 0.6;
	}
	table {
		border-collapse: collapse;
	}
	th {
		text-align: left;
		font-weight: 400;
		opacity: 0.6;
		padding-right: 1.2ch;
	}
	td {
		padding: 0 1.2ch 0 0;
		white-space: nowrap;
	}
	.n {
		text-align: right;
	}
	tr.swapped {
		opacity: 0.55;
	}
	tr.running {
		color: var(--term-lit);
	}
	.os-go {
		all: unset;
		cursor: pointer;
		text-decoration: underline dotted;
	}
	.os-go:hover {
		background: var(--term-hover);
	}
</style>
