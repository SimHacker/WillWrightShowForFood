// The Snap! Cloud bridge (lib/server/snapcloud.js): Snap!'s cloud API only, for anyone who has
// chosen it on the Snap! page, with no hyperties.org account needed; a few requests a second from
// one address at most, so it carries people's Snap! sessions and nothing in bulk. Snap!'s own cloud
// client calls it as `/api/snapcloud/api/v1/...`.
import { forward } from '$lib/server/snapcloud.js';

export const prerender = false;

const BRIDGE = '/api/snapcloud';

/** @param {import('@sveltejs/kit').RequestEvent} event */
/** Requests per address in the last minute. */
const recent = new Map();
const PER_MINUTE = 240;
function tooMany(address) {
	const now = Date.now();
	const times = (recent.get(address) ?? []).filter((t) => now - t < 60_000);
	times.push(now);
	recent.set(address, times);
	if (recent.size > 10_000) for (const [k, v] of recent) if (!v.length || now - v[v.length - 1] > 60_000) recent.delete(k);
	return times.length > PER_MINUTE;
}

/** The person's address: the last X-Forwarded-For entry, the one Caddy adds and a client can't forge. */
function addressOf(request, getClientAddress) {
	const xff = request.headers.get('x-forwarded-for');
	const last = xff?.split(',').pop()?.trim();
	return last || getClientAddress();
}

async function bridge({ request, params, url, getClientAddress }) {
	if (tooMany(addressOf(request, getClientAddress))) return new Response('Too many Snap! Cloud requests from here: wait a minute.\n', { status: 429 });
	try {
		return await forward({
			method: request.method,
			path: params.path,
			search: url.search,
			cookie: request.headers.get('cookie'),
			contentType: request.headers.get('content-type'),
			body: request.method === 'GET' || request.method === 'HEAD' ? null : await request.arrayBuffer(),
			bridgePath: BRIDGE
		});
	} catch (e) {
		return new Response(`The Snap! Cloud did not answer: ${e instanceof Error ? e.message : e}\n`, { status: 502 });
	}
}

export const GET = bridge;
export const POST = bridge;
export const PUT = bridge;
export const DELETE = bridge;
