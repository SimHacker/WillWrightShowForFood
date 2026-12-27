import { json } from '@sveltejs/kit';
import { dbConfigured } from '$lib/server/db.js';

export const prerender = false;

export async function GET({ locals }) {
	return json({
		user: locals.user
			? { id: locals.user.id, username: locals.user.username, displayName: locals.user.displayName, roles: locals.user.roles ?? [], email: locals.user.email ?? null }
			: null,
		authAvailable: dbConfigured()
	});
}
