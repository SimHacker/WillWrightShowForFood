/**
 * The page's hosts on the room's network: anything running on this page can answer `titan://`
 * URLs under a name of its own (VIRTUAL-NETWORK.md, "One namespace: titan:// for every machine").
 * Micropolis answers `titan://micropolis/...` through its port; Snap!'s web blocks, the CLI and
 * the guests' own programs can then ask it as they ask Titan.
 *
 * Many of one kind can run at once: each registers under the next free number, from 0, and is
 * `titan://NAME/N/...`; `titan://NAME/...` with no number is the lowest-numbered one, and
 * `titan://NAME/` lists them all when there is more than one.
 *
 * A host's handler takes the request `{ host, port, method, path, headers, body }` and returns
 * `{ status, reason?, headers?, body }`, the body a Uint8Array or a string. A name the page does
 * not serve goes to `network`, which reaches Titan and the guests; with none, it is a 502.
 */

/** @typedef {import('./snap/titan-xhr.js').TitanRequest} TitanRequest */
/** @typedef {import('./snap/titan-xhr.js').TitanReply} TitanReply */
/** @typedef {{ status: number, reason?: string, headers?: Record<string, string>, body: Uint8Array | string }} HostReply */
/** @typedef {(req: TitanRequest) => HostReply | Promise<HostReply>} HostHandler */

/** By name, then by number. @type {Map<string, Map<number, { handler: HostHandler, about: string }>>} */
const hosts = new Map();
const utf8 = new TextEncoder();

/**
 * Answer `titan://HOST/N/...` on this page, under the next free number N from 0. Returns the
 * function that stops it, with the number it got as `instance`.
 * @param {string} host @param {HostHandler} handler @param {string} [about] a line saying what it is
 * @returns {(() => void) & { instance: number }}
 */
export function serveTitan(host, handler, about = '') {
	const name = host.toLowerCase();
	const all = hosts.get(name) ?? new Map();
	hosts.set(name, all);
	let instance = 0;
	while (all.has(instance)) instance += 1;
	const entry = { handler, about };
	all.set(instance, entry);
	const stop = () => {
		if (all.get(instance) !== entry) return;
		all.delete(instance);
		if (!all.size) hosts.delete(name);
	};
	return Object.assign(stop, { instance });
}

/** The hosts this page answers, each name and number, with what each is. */
export const titanHosts = () => [...hosts].flatMap(([name, all]) => [...all].map(([instance, h]) => ({ name, instance, about: h.about })));

/** A reply, its body as bytes. @param {number} status @param {Uint8Array | string} body @param {string} [type] @returns {TitanReply} */
export function reply(status, body, type = 'text/plain; charset=utf-8') {
	return { status, reason: REASONS[status] ?? '', headers: { 'Content-Type': type }, body: typeof body === 'string' ? utf8.encode(body) : body };
}
const REASONS = /** @type {Record<number, string>} */ ({ 200: 'OK', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error', 502: 'Bad Gateway' });

/**
 * Make a `titan://` request: a host on this page answers it, else `network` does.
 * @param {TitanRequest} req @param {(req: TitanRequest) => Promise<TitanReply>} [network]
 * @returns {Promise<TitanReply>}
 */
export async function fetchTitan(req, network) {
	const all = hosts.get(req.host.toLowerCase());
	if (!all) {
		if (network) return network(req);
		const here = titanHosts().map((x) => `${x.name}/${x.instance}`);
		return reply(502, `No machine called ${req.host} is on this page's network. These are: ${here.join(', ') || 'none'}.\n`);
	}
	// titan://NAME/N/... is instance N; with no number, the lowest-numbered one.
	const numbered = /^\/(\d+)(\/.*)?$/.exec(req.path);
	const numbers = [...all.keys()].sort((a, b) => a - b);
	if (!numbered && req.path === '/' && numbers.length > 1) {
		return reply(200, `${req.host}, ${numbers.length} of them:\n${numbers.map((n) => `  titan://${req.host}/${n}/  ${all.get(n)?.about ?? ''}`).join('\n')}\n`);
	}
	const instance = numbered ? Number(numbered[1]) : numbers[0];
	const h = all.get(/** @type {number} */ (instance));
	if (!h) return reply(404, `No ${req.host}/${instance} here: there are ${numbers.map((n) => `${req.host}/${n}`).join(', ')}.\n`);
	const path = numbered ? numbered[2] || '/' : req.path;
	try {
		const r = await h.handler({ ...req, path, instance });
		return { status: r.status, reason: r.reason ?? REASONS[r.status] ?? '', headers: r.headers ?? {}, body: typeof r.body === 'string' ? utf8.encode(r.body) : r.body };
	} catch (e) {
		return reply(500, `${req.host}: ${e instanceof Error ? e.message : String(e)}\n`);
	}
}

/**
 * The page's handle on it, for the console, the CLI's `tab:` link and agents: `titan.fetch(req)`
 * and `titan.hosts()`, and `titan.get('titan://micropolis/ticks')` for text.
 */
if (typeof window !== 'undefined') {
	/** @type {any} */ (window).titan = {
		fetch: fetchTitan,
		hosts: titanHosts,
		/** @param {string} url */
		async get(url) {
			const m = /^titan:\/\/([^/:]*)(?::(\d+))?(\/.*)?$/i.exec(url);
			if (!m) throw new Error(`not a titan:// URL: ${url}`);
			const r = await fetchTitan({ host: m[1] || 'titan', port: Number(m[2] ?? 80), method: 'GET', path: m[3] ?? '/', headers: {} });
			return new TextDecoder().decode(r.body);
		}
	};
}
