/**
 * The Snap! Cloud bridge: Snap! on hyperties.org reaching snap.berkeley.edu's cloud (log in, open
 * and save your projects) while the cloud does not answer this site directly (it sends no
 * Access-Control-Allow-Origin for hyperties.org). Snap!'s own cloud client is pointed here
 * (its snap-cloud-domain setting, SnapMachine.svelte) only after the person has read what this
 * means and agreed; no hyperties.org account is needed. A signed-in person can also save a Snap!
 * account and log in with it (`loginSaved`).
 *
 * What it does, and all it does:
 * - forwards Snap!'s cloud API, `api/v1/...` and nothing else, to snap.berkeley.edu;
 * - passes Snap!'s own cookies both ways, renamed (`snapcloud.` + name) and kept to this path, so
 *   they never mix with hyperties.org's, and never sends hyperties.org's session upstream;
 * - keeps nothing: no logs of bodies, no copies of passwords or projects, no cache.
 *
 * When the cloud starts answering hyperties.org itself, the page goes to it directly (it checks
 * on each visit) and this bridge is no longer used. CARTRIDGES.md and SNAP.md say why.
 */

export const UPSTREAM = 'https://snap.berkeley.edu';
const PREFIX = 'snapcloud.';
const UA = 'HyperTIES Snap! Cloud bridge (+https://hyperties.org/machine/applications/snap-micropolis/; asked for by the person signed in)';

/** Only Snap!'s cloud API goes through. @param {string} path @returns {string | null} */
export function allowedPath(path) {
	const p = String(path || '').replace(/^\/+/, '');
	if (!/^api\/v1(\/|$)/.test(p) || p.includes('..') || p.includes('//')) return null;
	return p;
}

/**
 * The cookies to send upstream: only ours for the cloud, named back as the cloud named them.
 * @param {string | null} header the browser's Cookie header @returns {string}
 */
export function upstreamCookies(header) {
	return String(header || '')
		.split(/;\s*/)
		.filter((c) => c.startsWith(PREFIX))
		.map((c) => c.slice(PREFIX.length))
		.join('; ');
}

/**
 * A cookie the cloud set, as this site keeps it: renamed, kept to the bridge's path, no domain,
 * secure and HTTP-only, so page scripts never see it.
 * @param {string} setCookie one Set-Cookie value @param {string} path where the bridge is served
 */
export function downstreamCookie(setCookie, path) {
	const [pair, ...attrs] = setCookie.split(/;\s*/);
	const kept = attrs.filter((a) => /^(expires|max-age)=/i.test(a));
	return [`${PREFIX}${pair}`, ...kept, `Path=${path}`, 'Secure', 'HttpOnly', 'SameSite=Lax'].join('; ');
}

/**
 * Forward one request to the cloud.
 * @param {{ method: string, path: string, search: string, cookie: string | null, contentType: string | null, body: ArrayBuffer | null, bridgePath: string }} req
 * @returns {Promise<Response>}
 */
export async function forward(req) {
	const path = allowedPath(req.path);
	if (!path) return new Response('Only the Snap! Cloud API goes through this bridge.\n', { status: 404 });
	const headers = new Headers({ 'user-agent': UA, accept: 'application/json, text/plain, */*' });
	const cookies = upstreamCookies(req.cookie);
	if (cookies) headers.set('cookie', cookies);
	if (req.contentType) headers.set('content-type', req.contentType);
	const res = await fetch(`${UPSTREAM}/${path}${req.search}`, {
		method: req.method,
		headers,
		body: req.method === 'GET' || req.method === 'HEAD' ? undefined : req.body,
		redirect: 'manual'
	});
	const out = new Headers({ 'cache-control': 'no-store' });
	const type = res.headers.get('content-type');
	if (type) out.set('content-type', type);
	for (const c of res.headers.getSetCookie?.() ?? []) out.append('set-cookie', downstreamCookie(c, req.bridgePath));
	return new Response(res.status === 204 ? null : await res.arrayBuffer(), { status: res.status, headers: out });
}

/**
 * Logs in to the cloud with a saved account, as Snap!'s own client does (`/api/v1/init` for a
 * session, then `/users/NAME/login` with the password's SHA-512 as the body, persisting), and
 * returns the cloud's cookies as this site keeps them, for the browser to set.
 * @param {{ username: string, passwordSha512: string, bridgePath: string }} a
 * @returns {Promise<{ ok: boolean, status: number, message: string, setCookies: string[] }>}
 */
export async function loginSaved({ username, passwordSha512, bridgePath }) {
	const base = { 'user-agent': UA, accept: 'application/json, text/plain, */*' };
	const jar = new Map();
	const take = (res) => {
		for (const c of res.headers.getSetCookie?.() ?? []) {
			const pair = c.split(';')[0] ?? '';
			const at = pair.indexOf('=');
			if (at > 0) jar.set(pair.slice(0, at), { pair, raw: c });
		}
	};
	const cookieHeader = () => [...jar.values()].map((c) => c.pair).join('; ');
	const init = await fetch(`${UPSTREAM}/api/v1/init`, { method: 'POST', headers: base, redirect: 'manual' });
	take(init);
	const res = await fetch(`${UPSTREAM}/api/v1/users/${encodeURIComponent(username)}/login?persist=true`, {
		method: 'POST',
		headers: { ...base, cookie: cookieHeader(), 'content-type': 'text/plain' },
		body: passwordSha512,
		redirect: 'manual'
	});
	take(res);
	const text = await res.text();
	let message = text;
	try {
		const j = JSON.parse(text);
		message = j.message ?? j.errors?.[0] ?? text;
	} catch {
		/* plain text */
	}
	return { ok: res.ok, status: res.status, message: String(message).slice(0, 300), setCookies: [...jar.values()].map((c) => downstreamCookie(c.raw, bridgePath)) };
}
