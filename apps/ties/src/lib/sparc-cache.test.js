import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { HEAD, cacheName, chunkRecord, headerBytes, readCache } from './sparc-cache.js';

const SHA = '0123456789abcdef0123456789abcdef01234567';

test('a cache file replays its chunks, and a torn record is dropped', () => {
	const a = new Uint8Array([1, 2, 3, 4]);
	const b = new Uint8Array(8).fill(9);
	const file = new Uint8Array(HEAD + 8 + a.length + 8 + b.length + 5);
	file.set(headerBytes(SHA, 100, 64));
	file.set(chunkRecord(3, a), HEAD);
	file.set(chunkRecord(4, b), HEAD + 8 + a.length);
	const parsed = readCache(file, { sha: SHA, size: 100, chunkSize: 64 });
	assert.ok(parsed);
	assert.equal(parsed.size, 100);
	assert.equal(parsed.chunks.size, 2);
	assert.deepEqual(parsed.chunks.get(3), a);
	assert.deepEqual(parsed.chunks.get(4), b);
});

test('a 2 GiB size round-trips, and the wrong pack is not a cache of this one', () => {
	const size = 2147483648;
	const file = headerBytes(SHA, size, 65536);
	const parsed = readCache(file, { sha: SHA.toUpperCase(), size, chunkSize: 65536 });
	assert.equal(parsed?.size, size);
	assert.equal(readCache(file, { sha: SHA, size: 1, chunkSize: 65536 }), null);
	assert.equal(readCache(file, { sha: 'a'.repeat(40), size, chunkSize: 65536 }), null);
	assert.equal(readCache(new Uint8Array(8), { sha: '', size: 0, chunkSize: 0 }), null);
});

test('a whole file is one chunk, and an unknown size accepts the header', () => {
	const body = new Uint8Array([7, 8, 9]);
	const file = new Uint8Array(HEAD + 8 + body.length);
	file.set(headerBytes('', body.length, body.length));
	file.set(chunkRecord(0, body), HEAD);
	const parsed = readCache(file, { sha: '', size: 0, chunkSize: 0 });
	assert.equal(parsed?.size, 3);
	assert.deepEqual(parsed?.chunks.get(0), body);
});

test('the file name follows the pack and its sha1', () => {
	assert.equal(
		cacheName('http://localhost:5199/packs/sparc/disks/sunos413.hd', SHA, 2147483648),
		'disks_sunos413.hd__0123456789ab'
	);
	assert.equal(cacheName('http://localhost:5199/packs/sparc/roms/sun4_300/ss1v29.rom', '', 131072), 'roms_sun4_300_ss1v29.rom__sz131072');
});
