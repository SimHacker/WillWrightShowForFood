import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Cabinet } from "./cabinet.js";
import { assembleForthKernel, bootForth, compileForth } from "./forth.js";
import { Clock } from "./plugins/clock.js";
import { LightPen } from "./plugins/lightpen.js";
import { Pdp7 } from "./plugins/pdp7.js";
import { name342, palace, placeOf, roomTable, sampleOffset, sampleRoom, SAMPLE_WRITE, Telemeter, watch, WATCH_PITCH } from "./plugins/telemeter.js";
import { Teletype } from "./plugins/teletype.js";
import { TinyTitan } from "./plugins/tiny-titan.js";
import { type Segment, Type340 } from "./plugins/type340.js";
import { DemoPlayer, houseDemo } from "./symelec-demo.js";
import { loadSymelec } from "./symelec-fixtures.js";

const symbols = readFileSync(new URL("../tapes/symelec/symelec-symbols.tsv", import.meta.url), "utf8")
	.split("\n")
	.filter((l) => l && !l.startsWith("#"))
	.map((l) => l.split("\t"))
	.map(([name, addr]) => ({ name: name as string, addr: Number.parseInt(addr as string, 8) }));

test("palace: SYMELEC's 8K cut at its labels into at most 32 rooms that cover core once", () => {
	const rooms = palace(symbols, { words: 8192 });
	assert.ok(rooms.length >= 20 && rooms.length <= 32, `${rooms.length} rooms`);
	let next = 0;
	for (const r of rooms) {
		assert.equal(r.base, next, `${r.name} starts where the last ended`);
		assert.ok(r.length > 0 && r.rows <= 18, `${r.name}: ${r.length} words, ${r.rows} rows`);
		assert.ok(r.x >= 0 && r.x + 126 < 1024 && r.y - r.rows * WATCH_PITCH > 0 && r.y < 1010, `${r.name} is on the tube`);
		next = r.base + r.length;
	}
	assert.equal(next, 8192);
	assert.equal(rooms[0]?.name, "BEGRT", "named for its first label, BEGRTP");
	// Where there are labels, every cut is at one; above the last (the display files and the
	// literals) rooms are named by their octal address.
	const lastLabel = Math.max(...symbols.filter((s) => s.addr < 8192).map((s) => s.addr));
	for (const r of rooms.slice(1).filter((r) => r.base <= lastLabel - 300)) assert.ok(symbols.some((s) => s.addr === r.base), `${r.name} at ${r.base.toString(8)}`);
	const last = rooms.at(-1) as { name: string; base: number };
	assert.equal(last.name, last.base.toString(8));
	const table = roomTable(rooms);
	assert.equal(table[0], rooms.length);
	assert.equal(table.length, 1 + rooms.length * 6);
});

test("name342: five letters and the 342's escape in two words", () => {
	assert.deepEqual(name342("AB"), [(0o01 << 12) | (0o02 << 6) | 0o37, 0]);
	assert.deepEqual(name342("trcr"), [(0o24 << 12) | (0o22 << 6) | 0o03, (0o22 << 12) | (0o37 << 6)]);
});

function symelecMachine() {
	const cpu = new Pdp7({ coreWords: 8192 });
	loadSymelec(cpu, ["core8k", "bigpic"]);
	const pen = new LightPen({ aperture: 12, name: "demo", enabled: false });
	const t340 = new Type340({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), pens: [pen] });
	const box = new Cabinet({ cpu, devices: [t340, new Teletype({ printCycles: 200 }), new Clock({ cpu }), new TinyTitan()] });
	t340.clock = () => box.cycles;
	cpu.pc = 0o22;
	return { cpu, pen, box };
}

test("telemeter: counts every instruction, samples one in N as room and offset, and paces the watched machine", () => {
	const w = symelecMachine();
	const rooms = palace(symbols, { words: 8192 });
	const tele = new Telemeter({ rooms, words: 8192, advance: (n) => w.box.run(n), every: 10 });
	watch(w.cpu, tele);
	tele.tick(6400);
	assert.ok(w.box.cycles >= 6400 && w.box.cycles < 6500, `in step: ${w.box.cycles}`);
	const total = tele.counts.reduce((a, b) => a + b, 0);
	assert.ok(total > 1000, `${total} instructions counted`);
	assert.ok(tele.waiting > 0 && tele.waiting <= 256);
	const s = tele.iot({ device: 0o53, pulse: 0o12, ac: 0 }).ac;
	assert.equal(s & SAMPLE_WRITE, 0);
	const room = rooms[sampleRoom(s)];
	assert.ok(room, "a room");
	assert.ok(sampleOffset(s) < room.length);
	assert.ok(placeOf(rooms, s));
	// WLA, WRC: the count of the busiest address, read back through the latch.
	const busiest = tele.counts.indexOf(Math.max(...tele.counts));
	tele.iot({ device: 0o53, pulse: 0o44, ac: busiest });
	assert.equal(tele.iot({ device: 0o53, pulse: 0o52, ac: 0 }).ac, tele.counts[busiest]);
	// Rate 1 is 1/64 speed.
	tele.iot({ device: 0o53, pulse: 0o04, ac: 1 });
	const at = w.box.cycles;
	tele.tick(6400);
	assert.equal(w.box.cycles - at, 100);
	tele.iot({ device: 0o53, pulse: 0o04, ac: 0 });
	tele.tick(6400);
	assert.equal(w.box.cycles - at, 100, "rate 0 holds it");
	// WRW, WRT: the table, word by word.
	tele.iot({ device: 0o53, pulse: 0o24, ac: 0 });
	const table = roomTable(rooms);
	for (let i = 0; i < 8; i += 1) assert.equal(tele.iot({ device: 0o53, pulse: 0o32, ac: 0 }).ac, table[i]);
});

const tape = (f: string) => readFileSync(new URL(`../tapes/pdp7forth/${f}`, import.meta.url), "utf8");

test("watch.fs: one PDP-7 in Forth draws a palace of another running SYMELEC's house demo, and lights where it runs", () => {
	const image = compileForth({
		kernel: assembleForthKernel({
			sop: readFileSync(new URL("../tapes/pdp7unix/sop.s", import.meta.url), "utf8"),
			kernel: tape("kernel-names-full.s"),
			end: tape("end.s"),
			kernelName: "kernel-names-full.s",
		}),
		sources: ["prelude.fs", "does.fs", "turtle.fs", "code.fs", "watch.fs"].map(tape),
	});
	const watched = symelecMachine();
	const player = new DemoPlayer(houseDemo({ cpu: watched.cpu, pen: watched.pen }));
	const rooms = palace(symbols, { words: 8192 });
	const tele = new Telemeter({
		rooms,
		words: 8192,
		advance: (n) => (player.done ? watched.box.run(n) : player.advance((k) => watched.box.run(k), n)),
	});
	watch(watched.cpu, tele);

	const cpu = new Pdp7({ coreWords: 8192 });
	let paper = "";
	const frames: Segment[][] = [];
	const t340 = new Type340({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), pens: [], onFrame: (f) => frames.push(f.segments) });
	const tty = new Teletype({ printCycles: 1000, onPrint: (c) => (paper += String.fromCharCode(c & 0o177)) });
	const box = new Cabinet({ cpu, devices: [t340, tty, tele] });
	t340.clock = () => box.cycles;
	bootForth(cpu, image);
	box.run(300_000);
	for (const ch of "WATCH\r") tty.type(ch.charCodeAt(0) | 0o200);
	box.run(4_000_000);
	assert.equal(cpu.halted, false, paper.slice(-300));
	assert.ok(watched.box.cycles > 3_000_000, `the watched machine ran: ${watched.box.cycles}`);

	const lit = frames.slice(-20).flat().filter((s) => s.intensify);
	const points = lit.filter((s) => s.kind === "point");
	const outlines = lit.filter((s) => s.kind === "vector");
	assert.ok(outlines.length >= rooms.length * 4, `room outlines: ${outlines.length}`);
	assert.ok(points.length > 100, `points: ${points.length}`);
	// Every lit point is a cell of some room.
	const cell = (x: number, y: number) =>
		rooms.some((r) => {
			const dx = x - r.x;
			const dy = r.y - y;
			return dx >= 0 && dy >= 0 && dx % WATCH_PITCH === 0 && dy % WATCH_PITCH === 0 && dx / WATCH_PITCH < r.cols && dy / WATCH_PITCH < r.rows;
		});
	const stray = points.filter((s) => !cell(s.x0, s.y0));
	assert.equal(stray.length, 0, `points off the map: ${stray.slice(0, 3).map((s) => `${s.x0},${s.y0}`).join(" ")}`);
	// The busiest points are in the rooms that ran most.
	const byRoom = new Map<string, number>();
	for (const s of points) {
		const r = rooms.find((r) => s.x0 >= r.x && s.x0 < r.x + 126 && s.y0 <= r.y && s.y0 > r.y - 126);
		if (r) byRoom.set(r.name, (byRoom.get(r.name) ?? 0) + 1);
	}
	const hottest = [...byRoom].sort((a, b) => b[1] - a[1])[0]?.[0];
	const runs = rooms.map((r) => ({ name: r.name, n: tele.counts.slice(r.base, r.base + r.length).reduce((a, b) => a + b, 0) })).sort((a, b) => b.n - a.n);
	assert.ok(runs.slice(0, 5).some((r) => r.name === hottest), `hottest drawn ${hottest}; counted ${runs.slice(0, 5).map((r) => r.name).join(" ")}`);
	// A key stops it, back at the prompt.
	tty.type(0o240);
	box.run(500_000);
	for (const ch of "64 HITS .\r") tty.type(ch.charCodeAt(0) | 0o200);
	box.run(1_000_000);
	assert.match(paper, /64 HITS \.\s*\d+\s+ok/);
});
