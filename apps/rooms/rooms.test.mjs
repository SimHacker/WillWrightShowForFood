import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createRooms } from './rooms.mjs';

function client(rooms) {
	const got = [];
	const c = rooms.connection((m) => got.push(m));
	return { got, ...c, last: () => got[got.length - 1] };
}

test('rooms: numbers in join order, the host 0; joins, signals and leaves reach the others', () => {
	const rooms = createRooms();
	const a = client(rooms);
	const b = client(rooms);
	a.message({ type: 'join', room: 'magere-brug-k3x9' });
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
	assert.equal(c.last().player, 0, 'the lowest free number');
	assert.deepEqual(rooms.stats().players, 2);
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
