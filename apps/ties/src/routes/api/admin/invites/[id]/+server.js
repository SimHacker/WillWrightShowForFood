// Admins only: take back an invitation.
import { json } from '@sveltejs/kit';
import { isAdmin } from '$lib/server/auth.js';
import { deleteInvite } from '$lib/server/invites.js';

export const prerender = false;

export async function DELETE({ locals, params }) {
	if (!locals.user) return json({ message: 'Sign in first.' }, { status: 401 });
	if (!isAdmin(locals.user)) return json({ message: 'Admins only.' }, { status: 403 });
	await deleteInvite(params.id);
	return json({ ok: true });
}
