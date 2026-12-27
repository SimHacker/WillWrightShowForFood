// Admins only: the invitations, and making one for an email address (its link is in the answer, once).
import { json } from '@sveltejs/kit';
import { isAdmin, validRole } from '$lib/server/auth.js';
import { createInvite, listInvites, validEmail } from '$lib/server/invites.js';

export const prerender = false;

const notAdmin = (locals) => (!locals.user ? json({ message: 'Sign in first.' }, { status: 401 }) : !isAdmin(locals.user) ? json({ message: 'Admins only.' }, { status: 403 }) : null);

export async function GET({ locals }) {
	return notAdmin(locals) ?? json({ invites: await listInvites() });
}

export async function POST({ locals, request, url }) {
	const no = notAdmin(locals);
	if (no) return no;
	const { email, roles = [], note = '' } = await request.json().catch(() => ({}));
	const address = String(email ?? '').trim();
	if (!validEmail(address)) return json({ message: 'An email address, please.' }, { status: 400 });
	if (!Array.isArray(roles) || !roles.every(validRole)) return json({ message: 'Roles are names of lower-case letters, digits and dashes.' }, { status: 400 });
	const made = await createInvite({ email: address, roles: [...new Set(roles)], note: String(note).slice(0, 500), createdBy: locals.user.id });
	return json({ ...made, link: `${url.origin}/invite/?t=${made.token}` }, { status: 201 });
}
