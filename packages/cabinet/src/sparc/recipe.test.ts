// Snapshot recipes: steps expand into ops with definitions filled in, templates are found on a
// screen, and the player paces keys and the mouse and keeps its waits in machine time.

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { type Picture } from "../angel/png.js";
import { RecipePlayer, SECOND, afterMark, expandRecipe, findPicture, parseRecipe, rectHash, type Op } from "./recipe.js";
import { type Sun4c } from "./sun4c.js";
import { SunKeyboard, SunMouse } from "./sunkbd.js";

const LIB = parseRecipe(`
recipe: lib
steps: []
define:
  login:
    params: [user]
    steps:
      - type: "\${user}\\r"
  shell:
    params: [command]
    steps:
      - type: "\${command}\\r"
      - wait: { stable: 2 }
`);

test("definitions from a library are called like built-in steps, with their parameters filled in", () => {
	const ops = expandRecipe(
		parseRecipe(`
recipe: t
steps:
  - at: 150
  - login: don
  - shell: xset m 1 1
  - click: { at: [10, 20], button: right }
  - mark: { label: desktop, checkpoint: true }
  - save: t
`),
		[LIB],
	);
	assert.deepEqual(
		ops.map((o) => o.op),
		["wait", "keys", "keys", "wait", "point", "button", "button", "mark", "save"],
	);
	assert.equal((ops[1] as Op & { op: "keys" }).text, "don\r");
	assert.equal((ops[2] as Op & { op: "keys" }).text, "xset m 1 1\r");
	assert.equal((ops[5] as Op & { op: "button" }).button, 2);
	assert.equal(afterMark(ops, "desktop"), 8);
	assert.match(ops[3]!.where, /steps\[3\] shell\[2\]/);
});

test("an unknown step or a missing parameter is an error naming the step", () => {
	assert.throws(() => expandRecipe(parseRecipe("recipe: t\nsteps:\n  - frobnicate: 1\n")), /steps\[1\]: no step or definition called frobnicate/);
	assert.throws(() => expandRecipe(parseRecipe("recipe: t\nsteps:\n  - login\n"), [LIB]), /login needs user/);
});

test("repeat numbers its passes as n", () => {
	const ops = expandRecipe(parseRecipe('recipe: t\nsteps:\n  - repeat: { times: 3, steps: [ { shot: "frame-${n}" } ] }\n'));
	assert.deepEqual(
		ops.map((o) => (o as Op & { op: "shot" }).name),
		["frame-1", "frame-2", "frame-3"],
	);
});

function picture(w: number, h: number, fill: number): Picture {
	const data = new Uint8Array(w * h * 4);
	for (let p = 0; p < w * h; p++) data.set([fill >> 16, (fill >> 8) & 255, fill & 255, 255], p * 4);
	return { width: w, height: h, data };
}

test("a template is found where it is on the screen, and its hash changes with the pixels", () => {
	const screen = picture(64, 48, 0xffffff);
	const mark = picture(3, 2, 0x000000);
	mark.data.set([255, 255, 255, 255], 0);
	for (const [x, y] of [[41, 30], [42, 30], [40, 31], [41, 31], [42, 31]]) screen.data.set([0, 0, 0, 255], (y! * 64 + x!) * 4);
	assert.deepEqual(findPicture(screen, mark, null), [40, 30]);
	assert.equal(findPicture(screen, mark, [0, 0, 30, 48]), null);
	const before = rectHash(screen, [40, 30, 3, 2]);
	screen.data.set([0, 0, 0, 255], (30 * 64 + 40) * 4);
	assert.notEqual(rectHash(screen, [40, 30, 3, 2]), before);
});

/** Just enough machine for the player: a cycle counter it can be woken at. */
function fakeMachine() {
	const woken: number[] = [];
	const m = { cpu: { cycles: 0 }, schedule: (t: number) => void woken.push(t) };
	return { m, woken };
}

test("keys go one every 15 ms of machine time, and a wait lasts its seconds", () => {
	const { m, woken } = fakeMachine();
	const keyboard = new SunKeyboard();
	const ops = expandRecipe(parseRecipe('recipe: t\nsteps:\n  - type: "ab"\n  - wait: 2\n  - mark: done\n'));
	const player = new RecipePlayer({ m: m as unknown as Sun4c, keyboard, mouse: null, screens: [], templates: new Map() }, ops);
	const sent: number[] = [];
	let guard = 0;
	while (player.state === "playing" && guard++ < 10_000) {
		player.poll();
		sent.push(...keyboard.queue.splice(0));
		if (player.state !== "playing") break;
		const next = Math.min(...woken.filter((t) => t > m.cpu.cycles));
		m.cpu.cycles = Number.isFinite(next) ? next : m.cpu.cycles + 1;
	}
	assert.equal(player.state, "done");
	assert.deepEqual(sent.filter((b) => b !== 0x7f).length, 4);
	assert.ok(m.cpu.cycles >= 2 * SECOND && m.cpu.cycles < 2.2 * SECOND, `ended at ${m.cpu.cycles / SECOND} s`);
	assert.deepEqual(
		player.laps.map((l) => l.label),
		["start", "done"],
	);
});

test("a point homes the pointer to the corner first, then moves there a pixel at a time", () => {
	const { m, woken } = fakeMachine();
	const mouse = new SunMouse();
	let x = 0;
	let y = 0;
	mouse.move = (dx, dy) => {
		x = Math.max(0, x + dx);
		y = Math.max(0, y + dy);
	};
	const ops = expandRecipe(parseRecipe("recipe: t\nsteps:\n  - point: [30, 12]\n  - move: [5, -2]\n"));
	const player = new RecipePlayer({ m: m as unknown as Sun4c, keyboard: null, mouse, screens: [], templates: new Map() }, ops);
	x = 500;
	y = 400;
	let guard = 0;
	while (player.state === "playing" && guard++ < 100_000) {
		player.poll();
		if (player.state !== "playing") break;
		const next = Math.min(...woken.filter((t) => t > m.cpu.cycles));
		m.cpu.cycles = Number.isFinite(next) ? next : m.cpu.cycles + 1;
	}
	assert.equal(player.state, "done");
	assert.deepEqual([x, y], [35, 10]);
});
