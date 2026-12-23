/**
 * A game's cast of voices: yours, for the lines you type, and the narrator's, for what the game
 * says, each with its own speed and pitch, kept in this browser under `cast-<game>`. MUD's
 * narrator is British by default, as Essex's MUD was; Zork's is American, as MIT's was, and
 * unhurried. Your default voice goes with the sex you give your persona. The volume is the
 * Machine Room's (voice.svelte.js).
 */
import { startVoices, voice } from '@hyperties/ui/voice.svelte.js';

/** @typedef {{ name: string, rate: number, pitch: number }} Part */
/** @typedef {'you' | 'narrator'} Role */
/** @typedef {{ rate: number, pitch: number }} Tune */
/**
 * A game's narrator, the speeds and pitches its parts start at, and the lines Hear says.
 * @typedef {{ narrator: RegExp[], lang: RegExp, normal: Record<Role, Tune>, samples: { you: string, narrator: string } }} Casting
 */

/** British voices, best first; then any en-GB voice. */
const BRITISH = [/^Daniel \((Premium|Enhanced)\)/, /^Microsoft (Ryan|Thomas) Online \(Natural\)/, /^Google UK English Male$/, /^Daniel\b/, /^Arthur\b/, /^Oliver\b/, /^(Kate|Serena|Stephanie)\b/, /^Microsoft (Sonia|Libby) Online \(Natural\)/, /^Google UK English Female$/];
/** Warm American voices for a storyteller, best first: the downloaded and Natural ones, then the system's, Nicky a Siri voice. */
const STORYTELLER = [
	...['Evan', 'Nathan', 'Ava', 'Zoe', 'Tom', 'Allison'].map((n) => new RegExp(`^${n} \\((Premium|Enhanced)\\)`)),
	...['Andrew', 'Ava', 'Brian', 'Emma', 'Guy'].map((n) => new RegExp(`^Microsoft ${n} Online \\(Natural\\)`)),
	/^Google US English$/,
	...['Nicky', 'Samantha', 'Tom', 'Alex'].map((n) => new RegExp(`^${n}\\b`))
];
const MALE = [/^(Aaron|Alex|Tom|Evan|Nathan|Lee|Rishi|Gordon)\b/, /^Microsoft (Andrew|Guy|Brian|Christopher|Eric|David|Mark|George)\b/, /^Google US English$/, /Male/];
const FEMALE = [/^(Samantha|Ava|Allison|Zoe|Susan|Karen|Moira|Tessa|Fiona|Victoria|Catherine|Kathy|Nicky)\b/, /^Microsoft (Ava|Aria|Jenny|Emma|Zira|Hazel|Susan)\b/, /Female/];

/** @type {Record<string, Casting>} */
const CASTINGS = {
	// The narrator a little quicker and higher than you.
	mud: {
		narrator: BRITISH,
		lang: /^en-GB/i,
		normal: { you: { rate: 1, pitch: 1 }, narrator: { rate: 1.2, pitch: 1.15 } },
		samples: { you: 'I am here. Look.', narrator: 'Welcome! By what name shall I call you?' }
	},
	// A terminal: what you type in your voice, what the machine prints in a lower, quicker one.
	tty: {
		narrator: STORYTELLER,
		lang: /^en-US/i,
		normal: { you: { rate: 1, pitch: 1 }, narrator: { rate: 1.1, pitch: 0.85 } },
		samples: { you: 'Who is logged in?', narrator: 'don, console, since nine.' }
	},
	zork: {
		narrator: STORYTELLER,
		lang: /^en-US/i,
		normal: { you: { rate: 1, pitch: 1 }, narrator: { rate: 0.95, pitch: 1 } },
		samples: { you: 'Open the mailbox.', narrator: 'West of House. You are standing in an open field west of a white house, with a boarded front door.' }
	}
};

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
	you = $state({ name: '', rate: 1, pitch: 1 });
	/** @type {Part} */
	narrator = $state({ name: '', rate: 1, pitch: 1 });
	/** The persona's sex, as the game asks it: 'm' or 'f'. Your default voice follows it. */
	sex = $state('m');
	/** The name MUD last let in, offered again; until there is one, a name from NAMES. */
	player = $state('');
	#key;
	#casting;

	/** @param {keyof typeof CASTINGS} game */
	constructor(game) {
		this.#key = `cast-${game}`;
		this.#casting = CASTINGS[game];
		this.you = { name: '', ...this.#casting.normal.you };
		this.narrator = { name: '', ...this.#casting.normal.narrator };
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
		const moved = (role) => Object.fromEntries(Object.entries(this[role]).filter(([k, v]) => k === 'name' || v !== this.#casting.normal[role][/** @type {'rate' | 'pitch'} */ (k)]));
		try {
			globalThis.localStorage?.setItem(this.#key, JSON.stringify({ moved: true, you: moved('you'), narrator: moved('narrator'), sex: this.sex, played: this.player }));
		} catch {
			/* Storage forbidden: until the page goes. */
		}
	}

	/** A part's own normal speed and pitch. @param {Role} role */
	normal(role) {
		return this.#casting.normal[role];
	}

	/** What Hear says in a part's voice. @param {Role} role */
	sampleLine(role) {
		return this.#casting.samples[role];
	}

	/** The narrator's default: the game's first choice this browser has, else one in its English, else the Machine Room's. */
	defaultNarrator() {
		startVoices();
		return best(this.#casting.narrator) ?? voice.voices.find((v) => this.#casting.lang.test(v.lang)) ?? voice.voices[0] ?? null;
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
