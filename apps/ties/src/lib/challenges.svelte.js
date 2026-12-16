/**
 * Mini game challenges: a goal a program states openly, unlike an easter egg, whose moment is a
 * surprise. A program names its challenge (`program.challenge` in cabinet-programs.js): what a
 * win is, judged on each finish the program reports (`program.finish`), and how many in a row
 * it takes. The page keeps the streak and calls `complete` when it is reached.
 * Each one says where it is (`where`: the catalog entry and the machine, system and program it
 * happens in) and how to get there and do it (`how`), with a "show me" on a step where the page
 * can open the place itself. The goals are there to show the way, not to be hard: the map of
 * goals across the network (VIRTUAL-NETWORK.md, The map of goals) is built from these.
 * A challenge can leave a clue (`clue.read`, from the machine when it is done) that a goal
 * elsewhere asks for: HILO's continuation.
 * Kept in this browser as `challenges-done` (the ids done, with when) and `challenges-clues`.
 */

/**
 * @typedef {{ text: string, show?: { node: string, symbol?: string } }} Step
 * @typedef {{ path: string, machine: string, system?: string, program: string }} Place
 * @typedef {{ id: string, label: string, goal: string, where: Place, how: Step[], row: number, win: (finish: any) => boolean, clue?: { label: string, read: (cpu: any) => string } }} Challenge
 */

const KEY = 'challenges-done';
const CLUES = 'challenges-clues';

class Challenges {
	/** id -> when it was done (ms since 1970). @type {Record<string, number>} */
	done = $state(kept());

	/** @param {string} id */
	when(id) {
		return this.done[id] ?? null;
	}

	/** id -> the clue the challenge left, the latest one. @type {Record<string, string>} */
	clues = $state(kept(CLUES));

	/** @param {string} id */
	clue(id) {
		return this.clues[id] ?? null;
	}

	/** @param {string} id @param {string | null} [clue] */
	complete(id, clue = null) {
		if (!this.done[id]) {
			this.done = { ...this.done, [id]: Date.now() };
			keep(KEY, this.done);
		}
		if (clue) {
			this.clues = { ...this.clues, [id]: clue };
			keep(CLUES, this.clues);
		}
	}
}

/** @param {string} key @param {object} value */
function keep(key, value) {
	try {
		globalThis.localStorage?.setItem(key, JSON.stringify(value));
	} catch {
		// Private windows can refuse storage; the challenge is still done on this page.
	}
}

/** @param {string} key @returns {Record<string, any>} */
function kept(key = KEY) {
	try {
		const v = JSON.parse(globalThis.localStorage?.getItem(key) ?? '{}');
		return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
	} catch {
		return {};
	}
}

export const challenges = new Challenges();
