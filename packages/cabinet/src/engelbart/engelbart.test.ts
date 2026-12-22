import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { Library, device, isKeyboard } from "../input/index.js";
import { Carry, Chorder, LEFT, MIDDLE, RIGHT, WheelMouse, chordFor, decode, strikes, strokeName, textFor } from "./index.js";

const text = (keys: number, buttons = 0) => {
	const s = decode(keys, buttons);
	return s.kind === "text" ? s.text : s.kind;
};

test("the card: letters, capitals, figures", () => {
	assert.equal(text(0b00001), "a");
	assert.equal(text(0b11010), "z");
	assert.equal(text(0b11110), "?");
	assert.equal(text(0b11111), " ");
	assert.equal(text(0b00001, MIDDLE), "A");
	assert.equal(text(0b11011, MIDDLE), "<");
	assert.equal(text(0b11101, MIDDLE), ":");
	assert.equal(text(0b11111, MIDDLE), "\t");
	assert.equal(text(0b00001, LEFT), "!");
	assert.equal(text(0b01010, LEFT), "@");
	assert.equal(text(0b10000, LEFT), "0");
	assert.equal(text(0b11001, LEFT), "9");
	assert.equal(text(0b11010, LEFT), "=");
	assert.equal(text(0b11110, LEFT), "\x1b");
	assert.equal(text(0b11111, LEFT), "\r");
	assert.equal(text(0b00011, MIDDLE | RIGHT), "\x03");
	assert.equal(text(0b00011, RIGHT), "none");
});

test("buttons alone are commands", () => {
	const names = [MIDDLE, LEFT, RIGHT, LEFT | MIDDLE, MIDDLE | RIGHT, LEFT | RIGHT].map((b) => strokeName(decode(0, b)));
	assert.deepEqual(names, ["CD", "BC", "OK", "BW", "RC", "ESC"]);
});

test("every character on the card has the chord that types it", () => {
	for (let c = 33; c < 127; c++) {
		const ch = String.fromCharCode(c);
		const chord = chordFor(ch);
		if ("`{|}~".includes(ch)) assert.equal(chord, undefined);
		else assert.equal(text(chord!.keys, chord!.buttons), ch);
	}
});

test("a chord goes when its last key comes up", () => {
	const got: string[] = [];
	const c = new Chorder((s) => got.push(strokeName(s)));
	c.key(1, true);
	c.key(4, true);
	c.key(1, false);
	assert.deepEqual(got, []);
	c.key(4, false);
	assert.deepEqual(got, ["e"]);
});

test("a button held shifts every chord, and its release then sends nothing", () => {
	const got: string[] = [];
	const c = new Chorder((s) => got.push(strokeName(s)));
	c.button(MIDDLE, true);
	for (const k of [8, 1]) {
		c.key(k, true);
		c.key(k, false);
	}
	c.button(MIDDLE, false);
	assert.deepEqual(got, ["H", "A"]);
	c.button(LEFT, true);
	c.button(MIDDLE, true);
	c.button(LEFT, false);
	c.button(MIDDLE, false);
	assert.deepEqual(got, ["H", "A", "BW"]);
});

test("a turned mouse moves the cursor at an angle", () => {
	const m = new WheelMouse();
	m.angle = Math.PI / 2;
	const r = m.move(10, 0);
	assert.ok(Math.abs(r.dx) < 1e-12);
	assert.ok(Math.abs(r.dy + 10 / m.travel) < 1e-12);
});

test("a wheel stops at the end of its potentiometer, once, and comes straight back", () => {
	const m = new WheelMouse();
	assert.equal(m.move(m.travel, 0).clunk, true);
	assert.equal(m.potX, 1);
	assert.equal(m.move(50, 0).clunk, false);
	const back = m.move(-m.travel / 4, 0);
	assert.ok(Math.abs(back.dx + 0.25) < 1e-12);
	assert.deepEqual(m.read(), { x: 191, y: 128 });
});

test("lifted, it moves and nothing turns", () => {
	const m = new WheelMouse();
	m.lifted = true;
	assert.deepEqual(m.move(30, 30), { dx: 0, dy: 0, clunk: false });
	assert.equal(m.x, 30);
});

test("ports: capitals, commands, and no lost motion", () => {
	assert.equal(textFor(decode(1), { name: "PDP-7", capitals: true }), "A");
	assert.equal(textFor(decode(0, RIGHT), { name: "x" }), "\r");
	assert.equal(textFor(decode(0, LEFT), { name: "Apple", commands: { BC: "\b" } }), "\b");
	assert.equal(textFor(decode(3, LEFT | MIDDLE), { name: "x" }), "");
	const c = new Carry();
	let x = 0;
	for (let i = 0; i < 100; i++) x += c.take(0.001, 0, { x: 256, y: 192 }).dx;
	assert.ok(Math.abs(x - 25.6) <= 1);
});

test("the Sun keyboard has keys for the whole card", () => {
	const lib = new Library();
	for (const n of ["keyboards", "pointers"]) lib.add(parse(readFileSync(new URL(`../../input/devices/${n}.yml`, import.meta.url), "utf8")), n);
	const kb = device(lib, "sun-type5");
	assert.ok(isKeyboard(kb));
	for (let keys = 1; keys < 32; keys++)
		for (const b of [0, LEFT, MIDDLE]) {
			const s = decode(keys, b);
			assert.ok(s.kind === "text" && strikes(kb, s.text).length >= 2, JSON.stringify(s));
		}
	assert.deepEqual(strikes(kb, "a"), [
		{ code: 0x4d, down: true },
		{ code: 0x4d, down: false },
	]);
	assert.equal(strikes(kb, "A").length, 4);
	assert.equal(strikes(kb, "\x03").length, 4);
});
