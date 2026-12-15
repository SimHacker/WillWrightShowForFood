import assert from "node:assert/strict";
import { test } from "node:test";
import { cable, LineSplitter, plug } from "./line.js";
import { partsOf, SimCityTcl } from "./simcity-tcl.js";

/** A stand-in for simcitynet.tcl's service: evaluates `expr`-like sums, knows `sim Version`, refuses the rest. */
function fakeSimCity(port: ReturnType<typeof cable>[1]) {
	const reqs = new Map<string, string>();
	let typed = "";
	const run = (cmd: string): [boolean, string] => {
		if (cmd === "sim Version") return [true, "2.17"];
		if (cmd === "") return [true, ""];
		const m = /^add (\d+) (\d+)$/.exec(cmd);
		if (m) return [true, String(Number(m[1]) + Number(m[2]))];
		if (cmd.startsWith("echo ")) return [true, cmd.slice(5)];
		return [false, `invalid command name "${cmd.split(" ")[0]}"`];
	};
	const out = (lines: string[]) => port.write(lines.map((l) => `${l}\n`).join(""));
	const tagged = (tag: string, text: string) => (text ? text.split("\n").map((l) => `${tag} ${l}`) : []);
	const lines = new LineSplitter((line) => {
		const sp = line.indexOf(" ");
		const tag = line.slice(0, sp);
		const rest = line.slice(sp + 1);
		if (tag === "c-") typed += rest;
		else if (tag === "c") {
			typed += `${rest}\n`;
			if ((typed.match(/\{/g) ?? []).length > (typed.match(/\}/g) ?? []).length) return out(["c. more"]);
			const [ok, r] = run(typed.trim().replace(/\n/g, " "));
			typed = "";
			out([...tagged("c", r), ok ? "c. ok" : "c. error"]);
		} else {
			const sp2 = rest.indexOf(" ");
			const id = rest.slice(0, sp2);
			const text = rest.slice(sp2 + 1);
			reqs.set(id, (reqs.get(id) ?? "") + text + (tag === "u+" ? "\n" : ""));
			if (tag !== "u") return;
			const [ok, r] = run(reqs.get(id)!);
			reqs.delete(id);
			out([...tagged(`u ${id}`, r), `u. ${id} ${ok ? "ok" : "error"}`]);
		}
	});
	port.read((text) => lines.push(text));
}

test("parts: long lines in pieces, lines of the text ended with +", () => {
	assert.deepEqual(partsOf("u", "7", "abcdefg", 3), ["u- 7 abc", "u- 7 def", "u 7 g"]);
	assert.deepEqual(partsOf("u", "7", "ab\ncd", 3), ["u+ 7 ab", "u 7 cd"]);
	assert.deepEqual(partsOf("u", "7", "", 3), ["u 7 "]);
	assert.deepEqual(partsOf("c", "", "abcd", 3), ["c- abc", "c d"]);
	assert.deepEqual(partsOf("u", "1", "a\x03b\u00e9", 10), ["u 1 a?b?"]);
});

test("eval: results, errors, and requests in parts", async () => {
	const [page, guest] = cable();
	fakeSimCity(guest);
	const sc = new SimCityTcl(page, { part: 4 });
	assert.equal(await sc.eval("sim Version"), "2.17");
	assert.equal(await sc.eval("add 20 22"), "42");
	assert.equal(await sc.eval("echo one two three"), "one two three");
	await assert.rejects(sc.eval("nope"), /invalid command name "nope"/);
	assert.equal(sc.waiting, 0);
});

test("console: a Tcl shell's prompts, and long typed lines in parts", () => {
	const [page, guest] = cable();
	fakeSimCity(guest);
	const sc = new SimCityTcl(page, { part: 5 });
	let shown = "";
	sc.console.read((t) => (shown += t));
	sc.console.write("sim Version\n");
	sc.console.write("proc x {} {\n");
	sc.console.write("}\n");
	sc.console.write("echo a long line here\n");
	assert.equal(shown, "2.17\n% > invalid command name \"proc\"\n% a long line here\n% ");
});

test("traffic shows the interface's channel both ways; a terminal plugged into the console sees only it", async () => {
	const [page, guest] = cable();
	fakeSimCity(guest);
	const sc = new SimCityTcl(page);
	const [term, termEnd] = cable();
	plug(termEnd, sc.console);
	let seen = "";
	term.read((t) => (seen += t));
	let traffic = "";
	sc.traffic.read((t) => (traffic += t));
	await sc.eval("add 1 2");
	term.write("sim Version\n");
	assert.equal(traffic, "> u 1 add 1 2\n< u 1 3\n< u. 1 ok\n");
	assert.equal(seen, "2.17\n% ");
});

test("no answer: eval fails after its time, and close fails the rest", async () => {
	const [page] = cable();
	const sc = new SimCityTcl(page);
	await assert.rejects(sc.eval("sim Version", 20), /did not answer/);
	const waiting = sc.eval("sim Funds", 0);
	sc.close();
	await assert.rejects(waiting, /closed/);
});
