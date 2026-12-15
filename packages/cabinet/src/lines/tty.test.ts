import assert from "node:assert/strict";
import { test } from "node:test";
import { cable } from "./line.js";
import { Ksr33, SunSerialTty, type TtyEvent } from "./tty.js";

test("cooked: edited here, sent with Return; the machine echoes", () => {
	const [term, machine] = cable();
	let got = "";
	machine.read((t) => (got += t));
	const tty = new SunSerialTty();
	tty.plug(term);
	for (const ch of "lss\x7f -l\r") tty.key(ch);
	assert.equal(got, "ls -l\r");
	for (const ch of "rm everything\x17\x17who\x03") tty.key(ch);
	assert.equal(got, "ls -l\r\x03");
	assert.equal(tty.typing, "who");
	tty.key("\x15");
	assert.equal(tty.typing, "");
	tty.key("\x04");
	assert.equal(got, "ls -l\r\x03\x04");
	machine.write("ls -l\r\nfoo\r\n% ");
	assert.deepEqual(tty.paper.lines, ["ls -l", "foo", "% "]);
});

test("raw and half duplex, as a KSR-33: upper case, each key at once, printed as typed", () => {
	const [term, machine] = cable();
	let got = "";
	machine.read((t) => (got += t));
	const tty = new Ksr33();
	tty.plug(term);
	tty.typeLine("print");
	assert.equal(got, "PRINT\r");
	assert.deepEqual(tty.paper.lines, ["PRINT", ""]);
});

test("events: keys, lines, what was sent and heard, bells; prompts", () => {
	const [term, machine] = cable();
	const tty = new SunSerialTty();
	tty.plug(term);
	const seen: TtyEvent[] = [];
	tty.on((e) => seen.push(e));
	machine.write("\x07login: ");
	assert.equal(tty.prompt()?.kind, "login");
	tty.typeLine("don");
	assert.deepEqual(seen, [
		{ kind: "heard", text: "\x07login: " },
		{ kind: "bell" },
		{ kind: "line", text: "don" },
		{ kind: "sent", text: "don\r" },
	]);
});
