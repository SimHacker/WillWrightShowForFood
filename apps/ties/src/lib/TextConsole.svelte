<script>
	/**
	 * The machine room's text console, one for every terminal (LINES.md): a Tty's paper, and a
	 * line to type on below its prompt. The Tty (packages/cabinet/src/lines/tty.ts) is the
	 * terminal's kind, set up for its hardware: its line discipline, its paper's features, the
	 * control keys and examples it offers, the prompts it knows. This draws it and takes keys.
	 *
	 * Cooked, the line is edited here, with history, and goes with Return. Raw, every key goes at
	 * once. The paper can be edited by hand and copied, while output goes on arriving: Edit makes
	 * it a text area that follows the paper below your edits (followPaper). Speak reads what the
	 * machine prints, and with two voices your lines in yours and its in another (cast 'tty').
	 */
	import { onMount, tick, untrack } from 'svelte';
	import { asset } from '$app/paths';
	import { followPaper } from '@wwsff/cabinet/lines';
	import { createBeeper } from './beeper.js';
	import { TtyVoice } from './tty-voice.svelte.js';
	import { Cast } from './cast.svelte.js';

	/**
	 * @type {{
	 *   tty: import('@wwsff/cabinet/lines').Tty,
	 *   label: string,
	 *   voiceKey?: string,
	 *   monitor?: boolean,
	 *   rows?: number,
	 * }}
	 */
	let { tty, label, voiceKey = '', monitor = false, rows = 14 } = $props();

	let lines = $state.raw(['']);
	let typed = $state('');
	let bell = $state(false);
	let editing = $state(false);
	let copied = $state('');
	/** @type {HTMLDivElement | undefined} */
	let box = $state();
	/** @type {HTMLInputElement | undefined} */
	let field = $state();
	/** @type {HTMLTextAreaElement | undefined} */
	let area = $state();
	/** @type {string[]} */
	let history = [];
	let back = -1;
	let dirty = false;
	/** @type {import('@wwsff/cabinet/lines').PaperMark | null} */
	let mark = null;

	const beeper = createBeeper({ resolve: asset });
	const voice = new TtyVoice(`tty-speak-${untrack(() => voiceKey) || 'console'}`, false);
	const cast = new Cast('tty');
	let twoVoices = $state(false);
	$effect(() => {
		voice.cast = twoVoices ? cast : null;
	});

	const done = $derived(lines.slice(0, -1).join('\n'));
	const last = $derived(lines[lines.length - 1] ?? '');
	/** The discipline as the settings show it; the Tty is not reactive itself. */
	let disc = $derived({ ...tty.disc });
	/** @param {Partial<import('@wwsff/cabinet/lines').Discipline>} change */
	function setDisc(change) {
		tty.disc = { ...tty.disc, ...change };
		disc = { ...tty.disc };
	}
	const raw = $derived(disc.mode === 'raw');
	const assist = $derived(tty.assist());
	/** What the paper's prompt asks for, as the field's hint. */
	let prompt = $state(/** @type {import('@wwsff/cabinet/lines').Prompt | null} */ (null));

	/** Once a frame at most: printing is fast, drawing the paper is not. */
	function redraw() {
		if (dirty) return;
		dirty = true;
		requestAnimationFrame(async () => {
			dirty = false;
			const atBottom = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 24;
			if (editing && area && mark) {
				const s = area.selectionStart;
				const e = area.selectionEnd;
				const next = followPaper(area.value, mark, tty.paper);
				mark = next.mark;
				if (next.copy !== area.value) {
					area.value = next.copy;
					area.setSelectionRange(s, e);
				}
			}
			lines = [...tty.paper.lines];
			prompt = tty.prompt();
			await tick();
			if (box && atBottom) box.scrollTop = box.scrollHeight;
			if (editing && area && atBottom) area.scrollTop = area.scrollHeight;
		});
	}

	$effect(() => {
		const t = tty;
		lines = [...t.paper.lines];
		return t.on((e) => {
			if (e.kind === 'heard') {
				for (let i = 0; i < e.text.length; i++) voice.hear(e.text.charCodeAt(i));
				redraw();
			} else if (e.kind === 'bell') {
				beeper.ring();
				bell = true;
				setTimeout(() => (bell = false), 200);
			} else if (e.kind === 'line') voice.typed(`${e.text}\r`);
			else if (e.kind === 'key' && t.disc.mode === 'raw') voice.typed(e.text);
			if (e.kind !== 'heard') redraw();
		});
	});

	onMount(() => beeper.preload());

	/** A key as the character it makes, or '' for one the field keeps. @param {KeyboardEvent} e */
	function charOf(e) {
		if (e.metaKey || e.altKey) return '';
		if (e.ctrlKey) return /^[a-z@[\\\]^_]$/i.test(e.key) ? String.fromCharCode(e.key.toUpperCase().charCodeAt(0) & 0o37) : '';
		if (e.key === 'Enter') return '\r';
		if (e.key === 'Escape') return '\x1b';
		if (!raw) return '';
		if (e.key === 'Backspace') return '\x7f';
		if (e.key === 'Tab') return '\t';
		return e.key.length === 1 ? e.key : '';
	}

	/** @param {KeyboardEvent} e */
	function onKey(e) {
		if (!raw && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			if (!history.length) return;
			e.preventDefault();
			back = e.key === 'ArrowUp' ? Math.min(history.length - 1, back + 1) : Math.max(-1, back - 1);
			typed = back < 0 ? '' : history[history.length - 1 - back];
			return;
		}
		const ch = charOf(e);
		if (!ch) return;
		e.preventDefault();
		if (raw) return tty.key(ch);
		tty.typing = typed;
		if (ch === '\r') {
			if (typed.trim()) history = [...history.slice(-199), typed];
			back = -1;
			tty.enter();
		} else tty.key(ch);
		typed = tty.typing;
	}

	/** Pasted lines go as typed, each with Return, but the last, which stays to edit. @param {ClipboardEvent} e */
	function onPaste(e) {
		const text = e.clipboardData?.getData('text/plain') ?? '';
		if (!raw && !/[\r\n]/.test(text)) return;
		e.preventDefault();
		if (raw) {
			for (const ch of text.replace(/\r\n|\n/g, '\r')) tty.key(ch);
			return;
		}
		const parts = (typed + text).split(/\r\n|\r|\n/);
		typed = parts.pop() ?? '';
		for (const p of parts) tty.typeLine(p);
	}

	/** @param {string} ch */
	function control(ch) {
		tty.typing = typed;
		tty.key(ch);
		typed = tty.typing;
		field?.focus();
	}

	/** @param {string} text */
	function example(text) {
		typed = text;
		field?.focus();
	}

	async function edit() {
		editing = true;
		mark = tty.paper.mark;
		await tick();
		if (area) {
			area.value = tty.paper.text;
			area.scrollTop = area.scrollHeight;
			area.focus();
		}
	}

	function keepEdits() {
		if (area) tty.paper.replace(area.value);
		editing = false;
		mark = null;
		redraw();
	}

	async function copy() {
		const sel = editing && area ? area.value.slice(area.selectionStart, area.selectionEnd) : (globalThis.getSelection?.()?.toString() ?? '');
		const text = sel || (editing && area ? area.value : tty.paper.text);
		try {
			await navigator.clipboard.writeText(text);
			copied = sel ? 'Copied the selection' : 'Copied the paper';
		} catch {
			copied = 'The browser would not copy';
		}
		setTimeout(() => (copied = ''), 2000);
	}

	function clear() {
		tty.paper.reset();
		if (editing && area) {
			area.value = '';
			mark = tty.paper.mark;
		}
		redraw();
	}

	/** Tab stops as typed in settings: blank for none, a number for every N, or columns. @param {string} text */
	function setTabs(text) {
		const t = text.trim();
		if (!t) tty.paper.tabs = false;
		else if (/^\d+$/.test(t)) tty.paper.tabs = Number(t);
		else
			tty.paper.tabs = t
				.split(/[\s,]+/)
				.map(Number)
				.filter((n) => n > 0)
				.sort((a, b) => a - b);
	}
	const tabsText = () => (tty.paper.tabs === false ? '' : String(tty.paper.tabs));
</script>

<div class="console" class:bell>
	<div class="bar">
		<span class="kind">{tty.kind}</span>
		{#if editing}
			<button type="button" onclick={keepEdits} title="The edited text becomes the paper; output goes on below it">Done editing</button>
		{:else}
			<button type="button" onclick={edit} title="Edit the paper by hand; output goes on arriving below your edits">Edit</button>
		{/if}
		<button type="button" onclick={copy} title="Copy the selection, or the whole paper">Copy</button>
		<button type="button" onclick={clear}>Clear</button>
		<label title="Read what the machine prints aloud"><input type="checkbox" checked={voice.speak} onchange={(e) => voice.setSpeak(e.currentTarget.checked)} /> Speak</label>
		{#if voice.speak}
			<label title="Your lines in your voice, the machine's in another"><input type="checkbox" bind:checked={twoVoices} /> Two voices</label>
		{/if}
		{#if copied}<span class="note" role="status">{copied}</span>{/if}
	</div>

	{#if editing}
		<textarea bind:this={area} class="paper edit" style:height="{rows * 1.25}em" aria-label="{label}: the paper, editable" spellcheck="false"></textarea>
	{/if}
	<div class="paper" class:hidden={editing} bind:this={box} style:height="{rows * 1.25}em" role="log" aria-label={label}>
		{#if done}<pre>{done}</pre>{/if}
		<div class="live">
			<pre class="prompt">{last}</pre>
			{#if !monitor}
				<input
					bind:this={field}
					bind:value={typed}
					type={prompt?.secret && !raw ? 'password' : 'text'}
					onkeydown={onKey}
					onpaste={onPaste}
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					aria-label={prompt ? `${label}: type ${prompt.ask}, then Return` : `${label}: type a line, then Return`}
					placeholder={raw ? 'keys go straight to the machine' : prompt ? prompt.ask : ''}
				/>
			{/if}
		</div>
	</div>
	<div class="sr-only" aria-live="polite" aria-atomic="true">{voice.announce}</div>

	{#if !monitor && (assist.controls.length || assist.examples.length)}
		<div class="assist">
			{#each assist.controls as c (c.key)}
				<button type="button" class="ctl" title={c.does} onclick={() => control(c.ch)}>{c.key}</button>
			{/each}
			{#if assist.examples.length}
				<details>
					<summary>Try</summary>
					<ul>
						{#each assist.examples as x (x.text)}
							<li><button type="button" onclick={() => example(x.text)}><code>{x.text}</code></button> {x.does}</li>
						{/each}
					</ul>
				</details>
			{/if}
		</div>
	{/if}

	{#if !monitor}
		<details class="settings">
			<summary>Settings</summary>
			<p class="row">
				<label><input type="radio" name="mode" value="cooked" checked={!raw} onchange={() => setDisc({ mode: 'cooked' })} /> Line at a time</label>
				<label><input type="radio" name="mode" value="raw" checked={raw} onchange={() => setDisc({ mode: 'raw' })} /> Each key</label>
				<label title="Print what you type, for a machine that does not echo"><input type="checkbox" checked={disc.echo} onchange={(e) => setDisc({ echo: e.currentTarget.checked })} /> Echo</label>
				<label><input type="checkbox" checked={disc.upcase} onchange={(e) => setDisc({ upcase: e.currentTarget.checked })} /> Upper case</label>
				<label title="Blank for none, a number for every N columns, or the columns">Tab stops <input class="tabs" value={tabsText()} onchange={(e) => setTabs(e.currentTarget.value)} /></label>
			</p>
		</details>
	{/if}
</div>

<style>
	.console {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.bar,
	.assist,
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		margin: 0;
	}
	.kind {
		font-weight: bold;
		margin-right: 0.4rem;
	}
	.note {
		opacity: 0.8;
	}
	.paper {
		overflow: auto;
		background: #050a05;
		color: #b8f0b8;
		font-family: ui-monospace, monospace;
		padding: 0.3rem 0.5rem;
		border: 1px solid #1f3a20;
		box-sizing: border-box;
		width: 100%;
	}
	.bell .paper {
		border-color: #f0e080;
	}
	.paper.hidden {
		display: none;
	}
	.paper.edit {
		resize: vertical;
		white-space: pre;
		font-size: inherit;
	}
	pre {
		margin: 0;
		font: inherit;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.live {
		display: flex;
		align-items: baseline;
	}
	.live input {
		flex: 1;
		min-width: 4ch;
		background: transparent;
		color: inherit;
		border: none;
		outline: none;
		font: inherit;
		padding: 0;
	}
	.live input:focus-visible {
		outline: 1px dotted #b8f0b8;
	}
	.ctl {
		font-family: ui-monospace, monospace;
	}
	.tabs {
		width: 8ch;
	}
	details ul {
		margin: 0.3rem 0;
		padding-left: 1.2rem;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
