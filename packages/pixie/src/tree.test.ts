import assert from "node:assert/strict";
import test from "node:test";

import { RingBuilder } from "./cells.js";
import { ringToScene } from "./scene.js";
import { ringStats, ringTree } from "./tree.js";
import { NIL } from "./words.js";

function sample() {
	const b = new RingBuilder(0o100);
	const name = b.printname("PIX");
	const slab = b.block([3, 0o777, 0o123]);
	const c1 = b.cell(name, NIL);
	const c2 = b.cell(slab, NIL);
	const c3 = b.cell(0o17, c1);
	b.setCdr(c1, c2);
	b.setCdr(c2, c3);
	b.savins = c1;
	return b.build();
}

test("the outline: the root ring, its cells, and what each car leads to under it", () => {
	const [root, ...more] = ringTree(ringToScene(sample()));
	assert.equal(more.length, 0);
	assert.equal(root!.type, "chain");
	assert.equal(root!.kind, "ring");
	assert.equal(root!.children.length, 3);
	const [first, second, third] = root!.children;
	assert.equal(first!.children[0]!.text, "PIX");
	assert.equal(second!.children[0]!.kind, "block");
	assert.equal(third!.children.length, 0);
});

test("a chain reached twice is shown once, then referred back to", () => {
	const b = new RingBuilder(0o100);
	const name = b.printname("AB");
	const c1 = b.cell(name, NIL);
	const c2 = b.cell(name, c1);
	b.setCdr(c1, c2);
	b.savins = c1;
	const [root] = ringTree(ringToScene(b.build()));
	const kids = root!.children.map((c) => c.children[0]!);
	assert.deepEqual(
		kids.map((k) => k.type),
		["chain", "ref"],
	);
	assert.equal(kids[0]!.addr, kids[1]!.addr);
});

test("stats count cells, chains, names and the words the walk reached", () => {
	const scene = ringToScene(sample());
	const s = ringStats(scene);
	assert.equal(s.cells, 6);
	assert.equal(s.blocks, 1);
	assert.equal(s.rings, 1);
	assert.equal(s.names, 1);
	assert.ok(s.reached <= s.words);
	assert.ok(s.depth >= 2);
});
