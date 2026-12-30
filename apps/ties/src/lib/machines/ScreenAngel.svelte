<script>
	/**
	 * A screen angel beside the Apple: it watches the machine's own 560x192 pixels, keeps the
	 * game's state from what it sees, says what the game wants, makes the moves it can make
	 * alone and asks for typed answers in a page field while the machine's keyboard is off.
	 * Turned off, the player has the machine and every move to themselves. `away`: its node is closed
	 * or put away and its switches are in the toolbar. It watches and speaks, but with no field to
	 * type in, it asks nothing and leaves the keyboard alone.
	 */
	import { onMount, tick } from 'svelte';
	import { askKeys, fillNow, fillReply, finishedLines, newLines, placeOf } from '@wwsff/cabinet/angel';
	import { pieces } from '../tty-voice.svelte.js';
	import { apple } from '../apple.svelte.js';
	import { loadAngel } from '../angels.js';
	import AdventurePad from './AdventurePad.svelte';
	import VoicePicker from '@hyperties/ui/VoicePicker.svelte';
	import VoiceTone from '@hyperties/ui/VoiceTone.svelte';
	import { utterance } from '@hyperties/ui/voice.svelte.js';
	import { toolbar } from '../toolbar.svelte.js';
	import Pinnable from '../Pinnable.svelte';

	/** @typedef {import('@wwsff/cabinet/angel').StateSpec} StateSpec */

	/**
	 * @type {{
	 *   path: string,
	 *   move: (label: string) => void,
	 *   moves?: string[] | null,
	 *   controls?: import('svelte').Snippet,
	 *   guide?: import('svelte').Snippet,
	 *   away?: boolean,
	 * }}
	 */
	let { path, move, moves = $bindable(null), controls, guide, away = false } = $props();

	const ON = 'screen-angel';
	const SPEAK = 'screen-angel-speech';
	const REQUESTS = 'screen-angel-requests';
	/** The requests under the field: open unless closed last time. */
	let requestsOpen = $state(globalThis.localStorage?.getItem(REQUESTS) !== 'closed');
	const GUIDE = 'screen-angel-guide';
	/** The game's guide, last in the angel: open unless closed last time. */
	let guideOpen = $state(globalThis.localStorage?.getItem(GUIDE) !== 'closed');
	/** The voice's picker and sliders: closed unless the person opened them. */
	const VOICE = 'screen-angel-voice';
	let voiceOpen = $state(globalThis.localStorage?.getItem(VOICE) === 'open');
	const LOCKED = 'Keys go to the field below the screen. Turn the screen angel off to type here.';

	let on = $state(true);
	let speaking = $state(false);
	/** @type {StateSpec | null} */
	let state = $state(null);
	let answered = $state(false);
	/** Machine seconds spent in the state. */
	let held = $state(0);
	let value = $state('');
	let failed = $state('');
	/** @type {HTMLInputElement | undefined} */
	let field = $state();

	/** @type {import('@wwsff/cabinet/angel').Angel | null} */
	let angel = null;
	/** The game the angel knows is running, for an angel with games. @type {import('@wwsff/cabinet/angel').GameSpec | null} */
	let game = $state.raw(null);
	/** Where that game says the player is. @type {string | undefined} */
	let place = $state();
	let last = 0;
	let autoDone = false;

	/** The game's About, for the outline's own node (ApplePanels) while the game is the one running. */
	$effect(() => {
		apple.about = game?.about ?? '';
		return () => (apple.about = '');
	});

	const ask = $derived(on && !away && !answered ? state?.ask : undefined);

	$effect(() => {
		moves = state ? (state.moves ?? []) : null;
	});
	$effect(() => {
		apple.locked = on && !away && state?.lock ? LOCKED : '';
	});
	$effect(() => {
		apple.chat = on && ask ? (field ?? null) : null;
		return () => (apple.chat = null);
	});

	const hush = () => {
		owed = [];
		if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
	};

	const bar = toolbar('apple');
	$effect(() => {
		const off = [
			bar.offer('angel-on', 'The screen angel', angelToggle, 'control', ['apple-angel']),
			bar.offer('angel-speak', "The screen angel's voice", speakToggle, 'control', ['apple-angel']),
			bar.offer('angel-hush', 'Hush', hushButton, 'control', ['apple-angel'])
		];
		return () => off.forEach((f) => f());
	});

	/** Lines said before the page had a click or key, which browsers keep quiet until the first. */
	/** @type {string[]} */
	let owed = [];

	/** @param {string} text */
	function say(text) {
		if (!speaking || !text || typeof speechSynthesis === 'undefined') return;
		if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
			owed.push(text);
			return;
		}
		speechSynthesis.speak(utterance(text));
	}

	function payOwed() {
		const lines = owed;
		owed = [];
		if (on) for (const text of lines) say(text);
	}

	/** The move made by itself in `s`: its own, or the one the start picked, if `s` offers it. @param {StateSpec | null} s */
	const autoOf = (s) => s?.auto ?? (apple.pick && s?.moves?.includes(apple.pick) ? apple.pick : undefined);

	/** The game moved to `s`: follow it, whether or not the angel is on. @param {StateSpec} s */
	function track(s) {
		state = s;
		answered = false;
		autoDone = false;
		value = s.ask?.default ? fillNow(s.ask.default) : '';
	}

	/** The game moved to `s` while the angel is on: follow it and act on it. @param {StateSpec} s */
	async function enter(s) {
		track(s);
		if (s.music) apple.dance?.mode(s.music);
		say(s.speak ?? s.ask?.speak ?? '');
		if (s.speed) apple.speed(s.speed, s.frames ?? 0);
		if (s.ask) {
			await tick();
			field?.focus({ preventScroll: true });
			field?.select();
		}
	}

	// The angel watches the screen on or off, so it always knows where the game is; off, it
	// only stops speaking, typing and making moves.
	function step() {
		if (!angel || apple.phase !== 'running') return;
		const seconds = apple.seconds();
		if (seconds + 1 < last) {
			angel.reset(seconds);
			(on ? enter : track)(angel.state);
		}
		last = seconds;
		const rows = apple.text();
		const next = angel.step(apple.picture, seconds, rows, apple.drives?.[0] ?? '');
		if (next) (on ? enter : track)(next);
		if (angel.game !== game) {
			game = angel.game;
			if (game && on) say(game.title);
		}
		place = game ? placeOf(game, rows) : undefined;
		if (game) listen(rows);
		held = seconds - angel.since;
		if (!on) return;
		const auto = autoOf(state);
		if (auto && !autoDone && seconds - angel.since >= 1) {
			autoDone = true;
			move(auto);
		}
		const keys = angel.probe(seconds);
		if (keys) apple.type(keys);
	}

	// The game's text, read as it comes, as the PDP-10's paper is: each new finished line, the
	// person's command (its > line) and the game's answer, once the screen is quiet.
	/** The finished lines at the last look. @type {string[]} */
	let heard = [];
	/** The last row with text at the last look: the prompt, or the command being typed. */
	let typing = '';
	/** @type {string[]} */
	let toRead = [];
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let quiet;

	$effect(() => {
		apple.onPerson = cut;
		return () => (apple.onPerson = null);
	});

	/**
	 * The person typed, as the PDP-10's voice is cut off (tty-voice.svelte.js): what was being
	 * read, or waiting to be, is dropped, and all on the screen now counts as read, so only what
	 * comes after is: the command they finish with Return, then the game's answer.
	 */
	function cut() {
		clearTimeout(quiet);
		toRead = [];
		hush();
		if (game) heard = finishedLines(game, apple.text());
	}

	/** @param {string[]} rows */
	function listen(rows) {
		// Booting, the screen is the text page's leftovers (rows of inverse @), not the game's words;
		// a menu or letter the page answers by itself (auto, probe) goes by unread.
		if (!game || !state || state.id === 'loading' || autoOf(state) || state.probe) return;
		const done = finishedLines(game, rows);
		let fresh = newLines(heard, done);
		const last = rows.findLast((r) => r.trim()) ?? '';
		// The same command answered the same way often enough leaves the screen as it was.
		if (!fresh.length && last === '>' && /^>\S/.test(typing)) {
			const at = done.findLastIndex((l) => l.startsWith('>'));
			if (at >= 0) fresh = done.slice(at);
		}
		heard = done;
		typing = last;
		if (!fresh.length) return;
		toRead.push(...fresh);
		clearTimeout(quiet);
		quiet = setTimeout(readOut, 600);
	}

	function readOut() {
		const text = toRead
			.map((l) => (l.startsWith('>') ? `${l.slice(1).trim()}.` : l))
			.join(' ')
			.replace(/\s+/g, ' ')
			.replace(/^\.\s*|\s\.(?=\s|$)/g, ' ')
			.trim();
		toRead = [];
		if (!on || !text) return;
		for (const piece of pieces(text === text.toUpperCase() ? text.toLowerCase() : text)) say(piece);
	}

	/** @param {SubmitEvent} ev */
	function answer(ev) {
		ev.preventDefault();
		const a = state?.ask;
		if (!a) return;
		const typed = value.trim();
		// Nothing said in the chat: Return flips one of the panel's 120 bits, which twists the dance.
		if (a.keep && !typed) {
			apple.flip(Math.floor(Math.random() * 120));
			return;
		}
		const v = a.upper ? typed.toUpperCase() : typed;
		if (state?.id === 'name' && !v) return;
		say(a.reply ? fillReply(a.reply, typed) : v);
		apple.type(askKeys(a, v));
		if (a.keep) {
			value = '';
			field?.focus({ preventScroll: true });
		} else answered = true;
	}

	/** Typing outside any other field goes to the angel's field while it asks. @param {KeyboardEvent} ev */
	function onkeydown(ev) {
		if (!on || !ask || !field || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return;
		const t = /** @type {HTMLElement | null} */ (ev.target);
		if (t === field || (t && (t.closest('input, textarea, select, [contenteditable]') || (t.tagName === 'BUTTON' && (ev.key === 'Enter' || ev.key === ' '))))) return;
		if (ev.key.length !== 1 && ev.key !== 'Enter' && ev.key !== 'Backspace') return;
		field.focus({ preventScroll: true });
	}

	/** The last request clicked, and when: a second click on it soon after sends it. */
	let usedLast = { text: '', at: 0 };
	const AGAIN_MS = 600;

	/** One click puts the request in the field; the same one clicked again soon after sends it. @param {string} example */
	function use(example) {
		const now = performance.now();
		const again = usedLast.text === example && value === example && now - usedLast.at < AGAIN_MS;
		usedLast = { text: example, at: now };
		value = example;
		field?.focus({ preventScroll: true });
		if (again) {
			usedLast = { text: '', at: 0 };
			field?.form?.requestSubmit();
		}
	}

	/** @param {boolean} v */
	function setOn(v) {
		on = v;
		localStorage.setItem(ON, v ? 'on' : 'off');
		// On again: the state is where the game is now, followed while off; no fresh start.
		if (v && state) {
			if (state.music) apple.dance?.mode(state.music);
			if (state.speed) apple.speed(state.speed, state.frames ?? 0);
			tick().then(() => field?.focus({ preventScroll: true }));
		} else if (!v) hush();
	}

	/** @param {boolean} v */
	function setSpeaking(v) {
		speaking = v;
		localStorage.setItem(SPEAK, v ? 'on' : 'off');
		if (!v) hush();
	}

	onMount(() => {
		on = localStorage.getItem(ON) !== 'off';
		speaking = localStorage.getItem(SPEAK) === 'on';
		let gone = false;
		loadAngel(path).then(
			(a) => {
				if (gone) return;
				angel = a;
				enter(a.state);
			},
			(e) => (failed = e instanceof Error ? e.message : String(e))
		);
		const timer = setInterval(step, 200);
		return () => {
			gone = true;
			clearInterval(timer);
			apple.locked = '';
			moves = null;
		};
	});
</script>

<svelte:window
	onpointerdowncapture={payOwed}
	onkeydowncapture={(ev) => {
		payOwed();
		onkeydown(ev);
	}}
/>

{#snippet angelToggle(compact = false)}
	<button
		type="button"
		class={{ on }}
		aria-pressed={on}
		aria-label="Screen angel"
		title={on
			? 'The screen angel is on: it says what the game wants, makes the moves it can and asks for typed answers below the screen. Click to have the machine to yourself.'
			: 'The screen angel is off: the keyboard and every move are yours. Click to have it watch and help again.'}
		onclick={() => setOn(!on)}>😇{compact ? '' : on ? ' Screen angel on' : ' Screen angel off'}</button
	>
{/snippet}

{#snippet speakToggle(compact = false)}
	<button
		type="button"
		class={{ on: on && speaking }}
		aria-pressed={speaking}
		aria-label="Speak"
		disabled={!on}
		title={!on
			? 'The screen angel is off, and says nothing.'
			: speaking
				? 'Speaking: the screen angel reads aloud what the game wants. Click for quiet; it still shows it.'
				: 'Quiet: the screen angel shows what the game wants without saying it. Click to hear it.'}
		onclick={() => setSpeaking(!speaking)}>{speaking ? '🗣' : '🤐'}{compact ? '' : speaking ? ' Speaking' : ' Quiet'}</button
	>
{/snippet}

{#snippet hushButton(compact = false)}
	<button type="button" aria-label="Hush" disabled={!on || !speaking} title="Hush: stop this line now and drop what was waiting to be said. Speaking stays on for the next." onclick={hush}
		>🤫{compact ? '' : ' Hush'}</button
	>
{/snippet}

{#if !away}
	<section class="angel" aria-label="Screen angel">
		{#if on}
			<p class="say" aria-live="polite">{state?.say ?? 'Watching the screen.'}</p>
			{@render controls?.()}
			{#if game}<AdventurePad {game} {place} />{/if}
			{#if ask}
				<form onsubmit={answer}>
					<label>
						<span>{ask.label}</span>
						<input bind:this={field} bind:value maxlength={ask.maxlength} autocomplete="off" spellcheck="false" class={{ upper: ask.upper }} />
					</label>
					<button type="submit" disabled={state?.id === 'name' && !value.trim()}>OK</button>
					{#if ask.hint}<small>{ask.hint}</small>{/if}
					{#if ask.examples?.length || ask.groups?.length}
						{@const count = (ask.examples?.length ?? 0) + (ask.groups ?? []).reduce((n, g) => n + g.examples.length, 0)}
						<details
							class="requests"
							open={requestsOpen}
							ontoggle={(e) => {
								requestsOpen = e.currentTarget.open;
								globalThis.localStorage?.setItem(REQUESTS, requestsOpen ? 'open' : 'closed');
							}}
						>
							<summary>{count} {count === 1 ? 'request' : 'requests'} to pick from: click one to put it in the field, double-click to send it</summary>
							{#if ask.examples?.length}
								<p class="examples">
									{#each ask.examples as e (e)}
										<button type="button" class="example" title="Click to put this in the field; double-click to send it" onclick={() => use(e)}>{e}</button>
									{/each}
								</p>
							{/if}
							{#each ask.groups ?? [] as g (g.label)}
								<div class="group">
									<h4>{g.label}</h4>
									<p class="examples">
										{#each g.examples as e (e)}
											<button type="button" class="example" title="Click to put this in the field; double-click to send it" onclick={() => use(e)}>{e}</button>
										{/each}
									</p>
								</div>
							{/each}
						</details>
					{/if}
				</form>
			{/if}
		{:else}
			<p class="say">Off: the keyboard goes to the Apple; the moves that fit the screen are shown.</p>
			{@render controls?.()}
			{#if game}<AdventurePad {game} {place} />{/if}
		{/if}
		{#if failed}<p class="say failed">{failed}</p>{/if}
		<!-- The game's line and the answer come first; the angel's own buttons and voice after them. -->
		<div class="bar">
			<Pinnable {bar} id="angel-on" />
			{@render speakToggle(false)}
			<Pinnable {bar} id="angel-hush" />
			{#if on && state}<span class="where" title="The screen angel's state, and Apple time spent in it">{state.id} · {Math.floor(held / 60)}:{String(Math.floor(held % 60)).padStart(2, '0')}</span>{/if}
		</div>
		{#if on && speaking}
			<details
				class="voice"
				open={voiceOpen}
				ontoggle={(e) => {
					voiceOpen = e.currentTarget.open;
					globalThis.localStorage?.setItem(VOICE, voiceOpen ? 'open' : 'closed');
				}}
			>
				<summary>Voice</summary>
				<div class="bar"><VoicePicker /><VoiceTone /></div>
			</details>
		{/if}
		{#if guide}
			<details
				class="guide"
				open={guideOpen}
				ontoggle={(e) => {
					guideOpen = e.currentTarget.open;
					globalThis.localStorage?.setItem(GUIDE, guideOpen ? 'open' : 'closed');
				}}
			>
				<summary>Guide</summary>
				{@render guide()}
			</details>
		{/if}
	</section>
{/if}

<style>
	.guide {
		margin-top: 0.4rem;
	}
	.bar {
		margin-top: 0.5rem;
	}
	.voice > summary {
		cursor: pointer;
		font-size: 0.8rem;
		opacity: 0.75;
	}
	.guide > summary {
		cursor: pointer;
		font-weight: 600;
	}
	.guide > :global(:not(summary)) {
		max-width: 52rem;
	}
	.angel {
		margin-top: 0.6rem;
		padding: 0.5rem 0.7rem;
		border: 1px solid #1f3a20;
		border-radius: 4px;
		font: 0.9rem system-ui, sans-serif;
	}
	button.on {
		background: #cfc;
		color: #000;
	}
	/* Wraps rather than squeezing: each control keeps its own size, the labels stay on one line. */
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 1rem;
		font-size: 0.8rem;
		opacity: 0.85;
	}
	.bar > :global(*) {
		flex: none;
	}
	.where {
		margin-left: auto;
		font-variant-numeric: tabular-nums;
		opacity: 0.7;
	}
	.say:first-child {
		margin-top: 0;
	}
	.say {
		margin: 0.4rem 0 0;
		line-height: 1.4;
	}
	form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 0.5rem;
		margin-top: 0.5rem;
	}
	form label {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	form span {
		font-weight: 600;
		white-space: nowrap;
	}
	input:not([type]) {
		flex: 1;
		min-width: 12rem;
		font: 1rem ui-monospace, monospace;
	}
	.requests {
		flex-basis: 100%;
	}
	.requests summary {
		cursor: pointer;
		font-size: 0.8rem;
		opacity: 0.75;
	}
	.examples {
		flex-basis: 100%;
		display: flex;
		flex-wrap: wrap;
		gap: 0.15rem 1rem;
		margin: 0;
	}
	.group {
		flex-basis: 100%;
		margin-top: 0.35rem;
	}
	.group h4 {
		margin: 0 0 0.1rem;
		font-size: 0.8rem;
		font-weight: 600;
		opacity: 0.75;
	}
	.example {
		max-width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: #8fd88f;
		font: 0.85rem ui-monospace, monospace;
		line-height: 1.35;
		text-align: left;
		text-decoration: underline;
		cursor: pointer;
	}
	.upper {
		text-transform: uppercase;
	}
	small {
		flex-basis: 100%;
		opacity: 0.75;
	}
	.failed {
		color: #e8a070;
	}
</style>
