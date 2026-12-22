/**
 * Zork's grue, on any machine that runs Zork: when the game says you are likely to be eaten by a
 * grue, or that it is now pitch black (your lamp went off in the dark), the Grue easter egg hatches (easter-eggs.svelte.js), MC Frontalot's "It Is Pitch Dark"
 * (2007, directed by Jason Scott while filming Get Lamp), unless it is unticked.
 * The PDP-10 hears its printed paper (`heard`); the Apple shows its screen rows (`saw`).
 */
import { eggs } from './easter-eggs.svelte.js';
import { SONGS } from './game-about.js';

/** The words every Zork says, in capitals or not, however the lines break them. */
const WARNING = /** @type {RegExp} */ (SONGS.pitchDark.heard);

class Grue {
	#tail = '';
	#showing = false;

	/** Printed text, as it comes. @param {string} text */
	heard(text) {
		this.#tail = (this.#tail + text.replace(/[\r\n\0]+/g, ' ')).slice(-120);
		if (!WARNING.test(this.#tail.replace(/\s+/g, ' '))) return;
		this.#tail = '';
		eggs.hatch('grue');
	}

	/** A screen's rows, each time it is looked at: hatches when the words first show. @param {string[]} rows */
	saw(rows) {
		const showing = WARNING.test(rows.join(' ').replace(/\s+/g, ' '));
		if (showing && !this.#showing) eggs.hatch('grue');
		this.#showing = showing;
	}
}

export const grue = new Grue();
