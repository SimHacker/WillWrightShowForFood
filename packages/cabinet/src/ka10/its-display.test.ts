import { strict as assert } from "node:assert";
import { test } from "node:test";
import { ItsDisplay, TD } from "./its-display.js";

/** A code as a 7-bit line carries it: 177, then the code less 176. */
const td = (code: number, ...args: number[]): number[] => [0o177, code - 0o176, ...args];
const text = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));
/** %TDMV0 to row v, column h, arguments with 1 added as the line sends them. */
const at = (v: number, h: number): number[] => td(TD.MV0, v + 1, h + 1);

test("its-display: moves, characters and clears as ITS sends them to a software TTY", () => {
	const d = new ItsDisplay({ cols: 20, rows: 5 });
	d.feed([...text("HELLO"), ...at(2, 3), ...text("THERE"), ...td(TD.MOV, 3, 4, 1, 1), ...text("X")]);
	assert.deepEqual(d.screenLines(), ["XELLO", "", "   THERE", "", ""]);
	d.feed([...at(2, 5), ...td(TD.EOL)]);
	assert.equal(d.screenLines()[2], "   TH");
	d.feed([...at(0, 0), ...td(TD.EOF)]);
	assert.deepEqual(d.screenLines(), ["", "", "", "", ""]);
});

test("its-display: %TDCRL, and the 177 1 that is a literal rubout", () => {
	const d = new ItsDisplay({ cols: 40, rows: 4 });
	d.feed([...td(TD.EOL), ...text("*:li"), 0o177, 1, ...text("stf"), ...td(TD.CRL), ...text("sys;")]);
	assert.deepEqual(d.screenLines(), ["*:listf", "sys;", "", ""]);
	assert.equal(d.row, 1);
});

test("its-display: line and character insert and delete", () => {
	const d = new ItsDisplay({ cols: 10, rows: 4 });
	d.feed([...at(0, 0), ...text("A"), ...at(1, 0), ...text("B"), ...at(2, 0), ...text("C")]);
	d.feed([...at(1, 0), ...td(TD.ILP, 1)]);
	assert.deepEqual(d.screenLines(), ["A", "", "B", "C"]);
	d.feed([...at(0, 0), ...td(TD.DLP, 2)]);
	assert.deepEqual(d.screenLines(), ["B", "C", "", ""]);
	assert.deepEqual(d.saved, ["A"]);
	d.feed([...at(3, 0), ...text("ABCDE"), ...at(3, 1), ...td(TD.ICP, 2), ...text("xy")]);
	assert.equal(d.screenLines()[3], "AxyBCDE");
	d.feed([...at(3, 1), ...td(TD.DCP, 3)]);
	assert.equal(d.screenLines()[3], "ACDE");
});

test("its-display: a clear saves the screen; output reset answers with the cursor", () => {
	const replies: string[] = [];
	const d = new ItsDisplay({ cols: 10, rows: 3, reply: (k) => replies.push(k) });
	d.feed([...text("ONE"), ...at(1, 0), ...text("TWO"), ...td(TD.CLR), ...text("NEW"), 0o7, ...td(TD.BEL)]);
	assert.deepEqual(d.saved, ["ONE", "TWO"]);
	assert.deepEqual(d.screenLines(), ["NEW", "", ""]);
	assert.equal(d.bells, 2);
	d.feed(td(TD.ORS));
	assert.deepEqual(replies, ["\x1c\x10\x00\x03"]);
});

test("its-display: inverse video, quoted characters, and a roll at the bottom", () => {
	const d = new ItsDisplay({ cols: 10, rows: 3, roll: 2 });
	d.feed([...td(TD.BOW), ...text("M"), ...td(TD.RST), ...text("N"), ...td(TD.QOT, 0o41)]);
	assert.deepEqual(d.marks[0]!.slice(0, 3), [true, false, false]);
	assert.equal(d.screenLines()[0], "MN!");
	d.feed([...at(1, 0), ...text("L1"), ...at(2, 0), ...text("L2"), ...td(TD.CRL), ...text("L3")]);
	assert.deepEqual(d.screenLines(), ["L2", "L3", ""]);
	assert.deepEqual(d.saved, ["MN!", "L1"]);
});

test("its-display: what a reader hears is the characters, a space for each move", () => {
	const d = new ItsDisplay({ cols: 20, rows: 3 });
	assert.equal(d.feed([...text("FREE"), ...at(1, 0), ...text("BLOCKS"), ...td(TD.EOL)]), "FREE BLOCKS");
});
