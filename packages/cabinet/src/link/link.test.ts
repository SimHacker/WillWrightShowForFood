import { test } from "node:test";
import assert from "node:assert/strict";
import { LineFramer, LinkHost, mayAsk, type LinkMachine, type Reply } from "./link.js";

function fake(): LinkMachine & { print(port: string, text: string): void; typed: string[] } {
	const texts: Record<string, string> = { ttya: "login: ", ttyb: "" };
	const fns: Record<string, Set<(t: string) => void>> = { ttya: new Set(), ttyb: new Set() };
	return {
		name: "m0",
		kind: "fake",
		typed: [],
		ports: () => ["ttya", "ttyb"],
		text: (p) => texts[p]!,
		write(p, t) {
			this.typed.push(`${p}:${t}`);
		},
		listen(p, fn) {
			fns[p]!.add(fn);
			return () => fns[p]!.delete(fn);
		},
		now: () => 12.5,
		print(p, t) {
			texts[p] += t;
			for (const fn of [...fns[p]!]) fn(t);
		},
		ps: () => [{ pid: 1, command: "init" }],
	};
}

function client(host: LinkHost, role: "viewer" | "player" | "owner" = "owner") {
	const got: Reply[] = [];
	const s = host.session(role, (r) => got.push(r));
	return { s, got, last: () => got[got.length - 1]! };
}

test("roles: a viewer reads, a player types, only the owner plays", () => {
	assert.ok(mayAsk("viewer", "ps"));
	assert.ok(!mayAsk("viewer", "port.write"));
	assert.ok(mayAsk("player", "port.write"));
	assert.ok(!mayAsk("player", "peek"));
	assert.ok(mayAsk("owner", "peek"));
});

test("hello, ls, ps, port.read and port.write", async () => {
	const m = fake();
	const host = new LinkHost([m]);
	host.tokens.set("secret", "player");
	const c = client(host, "viewer");
	await c.s.handle({ id: 1, op: "port.write", port: "ttya", text: "root\r" });
	assert.match(c.last().error!, /needs a role above viewer/);
	await c.s.handle({ id: 2, op: "hello", token: "secret" });
	assert.deepEqual(c.last(), { id: 2, ok: true, role: "player", machines: ["m0"] });
	await c.s.handle({ id: 3, op: "port.write", port: "ttya", text: "root\r" });
	assert.deepEqual(m.typed, ["ttya:root\r"]);
	await c.s.handle({ id: 4, op: "ls" });
	assert.equal((c.last().machines as { can: string[] }[])[0]!.can.join(), "ps");
	await c.s.handle({ id: 5, op: "ps" });
	assert.deepEqual(c.last().procs, [{ pid: 1, command: "init" }]);
	await c.s.handle({ id: 6, op: "port.read", port: "ttya" });
	assert.equal(c.last().text, "login: ");
	assert.equal(c.last().mark, 7);
	await c.s.handle({ id: 7, op: "stat" });
	assert.match(c.last().error!, /can't stat/);
	await c.s.handle({ id: 8, op: "port.read", port: "ttyz" });
	assert.match(c.last().error!, /has no port ttyz/);
});

test("port.open streams until close", async () => {
	const m = fake();
	const c = client(new LinkHost([m]));
	await c.s.handle({ id: 1, op: "port.open", port: "ttyb", since: 0 });
	m.print("ttyb", "c sim Funds\n");
	m.print("ttyb", "c. ok\n");
	await c.s.handle({ id: 2, op: "close", of: 1 });
	m.print("ttyb", "after\n");
	assert.deepEqual(
		c.got.map((r) => r.more ?? (r.closed ? "closed" : r.ok)),
		["c sim Funds\n", "c. ok\n", "closed", true],
	);
});

test("expect: the first pattern to match, with groups; text before the request doesn't count", async () => {
	const m = fake();
	const c = client(new LinkHost([m]));
	const waiting = c.s.handle({ id: 1, op: "expect", port: "ttya", patterns: ["login:", { re: "Funds (\\d+)" }], timeout: 5 });
	m.print("ttya", "x\nFunds 20000\n");
	await waiting;
	assert.equal(c.last().index, 1);
	assert.deepEqual(c.last().groups, ["Funds 20000", "20000"]);
	assert.equal(c.last().before, "x\n");
	await c.s.handle({ id: 2, op: "expect", port: "ttya", patterns: "login:", since: 0, timeout: 5 });
	assert.equal(c.last().index, 0);
	await c.s.handle({ id: 3, op: "expect", port: "ttya", patterns: "never", timeout: 0.05 });
	assert.match(c.last().error!, /timed out after 0.05 s on ttya/);
});

test("LineFramer: lines of JSON across chunks", () => {
	const got: unknown[] = [];
	const f = new LineFramer((m) => got.push(m));
	f.push('{"id":1,"op":"ls"}\n{"id":2,');
	f.push('"op":"ps"}\n\nnot json\n');
	assert.deepEqual(got, [{ id: 1, op: "ls" }, { id: 2, op: "ps" }, { id: 0, op: "", bad: "not json" }]);
});
