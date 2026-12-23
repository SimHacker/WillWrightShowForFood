import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { installTitan, titanMedia, titanTarget, titanXhr } from './titan-xhr.js';

/** A stand-in for the browser's XHR: a getter-only readyState, as the real one has. */
class FakeXhr extends EventTarget {
	opened = '';
	responseType = '';
	get readyState() {
		return 0;
	}
	/** @param {string} m @param {string} u */
	open(m, u) {
		this.opened = `${m} ${u}`;
	}
	send() {}
}

const reply = (/** @type {string} */ text, status = 200) => ({ status, reason: 'OK', headers: { 'Content-Type': 'text/plain' }, body: new TextEncoder().encode(text) });
const tick = () => new Promise((r) => setTimeout(r, 0));

test('titan:// URLs name a host, a port and a path; others are not Titan', () => {
	assert.deepEqual(titanTarget('titan://titan/machines'), { host: 'titan', port: 80, path: '/machines' });
	assert.deepEqual(titanTarget('titan:///files'), { host: 'titan', port: 80, path: '/files' });
	assert.deepEqual(titanTarget('titan://tumtum:8080/x?y=1'), { host: 'tumtum', port: 8080, path: '/x?y=1' });
	assert.deepEqual(titanTarget('titan://tumtum'), { host: 'tumtum', port: 80, path: '/' });
	assert.equal(titanTarget('https://snap.berkeley.edu'), null);
	assert.equal(titanTarget('titan:/machines'), null);
});

test('any other URL is the browser’s own XHR', () => {
	const X = titanXhr(/** @type {any} */ (FakeXhr), async () => assert.fail('not Titan'));
	const xhr = /** @type {any} */ (new X());
	assert.ok(xhr instanceof FakeXhr);
	xhr.open('GET', 'https://snap.berkeley.edu');
	assert.equal(xhr.opened, 'GET https://snap.berkeley.edu');
});

test('a URL Snap! made about:// in a srcdoc frame goes out as https', () => {
	const X = titanXhr(/** @type {any} */ (FakeXhr), async () => assert.fail('not Titan'));
	const xhr = /** @type {any} */ (new X());
	xhr.open('GET', 'about://snap.berkeley.edu/');
	assert.equal(xhr.opened, 'GET https://snap.berkeley.edu/');
});

test('Snap!’s url block polls a titan:// answer to readyState 4', async () => {
	/** @type {any[]} */
	const asked = [];
	const X = titanXhr(/** @type {any} */ (FakeXhr), async (req) => (asked.push(req), reply('Titan here')));
	const xhr = /** @type {any} */ (new X());
	let loads = 0;
	xhr.addEventListener('load', () => (loads += 1));
	xhr.open('GET', 'titan://titan/network', true);
	xhr.send(null);
	assert.notEqual(xhr.readyState, 4);
	await tick();
	assert.equal(xhr.readyState, 4);
	assert.equal(xhr.status, 200);
	assert.equal(xhr.responseText, 'Titan here');
	assert.equal(xhr.getResponseHeader('content-type'), 'text/plain');
	assert.equal(loads, 1);
	assert.deepEqual(asked, [{ host: 'titan', port: 80, path: '/network', method: 'GET', headers: {}, body: undefined }]);
});

test('the HTTP library’s request sends its method, headers and body; binary data comes as bytes', async () => {
	/** @type {any[]} */
	const asked = [];
	const X = titanXhr(/** @type {any} */ (FakeXhr), async (req) => (asked.push(req), reply('\u0001\u0002')));
	const put = /** @type {any} */ (new X());
	put.open('put', 'titan://titan/files/city.cty', true);
	put.setRequestHeader('Content-Type', 'application/octet-stream');
	put.send('abc');
	await tick();
	assert.equal(asked[0].method, 'PUT');
	assert.deepEqual(asked[0].headers, { 'Content-Type': 'application/octet-stream' });
	assert.deepEqual([...asked[0].body], [97, 98, 99]);
	const get = /** @type {any} */ (new X());
	get.open('GET', 'titan://titan/files/city.cty', true);
	get.responseType = 'arraybuffer';
	get.send(null);
	await tick();
	assert.deepEqual([...new Uint8Array(get.response)], [1, 2]);
});

test('a failed request ends at readyState 4 with status 0', async () => {
	const X = titanXhr(/** @type {any} */ (FakeXhr), async () => Promise.reject(new Error('no route')));
	const xhr = /** @type {any} */ (new X());
	let errors = 0;
	xhr.onerror = () => (errors += 1);
	xhr.open('GET', 'titan://nowhere/', true);
	xhr.send();
	await tick();
	assert.equal(xhr.readyState, 4);
	assert.equal(xhr.status, 0);
	assert.equal(errors, 1);
});

test('costumes and sounds from titan:// wait for the bytes, then load from a blob: URL', async () => {
	/** @type {string[]} */
	const loaded = [];
	const win = { URL: { createObjectURL: () => 'blob:titan-1' }, Blob };
	const prim = titanMedia(win, (/** @type {string} */ url) => (loaded.push(url), 'costume'), async () => reply('PNG'));
	const pushed = [];
	const proc = { context: {}, pushContext: (/** @type {string} */ c) => pushed.push(c) };
	assert.equal(prim('titan://titan/machines/sparc/screens/0.png', proc), undefined);
	assert.deepEqual(pushed, ['doYield', undefined]);
	await tick();
	assert.equal(prim('titan://titan/machines/sparc/screens/0.png', proc), 'costume');
	assert.deepEqual(loaded, ['blob:titan-1']);
	assert.equal(prim('https://example.com/a.png', { context: {} }), 'costume');
});

test('installTitan points a window at Titan and puts it back', () => {
	const prims = new Map([['cst_load(url)', () => 'c'], ['snd_load(url)', () => 's']]);
	const win = /** @type {any} */ ({ XMLHttpRequest: FakeXhr, SnapExtensions: { primitives: prims }, URL, Blob });
	const before = prims.get('cst_load(url)');
	const undo = installTitan(win, async () => reply(''));
	assert.notEqual(win.XMLHttpRequest, FakeXhr);
	assert.notEqual(prims.get('cst_load(url)'), before);
	undo();
	assert.equal(win.XMLHttpRequest, FakeXhr);
	assert.equal(prims.get('cst_load(url)'), before);
});
