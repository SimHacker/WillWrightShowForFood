import assert from "node:assert/strict";
import { test } from "node:test";
import { followPaper, Paper } from "./paper.js";

test("an edited copy follows the paper: the live line replaced, edits above kept", () => {
	const p = new Paper({ newline: true });
	p.print("one\ntwo\n% ");
	let copy = p.text;
	let mark = p.mark;
	copy = copy.replace("one\n", "");
	p.print("ls\nfile\n% ");
	({ copy, mark } = followPaper(copy, mark, p));
	assert.equal(copy, "two\n% ls\nfile\n% ");
	copy += "note";
	p.print("more\n");
	({ copy, mark } = followPaper(copy, mark, p));
	assert.equal(copy, "two\n% ls\nfile\n% note\n% more\n");
	p.replace(copy);
	p.print("% ");
	assert.equal(p.text, "two\n% ls\nfile\n% note\n% more\n% ");
});

test("a copy follows a paper that dropped lines at the top", () => {
	const p = new Paper({ keep: 2, newline: true });
	p.print("a\nb");
	let copy = p.text;
	const mark = p.mark;
	p.print("c\nd\ne");
	({ copy } = followPaper(copy, mark, p));
	assert.equal(copy, "a\nd\ne");
});

test("the paper: newlines, returns print over, backspaces, tabs, bells", () => {
	const p = new Paper({ tabs: 8, newline: true });
	p.print("login: don\r\n");
	assert.deepEqual(p.lines, ["login: don", ""]);
	p.print("xyz\rq");
	assert.equal(p.lines[1], "qyz");
	p.print("\b\bA\x07\x01");
	assert.equal(p.lines[1], "Ayz");
	assert.equal(p.takeBells(), 1);
	p.print("\nab\tc");
	assert.equal(p.lines[2], "ab      c");
});

test("tab stops: none, every N, or set columns", () => {
	const none = new Paper();
	none.print("a\tb");
	assert.equal(none.text, "ab");
	const set = new Paper({ tabs: [4, 10] });
	set.print("a\tb\tc\td");
	assert.equal(set.text, "a   b     cd");
});

test("escape sequences dropped when asked, and the paper keeps its last lines", () => {
	const p = new Paper({ keep: 2, dropEscapes: true, newline: true });
	p.print("\x1b[1;31mred\x1b[0m\x1bc ok\none\ntwo");
	assert.deepEqual(p.lines, ["one", "two"]);
	const q = new Paper({ dropEscapes: true });
	q.print("\x1b[1;31mred\x1b[0m ok");
	assert.equal(q.text, "red ok");
});
