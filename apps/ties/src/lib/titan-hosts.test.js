import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { fetchTitan, reply, serveTitan, titanHosts } from './titan-hosts.js';
import { titanXhr } from './snap/titan-xhr.js';

const req = (/** @type {string} */ host, path = '/', method = 'GET') => ({ host, port: 80, method, path, headers: {} });
const text = (/** @type {{ body: Uint8Array }} */ r) => new TextDecoder().decode(r.body);

test('a host on the page answers its name, and stops when told', async () => {
	const stop = serveTitan('Micropolis', (r) => reply(200, `tick 42 at ${r.path}`), 'SimCity’s simulator');
	assert.deepEqual(titanHosts(), [{ name: 'micropolis', instance: 0, about: 'SimCity’s simulator' }]);
	assert.equal(text(await fetchTitan(req('micropolis', '/ticks'))), 'tick 42 at /ticks');
	stop();
	assert.deepEqual(titanHosts(), []);
	const missing = await fetchTitan(req('micropolis'));
	assert.equal(missing.status, 502);
});

test('many of one kind: numbered from 0, the bare name the lowest, the root a list', async () => {
	const a = serveTitan('city', (r) => reply(200, `a ${r.instance} ${r.path}`), 'first');
	const b = serveTitan('city', (r) => reply(200, `b ${r.instance} ${r.path}`), 'second');
	assert.equal(a.instance, 0);
	assert.equal(b.instance, 1);
	assert.equal(text(await fetchTitan(req('city', '/1/population'))), 'b 1 /population');
	assert.equal(text(await fetchTitan(req('city', '/0/population'))), 'a 0 /population');
	assert.equal(text(await fetchTitan(req('city', '/population'))), 'a 0 /population');
	assert.match(text(await fetchTitan(req('city', '/'))), /2 of them/);
	assert.equal((await fetchTitan(req('city', '/7/x'))).status, 404);
	a();
	const c = serveTitan('city', () => reply(200, 'c'));
	assert.equal(c.instance, 0);
	b();
	c();
});

test('a name the page does not serve goes to the network', async () => {
	const r = await fetchTitan(req('tumtum'), async (x) => reply(200, `the guest's web for ${x.host}`));
	assert.equal(text(r), "the guest's web for tumtum");
});

test('a host that throws is a 500, not a broken page', async () => {
	const stop = serveTitan('broken', () => {
		throw new Error('no city');
	});
	const r = await fetchTitan(req('broken'));
	assert.equal(r.status, 500);
	assert.match(text(r), /no city/);
	stop();
});

test('Snap!’s url block reaches a page host through titan://', async () => {
	const stop = serveTitan('micropolis', () => reply(200, 'population 1234'));
	class Base extends EventTarget {
		get readyState() {
			return 0;
		}
		open() {}
		send() {}
	}
	const X = titanXhr(/** @type {any} */ (Base), (r) => fetchTitan(r));
	const xhr = /** @type {any} */ (new X());
	xhr.open('GET', 'titan://micropolis/population', true);
	xhr.send();
	await new Promise((r) => setTimeout(r, 0));
	assert.equal(xhr.responseText, 'population 1234');
	stop();
});
