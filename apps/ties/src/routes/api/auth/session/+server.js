import { json } from '@sveltejs/kit';
import { dbConfigured } from '$lib/server/db.js';
import { getUserMetadata } from '$lib/server/auth.js';

export const prerender = false;

export async function GET({ locals }) {
	const meta = locals.user ? await getUserMetadata(locals.user.id).catch(() => ({})) : {};
	return json({
		user: locals.user
			? { id: locals.user.id, username: locals.user.username, displayName: locals.user.displayName, roles: locals.user.roles ?? [], snap: meta.snap?.username ?? null }
			: null,
		authAvailable: dbConfigured()
	});
}
