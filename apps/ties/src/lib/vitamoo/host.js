/**
 * VitaMoo on a Machine Room page: the Sims' characters dancing in production numbers, from
 * micropolisweb.com/vitamoo/, framed and reached through its port (MicropolisCore
 * apps/vitamoospace/src/lib/vitamoo-port.ts), as the Micropolis cabinet reaches Micropolis.
 *
 * - `VITAMOO_SITE`: where it comes from, or `?vitamoo=URL` (a local build) for testing.
 * - `serveVitamoo(call)`: `titan://vitamoo/` on this page (titan-hosts.js), answered through `call`,
 *   so a script can read the show and run its commands.
 */
import { reply, serveTitan } from '$lib/titan-hosts.js';

export const VITAMOO_SITE = (() => {
	if (typeof location === 'undefined') return 'https://micropolisweb.com/vitamoo/';
	const asked = new URLSearchParams(location.search).get('vitamoo');
	try {
		const u = new URL(asked ?? '');
		if (u.protocol === 'https:' || u.hostname === 'localhost' || u.hostname === '127.0.0.1') return u.href;
	} catch {}
	return 'https://micropolisweb.com/vitamoo/';
})();

/** The stage view of the same show, for a window of its own on another screen. */
export function stageViewUrl() {
	const u = new URL(VITAMOO_SITE);
	u.searchParams.set('view', 'stage');
	return u.href;
}

export const ROUTES = [
	'VitaMoo, on this page (titan://vitamoo/):',
	'  GET  /state         the production now, as JSON: people, formation and its parameters, choreography, trails',
	'  GET  /commands      every command, as JSON: id, label, group',
	'  GET  /values        every value by its path (formation.spacing, show.speed, camera.rotY, music.energy, …) with its range',
	'  GET  /value/PATH    one value, as text; set one with /do/vitamoo.setValue?path=formation.spacing&v=1.2',
	'  GET  /show.json     a snapshot of the whole show',
	'  POST /command/ID    run a command (JSON body: its context, such as {"args":{"a":[40]}})',
	'  GET  /do/ID?x=1&y=2 run a command from a plain url block: the query values, in order, are its arguments',
	'                      (titan://vitamoo/do/vitamoo.setCrowdSize?n=40, titan://vitamoo/do/vitamoo.setFormation?id=rings)',
	''
].join('\n');

/**
 * Answer `titan://vitamoo/` on this page through `call`. Returns the function that stops it.
 * @param {(method: string, ...args: unknown[]) => Promise<any>} call
 */
export function serveVitamoo(call) {
	return serveTitan(
		'vitamoo',
		async (req) => {
			const path = req.path.split('?')[0];
			if (req.method === 'POST' && path.startsWith('/command/')) {
				const id = decodeURIComponent(path.slice('/command/'.length));
				const context = req.body?.length ? JSON.parse(new TextDecoder().decode(req.body)) : {};
				return reply(200, JSON.stringify(await call('dispatch', id, context)), 'application/json');
			}
			if (req.method === 'GET' && path.startsWith('/do/')) {
				const id = decodeURIComponent(path.slice('/do/'.length));
				/** @type {unknown[]} */
				const a = [];
				for (const [, v] of new URLSearchParams(req.path.split('?')[1] ?? '')) a.push(v !== '' && !Number.isNaN(Number(v)) ? Number(v) : v === 'true' ? true : v === 'false' ? false : v);
				const out = await call('dispatch', id, { args: { a } });
				return reply(out?.handled === false ? 400 : 200, `${out?.message ?? (out?.handled === false ? 'not done' : 'done')}\n`);
			}
			if (req.method !== 'GET') return reply(405, 'GET, or POST to /command/ID\n');
			if (path === '/') return reply(200, ROUTES);
			if (path === '/state') return reply(200, JSON.stringify(await call('state')), 'application/json');
			if (path === '/commands') return reply(200, JSON.stringify(await call('commands')), 'application/json');
			if (path === '/values') return reply(200, JSON.stringify(await call('values')), 'application/json');
			if (path.startsWith('/value/')) return reply(200, `${await call('get', decodeURIComponent(path.slice('/value/'.length)))}\n`);
			if (path === '/show.json') {
				const { files } = await call('take');
				return reply(200, files[0][1], 'application/json');
			}
			return reply(404, `No ${path} here.\n${ROUTES}`);
		},
		'VitaMoo, the dancing Sims on this page'
	);
}
