<script>
	/**
	 * The machine room's text console, one for every terminal (LINES.md): a Tty's paper, and a
	 * line to type on below its prompt. The Tty (packages/cabinet/src/lines/tty.ts) is the
	 * terminal's kind, set up for its hardware: its line discipline, its paper's features, the
	 * control keys and examples it offers, the prompts it knows. This draws it and takes keys.
	 *
	 * Cooked, the line is edited here, with history, and goes with Return. Raw, every key goes at
	 * once, and the page and arrow keys scroll the paper. The paper can be edited by hand and
	 * copied, while output goes on arriving: Edit makes it a text area that follows the paper
	 * below your edits (followPaper). Speak reads what the machine prints, and with two voices
	 * your lines in yours and its in another (cast 'tty').
	 *
	 * What a machine brings of its own: its voice, when it speaks for itself (the PDP-10's cast,
	 * or `speaks` false for the PDP-7's), which the console then neither feeds nor offers; its
	 * bell (`rings` false); keys it takes first (`onkey`, the PDP-7's bindings); text that came
	 * without keys (`ontext`, dictation the number games wait on); controls for the bar
	 * (`tools`); its own settings (`settings` false); the height, when its own grip sizes other
	 * views too (`height`, `grip` false), and `extra` when the page grows it to fit the window;
	 * the type size (`font`, in rem). `look` is paper or glass.
	 *
	 * Its settings are a property sheet: out of sight until asked for on the terminal's pie (the ⌨️
	 * at the start of its bar, or the menu of the outline node it is in, which takes `menu()`), then
	 * an outline node under the terminal that folds, and that its ✕ dismisses.
	 */
	import { onMount, tick, untrack } from 'svelte';
	import { asset } from '$app/paths';
	import { followPaper } from '@wwsff/cabinet/lines';
	import { createBeeper } from './beeper.js';
	import { TtyVoice } from './tty-voice.svelte.js';
	import { Cast } from './cast.svelte.js';
	import PieMenu from '@micropolis/pie/PieMenu.svelte';
	import { fromList } from '@micropolis/pie';
	import { lockFor, pieProps, piePrefs } from './pie-prefs.svelte.js';
	import Outline from './Outline.svelte';

	/**
	 * @type {{
	 *   tty: import('@wwsff/cabinet/lines').Tty,
	 *   label: string,
	 *   voiceKey?: string,
	 *   monitor?: boolean,
	 *   rows?: number,
	 *   look?: 'glass' | 'paper',
	 *   voice?: import('./tty-voice.svelte.js').TtyVoice,
	 *   speaks?: boolean,
	 *   rings?: boolean,
	 *   onkey?: (e: KeyboardEvent) => boolean | void,
	 *   ontext?: (text: string) => boolean | void,
	 *   strayKeys?: boolean,
	 *   wrap?: boolean,
	 *   height?: number | null,
	 *   extra?: number,
	 *   grip?: boolean,
	 *   heightKey?: string,
	 *   settings?: boolean,
	 *   font?: number,
	 *   tools?: import('svelte').Snippet,
	 * }}
	 */
	let {
		tty,
		label,
		voiceKey = '',
		monitor = false,
		rows = 14,
		look = 'glass',
		voice: ownVoice = undefined,
		speaks = true,
		rings = true,
		onkey = undefined,
		ontext = undefined,
		strayKeys = false,
		wrap = true,
		height = $bindable(null),
		extra = 0,
		grip = true,
		heightKey = '',
		settings = true,
		font = 0,
		tools = undefined
	} = $props();
	/** The machine speaks for itself; this console's voice stays out of it. */
	const quiet = $derived(!!ownVoice || !speaks);

	let lines = $state.raw(['']);
	/** The line being typed, cooked; it starts as the Tty left it, for a console drawn again. */
	let typed = $state(untrack(() => (tty.disc.mode === 'raw' ? '' : tty.typing)));
	let bell = $state(false);
	let editing = $state(false);
	let copied = $state('');
	/** @type {HTMLDivElement | undefined} */
	let box = $state();
	/** @type {HTMLInputElement | undefined} */
	let field = $state();
	/** @type {HTMLTextAreaElement | undefined} */
	let area = $state();
	let back = -1;
	let dirty = false;
	/** When the last key was taken and sent. */
	let keyedAt = 0;
	/** @type {import('@wwsff/cabinet/lines').PaperMark | null} */
	let mark = null;

	const beeper = createBeeper({ resolve: asset });
	const myVoice = new TtyVoice(`tty-speak-${untrack(() => voiceKey) || 'console'}`, false);
	const cast = new Cast('tty');
	let twoVoices = $state(false);
	$effect(() => {
		myVoice.cast = twoVoices ? cast : null;
	});

	const MIN_HEIGHT = 60;
	const keptKey = untrack(() => heightKey || (voiceKey ? `console-height-${voiceKey}` : ''));
	if (untrack(() => height === null && grip) && keptKey) {
		const n = Number(globalThis.localStorage?.getItem(keptKey));
		if (Number.isFinite(n) && n >= MIN_HEIGHT) height = n;
	}
	/**
	 * The person's view, kept on the Tty (TtyView, LINES.md) so a console drawn again carries on:
	 * the lines sent, kept across reloads too; where the paper was scrolled; the caret in the
	 * line; an edit of the paper in progress.
	 */
	const view = untrack(() => tty.view);
	const historyKey = untrack(() => (voiceKey || heightKey ? `console-history-${voiceKey || heightKey}` : ''));
	const HISTORY_MOST = 200;
	if (historyKey && !view.history.length) {
		try {
			const kept = JSON.parse(globalThis.localStorage?.getItem(historyKey) ?? '[]');
			if (Array.isArray(kept)) view.history = kept.filter((l) => typeof l === 'string').slice(-HISTORY_MOST);
		} catch {
			/* Unreadable: no history. */
		}
	}
	/** A line sent, onto the history, unless the prompt it answered is secret. @param {string} text */
	function remember(text) {
		if (!text.trim() || prompt?.secret) return;
		view.history = [...view.history.filter((l) => l !== text), text].slice(-HISTORY_MOST);
		if (!historyKey) return;
		try {
			globalThis.localStorage?.setItem(historyKey, JSON.stringify(view.history));
		} catch {
			/* Storage forbidden: the history lasts until the page goes. */
		}
	}
	/**
	 * The paper's printed lines as laid out: how many, and where line i starts on the page. From
	 * the text's layout, not by pointing, so it works with the paper scrolled out of the window.
	 */
	function layout() {
		const text = box?.querySelector('pre:not(.prompt)')?.firstChild;
		if (!text) return null;
		const s = text.textContent ?? '';
		/** @type {number[]} */
		const starts = [0];
		for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', i + 1)) starts.push(i + 1);
		const range = document.createRange();
		/** @param {number} i */
		const top = (i) => {
			const at = Math.min(starts[i], s.length);
			range.setStart(text, at);
			range.setEnd(text, Math.min(at + 1, s.length));
			return (range.getClientRects()[0] ?? range.getBoundingClientRect()).top;
		};
		return { count: starts.length, top };
	}
	/** Where the paper's text starts on the page, inside its padding. */
	const boxTop = () => (box ? box.getBoundingClientRect().top + parseFloat(getComputedStyle(box).paddingTop) : 0);
	/** The line at the top of the paper's box, numbered since the paper began, or null following the bottom. */
	function topLine() {
		if (!box || atBottom()) return null;
		const l = layout();
		if (!l) return null;
		const edge = boxTop() + 1;
		let lo = 0;
		let hi = l.count - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (l.top(mid) <= edge) lo = mid;
			else hi = mid - 1;
		}
		return tty.paper.dropped + lo;
	}
	function onScroll() {
		// A box hidden as its panel closes scrolls to nothing on the way out; that is not the person scrolling.
		if (!box?.isConnected || !box.clientHeight) return;
		view.top = topLine();
	}
	/** Back to where the view was: following, or with its top line at the top. */
	function restoreScroll() {
		if (!box) return;
		const i = view.top === null ? -1 : view.top - tty.paper.dropped;
		const l = layout();
		if (i < 0 || !l || i >= l.count) return toBottom();
		box.scrollTop += l.top(i) - boxTop();
		view.top = topLine();
	}
	// What the elements hold is read as they go: the caret and the line, and an edit not yet kept.
	$effect(() => {
		const f = field;
		if (!f) return;
		return () => {
			view.caret = f.selectionStart ?? f.value.length;
			if (tty.disc.mode !== 'raw') tty.typing = f.value;
		};
	});
	$effect(() => {
		const a = area;
		if (!a) return;
		return () => {
			if (editing && mark) view.edit = { draft: a.value, mark, from: a.selectionStart, to: a.selectionEnd };
		};
	});
	onMount(() => {
		const edit = view.edit;
		view.edit = null;
		tick().then(async () => {
			// The caret first: putting it in the field scrolls the field, at the paper's foot, into view.
			field?.setSelectionRange(view.caret, view.caret);
			restoreScroll();
			if (!edit) return;
			editing = true;
			await tick();
			if (!area) return;
			const next = followPaper(edit.draft, edit.mark, tty.paper);
			mark = next.mark;
			area.value = next.copy;
			area.setSelectionRange(edit.from, edit.to);
			area.scrollTop = area.scrollHeight;
		});
	});

	const baseHeight = $derived(height === null ? `${rows * 1.25}em` : `${height}px`);
	const boxHeight = $derived(extra ? `calc(${baseHeight} + ${extra}px)` : baseHeight);

	const done = $derived(lines.slice(0, -1).join('\n'));
	const last = $derived(lines[lines.length - 1] ?? '');
	/** The discipline as the settings show it; the Tty is not reactive itself, so each redraw looks again. */
	let disc = $derived({ ...tty.disc });
	/** @param {Partial<import('@wwsff/cabinet/lines').Discipline>} change */
	function setDisc(change) {
		tty.disc = { ...tty.disc, ...change };
		disc = { ...tty.disc };
	}
	const raw = $derived(disc.mode === 'raw');
	let assist = $derived(tty.assist());
	let kind = $derived(tty.kind);
	/** What the paper's prompt asks for, as the field's hint. */
	let prompt = $state(/** @type {import('@wwsff/cabinet/lines').Prompt | null} */ (null));

	const atBottom = () => !box || box.scrollHeight - box.scrollTop - box.clientHeight < 24;

	/** Once a frame at most: printing is fast, drawing the paper is not. */
	function redraw() {
		if (dirty) return;
		dirty = true;
		requestAnimationFrame(async () => {
			dirty = false;
			const following = atBottom();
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
			if (tty.kind !== kind) {
				kind = tty.kind;
				assist = tty.assist();
			}
			if (tty.disc.mode !== disc.mode || tty.disc.upcase !== disc.upcase || tty.disc.echo !== disc.echo) disc = { ...tty.disc };
			await tick();
			if (box && following) box.scrollTop = box.scrollHeight;
			if (editing && area && following) area.scrollTop = area.scrollHeight;
		});
	}

	$effect(() => {
		const t = tty;
		const v = quiet;
		lines = [...t.paper.lines];
		redraw();
		return t.on((e) => {
			if (e.kind === 'heard') {
				if (!v) for (let i = 0; i < e.text.length; i++) myVoice.hear(e.text.charCodeAt(i));
				redraw();
				return;
			}
			if (e.kind === 'bell') {
				if (rings) beeper.ring();
				bell = true;
				setTimeout(() => (bell = false), 200);
			} else if (e.kind === 'line') {
				// Sent by anyone, the port too: the field shows what the Tty is left with.
				if (t.disc.mode !== 'raw') typed = t.typing;
				if (!v) myVoice.typed(`${e.text}\r`);
			}
			else if (!v && e.kind === 'key' && t.disc.mode === 'raw') myVoice.typed(e.text);
			redraw();
		});
	});

	onMount(() => {
		if (rings) beeper.preload();
	});

	/** Puts the keys on this console's line. */
	export function focus() {
		field?.focus({ preventScroll: true });
	}

	/** Back to the line being typed on; the paper follows again. */
	export function toBottom() {
		if (box) box.scrollTop = box.scrollHeight;
	}

	/** The paper's box, for a machine that measures how many columns fit. */
	export function paper() {
		return box;
	}

	/** A key as the character it makes, or '' for one the field keeps. @param {KeyboardEvent} e */
	function charOf(e) {
		if (e.metaKey || e.altKey) return '';
		if (e.ctrlKey) return /^[a-z@[\\\]^_]$/i.test(e.key) ? String.fromCharCode(e.key.toUpperCase().charCodeAt(0) & 0o37) : '';
		if (e.key === 'Enter') return '\r';
		if (e.key === 'Escape') return '\x1b';
		if (!raw) return '';
		if (e.key === 'Backspace' || e.key === 'Delete') return '\x7f';
		if (e.key === 'Tab') return '\t';
		return e.key.length === 1 ? e.key : '';
	}

	/** Page and arrow keys, raw, scroll the paper: a line, a page, the top, the bottom. @param {KeyboardEvent} e */
	function scrollKey(e) {
		if (!box || e.ctrlKey || e.metaKey || e.altKey) return false;
		const line = 1.25 * parseFloat(getComputedStyle(box).fontSize);
		const page = box.clientHeight - line;
		/** @type {Record<string, number>} */
		const by = { PageUp: -page, PageDown: page, ...(raw ? { ArrowUp: -line, ArrowDown: line, Home: -box.scrollHeight, End: box.scrollHeight } : {}) };
		if (!(e.key in by)) return false;
		box.scrollBy({ top: by[e.key] });
		return true;
	}

	/** @param {KeyboardEvent} e */
	function onKey(e) {
		if (onkey?.(e) || e.defaultPrevented) return;
		// Copy wins over Control-C while something on the paper is selected.
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && String(globalThis.getSelection?.() ?? '')) return;
		if (!raw && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			const history = view.history;
			if (!history.length) return;
			e.preventDefault();
			back = e.key === 'ArrowUp' ? Math.min(history.length - 1, back + 1) : Math.max(-1, back - 1);
			typed = back < 0 ? '' : history[history.length - 1 - back];
			return;
		}
		if (scrollKey(e)) {
			e.preventDefault();
			return;
		}
		const ch = charOf(e);
		if (!ch) return;
		e.preventDefault();
		keyedAt = performance.now();
		toBottom();
		if (raw) return tty.key(ch);
		tty.typing = typed;
		if (ch === '\r') {
			remember(typed);
			back = -1;
			tty.enter();
		} else tty.key(ch);
		typed = tty.typing;
	}

	/** Key mode: text that reached the field without keys, from dictation, a phone's keyboard or an IME, goes as typed. @param {Event & { currentTarget: HTMLInputElement }} e */
	function onInput(e) {
		const text = e.currentTarget.value;
		if (!raw || !text) return;
		e.currentTarget.value = typed = '';
		// A key already sent: some synthetic typing inserts its text after the key was taken.
		if (performance.now() - keyedAt < 50) return;
		toBottom();
		if (ontext?.(text)) return;
		for (const ch of text) tty.key(ch);
	}

	/** Keys typed with nothing focused, when the console takes them. @param {KeyboardEvent} e */
	function onWindowKey(e) {
		if (!strayKeys || monitor || editing || (e.target !== document.body && e.target !== document.documentElement)) return;
		if (e.metaKey || e.altKey || e.key === 'Shift' || e.key === 'Control') return;
		focus();
		onKey(e);
	}

	/** A click on the paper is for typing, unless it selected text to copy. */
	function onPaperUp() {
		if (!monitor && !String(globalThis.getSelection?.() ?? '')) focus();
	}

	/** Pasted lines go as typed, each with Return, but the last, which stays to edit. @param {ClipboardEvent} e */
	function onPaste(e) {
		const text = e.clipboardData?.getData('text/plain') ?? '';
		if (!raw && !/[\r\n]/.test(text)) return;
		e.preventDefault();
		toBottom();
		if (raw) {
			for (const ch of text.replace(/\r\n|\n/g, '\r')) tty.key(ch);
			return;
		}
		const parts = (typed + text).split(/\r\n|\r|\n/);
		typed = parts.pop() ?? '';
		for (const p of parts) {
			remember(p);
			tty.typeLine(p);
		}
	}

	/** @param {string} ch */
	function control(ch) {
		tty.typing = typed;
		tty.key(ch);
		typed = tty.typing;
		focus();
	}

	/** @param {string} text */
	function example(text) {
		if (raw) tty.typeLine(text);
		else typed = text;
		focus();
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
		if (area) tty.setPaper(area.value);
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
		tty.setPaper('');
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

	/** The settings' sheet is on the page, and unfolded. */
	let sheet = $state(false);
	let sheetOpen = $state(true);
	/** @type {HTMLElement | undefined} */
	let sheetEl = $state();
	/** @type {HTMLButtonElement | undefined} */
	let handleEl = $state();
	async function openSheet() {
		sheet = sheetOpen = true;
		await tick();
		sheetEl?.scrollIntoView({ block: 'nearest' });
		sheetEl?.querySelector('input')?.focus({ preventScroll: true });
	}
	function dismissSheet() {
		sheet = false;
		handleEl?.focus({ preventScroll: true });
	}

	/** What the terminal offers, for its pie and for the frame it is in. @returns {import('./Outline.svelte').FrameItem[]} */
	export function menu() {
		return [
			{ label: 'Copy', about: 'Copy the selection, or the whole paper', run: copy },
			...(!monitor && settings ? [{ label: 'Settings…', about: 'How this terminal takes keys and prints: a sheet under it', run: openSheet }] : []),
			{ label: 'Clear', about: 'A clean sheet of paper', run: clear },
			editing ? { label: 'Done editing', about: 'The edited text becomes the paper', run: keepEdits } : { label: 'Edit', about: 'Edit the paper by hand', run: edit }
		];
	}
	/** @type {{ x: number, y: number, pressed: boolean, lock: boolean, items: import('./Outline.svelte').FrameItem[] } | null} */
	let pieAt = $state.raw(null);
	const terminalPie = $derived(pieAt && fromList(pieAt.items.map((f, i) => ({ label: f.label, about: f.about, action: `${i}` })), { label, labels: { radius: 64 } }));
	/** @param {PointerEvent | KeyboardEvent} e */
	function openPie(e) {
		const press = e.type === 'pointerdown';
		if (!press && /** @type {KeyboardEvent} */ (e).key !== 'Enter' && /** @type {KeyboardEvent} */ (e).key !== ' ') return;
		e.preventDefault();
		e.stopPropagation();
		const r = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		pieAt = { x: r.left + r.width / 2, y: r.top + r.height / 2, pressed: press, lock: press && lockFor(/** @type {PointerEvent} */ (e)), items: menu() };
	}
	/** @param {string} _id @param {import('@micropolis/pie').Item | undefined} item */
	function pieChose(_id, item) {
		const f = pieAt?.items[Number(item?.action)];
		pieAt = null;
		f?.run?.();
	}

	/** @type {{ y: number, from: number } | null} */
	let sizing = $state(null);
	/** @param {number | null} to */
	function resize(to) {
		const following = atBottom();
		height = to === null ? null : Math.round(Math.max(MIN_HEIGHT, Math.min(4000, to)));
		if (following) tick().then(toBottom);
	}
	function keepHeight() {
		if (!keptKey) return;
		try {
			if (height === null) globalThis.localStorage?.removeItem(keptKey);
			else globalThis.localStorage?.setItem(keptKey, String(height));
		} catch {
			/* Storage forbidden: the height lasts until the page goes. */
		}
	}
	/** @param {PointerEvent} e */
	function gripDown(e) {
		if (e.button !== 0 || !box) return;
		e.preventDefault();
		/** @type {HTMLElement} */ (e.currentTarget).setPointerCapture(e.pointerId);
		sizing = { y: e.clientY, from: (editing && area ? area : box).offsetHeight - extra };
	}
	/** @param {PointerEvent} e */
	function gripMove(e) {
		if (sizing) resize(sizing.from + e.clientY - sizing.y);
	}
	function gripUp() {
		if (!sizing) return;
		sizing = null;
		keepHeight();
	}
	/** A line at a time, five with Shift. @param {KeyboardEvent} e */
	function gripKey(e) {
		if (!box || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
		e.preventDefault();
		const line = 1.25 * parseFloat(getComputedStyle(box).fontSize);
		resize(box.offsetHeight - extra + (e.key === 'ArrowDown' ? 1 : -1) * line * (e.shiftKey ? 5 : 1));
		keepHeight();
	}
</script>

<svelte:window onkeydown={onWindowKey} />

<div class={['console', `look-${look}`, { bell }]}>
	<div class="bar">
		<button type="button" class="handle" bind:this={handleEl} aria-haspopup="menu" aria-label="{label}: its menu" title="🥧 {label}: press for its menu, flick toward an item and let go, or click and pick" onpointerdown={openPie} onkeydown={openPie}>⌨️</button>
		<span class="kind">{kind}</span>
		<button type="button" onclick={copy} title="Copy the selection, or the whole paper">Copy</button>
		<button type="button" onclick={clear}>Clear</button>
		{#if !quiet}
			<label title="Read what the machine prints aloud"><input type="checkbox" checked={myVoice.speak} onchange={(e) => myVoice.setSpeak(e.currentTarget.checked)} /> Speak</label>
			{#if myVoice.speak}
				<label title="Your lines in your voice, the machine's in another"><input type="checkbox" bind:checked={twoVoices} /> Two voices</label>
			{/if}
		{/if}
		{#if tools}<span class="tools">{@render tools()}</span>{/if}
		<!-- Last, as its label changes width: nothing after it moves. -->
		{#if editing}
			<button type="button" onclick={keepEdits} title="The edited text becomes the paper; output goes on below it">Done editing</button>
		{:else}
			<button type="button" onclick={edit} title="Edit the paper by hand; output goes on arriving below your edits">Edit</button>
		{/if}
		{#if copied}<span class="note" role="status">{copied}</span>{/if}
	</div>

	{#if editing}
		<textarea bind:this={area} class={['paper', 'edit', { nowrap: !wrap }]} style:height={boxHeight} style:font-size={font ? `${font}rem` : null} aria-label="{label}: the paper, editable" spellcheck="false"></textarea>
	{/if}
	<div class={['paper', { hidden: editing, nowrap: !wrap }]} bind:this={box} style:height={boxHeight} style:font-size={font ? `${font}rem` : null} onscroll={onScroll} role="log" aria-label={label} onpointerup={onPaperUp}>
		{#if done}<pre>{done}</pre>{/if}
		<div class="live">
			<pre class="prompt">{last}</pre>
			{#if !monitor}
				<input
					bind:this={field}
					bind:value={typed}
					type={prompt?.secret && !raw ? 'password' : 'text'}
					onkeydown={onKey}
					oninput={onInput}
					onpaste={onPaste}
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					aria-label={raw ? `${label}: keys go straight to the machine` : prompt ? `${label}: type ${prompt.ask}, then Return` : `${label}: type a line, then Return`}
					placeholder={raw ? 'keys go straight to the machine' : prompt ? prompt.ask : ''}
				/>
			{/if}
		</div>
	</div>
	{#if grip}
		<button
			type="button"
			class={['grip', { sizing }]}
			aria-label="{label}: its height. Drag, or the up and down arrow keys"
			title="Drag to make the paper taller or shorter. Arrow keys: a line at a time, Shift for five. Double-click: back to the usual height."
			onpointerdown={gripDown}
			onpointermove={gripMove}
			onpointerup={gripUp}
			onpointercancel={gripUp}
			onkeydown={gripKey}
			ondblclick={() => {
				resize(null);
				keepHeight();
			}}
		></button>
	{/if}
	{#if !quiet}<div class="sr-only" aria-live="polite" aria-atomic="true">{myVoice.announce}</div>{/if}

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

	{#if sheet}
		<div class="sheet" bind:this={sheetEl}>
			<Outline id="tty-settings-{voiceKey || label}" icon="🎚️" title="{label}: settings" hint="How this terminal takes keys and prints" resize={false} bind:open={sheetOpen} ondismiss={dismissSheet}>
				<p class="row">
					<label><input type="radio" name="mode-{label}" value="cooked" checked={!raw} onchange={() => setDisc({ mode: 'cooked' })} /> Line at a time</label>
					<label><input type="radio" name="mode-{label}" value="raw" checked={raw} onchange={() => setDisc({ mode: 'raw' })} /> Each key</label>
					<label title="Print what you type, for a machine that does not echo"><input type="checkbox" checked={disc.echo} onchange={(e) => setDisc({ echo: e.currentTarget.checked })} /> Echo</label>
					<label><input type="checkbox" checked={disc.upcase} onchange={(e) => setDisc({ upcase: e.currentTarget.checked })} /> Upper case</label>
					<label title="Blank for none, a number for every N columns, or the columns">Tab stops <input class="tabs" value={tabsText()} onchange={(e) => setTabs(e.currentTarget.value)} /></label>
				</p>
			</Outline>
		</div>
	{/if}
</div>

{#if pieAt && terminalPie}
	<PieMenu {...pieProps()} pie={terminalPie} at={pieAt} pressed={pieAt.pressed} lock={pieAt.lock} policy={{ showDelay: piePrefs.delay }} onchoose={pieChose} oncancel={() => (pieAt = null)} />
{/if}

<style>
	.handle {
		font-size: 1.2rem;
		line-height: 1;
		min-width: 1.9rem;
		min-height: 1.9rem;
		padding: 0.1rem;
		border: none;
		border-radius: 0.4rem;
		background: none;
		cursor: context-menu;
		touch-action: none;
	}
	.handle:hover,
	.handle:focus-visible {
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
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
	.tools {
		display: contents;
	}
	.note {
		opacity: 0.8;
	}
	/* The paper and the textarea that edits it are one box: every measurement here is both's. */
	.paper {
		display: block;
		margin: 0;
		overflow: auto;
		background: #050a05;
		color: #b8f0b8;
		font: inherit;
		font-family: ui-monospace, monospace;
		padding: 0.3rem 0.5rem;
		border: 1px solid #1f3a20;
		box-sizing: border-box;
		width: 100%;
		cursor: text;
	}
	/* A teletype's paper: black on cream. */
	.look-paper .paper {
		background: #f4f0e2;
		color: #222;
		border: none;
		border-radius: 4px;
		padding: 0.5em 0.7em;
		font: 0.85rem/1.25 ui-monospace, 'SF Mono', Menlo, monospace;
	}
	.look-paper .live input:focus-visible {
		outline: none;
	}
	.look-paper .paper:focus-within {
		outline: 2px solid #c90;
	}
	.bell .paper {
		border-color: #f0e080;
		filter: brightness(1.3);
	}
	.paper.hidden {
		display: none;
	}
	.paper.edit {
		resize: none;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.paper.edit.nowrap {
		white-space: pre;
		word-break: normal;
	}
	pre {
		margin: 0;
		font: inherit;
		white-space: pre-wrap;
		word-break: break-all;
	}
	.nowrap pre {
		white-space: pre;
		word-break: normal;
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
	.live input:focus::placeholder {
		color: transparent;
	}
	.live input:focus-visible {
		outline: 1px dotted #b8f0b8;
	}
	.grip {
		display: grid;
		width: 100%;
		padding: 0;
		margin-top: -0.3rem;
		border: none;
		background: none;
		color: inherit;
		place-items: center;
		height: 0.75rem;
		cursor: ns-resize;
		touch-action: none;
	}
	.grip::before {
		content: '';
		width: 3rem;
		height: 3px;
		border-radius: 2px;
		background: currentColor;
		opacity: 0.3;
	}
	.grip:hover::before,
	.grip:focus-visible::before,
	.grip.sizing::before {
		opacity: 0.8;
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
