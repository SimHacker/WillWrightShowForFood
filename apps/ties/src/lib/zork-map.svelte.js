/**
 * Zork's map as this person has it (ZorkMap.svelte): the rooms where they have dragged them, over
 * the places people have agreed on (packages/cabinet/zork/map.yml), over the ones worked out from
 * the exits. Kept in this browser; `yaml` is what to paste into map.yml to share the moves.
 */
import { load as loadYaml } from 'js-yaml';
import { DUNGEON, LAYOUT, passages } from '@wwsff/cabinet/zork';
import mapYaml from '../../../../packages/cabinet/zork/map.yml?raw';

/** @typedef {import('@wwsff/cabinet/zork').Point} Point */
/** @type {{ places: Record<string, [number, number]>, regions: Record<string, { name: string, colour: string }>, flags: Record<string, string>, notes: Record<string, string> }} */
const added = /** @type {any} */ (loadYaml(mapYaml));

export const ROOMS = new Map(DUNGEON.rooms.map((r) => [r.id, r]));
export const THINGS = new Map(DUNGEON.things.map((t) => [t.id, t]));
export const PASSAGES = passages(DUNGEON.rooms);
export const REGIONS = added.regions;
export const FLAGS = added.flags;
export const NOTES = added.notes;

/** The parser keeps five letters of a word. @type {Record<string, string>} */
const WORDS = { NE: 'northeast', NW: 'northwest', SE: 'southeast', SW: 'southwest', LAUNC: 'launch' };
/** @param {string} way */
export const wayWord = (way) => WORDS[way] ?? way.toLowerCase();

const KEY = 'zork-map';

export class ZorkMapState {
	/** @type {Record<string, [number, number]>} */
	moved = $state({});

	constructor() {
		try {
			const kept = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}');
			for (const [id, at] of Object.entries(kept)) if (ROOMS.has(id) && Array.isArray(at) && at.length === 2 && at.every(Number.isFinite)) this.moved[id] = [at[0], at[1]];
		} catch {
			/* Unreadable: the map as it comes. */
		}
	}

	/** @param {string} id @returns {Point} */
	at(id) {
		const [x, y] = this.moved[id] ?? added.places[id] ?? LAYOUT[id];
		return { x, y };
	}

	/** To the nearest half step. @param {string} id @param {number} x @param {number} y */
	move(id, x, y) {
		this.moved[id] = [Math.round(x * 2) / 2, Math.round(y * 2) / 2];
	}

	save() {
		try {
			globalThis.localStorage?.setItem(KEY, JSON.stringify(this.moved));
		} catch {
			/* Storage full or forbidden: the moves last as long as the page. */
		}
	}

	reset() {
		this.moved = {};
		this.save();
	}

	get count() {
		return Object.keys(this.moved).length;
	}

	/** The moves with the places already agreed, as map.yml's `places`. */
	get yaml() {
		const all = Object.entries({ ...added.places, ...this.moved }).sort(([a], [b]) => (a < b ? -1 : 1));
		return `places:\n${all.map(([id, [x, y]]) => `  ${id}: [${x}, ${y}]\n`).join('')}`;
	}
}
