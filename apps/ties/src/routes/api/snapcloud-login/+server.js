// Logs the signed-in user in to the Snap! Cloud with their saved account (lib/server/snapcloud.js,
// loginSaved), through the bridge: the cloud's session cookie comes back as the bridge keeps it,
// so Snap! on this site starts signed in.
import { json } from '@sveltejs/kit';
import { createHash } from 'node:crypto';
import { getUserMetadata } from '$lib/server/auth.js';
import { loginSaved } from '$lib/server/snapcloud.js';

export const prerender = false;

export async function POST({ locals }) {
	if (!locals.user) return json({ message: 'Sign in to hyperties.org first.' }, { status: 401 });
	const saved = (await getUserMetadata(locals.user.id)).snap;
	if (!saved?.username || !saved?.password) return json({ message: 'No Snap! Cloud account is saved: save one on the Account page.' }, { status: 404 });
	try {
		// Snap!'s client sends the SHA-512 of the password, not the password; so does this.
		const passwordSha512 = createHash('sha512').update(saved.password).digest('hex');
		const r = await loginSaved({ username: saved.username, passwordSha512, bridgePath: '/api/snapcloud' });
		const headers = new Headers({ 'cache-control': 'no-store', 'content-type': 'application/json' });
		for (const c of r.setCookies) headers.append('set-cookie', c);
		const body = r.ok ? { username: saved.username } : { message: `The Snap! Cloud said no (${r.status}): ${r.message}` };
		return new Response(JSON.stringify(body), { status: r.ok ? 200 : 502, headers });
	} catch (e) {
		return json({ message: `The Snap! Cloud did not answer: ${e instanceof Error ? e.message : e}` }, { status: 502 });
	}
}
