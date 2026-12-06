import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { HEADER, RECORD, overlayName, readOverlay, recordBytes } from './sparc-overlay.js';

test('the overlay log replays blocks, and the later write of a block wins', () => {
	const a = new Uint8Array(512).fill(0x11);
	const b = new Uint8Array(512).fill(0x22);
	const file = new Uint8Array(4 + RECORD * 2);
	file.set(HEADER);
	file.set(recordBytes(3, a), 4);
	file.set(recordBytes(3, b), 4 + RECORD);
	const blocks = readOverlay(file);
	assert.equal(blocks.size, 1);
	assert.deepEqual(blocks.get(3), b);
});

test('a torn record at the end is dropped, and a foreign file is empty', () => {
	const block = new Uint8Array(512).fill(0x33);
	const whole = recordBytes(9, block);
	const file = new Uint8Array(4 + whole.length + 10);
	file.set(HEADER);
	file.set(whole, 4);
	const blocks = readOverlay(file);
	assert.equal(blocks.size, 1);
	assert.equal(blocks.get(9)[0], 0x33);
	assert.equal(readOverlay(new Uint8Array([1, 2, 3, 4, 5])).size, 0);
});

test('the file name follows the disk, its image and the snapshot', () => {
	assert.equal(
		overlayName('http://localhost:5199/packs/sparc/disks/sunos413.hd', ''),
		'disks_sunos413.hd__boot'
	);
	assert.equal(
		overlayName('http://localhost:5199/packs/sparc/disks/sunos413.hd', 'http://localhost:5199/packs/sparc/snaps/sunos413-openwin.zip'),
		'disks_sunos413.hd__snaps_sunos413-openwin.zip'
	);
	assert.equal(
		overlayName('http://localhost:5199/packs/sparc/disks/sunos413.hd', '', '95998fbabb200fe971c13d300e14e75e17f95e6b'),
		'disks_sunos413.hd_95998fbabb20__boot'
	);
});
