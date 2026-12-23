/**
 * Snap!'s web blocks, pointed at Titan: a URL that starts `titan://` goes over the room's network
 * to a machine's web server instead of the internet (VIRTUAL-NETWORK.md, "Snap! on Titan's web").
 *
 * - `titan://titan/machines` is Titan's own web, as `http://titan/machines` is to the guests;
 * - `titan://tumtum/` is the guest's web server, reached through Titan's TCP, as `mx get` does;
 * - `titan://HOST:PORT/PATH` any other port; with no host, `titan:///PATH`, it is Titan.
 *
 * Every Snap! block that reads the web ends in `XMLHttpRequest` with one pattern: open, send,
 * then poll until `readyState` is 4 and read `responseText` or `response`. That covers `url`
 * (Process.prototype.reportURL in threads.js) and the HTTP library's request and binary blocks
 * (`xhr_request`, `xhr_binary` in extensions.js). So `installTitan` gives Snap!'s window an
 * `XMLHttpRequest` that is the browser's own for every other URL and answers `titan://` itself.
 * The prefix needs its `//`: `reportURL` puts the page's protocol in front of a URL without one
 * near its start. The library's costume and sound blocks load through an image or an audio
 * element, so `installTitan` also wraps those two primitives: a `titan://` URL is fetched first
 * and handed on as a blob: URL. Snap!'s own code is not changed.
 *
 * `fetchTitan({ host, port, method, path, headers, body })` makes the request on the room's
 * network, with the machine link's `http` request or Titan's `httpFetch` (packages/cabinet/src/
 * net/http.ts), and resolves to `{ status, reason, headers, body }`, the body a Uint8Array.
 */

export const PREFIX = 'titan://';

/** Where a `titan://` URL goes, or null for any other URL. @param {string} url */
export function titanTarget(url) {
	if (typeof url !== 'string' || !url.toLowerCase().startsWith(PREFIX)) return null;
	const rest = url.slice(PREFIX.length);
	const slash = rest.indexOf('/');
	const authority = slash < 0 ? rest : rest.slice(0, slash);
	const path = slash < 0 ? '/' : rest.slice(slash);
	const [host, port] = authority.split(':');
	return { host: host || 'titan', port: port ? Number(port) : 80, path };
}

/** @typedef {{ host: string, port: number, method: string, path: string, headers: Record<string, string>, body?: Uint8Array }} TitanRequest */
/** @typedef {{ status: number, reason?: string, headers?: Record<string, string>, body: Uint8Array }} TitanReply */
/** @typedef {(req: TitanRequest) => Promise<TitanReply>} FetchTitan */

const utf8 = new TextEncoder();

/** @param {unknown} body @returns {Uint8Array | undefined} */
function bytesOf(body) {
	if (body == null) return undefined;
	if (typeof body === 'string') return utf8.encode(body);
	if (body instanceof Uint8Array) return body;
	if (body instanceof ArrayBuffer) return new Uint8Array(body);
	if (ArrayBuffer.isView(body)) return new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
	return utf8.encode(String(body));
}

/** Set an own property that hides the prototype's getter. @param {object} o @param {string} k @param {unknown} v */
const own = (o, k, v) => Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: true });

/** Tell whoever is listening, both ways XHR lets them. @param {any} xhr @param {string} type */
function fire(xhr, type) {
	const handler = xhr[`on${type}`];
	const event = new Event(type);
	if (typeof handler === 'function') handler.call(xhr, event);
	if (typeof xhr.dispatchEvent === 'function') xhr.dispatchEvent(event);
}

/**
 * Make an XHR answer a `titan://` request: its state, its answer and its methods become its own
 * properties, in front of the browser's.
 * @param {any} xhr @param {string} method @param {{ host: string, port: number, path: string }} to @param {FetchTitan} fetchTitan
 */
function becomeTitan(xhr, method, to, fetchTitan) {
	/** @type {Record<string, string>} */
	const sent = {};
	/** @type {Record<string, string>} */
	let got = {};
	let aborted = false;
	own(xhr, 'responseType', xhr.responseType ?? '');
	own(xhr, 'status', 0);
	own(xhr, 'statusText', '');
	own(xhr, 'response', null);
	own(xhr, 'responseText', '');
	own(xhr, 'responseURL', `${PREFIX}${to.host}${to.port === 80 ? '' : `:${to.port}`}${to.path}`);
	own(xhr, 'readyState', 1);
	own(xhr, 'setRequestHeader', (/** @type {string} */ k, /** @type {string} */ v) => (sent[k] = String(v)));
	own(xhr, 'getResponseHeader', (/** @type {string} */ k) => got[k.toLowerCase()] ?? null);
	own(xhr, 'getAllResponseHeaders', () => Object.entries(got).map(([k, v]) => `${k}: ${v}\r\n`).join(''));
	own(xhr, 'overrideMimeType', () => {});
	own(xhr, 'abort', () => {
		aborted = true;
		own(xhr, 'readyState', 4);
		fire(xhr, 'readystatechange');
		fire(xhr, 'abort');
		fire(xhr, 'loadend');
	});
	own(xhr, 'send', (/** @type {unknown} */ body) => {
		fetchTitan({ ...to, method: String(method || 'GET').toUpperCase(), headers: sent, body: bytesOf(body) }).then(
			(reply) => {
				if (aborted) return;
				got = Object.fromEntries(Object.entries(reply.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
				const text = new TextDecoder().decode(reply.body);
				const type = xhr.responseType;
				const buffer = reply.body.buffer.slice(reply.body.byteOffset, reply.body.byteOffset + reply.body.byteLength);
				own(xhr, 'status', reply.status);
				own(xhr, 'statusText', reply.reason ?? '');
				own(xhr, 'responseText', type === '' || type === 'text' ? text : '');
				own(xhr, 'response', type === 'arraybuffer' ? buffer : type === 'blob' ? new Blob([buffer], { type: got['content-type'] ?? '' }) : type === 'json' ? safeJson(text) : text);
				own(xhr, 'readyState', 4);
				fire(xhr, 'readystatechange');
				fire(xhr, 'load');
				fire(xhr, 'loadend');
			},
			() => {
				if (aborted) return;
				own(xhr, 'readyState', 4);
				fire(xhr, 'readystatechange');
				fire(xhr, 'error');
				fire(xhr, 'loadend');
			}
		);
	});
}

/** @param {string} text */
function safeJson(text) {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/**
 * An XMLHttpRequest that is `Base` itself, unless it is opened on a `titan://` URL.
 * @param {typeof XMLHttpRequest} Base @param {FetchTitan} fetchTitan
 */
export function titanXhr(Base, fetchTitan) {
	/** @this {any} */
	function TitanXMLHttpRequest() {
		const xhr = new Base();
		const open = xhr.open;
		own(xhr, 'open', (/** @type {string} */ method, /** @type {string} */ url, /** @type {any[]} */ ...rest) => {
			const to = titanTarget(String(url));
			// In a srcdoc frame Snap!'s page is about:srcdoc, so its url block makes "example.com"
			// into about://example.com: the web it meant is https.
			if (!to) return open.call(xhr, method, String(url).replace(/^about:\/\//i, 'https://'), ...rest);
			becomeTitan(xhr, method, to, fetchTitan);
		});
		return xhr;
	}
	TitanXMLHttpRequest.prototype = Base.prototype;
	Object.assign(TitanXMLHttpRequest, { UNSENT: 0, OPENED: 1, HEADERS_RECEIVED: 2, LOADING: 3, DONE: 4 });
	return TitanXMLHttpRequest;
}

/** Snap!'s primitives that load a URL through an element, not an XHR. */
const MEDIA = ['cst_load(url)', 'snd_load(url)'];

/**
 * Point Snap!'s window at Titan: its XMLHttpRequest, and the costume and sound primitives once
 * its extensions have loaded. Returns the function that puts them back.
 * @param {any} win Snap!'s window @param {FetchTitan} fetchTitan
 */
export function installTitan(win, fetchTitan) {
	const Base = win.XMLHttpRequest;
	win.XMLHttpRequest = titanXhr(Base, fetchTitan);
	const prims = win.SnapExtensions?.primitives;
	/** @type {[string, Function][]} */
	const kept = [];
	for (const key of MEDIA) {
		const original = prims?.get(key);
		if (!original) continue;
		kept.push([key, original]);
		prims.set(key, titanMedia(win, original, fetchTitan));
	}
	return () => {
		win.XMLHttpRequest = Base;
		for (const [key, original] of kept) prims.set(key, original);
	};
}

/**
 * A primitive that loads its URL through an element, given a blob: URL for a `titan://` one.
 * Snap! calls a waiting primitive again with the same context until it answers, so the fetch
 * starts on the first call and the original runs once the bytes are in.
 * @param {any} win @param {Function} original @param {FetchTitan} fetchTitan
 */
export function titanMedia(win, original, fetchTitan) {
	/** @this {any} @param {string} url @param {any} proc */
	return function (url, proc) {
		const to = titanTarget(url);
		if (!to) return original.call(this, url, proc);
		const ctx = proc.context;
		if (ctx.titanFailed) throw new Error(`${url}: ${ctx.titanFailed}`);
		if (!ctx.titanUrl) {
			if (!ctx.titanAsked) {
				ctx.titanAsked = true;
				fetchTitan({ ...to, method: 'GET', headers: {} }).then(
					(r) => {
						if (r.status >= 400) ctx.titanFailed = `${r.status} ${r.reason ?? ''}`.trim();
						else ctx.titanUrl = win.URL.createObjectURL(new win.Blob([r.body], { type: r.headers?.['content-type'] ?? r.headers?.['Content-Type'] ?? '' }));
					},
					(/** @type {Error} */ e) => (ctx.titanFailed = e.message || 'no answer')
				);
			}
			proc.pushContext('doYield');
			proc.pushContext();
			return;
		}
		return original.call(this, ctx.titanUrl, proc);
	};
}
