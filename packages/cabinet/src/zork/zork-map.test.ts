import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { DUNGEON, LAYOUT, passages } from "./index.js";

const rooms = new Map(DUNGEON.rooms.map((r) => [r.id, r]));
const things = new Map(DUNGEON.things.map((t) => [t.id, t]));

test("every exit leads to a room, and everything placed is a thing", () => {
	assert.equal(rooms.size, 196);
	for (const r of rooms.values()) {
		for (const e of r.exits) assert.ok(!e.to || rooms.has(e.to), `${r.id} ${e.way} ${e.to}`);
		for (const e of r.exits) assert.ok(!e.door || things.has(e.door), `${r.id} ${e.way} ${e.door}`);
		for (const t of r.things) assert.ok(things.has(t), `${r.id} ${t}`);
	}
	for (const t of things.values()) for (const c of t.contents) assert.ok(things.has(c), `${t.id} ${c}`);
});

test("the points come to the 616 the game says it has", () => {
	const sum = (l: (number | undefined)[]) => l.reduce<number>((n, x) => n + (x ?? 0), 0);
	const points = sum([...rooms.values()].filter((r) => !r.bits.includes("ENDGAME")).map((r) => r.value)) + sum([...things.values()].flatMap((t) => [t.find, t.trophy]));
	// Ten more are for lighting the shaft, which is in the code (LCF; ACT2, LIGHT-SHAFT).
	assert.equal(points + 10, 616);
});

test("the troll's exits, the kitchen window and the trap door are as the source has them", () => {
	assert.deepEqual(rooms.get("MTROL")!.exits.map((e) => [e.way, e.to, e.flag]), [["WEST", "CELLA", undefined], ["EAST", "CRAW4", "TROLL-FLAG"], ["NORTH", "PASS1", "TROLL-FLAG"], ["SOUTH", "MAZE1", "TROLL-FLAG"]]);
	assert.equal(rooms.get("EHOUS")!.exits.find((e) => e.way === "WEST")!.door, "WINDO");
	const trap = passages(DUNGEON.rooms).filter((p) => [p.from, p.to].sort().join() === "CELLA,LROOM");
	assert.equal(trap.length, 1);
	assert.deepEqual([trap[0]!.out.way, trap[0]!.back?.way].sort(), ["DOWN", "UP"]);
});

test("a passage that bends keeps both its ways, and one with no way back says so", () => {
	const all = passages(DUNGEON.rooms);
	const find = (a: string, b: string) => all.filter((p) => (p.from === a && p.to === b) || (p.from === b && p.to === a));
	const [bend] = find("WHOUS", "NHOUS");
	assert.deepEqual([bend!.out.way, bend!.back?.way].sort(), ["NORTH", "WEST"]);
	assert.equal(find("MAZE6", "MAZE6").length, 1, "west in this maze room is the same room");
	assert.ok(find("TREAS", "CPANT").length >= 1);
});

test("every room has a place of its own, and what people add names real rooms, regions and flags", () => {
	const at = DUNGEON.rooms.map((r) => LAYOUT[r.id]?.join());
	assert.equal(new Set(at).size, rooms.size);
	const file = fileURLToPath(new URL("../../zork/map.yml", import.meta.url));
	assert.ok(existsSync(file));
	const map = parse(readFileSync(file, "utf8")) as Record<"places" | "regions" | "flags" | "notes", Record<string, unknown>>;
	const regions = new Set(DUNGEON.rooms.map((r) => r.region));
	const flags = new Set(DUNGEON.rooms.flatMap((r) => r.exits.map((e) => e.flag)));
	for (const id of [...Object.keys(map.places), ...Object.keys(map.notes)]) assert.ok(rooms.has(id), id);
	assert.deepEqual(new Set(Object.keys(map.regions)), regions);
	for (const f of Object.keys(map.flags)) assert.ok(flags.has(f), f);
	for (const f of flags) assert.ok(!f || f === "FROBOZZ" || map.flags[f], `${f} has no meaning given`);
});

test("the kitchen window is one passage, though ENTER and EXIT use it as well as WEST and EAST", () => {
	const window = passages(DUNGEON.rooms).filter((p) => [p.from, p.to].sort().join() === "EHOUS,KITCH");
	assert.deepEqual(window.map((p) => [p.out.way, p.back?.way]), [["WEST", "EAST"]]);
});
