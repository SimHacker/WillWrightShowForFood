<script>
	// The SPARCstation's memory, as the PDP-10's memory node shows its core: code (a word a line,
	// disassembled as Sun's assembler and adb write it) or words (hex and ASCII), read through the
	// MMU in the current context or another, without touching it. The machine runs in a worker, so
	// the node asks for its lines four times a second while it is open. Kernel addresses are named
	// by /vmunix's symbols, when the worker could read them. Below, the registers of the current
	// window. In an outline node given a height, the listing takes as many lines as fit.
	import { disasm } from '@wwsff/cabinet/sparc';
	import { untrack } from 'svelte';
	import { hex8 } from './sparc-inspect.svelte.js';

	/** @type {{ inspect: import('./sparc-inspect.svelte.js').SparcInspect }} */
	let { inspect } = $props();

	const LINES = 16;
	/** Lines asked for: LINES, or what fits the node's height once it has one. */
	let count = $state(LINES);
	const KEY = 'sparc-mem-view';
	const VIEWS = [
		['code', 'code', 'A word a line, disassembled'],
		['words', 'words', 'A word a line: hex and ASCII']
	];
	const NAMES = ['%g', '%o', '%l', '%i'];

	/** @type {'code' | 'words'} */
	let view = $state(globalThis.localStorage?.getItem(KEY) === 'words' ? 'words' : 'code');
	let follow = $state(true);
	/** The context the addresses are in, or null for the one running now. @type {number | null} */
	let ctx = $state(null);
	let base = $state(0);
	let focus = $state(-1);
	/** @type {{ at: number, ctx: number | null }[]} */
	let trail = $state([]);

	const mem = $derived(inspect.mem);
	const cpu = $derived(mem?.cpu ?? null);
	const pc = $derived(cpu ? cpu.pc >>> 0 : -1);
	const from = $derived(follow && pc >= 0 ? (pc - 12) >>> 0 : base);
	const space = $derived(follow ? null : ctx);

	$effect(() => {
		globalThis.localStorage?.setItem(KEY, view);
	});
	// Asked on a timer, not tracked: each answer moves `from` while following.
	$effect(() => {
		const ask = () => inspect.peek(from | 0, count, space, view === 'code');
		untrack(ask);
		const id = setInterval(ask, 250);
		return () => clearInterval(id);
	});
	$effect(() => {
		untrack(() => inspect.askSymbols());
	});
	/** The node's body, when dragged to a height, is `.sized`: the spare height under the listing
	 * becomes lines, or the overflow takes them away, until it fits. @param {HTMLElement} el */
	function fitLines(el) {
		const body = el.closest('.body');
		if (!body) return;
		const fit = () => {
			if (!body.classList.contains('sized')) {
				count = LINES;
				return;
			}
			const line = el.querySelector('.mem-line');
			const h = line instanceof HTMLElement && line.offsetHeight ? line.offsetHeight : 16;
			const pad = parseFloat(getComputedStyle(body).paddingBottom) || 0;
			const spare = body.getBoundingClientRect().bottom - pad - el.getBoundingClientRect().bottom;
			const n = Math.max(4, Math.min(256, untrack(() => count) + Math.floor(spare / h)));
			if (n !== untrack(() => count)) count = n;
		};
		const ro = new ResizeObserver(fit);
		ro.observe(body);
		ro.observe(el);
		return () => ro.disconnect();
	}
	$effect(() => {
		const g = inspect.goto;
		if (g) untrack(() => go(g.va, g.ctx, true));
	});

	/** Where a branch or call goes, for a click. @param {number} op @param {number} at */
	function targetOf(op, at) {
		if (op >>> 30 === 1) return (at + (op << 2)) >>> 0;
		if (op >>> 30 === 0 && [2, 6, 7].includes((op >>> 22) & 7)) return (at + (((op << 10) >> 10) << 2)) >>> 0;
		return -1;
	}
	/** Four bytes as ASCII, a dot for the rest. @param {number} w */
	const ascii = (w) =>
		[24, 16, 8, 0]
			.map((s) => (w >>> s) & 0xff)
			.map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.'))
			.join('');

	const lines = $derived(
		(mem?.words ?? []).map((w, i) => {
			const at = ((mem?.from ?? 0) + i * 4) >>> 0;
			const to = w === null ? -1 : targetOf(w, at);
			const name = inspect.name(at);
			const toName = to < 0 ? '' : inspect.name(to);
			return { at, w, text: w === null ? '' : disasm(w, at) + (toName ? ` <${toName}>` : ''), to, label: name && !name.includes('+') ? name : '' };
		})
	);

	/** @param {number} a @param {number | null} [c] @param {boolean} [remember] */
	function go(a, c = space, remember = false) {
		if (remember) trail = [...trail.slice(-31), { at: mem?.from ?? base, ctx: space }];
		follow = false;
		ctx = c;
		base = (a & ~3) >>> 0;
		focus = base;
	}
	function goBack() {
		const t = trail.at(-1);
		if (!t) return;
		trail = trail.slice(0, -1);
		follow = false;
		ctx = t.ctx;
		base = t.at;
	}
	function showPc() {
		if (pc < 0) return;
		go((pc - 12) >>> 0, null);
		focus = pc;
	}
	/** @param {number} dir */
	function scroll(dir) {
		go(((mem?.from ?? base) + dir * count * 4) >>> 0);
		focus = -1;
	}
	/** @param {Event & { currentTarget: HTMLInputElement }} e */
	function addrInput(e) {
		const t = e.currentTarget.value.trim().replace(/^0x/i, '');
		const named = inspect.valueOf(t);
		if (named !== null) go(named, space, true);
		else if (/^[0-9a-f]{1,8}$/i.test(t)) go(parseInt(t, 16), space, true);
	}
	/** @param {Event & { currentTarget: HTMLSelectElement }} e */
	function ctxInput(e) {
		const v = e.currentTarget.value;
		go(mem?.from ?? base, v === '' ? null : Number(v));
	}

	/** The PSR's fields, as adb's $r names them. @param {number} p */
	function psrText(p) {
		const icc = ['n', 'z', 'v', 'c'].filter((_, i) => p & (0x800000 >> i)).join('') || '-';
		return `icc ${icc}  pil ${(p >>> 8) & 15}  ${p & 0x80 ? 'S' : 'U'}${p & 0x20 ? ' ET' : ''}${p & 0x1000 ? ' EF' : ''}  cwp ${p & 31}`;
	}
</script>

<div class="mem" {@attach fitLines}>
	<div class="mem-bar" role="group" aria-label="View">
		{#each VIEWS as [id, label, hint] (id)}
			<button type="button" class="mem-view" class:on={view === id} aria-pressed={view === id} title={hint} onclick={() => (view = /** @type {any} */ (id))}>{label}</button>
		{/each}
		<button type="button" class="mem-view" class:on={follow} aria-pressed={follow} title="Keep the PC in view, in the context running now" onclick={() => (follow = !follow)}>follow&nbsp;PC</button>
		{#if pc >= 0}
			<button type="button" class="mem-view mem-pc-go" title="Show the PC" onclick={showPc}>👉 PC {hex8(pc)}{inspect.name(pc) ? ` ${inspect.name(pc)}` : ''}</button>
		{/if}
	</div>
	<div class="mem-bar">
		<button type="button" class="icon" aria-label="Back" title="Back" disabled={!trail.length} onclick={goBack}>◀</button>
		<input class="mem-addr" aria-label="Address, in hex" title="A virtual address in hex, or a kernel symbol (_idle, or idle). Enter to go." value={hex8(mem?.from ?? base)} onchange={addrInput} />
		<button type="button" class="icon" aria-label="Page up" title="Page up" onclick={() => scroll(-1)}>▲</button>
		<button type="button" class="icon" aria-label="Page down" title="Page down" onclick={() => scroll(1)}>▼</button>
		<select class="mem-ctx" aria-label="Context" title="The MMU context the addresses are in: each process has its own, and the kernel's addresses are the same in all" value={space === null ? '' : String(space)} onchange={ctxInput}>
			<option value="">context now{cpu ? ` (${cpu.context})` : ''}</option>
			{#each Array.from({ length: cpu?.contexts ?? 0 }, (_, i) => i) as c (c)}
				<option value={String(c)}>context {c}</option>
			{/each}
		</select>
		{#if cpu?.boot && view === 'code'}
			<span class="mem-hint">boot state: instructions come from the PROM</span>
		{:else if pc >= 0 && /^_idle(\+|$)/.test(inspect.name(pc))}
			<span class="mem-hint" title="With nothing to run, SunOS loops in _idle until an interrupt. The emulator jumps that loop straight to the next interrupt, so the PC is always caught at the same place in it, and the registers stay put; the time below still runs."
				>SunOS is idle</span
			>
		{/if}
	</div>
	{#each lines as l (l.at)}
		{#if l.label && view === 'code'}
			<div class="mem-label">{l.label}:</div>
		{/if}
		<div class="mem-line" class:pc={l.at === pc && space === null} class:focus={l.at === focus}>
			<span class="mem-pc" aria-label={l.at === pc && space === null ? 'PC' : undefined}>{l.at === pc && space === null ? '👉' : ''}</span>
			<span class="mem-at">{hex8(l.at)}</span>
			{#if l.w === null}
				<span class="mem-src">nothing mapped here</span>
			{:else if view === 'code'}
				<span class="mem-oct">{hex8(l.w)}</span>
				{#if l.to < 0}
					<span class="mem-op">{l.text}</span>
				{:else}
					<button type="button" class="mem-word mem-op" title="Click to go to {hex8(l.to)}" onclick={() => go(l.to, space, true)}>{l.text}</button>
				{/if}
			{:else}
				<span class="mem-oct">{hex8(l.w)}</span>
				<span class="mem-op">{l.w | 0}</span>
				<span class="mem-src">"{ascii(l.w)}"</span>
			{/if}
		</div>
	{/each}
	{#if cpu}
		<div class="mem-cpu" aria-label="The control registers">
			<span><b>time</b> {cpu.seconds.toFixed(3)} s</span>
			<span><b>pc</b> {hex8(cpu.pc)}</span>
			<span><b>npc</b> {hex8(cpu.npc)}</span>
			<span><b>y</b> {hex8(cpu.y)}</span>
			<span><b>wim</b> {hex8(cpu.wim)}</span>
			<span><b>tbr</b> {hex8(cpu.tbr)}</span>
			<span><b>tt</b> {((cpu.tbr >>> 4) & 0xff).toString(16)}</span>
			<span><b>context</b> {cpu.context}</span>
			<span class="wide"><b>psr</b> {hex8(cpu.psr)} {psrText(cpu.psr)}</span>
		</div>
		<div class="mem-regs" aria-label="The registers of the current window">
			{#each cpu.regs as r, i (i)}
				<span><b>{NAMES[i >> 3]}{i & 7}</b> {hex8(r)}</span>
			{/each}
		</div>
		{#if inspect.symbolsNote}
			<p class="mem-hint mem-note">{inspect.symbolsNote}</p>
		{/if}
	{:else}
		<p class="mem-hint">Asking the SPARCstation…</p>
	{/if}
</div>

<style>
	.mem {
		font: 0.8rem ui-monospace, monospace;
	}
	.mem-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px;
		margin-bottom: 2px;
	}
	.mem-addr {
		width: 9ch;
		font: inherit;
		background: var(--term-bg);
		color: var(--term-ink);
		border: 1px solid var(--term-edge);
		padding: 0 0.2em;
	}
	.mem-ctx {
		font: inherit;
		background: var(--term-bg);
		color: var(--term-ink);
		border: 1px solid var(--term-edge);
	}
	.mem-hint {
		margin: 0 0 0 0.5em;
		opacity: 0.5;
	}
	.mem-line {
		display: flex;
		gap: 0.6ch;
		min-height: 1.25em;
		white-space: pre;
	}
	.mem-at {
		opacity: 0.5;
		margin-right: 0.4ch;
	}
	.mem-pc {
		flex: 0 0 2.2ch;
		margin-right: -0.4ch;
		text-align: center;
		font-size: 0.9em;
	}
	.mem-pc-go {
		margin-left: 0.5em;
		border-color: var(--term-pc-edge);
		color: var(--term-pc-ink);
	}
	.mem-word {
		all: unset;
		cursor: pointer;
	}
	.mem-word:hover {
		background: var(--term-hover);
	}
	.mem-label {
		padding-left: 3ch;
		color: var(--term-lit);
		opacity: 0.85;
	}
	.mem-note {
		margin-top: 0.4em;
	}
	.mem-line.focus {
		outline: 1px solid currentColor;
	}
	.mem-line.pc {
		background: var(--term-pc-bg);
		color: var(--term-pc-ink);
	}
	.mem-view {
		font: inherit;
		text-transform: uppercase;
		background: var(--term-bg);
		color: var(--term-ink);
		border: 1px solid var(--term-edge);
		padding: 0 0.4em;
		white-space: nowrap;
		cursor: pointer;
	}
	.mem-view.on {
		background: var(--term-lit);
		color: #000;
	}
	.mem-oct {
		flex-shrink: 0;
		opacity: 0.6;
	}
	.mem-op {
		flex-shrink: 0;
		min-width: 30ch;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.mem-src {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		opacity: 0.75;
	}
	.mem-cpu,
	.mem-regs {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16ch, 1fr));
		gap: 0 1ch;
		margin-top: 0.4em;
		opacity: 0.85;
	}
	.mem-cpu .wide {
		grid-column: 1 / -1;
	}
	.mem-cpu b,
	.mem-regs b {
		opacity: 0.6;
		font-weight: 400;
	}
</style>
