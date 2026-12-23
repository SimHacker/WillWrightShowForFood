import { strict as assert } from "node:assert";
import { test } from "node:test";
import { ExpectBuffer, Expecter, globToRegExp } from "./expect.js";
import "./machine-dialects.js";
import { Patchbay, check, textEvents, translation } from "@micropolis/stream";
import type { MachineAdapter } from "./machine.js";
import { ProgramPlayer, afterMark, expandProgram, parseProgram } from "./program.js";
import { Recorder, StreamPlayer, merge, rename, retime, sinkOf, streamScript, type Arg, type Stream } from "@micropolis/stream";
import { SessionRecorder, isSession, replaySession, sessionOfStream, streamOfSession, type Session } from "../session.js";

test("expect: the first pattern in order wins, and the buffer is used up through the match", () => {
	const b = new ExpectBuffer();
	b.push("login: Password:");
	const m = b.match([{ exact: "Password:" }, { exact: "login:" }]);
	assert.equal(m?.index, 0);
	assert.equal(m?.before, "login: ");
	assert.equal(b.buffer, "");
	b.push("Funds 20000\r\n");
	assert.deepEqual(b.match([{ re: "Funds (\\d+)" }])?.groups, ["Funds 20000", "20000"]);
	assert.equal(b.match([{ glob: "*%" }]), null);
	assert.ok(globToRegExp("a?c[!x]*").test("abcd and so on"));
});

test("expect: sync takes only what a transcript added", () => {
	const b = new ExpectBuffer();
	b.sync("one ");
	b.sync("one two ");
	assert.equal(b.buffer, "one two ");
	assert.ok(b.match([{ exact: "two" }]));
	b.sync("one two three");
	assert.equal(b.buffer, " three");
});

test("Expecter: resolves on a match, null at the timeout", async () => {
	let now = 0;
	const e = new Expecter(() => now);
	const got = e.expect([{ exact: "% " }], 100);
	e.hear("sh");
	e.hear("ell% ");
	assert.equal((await got)?.before, "shell");
	const none = e.expect([{ exact: "never" }], 100);
	now = 200;
	e.tick();
	assert.equal(await none, null);
});

test("streams: record with levels coalesced, play by ticks, stop and resume", () => {
	const r = new Recorder("t", 1000, 50, { pen0: { dialect: "type340-pen" } }, (_d, k) => k === "at");
	r.record(60, "pen0", "at", 1, 2, 0);
	r.record(60, "pen0", "at", 3, 4, 1);
	r.record(70, "pen0", "aperture", 2);
	const s = r.finish(100);
	assert.deepEqual(s.events, [
		[10, "pen0", "at", 3, 4, 1],
		[20, "pen0", "aperture", 2],
	]);
	assert.deepEqual(check(s), []);
	const seen: Arg[][] = [];
	const p = new StreamPlayer(s, { pen0: sinkOf({ at: (...a) => seen.push(a) }) });
	assert.equal(p.poll(5), 10);
	assert.equal(p.poll(10), 20);
	p.stop();
	assert.equal(p.poll(30), null);
	p.resume();
	assert.equal(p.poll(30), null);
	assert.ok(p.done);
	assert.deepEqual(seen, [[3, 4, 1]]);
});

test("streams: retime, rename and merge", () => {
	const a: Stream = { stream: "a", timebase: 10, devices: { pen0: { dialect: "type340-pen" } }, events: [[5, "pen0", "at", 1, 1, 1]] };
	const b: Stream = { stream: "b", timebase: 100, devices: { pen0: { dialect: "type340-pen" } }, events: [[20, "pen0", "at", 2, 2, 1]] };
	assert.equal(retime(a, 100).events[0]![0], 50);
	const m = merge("both", [a, rename(b, { pen0: "pen1" })]);
	assert.deepEqual(
		m.events.map((e) => [e[0], e[1]]),
		[
			[2, "pen1"],
			[5, "pen0"],
		],
	);
	assert.deepEqual(Object.keys(m.devices).sort(), ["pen0", "pen1"]);
});

test("dialects: text in each one's words, translators, and a patchbay", () => {
	assert.deepEqual(textEvents("ksr33", "hi\n"), [
		["key", 72],
		["key", 73],
		["key", 13],
	]);
	assert.deepEqual(textEvents("apple2-keyboard", "a"), [["key", 0xc1]]);
	assert.deepEqual(translation("ksr33", "serial")("key", [72, 73]), [["text", "HI"]]);
	const pen = translation("sun-mouse", "type340-pen");
	assert.deepEqual(pen("button", [0, 1]), [["at", 512, 512, 1]]);
	assert.deepEqual(pen("move", [10, 10]), [["at", 522, 502, 1]]);
	const got: Arg[][] = [];
	const bay = new Patchbay();
	const tapped: string[] = [];
	bay.listen((d, k) => tapped.push(`${d} ${k}`));
	const line = bay.connect("serial", { name: "tty", dialect: "ksr33", sink: { event: (k, a) => got.push([k, ...a]) } });
	line.event("text", ["ok"]);
	assert.deepEqual(got, [
		["key", 79],
		["key", 75],
	]);
	assert.deepEqual(tapped, ["tty key", "tty key"]);
});

/** A machine with only a port and a clock, the program's time in ticks of 100 a second. */
function fakeMachine(): MachineAdapter & { t: number; out: string; sent: string[]; said: string[]; events: string[] } {
	const m = {
		name: "the fake",
		t: 0,
		out: "",
		sent: [] as string[],
		said: [] as string[],
		events: [] as string[],
		now: () => m.t,
		hz: 100,
		wake: () => {},
		screens: [],
		templates: new Map(),
		ports: { a: { text: () => m.out, send: (s: string) => void m.sent.push(s) } },
		say: (s: string) => void m.said.push(s),
		devices: { pen0: { event: (k: string, a: Arg[]) => void m.events.push(`${k} ${a.join(" ")}`) } },
	};
	return m;
}

function run(p: ProgramPlayer, m: { t: number }, feed: (t: number) => void = () => {}): void {
	for (let guard = 0; p.state === "playing" && guard < 10_000; guard++) {
		feed(m.t);
		p.poll();
		m.t += 1;
	}
}

test("programs: expect with cases, again, captures and a timeout", () => {
	const spec = parseProgram(`
recipe: login
steps:
  - expect:
      within: 5
      cases:
        - match: "login:"
          steps: [{ send: "don\\r" }, again]
        - match: { re: "Funds (\\\\d+)" }
          steps: [{ say: "funds \${1}" }]
  - expect:
      match: never
      within: 1
      timeout: [{ say: timed out }]
  - event: [pen0, at, 1, 2, 1]
  - mark: end
`);
	const ops = expandProgram(spec);
	assert.equal(afterMark(ops, "end"), ops.length);
	const m = fakeMachine();
	const p = new ProgramPlayer(m, ops);
	run(p, m, (t) => {
		if (t === 3) m.out += "login: ";
		if (t === 10) m.out += "Funds 20000\n";
	});
	assert.equal(p.state, "done", p.error);
	assert.deepEqual(m.sent, ["don\r"]);
	assert.deepEqual(m.said, ["funds 20000", "timed out"]);
	assert.deepEqual(m.events, ["at 1 2 1"]);
});

test("programs: an expect with no timeout fails when nothing comes", () => {
	const m = fakeMachine();
	const p = new ProgramPlayer(m, expandProgram(parseProgram("recipe: x\nsteps:\n  - expect: { match: nothing, within: 1 }\n")));
	run(p, m);
	assert.equal(p.state, "failed");
	assert.match(p.error, /waited 1 s on port a/);
});

test("programs: again only inside an expect's case", () => {
	assert.throws(() => expandProgram(parseProgram("recipe: x\nsteps: [again]\n")), /only for an expect/);
});

test("sessions: version 2 as a stream and back, and replayed through the stream player", () => {
	const s: Session = {
		version: 2,
		program: "symelec",
		switches: 0o200000,
		events: [
			[10, "pen", 512, 600, 1, 2],
			[20, "tty", 65],
			[30, "titan", "hello"],
		],
		cycles: 40,
	};
	const st = streamOfSession(s);
	assert.deepEqual(check(st), ["titan: no dialect titan"]);
	assert.deepEqual(sessionOfStream(st), s);
	assert.ok(isSession(sessionOfStream(st)));
	const seen: string[] = [];
	const script = replaySession({ sw: (v) => seen.push(`sw ${v}`), pen: (...a) => seen.push(`pen ${a.join(" ")}`), tty: (c) => seen.push(`tty ${c}`) }, s, "Replaying");
	const yields = [...script];
	assert.deepEqual(yields, ["Replaying", 10, 10, 10, 10]);
	assert.deepEqual(seen, [`sw ${0o200000}`, "pen 512 600 1 2", "tty 65"]);
	assert.deepEqual([...streamScript(st, {})], [10, 10, 10, 10]);
});

test("a session keeps the page beside the machine, each piece by its id, and plays without it", () => {
	const rec = new SessionRecorder("spacewar", 0, 100);
	rec.record(100, "page", "outline:mem", '{"open":false}');
	rec.record(100, "page", "toolbar:pdp7", "{}");
	rec.record(150, "page", "outline:mem", '{"open":true}');
	rec.record(150, "page", "outline:mem", '{"open":true,"height":90}');
	rec.record(150, "sw", 5);
	const s = rec.finish(200);
	assert.equal(s.events.length, 4, "one piece twice at one cycle is its later state; two pieces are both kept");
	assert.ok(isSession(JSON.parse(JSON.stringify(s))));
	assert.deepEqual(sessionOfStream(streamOfSession(s)).events, s.events);
	const run = (page: boolean) => {
		const got: string[] = [];
		const yields = [...replaySession({ sw: (v) => got.push(`sw ${v}`), ...(page ? { page: (id, json) => got.push(`${id} ${json}`) } : {}) }, s, "replay")];
		return { got, cycles: yields.slice(1).reduce((n: number, y) => n + Number(y), 0) };
	};
	assert.deepEqual(run(true).got, ["sw 0", 'outline:mem {"open":false}', "toolbar:pdp7 {}", 'outline:mem {"open":true,"height":90}', "sw 5"]);
	assert.deepEqual(run(false), { got: ["sw 0", "sw 5"], cycles: run(true).cycles });
});
