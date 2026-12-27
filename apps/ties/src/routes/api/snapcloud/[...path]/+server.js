// hyperties.org's own Snap! Cloud (lib/server/snapcloud.js): Snap!'s editor calls it as
// `/api/snapcloud/api/v1/...`, on this site, with this site's session as its login.
import { answer } from '$lib/server/snapcloud.js';
import { addressOf, slowDown, tooMany } from '$lib/server/ratelimit.js';

export const prerender = false;

/** @param {import('@sveltejs/kit').RequestEvent} event */
async function cloud({ request, params, url, locals, cookies, getClientAddress }) {
	const path = String(params.path ?? '').replace(/^api\/v1\/?/, '');
	// Snap!'s login counts with the site's own: twenty tries in ten minutes from one address.
	if (/^users\/[^/]+\/login$/.test(path) && tooMany('login', addressOf(request, getClientAddress), 20, 600)) return slowDown();
	try {
		return await answer({ method: request.method, path, url, request, user: locals.user ?? null, cookies });
	} catch (e) {
		console.error('[snapcloud]', e);
		return new Response(JSON.stringify({ errors: ['The Snap! Cloud had trouble: try again.'] }), { status: 500, headers: { 'content-type': 'application/json' } });
	}
}

export const GET = cloud;
export const POST = cloud;
export const PUT = cloud;
export const DELETE = cloud;
