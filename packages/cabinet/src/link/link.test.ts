import { test } from "node:test";
import assert from "node:assert/strict";
import { FileCity } from "@micropolis/city";
import { SimCityCity } from "@wwsff/simcitynet";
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

test("rsh: a root shell on the guest, the owner's alone; tumtum when no host is named", async () => {
	const m = fake();
	const asked: string[] = [];
	m.rsh = async (host, script) => (asked.push(`${host}: ${script}`), { status: 0, output: "uid=0(root)" });
	const host = new LinkHost([m]);
	const p = client(host, "player");
	await p.s.handle({ id: 1, op: "rsh", script: "id" });
	assert.match(p.last().error!, /needs a role above player/);
	const o = client(host, "owner");
	await o.s.handle({ id: 2, op: "rsh", script: "id" });
	assert.deepEqual(o.last(), { id: 2, ok: true, machine: "m0", status: 0, output: "uid=0(root)" });
	assert.deepEqual(asked, ["tumtum: id"]);
	await o.s.handle({ id: 3, op: "ls" });
	assert.ok((o.last().machines as { can: string[] }[])[0]!.can.includes("rsh"));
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

test("SimCity's city: viewers read it, players set it and talk, only the owner runs Tcl", async () => {
	const sent: string[] = [];
	let tell: ((kind: string, text: string) => void) | null = null;
	const city = new SimCityCity({
		call: async (code) => {
			sent.push(code);
			if (code === "SCNCity") return { result: "CityName Haywards Year 1904 Funds 5000", bytes: null };
			if (code.startsWith("SCNTiles")) return { result: "000280f4", bytes: null };
			return { result: "7", bytes: null };
		},
		onEvent: (fn) => {
			tell = fn;
			return () => (tell = null);
		},
	});
	const m = { ...fake(), simcity: () => city };
	const host = new LinkHost([m]);
	const v = client(host, "viewer");
	await v.s.handle({ id: 1, op: "city" });
	assert.equal((v.last().city as { name: string; funds: number }).funds, 5000);
	await v.s.handle({ id: 2, op: "city.tiles", x: 3, y: 4, w: 2, h: 1 });
	assert.deepEqual(v.last().rows, ["000280f4"]);
	await v.s.handle({ id: 3, op: "city.set", what: "tax", value: 0 });
	assert.match(v.last().error!, /needs a role above viewer/);
	await v.s.handle({ id: 4, op: "city.events" });
	tell!("message", "Fire reported !");
	assert.deepEqual(v.last(), { id: 4, more: { kind: "message", text: "Fire reported !" } });
	await v.s.handle({ id: 5, op: "close", of: 4 });
	assert.equal(tell, null);
	const p = client(host, "player");
	await p.s.handle({ id: 1, op: "city.set", what: "tax", value: 0 });
	await p.s.handle({ id: 2, op: "city.say", text: "hi" });
	await p.s.handle({ id: 3, op: "tcl", code: "exec rm -rf /" });
	assert.match(p.last().error!, /needs a role above player/);
	const o = client(host, "owner");
	await o.s.handle({ id: 1, op: "tcl", code: "sim Speed" });
	assert.equal(o.last().result, "7");
	assert.deepEqual(sent, ["SCNCity", "SCNTiles 3 4 2 1", "sim TaxRate 0", "DoSendMessage {SimCity's angel: hi}", "sim Speed"]);
	const plain = client(new LinkHost([fake()]));
	await plain.s.handle({ id: 1, op: "city" });
	assert.match(plain.last().error!, /not running a SimCity/);
});

test("the link serves any SimCity: a city file saves to one and loads into another, and Tcl is only where there is Tcl", async () => {
	const file = new FileCity(undefined, "Dusty");
	await file.set("year", 1960);
	const other = new FileCity();
	const host = new LinkHost([
		{ ...fake(), simcity: () => file },
		{ ...fake(), name: "other", simcity: () => other },
	]);
	const o = client(host, "owner");
	await o.s.handle({ id: 1, op: "city.save" });
	const saved = o.last() as unknown as { size: number; base64: string };
	assert.equal(saved.size, 27120);
	await o.s.handle({ id: 2, op: "city.load", machine: "other", base64: saved.base64, name: "Moved" });
	await o.s.handle({ id: 3, op: "city", machine: "other" });
	assert.deepEqual((({ name, year }) => ({ name, year }))(o.last().city as { name: string; year: number }), { name: "Moved", year: 1960 });
	await o.s.handle({ id: 6, op: "city.tile.set", machine: "other", x: 5, y: 6, value: 0x2b });
	const v = client(host, "viewer");
	await v.s.handle({ id: 1, op: "city.tile", machine: "other", x: 5, y: 6 });
	assert.equal(v.last().tile, 0x2b);
	await v.s.handle({ id: 2, op: "city.tile.set", machine: "other", x: 5, y: 6, value: 0 });
	assert.match(v.last().error!, /needs a role above viewer/);
	await o.s.handle({ id: 4, op: "tcl", code: "sim Speed" });
	assert.match(o.last().error!, /SimCity \(file\) has no Tcl/);
	await o.s.handle({ id: 5, op: "city.say", text: "hi" });
	assert.match(o.last().error!, /cannot say/);
});
