import assert from "node:assert/strict";
import { test } from "node:test";
import { cable, plug } from "./port.js";
import { partsOf, SimCityTcl } from "./tcl.js";

class LineSplitter {
	private part = "";
	constructor(private readonly take: (line: string) => void) {}
	push(text: string): void {
		this.part += text;
		let nl;
		while ((nl = this.part.indexOf("\n")) >= 0) {
			const line = this.part.slice(0, nl).replace(/\r$/, "");
			this.part = this.part.slice(nl + 1);
			this.take(line);
		}
	}
}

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

test("files: b ID N brings N raw bytes to the request; text loses its parity bit", async () => {
	const [page, guest] = cable();
	const sc = new SimCityTcl(page);
	const asked: string[] = [];
	guest.read((t) => asked.push(t));
	const r = sc.call("SCNSaveCity");
	assert.deepEqual(asked, ["u 1 SCNSaveCity\n"]);
	guest.write("b 1 6\r\n\x00\n\xff\x80A");
	guest.write("\r\xf5 1 6\n\xf5. 1 ok\n");
	const got = await r;
	assert.equal(got.result, "6");
	assert.deepEqual([...(got.bytes ?? [])], [0, 10, 255, 128, 65, 13]);
	sc.close();
});

test("files: r ID N takes the upload, and the page sends nothing else until it is sent", async () => {
	const [page, guest] = cable();
	const sc = new SimCityTcl(page);
	const asked: string[] = [];
	guest.read((t) => asked.push(t));
	const load = sc.call("SCNLoadCity 3 x", { upload: Uint8Array.of(1, 0, 255) });
	const year = sc.eval("sim Year");
	sc.console.write("sim Funds\n");
	const second = sc.call("SCNLoadCity 1 y", { upload: Uint8Array.of(7) });
	const after = sc.eval("sim Speed");
	assert.deepEqual(asked, ["u 1 SCNLoadCity 3 x\n"]);
	guest.write("r 1 3\n");
	assert.deepEqual(asked, ["u 1 SCNLoadCity 3 x\n", "\x01\x00\xff", "u 2 sim Year\n", "c sim Funds\n", "u 3 SCNLoadCity 1 y\n"]);
	guest.write("u 1 x\nu. 1 ok\nu 2 1900\nu. 2 ok\n");
	assert.equal((await load).result, "x");
	assert.equal(await year, "1900");
	guest.write("u. 3 error\n");
	await assert.rejects(second, /error/);
	assert.equal(asked.at(-1), "u 4 sim Speed\n");
	guest.write("u 4 3\nu. 4 ok\n");
	assert.equal(await after, "3");
	sc.close();
});
