// A terminal that talks, as the PDP-7's teletype does (CabinetApplet.svelte): what the machine
// prints is gathered until it pauses, then announced to screen readers and, with Speak on,
// read aloud in the site's voice (voice.svelte.js), or a game's cast (cast.svelte.js). Output that comes in bursts is read in turn,
// all of it; typing cuts the reading off, since the person has moved on. The echo of what the
// person types is skipped as it prints, so half a word is never read; the line they typed is
// read when they press Return, then the machine's answer. While a page types a boot for the
// person, only what prints after its last step is read.

import { currentVoice, tone } from '@hyperties/ui/voice.svelte.js';

/** How long the machine is quiet before what it printed is read. */
const PAUSE_MS = 500;
/** The most read at once: the end of a listing that runs on for pages, not all of it. */
const MOST = 6000;
/** Chrome stops an utterance after about fifteen seconds, so long text goes as sentences up to this long. */
const PIECE = 240;

/** Text in pieces of whole sentences, each at most PIECE long unless one sentence is longer. @param {string} text */
export function pieces(text) {
	const out = [];
	let cur = '';
	for (const s of text.match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) ?? [text]) {
		if (cur && cur.length + s.length > PIECE) {
			out.push(cur.trim());
			cur = '';
		}
		cur += s;
	}
	if (cur.trim()) out.push(cur.trim());
	return out;
}

/** Words after which the rest of the line is what a player says to others, read as typed. */
const SPEAKING = new Set(['say', 'tell', 'shout', 'speak', 'ask']);

/**
 * A typed line as it is said: each word in full from `says`, so G SWORD WI SACK is said "get
 * sword with sack"; after SAY, TELL or SHOUT, or a quote, the rest as typed, so SAY I AM HERE
 * keeps its I. Punctuation between words stays where it is.
 * @param {string} line @param {Record<string, string> | null} says
 */
export function sayLine(line, says) {
	if (!says) return line;
	const parts = line.split(/(\s+|[,.:;"]+)/);
	for (let i = 0; i < parts.length; i++) {
		const p = parts[i];
		if (p.includes('"')) break;
		const full = says[p.toLowerCase()];
		if (full) parts[i] = full;
		if (SPEAKING.has((full ?? p).toLowerCase())) break;
	}
	return parts.join('');
}

/**
 * The page URL's `?speak`, as `?music` (bus-dance.svelte.js): true when it is there (`?speak`,
 * `?speak=on`), false for `?speak=0` or `?speak=off`, null when absent. For this visit only.
 */
const urlSpeak = () => {
	const v = globalThis.location ? new URLSearchParams(globalThis.location.search).get('speak') : null;
	return v === null ? null : !/^(0|off|false|no)$/i.test(v);
};

export class TtyVoice {
	/** On: read aloud, until the person turns it off. Kept under `key`. */
	speak = $state(true);
	/** A game's cast (cast.svelte.js): your line in your voice, the answer in the narrator's. Null: all in the Machine Room's. @type {import('./cast.svelte.js').Cast | null} */
	cast = null;
	/** The program's short words, said in full when the line you typed is read (`sayLine`). @type {Record<string, string> | null} */
	says = null;
	/** The words for an aria-live region; set anew each time, so the same words twice are read twice. */
	announce = $state('');
	#key;
	#said = '';
	#echo = '';
	/** The line the person is typing, and the last one they finished with Return, to be read. */
	#line = '';
	#command = '';
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	#timer;
	/** @type {any} */
	#speech = null;
	/** What was to be read before the person's first click or key. @type {string | null} */
	#held = null;
	/** The page is typing the boot for the person: what prints waits, and each step it types drops it. */
	#booting = false;
	/** Counts the cut-offs, so a reading still loading its voice when one comes is dropped. */
	#cuts = 0;

	/** @param {string} key @param {boolean} [fallback] on or off before the person has chosen */
	constructor(key, fallback = true) {
		this.#key = key;
		this.use(key, fallback);
	}

	/**
	 * Keep the choice under `key` from now on, as a page does for each program it runs: what was
	 * kept there, else `fallback`. The URL's `?speak` wins over both.
	 * @param {string} key @param {boolean} fallback
	 */
	use(key, fallback) {
		this.#key = key;
		let kept = null;
		try {
			kept = globalThis.localStorage?.getItem(key) ?? null;
		} catch {
			/* Storage forbidden: the fallback. */
		}
		this.speak = kept === null ? fallback : kept === '1';
		const asked = urlSpeak();
		if (asked !== null) this.speak = asked;
	}

	/** @param {boolean} on */
	setSpeak(on) {
		this.speak = on;
		try {
			globalThis.localStorage?.setItem(this.#key, on ? '1' : '');
		} catch {
			/* Storage forbidden: until the page goes. */
		}
		this.#speech?.cancel();
		if (on) this.#aloud('Speaking.');
	}

	/**
	 * Keys typed: their echo is skipped as it prints, so a word half typed is never read, and a
	 * line the person typed is read when they press Return, before what the machine answers.
	 * The page's own keys (`own` false, a boot's steps) are not read.
	 * @param {string} text @param {boolean} [own]
	 */
	typed(text, own = true) {
		this.#echo += text.replace(/[^\x20-\x7e]/g, '');
		if (own)
			for (const ch of text) {
				if (ch === '\r' || ch === '\n') {
					if (this.#line.trim()) this.#command = this.#line.trim();
					this.#line = '';
				} else if (ch === '\x7f' || ch === '\b') this.#line = this.#line.slice(0, -1);
				else if (ch === '\x15') this.#line = '';
				else if (ch >= ' ' && ch <= '~') this.#line += ch;
			}
		this.#cuts++;
		this.#speech?.cancel();
	}

	/** A character the machine printed. @param {number} code */
	hear(code) {
		const c = code & 0o177;
		const ch = c === 0o15 || c === 0o12 ? ' ' : c >= 0o40 && c < 0o177 ? String.fromCharCode(c) : '';
		if (!ch) return;
		if (this.#echo && ch === this.#echo[0]) {
			this.#echo = this.#echo.slice(1);
			return;
		}
		if (ch !== ' ') this.#echo = '';
		this.#said += ch;
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.#pause(), PAUSE_MS);
	}

	/** The page starts typing a boot for the person: nothing is read until `handOver`. */
	boot() {
		this.stop();
		this.#booting = true;
	}

	/** The page typed a step of the boot; what printed before it is the boot's, not to be read. */
	mark() {
		if (this.#booting) this.#said = '';
	}

	/** The boot is done, or the person has typed: what printed since the boot's last step is read. */
	handOver() {
		if (!this.#booting) return;
		this.#booting = false;
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.#pause(), PAUSE_MS);
	}

	#pause() {
		if (this.#booting) return;
		const text = this.#said.replace(/\s+/g, ' ').trim().slice(-MOST);
		this.#said = '';
		if (!text) return;
		this.announce = '';
		requestAnimationFrame(() => (this.announce = text));
		const answer = text
			.replace(/(^|\s)[*>]+(?=\s|$)/g, '$1')
			.replace(/\s+\.$/, '')
			.replace(/\s+/g, ' ')
			.trim();
		const command = sayLine(this.#command, this.says);
		this.#command = '';
		if (!this.speak) return;
		if (this.cast) {
			if (command) this.#aloud(command, 'you');
			if (answer) this.#aloud(answer, 'narrator');
			return;
		}
		const spoken = command ? `${command}${/[.!?]$/.test(command) ? '' : '.'} ${answer}`.trim() : answer;
		if (spoken) this.#aloud(spoken);
	}

	/** @param {string} text @param {import('./cast.svelte.js').Role} [role] a part of the cast, when there is one */
	async #aloud(text, role = 'narrator') {
		if (!globalThis.speechSynthesis) return;
		if (globalThis.navigator?.userActivation && !navigator.userActivation.hasBeenActive) return this.#later(text);
		const cuts = this.#cuts;
		if (!this.#speech) {
			const { SpeechSystem } = await import('@hyperties/ui/speech.js');
			this.#speech ??= new SpeechSystem();
			await this.#speech.ready;
		}
		if (cuts !== this.#cuts) return;
		const opts = this.cast ? this.cast.opts(role) : tone();
		const voice = this.cast ? this.cast.voiceOf(role) : currentVoice();
		for (const piece of pieces(text)) {
			if (voice) this.#speech.speakWithVoice(piece, voice, opts);
			else this.#speech.speak(piece, { voiceType: 'female', language: 'en', ...opts });
		}
	}

	/** Browsers speak only after the person has clicked or typed: what came before waits, and the last of it is read then. @param {string} text */
	#later(text) {
		const first = this.#held === null;
		this.#held = `${this.#held ?? ''} ${text}`.slice(-MOST);
		if (!first) return;
		const go = () => {
			window.removeEventListener('pointerdown', go, true);
			window.removeEventListener('keydown', go, true);
			const held = this.#held ?? '';
			this.#held = null;
			if (this.speak && held.trim()) this.#aloud(held.trim());
		};
		window.addEventListener('pointerdown', go, true);
		window.addEventListener('keydown', go, true);
	}

	stop() {
		clearTimeout(this.#timer);
		this.#booting = false;
		this.#cuts++;
		this.#said = '';
		this.#echo = '';
		this.#line = '';
		this.#command = '';
		this.#speech?.cancel();
	}

	/** Stop talking now, and drop what was waiting to be read; Speak stays on for what comes next. */
	hush() {
		clearTimeout(this.#timer);
		this.#cuts++;
		this.#said = '';
		this.#speech?.cancel();
		globalThis.speechSynthesis?.cancel();
	}
}
