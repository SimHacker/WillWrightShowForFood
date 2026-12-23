/**
 * The page's hosts on the room's network: anything running on this page can answer `titan://`
 * URLs under a name of its own (VIRTUAL-NETWORK.md, "One namespace: titan:// for every machine").
 * Micropolis answers `titan://micropolis/...` through its port; Snap!'s web blocks, the CLI and
 * the guests' own programs can then ask it as they ask Titan.
 *
 * A host's handler takes the request `{ host, port, method, path, headers, body }` and returns
 * `{ status, reason?, headers?, body }`, the body a Uint8Array or a string. A name the page does
 * not serve goes to `network`, which reaches Titan and the guests; with none, it is a 502.
 */

/** @typedef {import('./snap/titan-xhr.js').TitanRequest} TitanRequest */
/** @typedef {import('./snap/titan-xhr.js').TitanReply} TitanReply */
/** @typedef {{ status: number, reason?: string, headers?: Record<string, string>, body: Uint8Array | string }} HostReply */
/** @typedef {(req: TitanRequest) => HostReply | Promise<HostReply>} HostHandler */

/** @type {Map<string, { handler: HostHandler, about: string }>} */
const hosts = new Map();
const utf8 = new TextEncoder();

/**
 * Answer `titan://HOST/...` on this page. Returns the function that stops it.
 * @param {string} host @param {HostHandler} handler @param {string} [about] a line saying what it is
 */
export function serveTitan(host, handler, about = '') {
	const name = host.toLowerCase();
	const entry = { handler, about };
	hosts.set(name, entry);
	return () => {
		if (hosts.get(name) === entry) hosts.delete(name);
	};
}

/** The names this page answers, with what each is. */
export const titanHosts = () => [...hosts].map(([name, h]) => ({ name, about: h.about }));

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
	const h = hosts.get(req.host.toLowerCase());
	if (!h) {
		if (network) return network(req);
		return reply(502, `No machine called ${req.host} is on this page's network. These are: ${titanHosts().map((x) => x.name).join(', ') || 'none'}.\n`);
	}
	try {
		const r = await h.handler(req);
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
