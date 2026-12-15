import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createRooms } from './rooms.mjs';

function client(rooms) {
	const got = [];
	const c = rooms.connection((m) => got.push(m));
	return { got, ...c, last: () => got[got.length - 1] };
}

test('rooms: the host 0, the others from 1; joins, signals and leaves reach the others', () => {
	const rooms = createRooms();
	const a = client(rooms);
	const b = client(rooms);
	a.message({ type: 'join', room: 'magere-brug-k3x9', host: true });
	assert.equal(a.last().type, 'welcome');
	assert.equal(a.last().player, 0);
	b.message({ type: 'join', room: 'magere-brug-k3x9' });
	assert.deepEqual([b.last().player, b.last().players], [1, [0, 1]]);
	assert.deepEqual(a.last(), { type: 'joined', player: 1 });
	b.message({ type: 'signal', to: 0, data: { sdp: 'offer' } });
	assert.deepEqual(a.last(), { type: 'signal', from: 1, data: { sdp: 'offer' } });
	a.close();
	assert.deepEqual(b.last(), { type: 'left', player: 0 });
	const c = client(rooms);
	c.message({ type: 'join', room: 'magere-brug-k3x9' });
	assert.equal(c.last().player, 2, 'a player who joined never gets the host\'s 0');
	const back = client(rooms);
	back.message({ type: 'join', room: 'magere-brug-k3x9', host: true });
	assert.equal(back.last().player, 0, 'the host comes back as 0');
	assert.deepEqual(rooms.stats().players, 3);
});

test('rooms: bad names, unknown players and floods are refused', () => {
	const rooms = createRooms({ burst: 5, perSecond: 0 });
	const a = client(rooms);
	a.message({ type: 'join', room: 'Not A Name' });
	assert.equal(a.last().type, 'error');
	a.message({ type: 'signal', to: 3, data: {} });
	assert.match(a.last().error, /join a room/);
	a.message({ type: 'join', room: 'r' });
	a.message({ type: 'signal', to: 3, data: {} });
	assert.match(a.last().error, /no player 3/);
	a.message({ type: 'leave' });
	a.message({ type: 'leave' });
	assert.match(a.last().error, /too many/);
});

test('rooms: joins are limited per address, so names cannot be found by trying them', () => {
	let t = 0;
	const rooms = createRooms({ joinsPerMinute: 3, now: () => t });
	const a = rooms.connection(() => {}, '203.0.113.7');
	const got = [];
	const b = rooms.connection((m) => got.push(m), '203.0.113.7');
	for (const r of ['a', 'b', 'c']) a.message({ type: 'join', room: r });
	b.message({ type: 'join', room: 'd' });
	assert.match(got.at(-1).error, /too many joins/);
	const other = [];
	rooms.connection((m) => other.push(m), '198.51.100.1').message({ type: 'join', room: 'd' });
	assert.equal(other.at(-1).type, 'welcome', 'another address is not held back');
	t += 60_000;
	b.message({ type: 'join', room: 'd' });
	assert.equal(got.at(-1).type, 'welcome', 'a minute later it may again');
});

test('rooms: with a TURN secret, each welcome carries credentials coturn accepts until they expire', async () => {
	const { createHmac } = await import('node:crypto');
	const rooms = createRooms({ turn: { urls: ['turn:example.org:3478'], secret: 's3cret', ttl: 3600 }, now: () => 1_000_000_000_000 });
	const got = [];
	rooms.connection((m) => got.push(m)).message({ type: 'join', room: 'r' });
	const turn = got[0].iceServers.find((/** @type {any} */ s) => s.username);
	assert.deepEqual(turn.urls, ['turn:example.org:3478']);
	assert.equal(turn.username, `${1_000_000_000 + 3600}:rooms`);
	assert.equal(turn.credential, createHmac('sha1', 's3cret').update(turn.username).digest('base64'));
	assert.ok(got[0].iceServers.some((/** @type {any} */ s) => String(s.urls).startsWith('stun:')), 'STUN stays');
});

test('attach: other sites\' pages are refused, and connections from one address are capped', async () => {
	const { createServer } = await import('node:http');
	const { WebSocket } = await import('ws');
	const { attachRooms } = await import('./attach.mjs');
	const http = createServer();
	attachRooms(http, { exclusive: true, origins: ['https://hyperties.org'], perAddress: 2 });
	await new Promise((r) => http.listen(0, '127.0.0.1', () => r(undefined)));
	const url = `ws://127.0.0.1:${/** @type {any} */ (http.address()).port}/rooms/ws`;
	/** @param {string} [origin] @returns {Promise<WebSocket | number>} */
	const open = (origin) =>
		new Promise((resolve) => {
			const ws = new WebSocket(url, origin ? { origin } : {});
			ws.on('open', () => resolve(ws));
			ws.on('unexpected-response', (_req, res) => resolve(res.statusCode ?? 0));
			ws.on('error', () => resolve(0));
		});
	assert.equal(await open('https://evil.example'), 403);
	const a = await open('https://hyperties.org');
	const b = await open();
	assert.ok(typeof a !== 'number' && typeof b !== 'number', 'our page, and a client that is not a browser');
	assert.equal(await open('https://hyperties.org'), 429);
	a.close();
	await new Promise((r) => a.once('close', r));
	await new Promise((r) => setTimeout(r, 50));
	const c = await open('https://hyperties.org');
	assert.ok(typeof c !== 'number', 'a place frees when one closes');
	b.close();
	c.close();
	http.close();
	http.closeAllConnections?.();
});
