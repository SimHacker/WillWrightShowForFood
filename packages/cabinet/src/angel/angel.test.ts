import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Angel, commandKeys, commandSpec, finishedLines, loadLooks, newLines, parseAngel, placeOf } from "./angel.js";

const cabinet = join(dirname(fileURLToPath(import.meta.url)), "../..");
const yml = join(cabinet, "angels/text-adventures/ANGEL.yml");
const blank = { width: 1, height: 1, data: new Uint8Array(4) };
const gameOf = (a: Angel): string | undefined => a.game?.id;

async function textAngel(): Promise<Angel> {
	const spec = parseAngel(readFileSync(yml, "utf8"));
	return new Angel(spec, await loadLooks(spec.looks, async (png) => new Uint8Array(readFileSync(join(dirname(yml), png)))));
}

// Zork I's first screen on the 40-column Apple, as the text page holds it.
const ZORK_I = [
	"WEST OF HOUSE            SCORE: 0/0",
	"ZORK I: THE GREAT UNDERGROUND EMPIRE",
	"COPYRIGHT (C) 1981, 1982, 1983 INFOCOM,",
	"INC. ALL RIGHTS RESERVED.",
	"ZORK IS A REGISTERED TRADEMARK OF",
	"INFOCOM, INC.",
	"RELEASE 88 / SERIAL NUMBER 840726",
	"",
	"WEST OF HOUSE",
	"YOU ARE STANDING IN AN OPEN FIELD WEST",
	"OF A WHITE HOUSE, WITH A BOARDED FRONT",
	"DOOR.",
	"THERE IS A SMALL MAILBOX HERE.",
	"",
	">",
];

test("the text adventure angel knows Zork I by its banner and keeps it", async () => {
	const a = await textAngel();
	assert.equal(gameOf(a), undefined);
	a.step(blank, 1, ZORK_I);
	assert.equal(gameOf(a), "zork-i");
	assert.equal(a.state.id, "playing");
	assert.equal(placeOf(a.game!, ZORK_I), "WEST OF HOUSE");

	const later = ["NORTH OF HOUSE           SCORE: 0/1", ">NORTH", "NORTH OF HOUSE", "YOU ARE FACING THE NORTH SIDE", ">"];
	a.step(blank, 2, later);
	assert.equal(gameOf(a), "zork-i", "the banner has scrolled away; the game is still Zork I");
	assert.equal(placeOf(a.game!, later), "NORTH OF HOUSE");

	a.step(blank, 3, ["INSIDE THE BARROW        SCORE: 0/0", "ZORK II: THE WIZARD OF FROBOZZ", ">"]);
	assert.equal(gameOf(a), "zork-ii");
	a.reset(4);
	assert.equal(gameOf(a), undefined);
});

test("with no banner on the screen, the disk in drive 1 says which game it is", async () => {
	const a = await textAngel();
	const south = ["SOUTH OF HOUSE           SCORE: 0/2", "YOU ARE FACING THE SOUTH SIDE OF A WHITE", ">"];
	a.step(blank, 1, south);
	assert.equal(gameOf(a), undefined);
	a.step(blank, 2, south, "collection/infocom/zork-i-r88b-4am.dsk");
	assert.equal(gameOf(a), "zork-i");
	assert.equal(a.state.id, "playing");
});

test("the > prompt is the last line with text, whatever has been typed after it, on any screen", async () => {
	const screen = (...rows: string[]) => [...rows, ...Array<string>(24 - rows.length).fill("")];
	const status = "WEST OF HOUSE            SCORE: 0/0";
	const at = async (rows: string[]) => {
		const a = await textAngel();
		a.step(blank, 1, rows, "collection/infocom/zork-i-r88b-4am.dsk");
		return a.state.id;
	};
	assert.equal(await at(screen(status, "THERE IS A SMALL MAILBOX HERE.", "", ">")), "playing", "a bare prompt above the blank rows");
	assert.equal(await at(screen(status, "THERE IS A SMALL MAILBOX HERE.", "", ">OPEN MAI")), "playing", "a command half typed");
	assert.equal(await at(screen(status, "THERE IS A SMALL MAILBOX HERE.", "", "> ")), "playing", "the cursor read as a space");
	const wide = (s: string) => s.padEnd(80);
	assert.equal(await at(Array.from({ length: 24 }, (_, i) => wide(i === 0 ? status : i === 3 ? ">TAKE ALL" : ""))), "playing", "80 columns, rows padded");
	assert.equal(await at(screen(status, ">OPEN MAILBOX", "OPENING THE SMALL MAILBOX REVEALS A")), "loading", "the game is still printing");
});

test("the lines to read: the game's own, less its status line and the line being typed", async () => {
	const zork = (await textAngel()).spec.games!.find((g) => g.id === "zork-i")!;
	const first = finishedLines(zork, [...ZORK_I, "", ""]);
	assert.equal(first[0], "ZORK I: THE GREAT UNDERGROUND EMPIRE", "the status line is not read");
	assert.equal(first.at(-1), "", "the prompt is not read");
	assert.ok(first.includes("THERE IS A SMALL MAILBOX HERE."));
	assert.deepEqual(finishedLines(zork, [...ZORK_I.slice(0, -1), ">OPEN MAI"]), first, "a command half typed is not read");
	assert.deepEqual(finishedLines(zork, ["@".repeat(40), "0000000000", "WEST OF HOUSE", ">"]), ["", "", "WEST OF HOUSE"], "a boot's leftover rows are blank");

	const answered = [...ZORK_I.slice(2, -1), ">OPEN MAILBOX", "OPENING THE SMALL MAILBOX REVEALS A", "LEAFLET.", "", ">"];
	assert.deepEqual(newLines(first, finishedLines(zork, [ZORK_I[0]!, ...answered])), [">OPEN MAILBOX", "OPENING THE SMALL MAILBOX REVEALS A", "LEAFLET.", ""]);
	assert.deepEqual(newLines(first, first), [], "the same screen again: nothing new");
	assert.deepEqual(newLines(first, ["", "BEHIND HOUSE"]), ["", "BEHIND HOUSE"], "a cleared screen is all new");
	assert.deepEqual(newLines(["A", "B"], ["A", "B", "C"]), ["C"], "a screen filling down, not yet scrolling");
	assert.deepEqual(newLines(["COPYRIGHT", "A", "B"], ["COPYRIGHT", "A", "X", "B", "C"]), ["C"], "a screen that changed in the middle: only what follows what was read");
});

test("the angel sees [MORE] and the 80-column question", async () => {
	const a = await textAngel();
	a.step(blank, 1, ["80 COLUMNS? (Y/N):"]);
	assert.equal(a.state.id, "columns");
	a.step(blank, 2, ["AS IN A DREAM, YOU SEE YOURSELF TUMBLING", "ZORK III: THE DUNGEON MASTER", "[MORE]"]);
	assert.equal(a.state.id, "more");
	assert.equal(gameOf(a), "zork-iii");
});

test("every Zork has a rose and LOOK; Zork I has every verb", async () => {
	const a = await textAngel();
	for (const g of zorks(a)) {
		for (const p of ["n", "s", "e", "w", "up", "down", "in", "out"] as const) assert.ok(g.compass?.[p], `${g.id} goes ${p}`);
		assert.equal(g.center, "LOOK");
	}
	const every = a.spec.games?.find((g) => g.id === "zork-i")?.groups?.find((g) => g.label === "Every Zork I verb");
	assert.ok(every && every.words.length >= 120, `Zork I's verbs: ${every?.words.length}`);
	const take = every.words.find((w) => commandSpec(w).word === "TAKE");
	assert.ok(take && commandKeys(take) === "TAKE ", "TAKE asks what, so it waits for more");
	const inventory = every.words.find((w) => commandSpec(w).word === "INVENTORY");
	assert.ok(inventory && commandKeys(inventory) === "INVENTORY\r");
});

test("every Zork names the page's About Zork", async () => {
	const a = await textAngel();
	for (const g of zorks(a)) assert.equal(g.about, "zork", g.id);
});

test("Scott Adams's games name their own About and go every way", async () => {
	const a = await textAngel();
	const sa = a.spec.games?.find((g) => g.id === "scott-adams");
	assert.equal(sa?.about, "scott-adams");
	for (const p of ["n", "s", "e", "w", "up", "down"] as const) assert.match(commandSpec(sa?.compass?.[p] ?? "").word, /^[NSEWUD]$/, `scott-adams goes ${p} by its letter`);
	const screen = ["I'M IN A FOREST.", "<---------------------------------->", "TELL ME WHAT TO DO", "WHAT SHALL I DO? "];
	assert.deepEqual(finishedLines(sa!, screen), ["I'M IN A FOREST.", "", "TELL ME WHAT TO DO"], "a divider is not read");
	assert.deepEqual(finishedLines(sa!, ["TREES.", "^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ^ ", "WHAT SHALL I DO?"]), ["TREES.", ""], "nor SAGA's");
});

function zorks(a: Awaited<ReturnType<typeof textAngel>>) {
	return (a.spec.games ?? []).filter((g) => g.id.startsWith("zork"));
}

test("a screen with no pixels yet matches nothing and is hashed as nothing", async () => {
	const { mismatch, findPicture, rectHash } = await import("./picture.js");
	const image = { width: 1, height: 1, data: new Uint8ClampedArray([255, 255, 255, 255]) };
	const empty = {} as unknown as Parameters<typeof mismatch>[0];
	assert.equal(mismatch(empty, { image, at: [0, 0] }), 1);
	assert.equal(findPicture(empty, image, null), null);
	assert.equal(rectHash(empty, [0, 0, 2, 2]), "");
});
