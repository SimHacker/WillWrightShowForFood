import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { CursorWatch, Pointer, WIDTH, HEIGHT } from './sparc-pointer.js';

/** A mouse whose motion takes `busy` seconds to send, on a clock the test turns. */
function rig() {
	const log = /** @type {any[]} */ ([]);
	let t = 0;
	let until = 0;
	const mouse = {
		move: (/** @type {number} */ dx, /** @type {number} */ dy) => {
			log.push(['move', dx, dy]);
			until = t + 0.05;
		},
		button: (/** @type {number} */ n, /** @type {boolean} */ down) => {
			log.push(['button', n, down]);
			until = t + 0.05;
		},
		get moving() {
			return t < until;
		}
	};
	const pointer = new Pointer(mouse, () => t);
	const run = (/** @type {number} */ s) => {
		for (const end = t + s; t < end; t += 0.01) pointer.pump();
	};
	return { log, pointer, run, at: (/** @type {number} */ s) => (t = s) };
}

test('the first move pushes the cursor into the corner, then goes to the browser cursor', () => {
	const { log, pointer, run } = rig();
	pointer.moveTo(300, 200);
	pointer.moveTo(310, 205);
	assert.deepEqual(log, [['move', -(WIDTH + 100), -(HEIGHT + 100)]]);
	run(0.1);
	assert.deepEqual(log[1], ['move', 310, 205]);
	pointer.moveTo(300, 210);
	assert.deepEqual(log[2], ['move', -10, 5]);
	assert.deepEqual(pointer.est, { x: 300, y: 210 });
});

test('a click waits for the motion before it, and each change of the buttons goes alone', () => {
	const { log, pointer, run } = rig();
	pointer.moveTo(40, 40);
	pointer.button(0, true);
	pointer.button(0, false);
	run(0.3);
	assert.deepEqual(
		log.map((e) => e[0]),
		['move', 'move', 'button', 'button']
	);
	assert.deepEqual(log[2], ['button', 0, true]);
});

test('the hot spot is learned from where moves leave the cursor; a jump while quiet is a warp', () => {
	const { log, pointer, run } = rig();
	pointer.moveTo(100, 100);
	run(0.12);
	pointer.saw(95, 100, true, 1);
	run(0.15);
	// One sighting is not enough to trust.
	assert.equal(pointer.hotSpots.size, 0);
	pointer.moveTo(200, 100);
	run(0.07);
	pointer.saw(195, 100, true, 1);
	run(0.15);
	assert.deepEqual(pointer.hotSpots.get(1), { x: 5, y: 0 });
	const sent = log.length;

	run(0.5);
	pointer.saw(395, 300, true, 1);
	run(0.3);
	// The warp's place is believed, and nothing is sent until the browser's cursor moves.
	assert.deepEqual(pointer.est, { x: 400, y: 300 });
	assert.equal(log.length, sent);
	pointer.moveTo(201, 100);
	assert.deepEqual(log[sent], ['move', -199, -200]);
});

test('the watch learns the cursor from a move, and does not take a patch of text elsewhere for it', () => {
	const vram = new Uint8Array(WIDTH * HEIGHT);
	const dirty = new Uint8Array(HEIGHT);
	const watch = new CursorWatch();
	const draw = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ v) => {
		for (let r = 0; r < 18; r++)
			for (let c = 0; c <= r && c < 17; c++) {
				vram[(y + r) * WIDTH + x + c] = v;
				dirty[y + r] = 1;
			}
	};
	draw(49, 49, 1);
	watch.look(vram, dirty);
	dirty.fill(0);
	draw(49, 49, 0);
	draw(99, 99, 1);
	const first = watch.look(vram, dirty, { x: 100, y: 100 });
	assert.deepEqual(first && [first.x, first.y, first.picture], [100, 100, 1]);
	dirty.fill(0);
	draw(99, 99, 0);
	draw(199, 149, 1);
	assert.deepEqual(watch.look(vram, dirty, { x: 200, y: 150 }), { x: 200, y: 150, clean: true, picture: 1 });
	dirty.fill(0);
	// A letter drawn with the cursor still: not the cursor.
	for (let r = 0; r < 14; r++)
		for (let c = 0; c < 9; c++) {
			vram[(400 + r) * WIDTH + 600 + c] = r === 0 || r === 13 || c === 0 || c === 8 ? 1 : 0;
			dirty[400 + r] = 1;
		}
	assert.equal(watch.look(vram, dirty, { x: 200, y: 150 }), null);
});
