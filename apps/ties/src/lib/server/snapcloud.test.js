import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { allowedPath, downstreamCookie, upstreamCookies } from './snapcloud.js';

test('only the cloud API goes through', () => {
	assert.equal(allowedPath('/api/v1/init'), 'api/v1/init');
	assert.equal(allowedPath('api/v1/projects/jens/Hello'), 'api/v1/projects/jens/Hello');
	assert.equal(allowedPath('/api/v1'), 'api/v1');
	assert.equal(allowedPath('/login'), null);
	assert.equal(allowedPath('/api/v2/x'), null);
	assert.equal(allowedPath('/api/v1/../admin'), null);
	assert.equal(allowedPath('/api/v1//evil'), null);
});

test("hyperties.org's own session never goes upstream; the cloud's cookies come back renamed", () => {
	assert.equal(upstreamCookies('hyperties_session=abc; snapcloud.snapsession=xyz; other=1'), 'snapsession=xyz');
	assert.equal(upstreamCookies(null), '');
	assert.equal(
		downstreamCookie('snapsession=xyz; Domain=snap.berkeley.edu; Path=/; Max-Age=3600; SameSite=None; Secure', '/api/snapcloud'),
		'snapcloud.snapsession=xyz; Max-Age=3600; Path=/api/snapcloud; Secure; HttpOnly; SameSite=Lax'
	);
});
