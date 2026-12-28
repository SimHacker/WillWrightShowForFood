/**
 * How well a thing matches a search, from 0 to 1: SpaceCraft's scoring (MagnetView.cs,
 * CalculateRelevanceScore), for any thing. The search and the thing's words are split the same
 * way. Each search word scores its best match among the thing's words: 1 when a thing's word
 * contains it, 0.85 when they are the same length (at least five letters) and differ in one
 * letter, otherwise nothing. The score is the sum over the search words, divided by how many
 * there are, so a search of two words that matches one of them scores at most 0.5.
 *
 * The thing's words are its title, its text and every facet value, so a magnet for "pdp7"
 * finds what runs on the PDP-7 even when no description says so.
 */
import type { Thing } from "./things.js";

const SPLIT = /[\s,.!?;:\-_()[\]{}"']+/;

/** Lower case, split on spaces and punctuation, empty pieces dropped. */
export function words(text: string): string[] {
	return text.toLowerCase().split(SPLIT).filter((w) => w.length > 0);
}

/** Every word a search can match in a thing. */
export function thingWords(thing: Thing): string[] {
	const out = words(thing.title);
	for (const t of thing.text) out.push(...words(t));
	for (const values of Object.values(thing.facets)) for (const v of values) out.push(...words(v));
	return out;
}

/** Shortest length at which a one-letter difference still counts as a match. */
export const NEAR_MATCH_LENGTH = 5;
export const EXACT = 1;
export const NEAR = 0.85;

/** The number of places where two words of the same length differ. */
function differences(a: string, b: string): number {
	let n = 0;
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
	return n;
}

/** The score of one search word against a thing's words. */
function best(search: string, thing: readonly string[]): number {
	let score = 0;
	for (const w of thing) {
		if (w.includes(search)) return EXACT;
		if (w.length >= NEAR_MATCH_LENGTH && search.length >= NEAR_MATCH_LENGTH && w.length === search.length && differences(w, search) === 1)
			score = NEAR;
	}
	return score;
}

/** A search's score against a thing's words (`thingWords`), 0 to 1. */
export function scoreWords(search: readonly string[], thing: readonly string[]): number {
	if (search.length === 0) return 0;
	let total = 0;
	for (const s of search) total += best(s, thing);
	return total / search.length;
}

/** A search's score against a thing, 0 to 1. */
export function score(search: string, thing: Thing): number {
	return scoreWords(words(search), thingWords(thing));
}
