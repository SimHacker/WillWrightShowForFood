/**
 * The Snap! Cloud bridge: Snap! on hyperties.org reaching snap.berkeley.edu's cloud (log in, open
 * and save your projects) while the cloud does not answer this site directly (it sends no
 * Access-Control-Allow-Origin for hyperties.org). Snap!'s own cloud client is pointed here
 * (its snap-cloud-domain setting, SnapMachine.svelte) only after the person has read what this
 * means and agreed, and only while they are signed in to hyperties.org.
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
const UA = 'HyperTIES Snap! Cloud bridge (+https://hyperties.org/machine/applications/snap/; asked for by the person signed in)';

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
