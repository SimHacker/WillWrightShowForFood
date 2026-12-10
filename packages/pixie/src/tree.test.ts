import assert from "node:assert/strict";
import test from "node:test";

import { RingBuilder } from "./cells.js";
import { ringToScene } from "./scene.js";
import { ringStats } from "./tree.js";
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
