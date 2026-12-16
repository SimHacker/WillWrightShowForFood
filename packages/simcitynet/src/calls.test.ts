import assert from "node:assert/strict";
import { test } from "node:test";
import { type Call, SimCityPort } from "./calls.js";
import { cable, type Port } from "./port.js";

/** A connection to the port, and the SimCity's end of it. */
function dial(remote: string): { call: Call; guest: Port; heard: () => string; ended: () => boolean } {
	const [a, b] = cable();
	const shut = new Set<(why?: string) => void>();
	let heard = "";
	let ended = false;
	b.read((t) => (heard += t));
	const call: Call = {
		...a,
		remote,
		closed: (fn) => shut.add(fn),
		close: () => {
			if (ended) return;
			ended = true;
			for (const fn of shut) fn();
		},
	};
	return { call, guest: b, heard: () => heard, ended: () => ended };
}

test("a SimCity calls in, says what it is, and its line carries the protocol", async () => {
	const port = new SimCityPort();
	const tcl = port.tcl("x11");
	const waiting = tcl.eval("sim Year");
	const x11 = dial("192.168.60.2:1031");
	port.take(x11.call);
	assert.equal(port.list.length, 0);
	x11.guest.write("h x11 tumtum 261\nu 1 19");
	assert.deepEqual(
		port.list.map((c) => [c.kind, c.host, c.pid]),
		[["x11", "tumtum", "261"]],
	);
	assert.equal(x11.heard(), "u 1 sim Year\n");
	x11.guest.write("00\nu. 1 ok\n");
	assert.equal(await waiting, "1900");
	assert.match(port.text(), /^h x11 tumtum 261\nu 1 1900\nu\. 1 ok\n$/);
	tcl.close();
});

test("two kinds on one machine, each its own line; the latest of a kind has it", async () => {
	const port = new SimCityPort();
	const a = dial("192.168.60.2:1031");
	const b = dial("192.168.60.2:1032");
	port.take(a.call);
	port.take(b.call);
	a.guest.write("h x11 tumtum 261\n");
	b.guest.write("h hyperlook tumtum 300\n");
	let changes = 0;
	port.onChange(() => changes++);
	port.line("hyperlook").write("u 1 x\n");
	assert.equal(b.heard(), "u 1 x\n");
	assert.equal(a.heard(), "");
	const again = dial("192.168.60.2:1033");
	port.take(again.call);
	again.guest.write("h x11 tumtum 262\n");
	port.line("x11").write("join player1:0\n");
	assert.equal(again.heard(), "join player1:0\n");
	assert.equal(a.heard(), "");
	again.call.close();
	port.line("x11").write("name :0 Don\n");
	assert.equal(a.heard(), "name :0 Don\n");
	assert.equal(changes, 2);
});

test("a SimCity hanging up fails what it owed, and the next starts clean", async () => {
	const port = new SimCityPort();
	const tcl = port.tcl();
	const first = dial("192.168.60.2:1031");
	port.take(first.call);
	first.guest.write("h x11 tumtum 261\n");
	const lost = tcl.eval("sim Year");
	first.guest.write("u 1 19");
	first.call.close();
	await assert.rejects(lost, /x11 261 hung up/);
	const queued = tcl.eval("sim CityName");
	const next = dial("192.168.60.2:1032");
	port.take(next.call);
	next.guest.write("h x11 tumtum 262\n");
	assert.equal(next.heard(), "u 2 sim CityName\n");
	next.guest.write("u 2 Haywood\nu. 2 ok\n");
	assert.equal(await queued, "Haywood");
	const replaced = tcl.eval("sim Year");
	const third = dial("192.168.60.2:1033");
	port.take(third.call);
	third.guest.write("h x11 tumtum 263\n");
	await assert.rejects(replaced, /x11 262 gave the line to 263/);
	tcl.close();
});

test("a file for a request goes on its own connection, once, and then it closes", async () => {
	const port = new SimCityPort();
	const x11 = dial("192.168.60.2:1031");
	port.take(x11.call);
	x11.guest.write("h x11 tumtum 261\n");
	const load = port.tcl().call("SCNLoadCity 3 x", { upload: Uint8Array.of(1, 0, 255) });
	const stranger = dial("192.168.60.3:1022");
	port.take(stranger.call);
	stranger.guest.write("r 261 1 3\n");
	assert.equal(stranger.heard(), "");
	assert.ok(stranger.ended());
	const file = dial("192.168.60.2:1040");
	port.take(file.call);
	file.guest.write("r 261 1 3\n");
	assert.equal(file.heard(), "\x01\x00\xff");
	assert.ok(file.ended());
	const twice = dial("192.168.60.2:1041");
	port.take(twice.call);
	twice.guest.write("r 261 1 3\n");
	assert.equal(twice.heard(), "");
	x11.guest.write("u 1 x\nu. 1 ok\n");
	assert.equal((await load).result, "x");
	port.tcl().close();
});
