// The Snap! Cloud bridge (lib/server/snapcloud.js): signed-in hyperties.org users only, Snap!'s cloud
// API only. Snap!'s own cloud client calls it as `/api/snapcloud/api/v1/...`.
import { forward } from '$lib/server/snapcloud.js';

export const prerender = false;

const BRIDGE = '/api/snapcloud';

/** @param {import('@sveltejs/kit').RequestEvent} event */
async function bridge({ request, params, url, locals }) {
	if (!locals.user) {
		return new Response('Sign in to hyperties.org first: the Snap! Cloud bridge is only for people who have chosen to use it.\n', { status: 401 });
	}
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
