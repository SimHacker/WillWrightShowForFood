/**
 * A game's cast of voices: yours, for the lines you type, and the narrator's, for what the game
 * says, each with its own speed and pitch, kept in this browser under `cast-<game>`. MUD's
 * narrator is British by default, as Essex's MUD was; your default voice goes with the sex you
 * give your persona. The volume is the Machine Room's (voice.svelte.js).
 */
import { startVoices, voice } from './voice.svelte.js';

/** @typedef {{ name: string, rate: number, pitch: number }} Part */
/** @typedef {'you' | 'narrator'} Role */

/** British voices, best first; then any en-GB voice. */
const BRITISH = [/^Daniel \((Premium|Enhanced)\)/, /^Microsoft (Ryan|Thomas) Online \(Natural\)/, /^Google UK English Male$/, /^Daniel\b/, /^Arthur\b/, /^Oliver\b/, /^(Kate|Serena|Stephanie)\b/, /^Microsoft (Sonia|Libby) Online \(Natural\)/, /^Google UK English Female$/];
const MALE = [/^(Aaron|Alex|Tom|Evan|Nathan|Lee|Rishi|Gordon)\b/, /^Microsoft (Andrew|Guy|Brian|Christopher|Eric|David|Mark|George)\b/, /^Google US English$/, /Male/];
const FEMALE = [/^(Samantha|Ava|Allison|Zoe|Susan|Karen|Moira|Tessa|Fiona|Victoria|Catherine|Kathy|Nicky)\b/, /^Microsoft (Ava|Aria|Jenny|Emma|Zira|Hazel|Susan)\b/, /Female/];

/** Each part's speed and pitch until the person moves them: the narrator a little quicker and higher. */
const NORMAL = { you: { rate: 1, pitch: 1 }, narrator: { rate: 1.2, pitch: 1.15 } };

/** Names to offer someone MUD has not met: none of them a word MUD knows, which it refuses. */
const NAMES = { m: ['Corwen', 'Fenwick', 'Jasper', 'Pellam', 'Rowan', 'Tobias', 'Alaric', 'Hollis'], f: ['Elowen', 'Morwenna', 'Tamsin', 'Isolde', 'Bryony', 'Wendolyn', 'Ashling', 'Kestrel'] };

/** A name to offer: the one MUD last let in, else one of NAMES. @param {Cast} cast */
export const offerName = (cast) => cast.player || NAMES[cast.sex === 'f' ? 'f' : 'm'][Math.floor(Math.random() * 8)];

/** The first voice matching one of `ranks`, in their order, that is not `not`. @param {RegExp[]} ranks @param {string} [not] */
function best(ranks, not = '') {
	for (const r of ranks) {
		const v = voice.voices.find((x) => r.test(x.name) && x.name !== not);
		if (v) return v;
	}
	return null;
}

export class Cast {
	/** @type {Part} */
	you = $state({ name: '', ...NORMAL.you });
	/** @type {Part} */
	narrator = $state({ name: '', ...NORMAL.narrator });
	/** The persona's sex, as the game asks it: 'm' or 'f'. Your default voice follows it. */
	sex = $state('m');
	/** The name MUD last let in, offered again; until there is one, a name from NAMES. */
	player = $state('');
	#key;

	/** @param {string} game */
	constructor(game) {
		this.#key = `cast-${game}`;
		try {
			const kept = JSON.parse(globalThis.localStorage?.getItem(this.#key) ?? 'null');
			if (kept) {
				// Before `moved`, every speed and pitch was kept, the old normal ones too: only the voices count.
				for (const role of /** @type {Role[]} */ (['you', 'narrator'])) {
					const part = kept[role] ?? {};
					this[role] = { ...this[role], ...(kept.moved ? part : { name: part.name ?? '' }) };
				}
				if (kept.sex === 'f' || kept.sex === 'm') this.sex = kept.sex;
				if (typeof kept.played === 'string') this.player = kept.played;
			}
		} catch {
			/* Nothing kept, or storage forbidden. */
		}
	}

	/** Kept: the voices, and only the speeds and pitches moved off normal, so a new normal reaches the rest. */
	keep() {
		/** @param {Role} role */
		const moved = (role) => Object.fromEntries(Object.entries(this[role]).filter(([k, v]) => k === 'name' || v !== NORMAL[role][/** @type {'rate' | 'pitch'} */ (k)]));
		try {
			globalThis.localStorage?.setItem(this.#key, JSON.stringify({ moved: true, you: moved('you'), narrator: moved('narrator'), sex: this.sex, played: this.player }));
		} catch {
			/* Storage forbidden: until the page goes. */
		}
	}

	/** A part's own normal speed and pitch. @param {Role} role */
	normal(role) {
		return NORMAL[role];
	}

	/** The narrator's default: a British voice, else the Machine Room's. */
	defaultNarrator() {
		startVoices();
		return best(BRITISH) ?? voice.voices.find((v) => /^en-GB/i.test(v.lang)) ?? voice.voices[0] ?? null;
	}

	/** Your default: a voice of your persona's sex that is not the narrator's. */
	defaultYou() {
		startVoices();
		const narrator = this.voiceOf('narrator')?.name;
		return best(this.sex === 'f' ? FEMALE : MALE, narrator) ?? voice.voices.find((v) => v.name !== narrator) ?? null;
	}

	/** The voice a part speaks with now: its own if this browser has it, else its default. @param {Role} role */
	voiceOf(role) {
		startVoices();
		const chosen = voice.voices.find((v) => v.name === this[role].name);
		return chosen ?? (role === 'narrator' ? this.defaultNarrator() : this.defaultYou());
	}

	/** Speech options for a part. @param {Role} role */
	opts(role) {
		return { volume: voice.volume, rate: this[role].rate, pitch: this[role].pitch };
	}

	/** @param {Role} role @param {Partial<Part>} change */
	set(role, change) {
		this[role] = { ...this[role], ...change };
		this.keep();
	}

	/** Say `text` in a part's voice now, over anything being said. @param {Role} role @param {string} text */
	sample(role, text) {
		if (!globalThis.speechSynthesis) return;
		speechSynthesis.cancel();
		const u = new SpeechSynthesisUtterance(text);
		const v = this.voiceOf(role);
		if (v) {
			u.voice = v;
			u.lang = v.lang;
		}
		Object.assign(u, this.opts(role));
		speechSynthesis.speak(u);
	}
}
