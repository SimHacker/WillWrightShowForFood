import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import type { RingImage } from "./image.js";
import { explainWord, outlineRows, pathTo } from "./outline.js";
import type { Overlay } from "./outline.js";
import { isRingsYaml, outlineYaml, readRingsYaml } from "./outline-yaml.js";
import type { RingsView, TreeView } from "./outline-yaml.js";
import { RspGraph, rspKind, rspScene } from "./rsp.js";
import { DEFAULT_CAMERA, drawList, pick } from "./view.js";

// Forth's ring space as the 1972 RSPPIX left it: RINGS, then SQUARE, TRIANGLE and HEX NAMED,
// then HELLO WORLD SAID. RSAVINS .RING prints HEX TRIANGLE SQUARE HELLO WORLD.
const fx = JSON.parse(readFileSync(new URL("../fixtures/forth-rings.json", import.meta.url), "utf8"));
const image: RingImage = {
	beg: Number.parseInt(fx.beg, 8),
	end: Number.parseInt(fx.end, 8),
	savins: Number.parseInt(fx.savins, 8),
	words: fx.words.map((w: string) => Number.parseInt(w, 8)),
};
const roots = [{ name: "RSAVINS", word: image.savins }];

test("RSPPIX words: ring heads, names, atnames, characters, NIL, nonitems", () => {
	assert.equal(rspKind(0o155574), "ring");
	assert.equal(rspKind(0o115553), "name");
	assert.equal(rspKind(0o055566), "atname");
	assert.equal(rspKind(0o000310), "char");
	assert.equal(rspKind(0o100000), "nil");
	assert.equal(rspKind(0o415570), "nonitem");
	assert.equal(rspKind(0o020003), "block");
});

test("the ring goes round by CAR, and each member is named by its element's printname", () => {
	const g = new RspGraph(image);
	const head = g.resolve(image.savins)!;
	const r = g.ring(head);
	assert.ok(r.closed);
	assert.deepEqual(
		r.members.map((m) => g.nameAt(m)),
		["HEX", "TRIANGLE", "SQUARE", "HELLO", "WORLD"],
	);
});

test("the scene draws the ring as a ring, with its members' names", () => {
	const s = rspScene(image, [image.savins]);
	const ring = s.chains.find((c) => c.kind === "ring" && c.depth === 0)!;
	assert.equal(ring.cells.length, 6);
	const labels = ring.cells.map((a) => s.nodes.find((n) => n.addr === a)!.label);
	assert.deepEqual(labels.slice(1), ["HEX", "TRIANGLE", "SQUARE", "HELLO", "WORLD"]);
	assert.ok(s.edges.some((e) => e.kind === "close"));
	assert.ok(s.chains.some((c) => c.text === "HELLO"));
	assert.equal(new Set(s.nodes.map((n) => n.addr)).size, s.nodes.length);
});

test("more roots pointing into what the first reaches take nothing from it", () => {
	const one = rspScene(image, [image.savins]);
	const spelt = (s: typeof one, c: (typeof one.chains)[number]) => c.cells.map((a) => s.nodes.find((n) => n.addr === a)!.label).join("");
	const letters = one.chains.find((c) => spelt(one, c) === "HELLO")!;
	const element = one.chains.find((c) => c.kind === "list" && c.text === "WORLD")!;
	// NM left at the last letter of HELLO, EL on an element, as RSPPIX's names lie after SAYS.
	const extra = [letters.cells.at(-1)!, element.cells[0]!].map((a) => 0o100000 | a);
	const many = rspScene(image, [image.savins, ...extra]);
	const chainOf = (s: typeof one) => new Map(s.nodes.map((n) => [n.addr, s.chains[n.chain]!.cells.join(" ")]));
	assert.deepEqual(chainOf(many), chainOf(one));
	assert.ok(many.chains.some((c) => spelt(many, c) === "HELLO"));
});

test("the outline starts all open, each structure once, with the names in it", () => {
	const g = new RspGraph(image);
	const rows = outlineRows(g, roots);
	assert.equal(rows[0]!.title, "RSAVINS");
	assert.match(rows[0]!.note, /ring of 5: HEX TRIANGLE SQUARE HELLO WORLD/);
	const elements = rows.filter((r) => r.kind === "element");
	assert.deepEqual(
		elements.map((r) => r.title),
		["“HEX”", "“TRIANGLE”", "“SQUARE”", "“HELLO”", "“WORLD”"],
	);
	assert.ok(elements.every((r) => r.open));
	assert.ok(rows.some((r) => r.kind === "text" && r.title === "“HELLO”"));
	// The printname's pointer back to its element was met above: closed, not unfolded again.
	const back = rows.find((r) => r.title.startsWith("→ ") && r.title.includes("“HEX”"))!;
	assert.ok(back.repeat && !back.open && back.expandable);
	assert.ok(rows.some((r) => r.title === "↑ to this element's top"));
});

// SYMELEC after the house demo (scripts/dump-symelec-house.mjs). SAVINS names the picture's
// instance, "00"; the house is under the sub-picture whose ring that instance is on.
const hx = JSON.parse(readFileSync(new URL("../fixtures/symelec-house.json", import.meta.url), "utf8"));
const house: RingImage = {
	beg: Number.parseInt(hx.beg, 8),
	end: Number.parseInt(hx.beg, 8) + hx.words.length,
	savins: Number.parseInt(hx.savins, 8),
	words: hx.words.map((w: string) => Number.parseInt(w, 8)),
};

test("SYMELEC: from the instance SAVINS names, the walk reaches the whole drawing", () => {
	const g = new RspGraph(house);
	const inst = g.element(house.savins)!;
	assert.equal(inst.name, "00");
	const sub = Number.parseInt(hx.savsub, 8) & 0o17777;
	const onto = inst.head.map((a) => g.ringHead(a)).filter((h) => h !== null && g.at(h).kind === "ring" && h !== inst.top);
	assert.equal(g.element(onto[0]!)!.top, sub, "the instance is on the sub-picture's ring");
	const s = rspScene(house, [house.savins]);
	assert.ok(s.nodes.length > 900, `reached ${s.nodes.length} words`);
	assert.ok(s.chains.filter((c) => c.kind === "ring").length >= 10);
	const rows = outlineRows(g, [{ name: "SAVINS", word: house.savins }]);
	assert.ok(rows.some((r) => r.addr === sub));
	assert.ok(pathTo(g, [{ name: "SAVINS", word: house.savins }], s.nodes.at(-1)!.addr));
});

test("the overlay is kept by path: closed stays closed, a gone path is a ghost, and it comes back", () => {
	const g = new RspGraph(image);
	const hex = outlineRows(g, roots).find((r) => r.title === "“HEX”")!;
	assert.equal(hex.path, "r:RSAVINS/e:HEX");
	const overlay: Overlay = { [hex.path]: { open: false, label: "“HEX”", addr: hex.addr, at: 0 }, "r:RSAVINS/e:GONE/w:1": { open: true, label: "→ somewhere", addr: 0o15555, at: 0 } };
	const rows = outlineRows(g, roots, overlay);
	assert.equal(rows.find((r) => r.path === hex.path)!.open, false);
	const ghosts = rows.filter((r) => r.ghost);
	assert.deepEqual(
		ghosts.map((r) => r.path),
		["r:RSAVINS/e:GONE", "r:RSAVINS/e:GONE/w:1"],
	);
	// The ring rebuilt without HEX: its row is a ghost, closed as the person left it.
	const without = new RspGraph({ ...image, words: image.words.map((w, i) => (image.beg + i === g.ring(g.resolve(image.savins)!).head ? 0o155553 : w)) });
	const gone = outlineRows(without, roots, overlay).find((r) => r.path === hex.path)!;
	assert.ok(gone.ghost && !gone.open);
	assert.equal(outlineRows(g, roots, overlay).find((r) => r.path === hex.path)!.ghost, false);
});

test("3D: the picked and pointed-at words are marked, and a click finds the word under it", () => {
	const s = rspScene(image, [image.savins]);
	const g = new RspGraph(image);
	const hello = g.ring(g.resolve(image.savins)!).members[3]!;
	const world = g.ring(g.resolve(image.savins)!).members[4]!;
	const marks = drawList(s, { ...DEFAULT_CAMERA, scale: 9 }, 600, 400, new Set(), { focus: hello, hover: world });
	const node = (a: number) => marks.find((m) => m.type === "node" && m.addr === a);
	const h = node(hello)!;
	assert.equal(h.type === "node" && h.mark, "focus");
	assert.equal(h.type === "node" && h.label, "HELLO");
	const w = node(world)!;
	assert.equal(w.type === "node" && w.mark, "hover");
	assert.equal(h.type === "node" ? pick(marks, h.x, h.y) : null, hello);
});

test("a word picked elsewhere is found in the outline, and every word explains itself", () => {
	const g = new RspGraph(image);
	const hello = g.ring(g.resolve(image.savins)!).members[3]!;
	const path = pathTo(g, roots, hello)!;
	assert.equal(path.at(-1), "r:RSAVINS/e:HELLO");
	assert.match(explainWord(g, g.resolve(image.savins)!).join(" "), /RINGSTART/);
});

test("YAML: the outline as shown, with its comments, and read back word for word", () => {
	const g = new RspGraph(image);
	const overlay: Overlay = { "r:RSAVINS/e:SQUARE": { open: false, label: "“SQUARE”", addr: 0, at: 0 } };
	const rows = outlineRows(g, roots, overlay);
	const hexPath = "r:RSAVINS/e:HEX";
	const text = outlineYaml(g, rows, { label: "Forth PIXIE Rings", roots, views: [{ name: "Tree", overlay, at: hexPath }, { name: "Just HELLO", overlay: {}, shown: true }, { kind: "3d", name: "Overhead", camera: { yaw: 1.25, pitch: -0.5, distance: 3, pan: [12, -4] }, spin: false, at: 0o15534, shown: true }] });
	assert.ok(isRingsYaml(text));
	assert.match(text, /^ {2}- RSAVINS 15500 155574: {2}# → 15500 ring of 5: HEX TRIANGLE SQUARE HELLO WORLD$/m);
	assert.match(text, /- “HELLO” \d{5} \d{6}:/);
	assert.match(text, /# ‘H’ — character 310/);
	assert.match(text, /“SQUARE” \d{5} \d{6} {2}# .*\(closed\)/);
	const back = readRingsYaml(text);
	assert.equal(back.missing, 0);
	assert.deepEqual(back.conflicts, []);
	assert.deepEqual(back.image!.words, image.words);
	assert.equal(back.image!.beg, image.beg);
	assert.equal(back.image!.savins, image.savins);
	assert.deepEqual(
		back.views.map((v) => v.name),
		["Tree", "Just HELLO", "Overhead"],
	);
	const tree = (v: RingsView | undefined): TreeView => (v && v.kind !== "3d" ? v : assert.fail("not a tree view"));
	assert.equal(tree(back.views[0]).overlay["r:RSAVINS/e:SQUARE"]!.open, false);
	assert.equal(back.views[0]!.at, hexPath);
	assert.deepEqual(tree(back.views[1]).overlay, {});
	assert.ok(back.views[1]!.shown && !back.views[0]!.shown);
	assert.match(text, /kind: 3d\n    shown: true {2}# the view the 3D view shows\n    camera: \{ yaw: 1\.25, pitch: -0\.5, distance: 3, pan: \[12, -4\] \}/);
	assert.deepEqual(back.views[2], { kind: "3d", name: "Overhead", camera: { yaw: 1.25, pitch: -0.5, distance: 3, pan: [12, -4] }, spin: false, at: 0o15534, shown: true });
	// The single view: of the first exports still reads, as one view.
	assert.equal(tree(readRingsYaml(text.replace(/^views:[\s\S]*$/m, 'view:\n  "r:RSAVINS": closed\n')).views[0]).overlay["r:RSAVINS"]!.open, false);

	const hello = rows.find((r) => r.title === "“HELLO”" && r.kind === "element")!;
	const piece = readRingsYaml(outlineYaml(g, rows, { from: hello.path }));
	assert.equal(piece.kind, "words");
	assert.equal(piece.image, null);
	assert.ok(piece.words.size >= 6);
	for (const [a, w] of piece.words) assert.equal(w, image.words[a - image.beg]);
});

test("YAML: the whole SYMELEC house goes out and comes back exactly", () => {
	const g = new RspGraph(house);
	const hroots = [{ name: "SAVINS", word: house.savins }];
	const back = readRingsYaml(outlineYaml(g, outlineRows(g, hroots), { roots: hroots }));
	assert.deepEqual(back.image!.words, house.words);
});
