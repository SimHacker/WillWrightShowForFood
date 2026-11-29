// MUD's events in the bus dance (bus-dance.svelte.js), from what MUD prints and what is typed.
// A move's first line is the new room's name: its words play as a harp phrase, the same phrase
// for the same room every time, closing on a tom and bell. Someone arriving rings a bell, leaving
// a lower one. An attack or a fight presses the music's tension up, and fleeing, a death or the
// end of a fight lets it go. Points gained ("Score to date") and a new level play the fanfare.
// Nothing sounds unless the dance is on.

/** MUD's motion words (TXTMTN.GET), and look, which names the room again. */
const MOVES = new Set(
	'n s e w ne nw se sw u d up down in out north south east west northeast northwest southeast southwest jump swamp back look l exit away above below'.split(' ')
);
const TENSE = /suddenly attacked you|started to fight|has been attacked|is fighting|in the middle of a fight/i;
const EASE = /has fled|no longer fight|has died|is dead|you are dead|have been killed|you died/i;

/** A word's step in the chord, the same for the same word. @param {string} w */
const degree = (w) => [...w.toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 8;

/** A room's name as a phrase: a harp note a word, louder as the word is longer, panned left to right. @param {string} name */
export function roomTheme(name) {
	const words = name.replace(/[.\s]+$/, '').split(/\s+/).filter(Boolean).slice(0, 7);
	const n = words.length;
	/** @type {import('@wwsff/cabinet/dance').FlourishTone[]} */
	const tones = words.map((w, i) => ({ kind: 'cell', degree: degree(w), depth: 0, weight: Math.min(1, w.length / 8), pan: n > 1 ? (i / (n - 1)) * 1.2 - 0.6 : 0 }));
	tones.push({ kind: 'close', degree: 0, depth: 0, weight: 0.7, pan: 0 });
	return tones;
}

export class MudSong {
	#dance;
	#line = '';
	#typed = '';
	/** The last command typed, to know its echo, and whether it was a move. */
	#command = '';
	#moved = false;
	#fighting = false;
	/** @type {number | null} */
	#score = null;

	/** @param {import('./bus-dance.svelte.js').BusDance} dance */
	constructor(dance) {
		this.#dance = dance;
	}

	/** Keys typed on the console. @param {string} keys */
	typed(keys) {
		for (const ch of keys) {
			if (ch === '\r' || ch === '\n') {
				this.#command = this.#typed.trim().toLowerCase();
				this.#moved = MOVES.has(this.#command);
				this.#typed = '';
			} else if (ch === '\x7f' || ch === '\b') this.#typed = this.#typed.slice(0, -1);
			else if (ch >= ' ') this.#typed += ch;
		}
	}

	/** What MUD printed. @param {string} text */
	heard(text) {
		for (const ch of text) {
			if (ch === '\n') {
				this.#lineDone(this.#line.trim());
				this.#line = '';
			} else if (ch !== '\r') this.#line += ch;
		}
	}

	/** @param {string} l */
	#lineDone(l) {
		if (!l || l === '*' || l.replace(/^\*/, '').toLowerCase() === this.#command) return;
		const d = this.#dance;
		if (this.#moved) {
			this.#moved = false;
			if (l.length <= 60 && /^[A-Z].*\.$/.test(l) && !/^(You|I|There|That|What|It)\b/.test(l)) d.flourish(roomTheme(l));
		}
		if (/has just arrived/i.test(l)) d.flourish([{ kind: 'letter', degree: 4 + (degree(l) % 4), depth: 0, weight: 0.6, pan: -0.4 }]);
		else if (/has just left/i.test(l)) d.flourish([{ kind: 'letter', degree: degree(l) % 3, depth: 0, weight: 0.4, pan: 0.4 }]);
		if (TENSE.test(l)) {
			this.#fighting = true;
			d.touch({ kind: 'press' });
		} else if (this.#fighting && EASE.test(l)) {
			this.#fighting = false;
			d.touch({ kind: 'release' });
		}
		const score = /^Score to date: (-?\d+)/.exec(l);
		if (score) {
			const n = Number(score[1]);
			if (this.#score !== null && n > this.#score) d.celebrate(Math.min(1, 0.3 + (n - this.#score) / 200));
			this.#score = n;
		}
		if (/level of experience is now/i.test(l)) d.celebrate(1);
	}
}
