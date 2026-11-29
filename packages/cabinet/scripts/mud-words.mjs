#!/usr/bin/env node
// MUD's abbreviations, from its own vocabulary, for the PDP-10 page to say what a player typed in
// full (apps/ties/src/lib/its-programs.js, tty-voice.svelte.js `sayLine`): G is said "get", DR
// "drop", WI "with". MUD's parser knows no prefixes; its abbreviations are the `syn` entries of
// TXTMTN.GET (motions, prepositions, pronouns), TXTBTM.GET (verbs), TXTCSY.GET (classes) and
// TXTOSY.GET (objects), as DBASE reads them. Valley shares them.
//
//   node scripts/mud-words.mjs [mud86src] > tops10/mud-words.json
//
// mud86src is the 1986 sources restored from mud86.tap (tops10/README.md), by default
// ~/GroundUp/git/tops10/mud86src. A synonym is kept as an abbreviation when it begins its word
// (K for KILL), or is in ALSO (NE for NORTHEAST); a synonym that is a word of its own, as HIT for
// KILL, is said as typed. SAID gives words MUD keeps short or run together their spoken form.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const src = process.argv[2] ?? join(homedir(), "GroundUp/git/tops10/mud86src");
const FILES = ["TXTMTN.GET", "TXTBTM.GET", "TXTCSY.GET", "TXTOSY.GET"];

/** Short synonyms that do not begin their word but are abbreviations, not words. */
const ALSO = ["se", "sw", "ne", "nw", "em", "er", "im", "da", "ta", "sen", "pn", "pns", "hrs", "sp", "qq", "wq", "wa", "lg", "pd", "pw", "fs", "cs"];

/** MUD's own words for some verbs and things, and how they are said. */
const SAID = {
	i: "inventory",
	l: "look",
	h: "help",
	q: "quit",
	awho: "auto who",
	qwho: "quick who",
	letgo: "let go",
	mincepies: "mince pies",
	plumpudding: "plum pudding",
	santaclaus: "Santa Claus",
};

/** @type {Record<string, string>} */
const words = {};
for (const f of FILES) {
	let syn = false;
	for (const raw of readFileSync(join(src, f), "latin1").split(/\r?\n/)) {
		const line = raw.replace(/;.*/, "");
		if (/^\S/.test(line)) syn = /^syn\b/.test(line);
		if (!syn) continue;
		const [short, word] = line.replace(/^syn/, "").trim().split(/\s+/);
		if (!short || !word || short === word || short in words) continue;
		if (word.startsWith(short) || ALSO.includes(short)) words[short] = SAID[word] ?? word;
	}
}
for (const [w, said] of Object.entries(SAID)) if (w.length <= 2 && !(w in words)) words[w] = said;

const sorted = Object.fromEntries(Object.entries(words).sort(([a], [b]) => a.localeCompare(b)));
process.stdout.write(`${JSON.stringify({ from: `MUD's syn lists: ${FILES.join(", ")}`, words: sorted }, null, "\t")}\n`);
