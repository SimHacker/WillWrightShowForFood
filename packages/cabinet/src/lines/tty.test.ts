import assert from "node:assert/strict";
import { test } from "node:test";
import { cable } from "./line.js";
import { ConsolePorts } from "./ports.js";
import { Ksr33, Pdp10Tty, SunSerialTty, type TtyEvent } from "./tty.js";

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
	assert.deepEqual(tty.paper.lines, ["PRINT"]);
	assert.equal(tty.paper.col, 0);
	machine.write("\nOK\r\n");
	assert.deepEqual(tty.paper.lines, ["PRINT", "OK", ""]);
});

test("a KA10's console: raw, no local copy, tabs every 8; ITS's and TOPS-10's keys and prompts", () => {
	const [term, machine] = cable();
	let got = "";
	machine.read((t) => (got += t));
	const tty = new Pdp10Tty();
	tty.plug(term);
	for (const ch of ":listf\r") tty.key(ch);
	assert.equal(got, ":listf\r");
	assert.deepEqual(tty.paper.lines, [""]);
	machine.write("A\tB\r\n*");
	assert.deepEqual(tty.paper.lines, ["A       B", "*"]);
	assert.equal(tty.prompt()?.kind, "ddt");
	assert.ok(tty.assist().controls.some((c) => c.key === "Altmode"));
	tty.setSystem("tops10");
	assert.equal(tty.kind, "TOPS-10 console");
	assert.equal(tty.prompt(), null);
	machine.write("\r\n.");
	assert.equal(tty.prompt()?.kind, "monitor");
});

test("the port registry: transcripts of what printed, typing as a person, ports coming and going", () => {
	const [term, machine] = cable();
	let got = "";
	machine.read((t) => (got += t));
	const tty = new Ksr33();
	tty.plug(term);
	const reg = new ConsolePorts(8);
	let changes = 0;
	reg.onChange(() => changes++);
	const off = reg.add("pdp7", "tty", tty);
	const m = reg.machine("pdp7")!;
	assert.deepEqual(m.ports(), ["tty"]);
	let heard = "";
	m.listen("tty", (t) => (heard += t));
	m.write("tty", "run\r");
	machine.write("\nREADY\r\n");
	assert.equal(got, "RUN\r");
	assert.equal(m.text("tty"), "\nREADY\r\n");
	assert.equal(heard, "RUN\r\nREADY\r\n");
	reg.reset("pdp7", "tty");
	assert.equal(m.text("tty"), "");
	assert.throws(() => m.text("ttyb"), /no port ttyb/);
	off();
	assert.equal(reg.machine("pdp7"), null);
	assert.equal(changes, 2);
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
	machine.write("\r\nPassword: ");
	assert.equal(tty.prompt()?.secret, true);
});

test("a KSR-33's password prompt is not secret: its local copy prints every key", () => {
	const tty = new Ksr33();
	tty.receive("\r\npassword: ");
	assert.deepEqual(tty.prompt(), { kind: "password", ask: "the password", secret: false });
});
