/**
 * Mini game challenges: a goal a program states openly, unlike an easter egg, whose moment is a
 * surprise. A program names its challenge (`program.challenge` in cabinet-programs.js): what a
 * win is, judged on each finish the program reports (`program.finish`), and how many in a row
 * it takes. The page keeps the streak and calls `complete` when it is reached.
 * Each one says where it is (`where`: the catalog entry and the machine, system and program it
 * happens in) and how to get there and do it (`how`), with a "show me" on a step where the page
 * can open the place itself. The goals are there to show the way, not to be hard: the map of
 * goals across the network (VIRTUAL-NETWORK.md, The map of goals) is built from these.
 * Kept in this browser as `challenges-done`: the ids done, with when.
 */

/**
 * @typedef {{ text: string, show?: { node: string, symbol?: string } }} Step
 * @typedef {{ path: string, machine: string, system?: string, program: string }} Place
 * @typedef {{ id: string, label: string, goal: string, where: Place, how: Step[], row: number, win: (finish: any) => boolean }} Challenge
 */

const KEY = 'challenges-done';

class Challenges {
	/** id -> when it was done (ms since 1970). @type {Record<string, number>} */
	done = $state(kept());

	/** @param {string} id */
	when(id) {
		return this.done[id] ?? null;
	}

	/** @param {string} id */
	complete(id) {
		if (this.done[id]) return;
		this.done = { ...this.done, [id]: Date.now() };
		try {
			globalThis.localStorage?.setItem(KEY, JSON.stringify(this.done));
		} catch {
			// Private windows can refuse storage; the challenge is still done on this page.
		}
	}
}

/** @returns {Record<string, number>} */
function kept() {
	try {
		const v = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}');
		return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
	} catch {
		return {};
	}
}

export const challenges = new Challenges();
