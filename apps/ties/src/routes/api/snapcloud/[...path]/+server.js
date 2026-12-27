// hyperties.org's own Snap! Cloud (lib/server/snapcloud.js): Snap!'s editor calls it as
// `/api/snapcloud/api/v1/...`, on this site, with this site's session as its login.
import { answer } from '$lib/server/snapcloud.js';

export const prerender = false;

/** @param {import('@sveltejs/kit').RequestEvent} event */
async function cloud({ request, params, url, locals, cookies }) {
	const path = String(params.path ?? '').replace(/^api\/v1\/?/, '');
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
