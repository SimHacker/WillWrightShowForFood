/**
 * Micropolis on a Machine Room page, for every page that has it: the Micropolis cabinet (framed
 * or mounted) and the workbenches that put it beside Snap! and the other machines.
 *
 * - `MICROPOLIS_SITE`: where the game comes from, micropolisweb.com, or `?micropolis=URL` (a
 *   local build) for testing.
 * - `mountMicropolis(box)`: the site's /embed/micropolis.js loaded into this page and mounted in
 *   `box` (MicropolisCore src/embed.ts); resolves with its port and a way to take it out.
 * - `portCall(port)`: the port as one `call(method, ...args)`, the same shape as the framed
 *   cabinet's message bridge, so either can serve the same routes.
 * - `serveMicropolis(call)`: `titan://micropolis/` on this page (titan-hosts.js), answered
 *   through `call`.
 */
import { reply, serveTitan } from '$lib/titan-hosts.js';

export const MICROPOLIS_SITE = (() => {
	if (typeof location === 'undefined') return 'https://micropolisweb.com/';
	const asked = new URLSearchParams(location.search).get('micropolis');
	try {
		const u = new URL(asked ?? '');
		if (u.protocol === 'https:' || u.hostname === 'localhost' || u.hostname === '127.0.0.1') return u.href;
	} catch {}
	return 'https://micropolisweb.com/';
})();

/**
 * Mount the game from its site in `box`, which needs a size of its own.
 * @param {HTMLElement} box @returns {Promise<{ port: any, unmount(): void }>}
 */
export async function mountMicropolis(box) {
	const m = await import(/* @vite-ignore */ new URL('embed/micropolis.js', MICROPOLIS_SITE).href);
	return m.mount(box);
}

/**
 * The port as one call, as the framed bridge has it.
 * @param {any} port @returns {(method: string, ...args: unknown[]) => Promise<any>}
 */
export function portCall(port) {
	return async (method, ...args) => {
		if (method === 'dispatch') return port.commands.dispatch(String(args[0]), { source: 'panel', .../** @type {object} */ (args[1] ?? {}) });
		// Every command, as JSON can carry it: id, label, group, description and its arguments.
		if (method === 'commandList')
			return port.commands.list().map((/** @type {any} */ c) => ({ id: c.id, label: c.label, group: c.group, description: c.description, args: c.args }));
		if (typeof port[method] !== 'function') throw new Error(`no such call: ${method}`);
		return port[method](...args);
	};
}

/** SimCity's own city file is the first part of the engine's save. */
const CTY_BYTES = 27120;

export const ROUTES = [
	'Micropolis, on this page (titan://micropolis/N/... for the Nth of several, from 0):',
	'  GET  /commands      every command, as JSON: id, label, group, description, arguments',
	'  GET  /ticks         the simulator clock',
	'  GET  /stats         the city now, as JSON: name, date, funds, population, score, tax',
	'  GET  /population, /funds, /score, /year, /month, /name, /tax   each one alone, as text',
	"  GET  /city.cty      the city, as SimCity's own file",
	'  GET  /city.mop      the city with each tile’s tile set',
	'  GET  /city.yml      the screen, the view and the recent messages',
	'  POST /command/ID    run a command (JSON body: its context, such as {"args":{}})',
	'  GET  /do/ID?a=1&b=x run a command from a plain url block: its args from the query',
	''
].join('\n');

const ONE = new Set(['population', 'funds', 'score', 'year', 'month', 'name', 'tax']);

/**
 * Answer `titan://micropolis/` on this page through `call`. Returns the function that stops it.
 * @param {(method: string, ...args: unknown[]) => Promise<any>} call
 */
export function serveMicropolis(call) {
	return serveTitan(
		'micropolis',
		async (req) => {
			const path = req.path.split('?')[0];
			if (req.method === 'POST' && path.startsWith('/command/')) {
				const id = decodeURIComponent(path.slice('/command/'.length));
				const context = req.body?.length ? JSON.parse(new TextDecoder().decode(req.body)) : {};
				return reply(200, JSON.stringify(await call('dispatch', id, context)), 'application/json');
			}
			// The url block can only GET: /do/ID runs a command with its args from the query, numbers
			// as numbers. Only this page reaches titan://, so a GET that acts harms no one.
			if (req.method === 'GET' && path.startsWith('/do/')) {
				const id = decodeURIComponent(path.slice('/do/'.length));
				/** @type {Record<string, unknown>} */
				const args = {};
				for (const [k, v] of new URLSearchParams(req.path.split('?')[1] ?? '')) args[k] = v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v === 'true' ? true : v === 'false' ? false : v;
				const out = await call('dispatch', id, { args });
				return reply(out?.handled === false ? 400 : 200, `${out?.message ?? (out?.handled === false ? 'not done' : 'done')}\n`);
			}
			if (req.method !== 'GET') return reply(405, 'GET, or POST to /command/ID\n');
			if (path === '/') return reply(200, ROUTES);
			if (path === '/commands') return reply(200, JSON.stringify(await call('commandList')), 'application/json');
			if (path === '/ticks') return reply(200, `${await call('ticks')}\n`);
			if (path === '/stats') return reply(200, JSON.stringify(await call('stats')), 'application/json');
			const name = path.slice(1);
			if (ONE.has(name)) return reply(200, `${(await call('stats'))[name]}\n`);
			const { files } = await call('take');
			const file = (/** @type {string} */ end) => files.find((/** @type {[string, Uint8Array]} */ [n]) => n.endsWith(end))?.[1];
			if (path === '/city.cty') return reply(200, /** @type {Uint8Array} */ (file('city.mop')).slice(0, CTY_BYTES), 'application/octet-stream');
			if (path === '/city.mop') return reply(200, /** @type {Uint8Array} */ (file('city.mop')), 'application/octet-stream');
			if (path === '/city.yml') return reply(200, /** @type {Uint8Array} */ (file('city.yml')), 'text/yaml; charset=utf-8');
			return reply(404, `No ${path} here.\n${ROUTES}`);
		},
		"SimCity's simulator, the city on this page"
	);
}
