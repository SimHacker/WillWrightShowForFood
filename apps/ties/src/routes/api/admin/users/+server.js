// Admins only: every user, and making one.
import { json } from '@sveltejs/kit';
import { ROLES, createUser, isAdmin, listUsers, validPassword, validRole, validUsername } from '$lib/server/auth.js';

export const prerender = false;

const notAdmin = (locals) => (!locals.user ? json({ message: 'Sign in first.' }, { status: 401 }) : !isAdmin(locals.user) ? json({ message: 'Admins only.' }, { status: 403 }) : null);

export async function GET({ locals }) {
	return notAdmin(locals) ?? json({ users: await listUsers(), known: ROLES });
}

export async function POST({ locals, request }) {
	const no = notAdmin(locals);
	if (no) return no;
	const { username, displayName, password, roles = [] } = await request.json().catch(() => ({}));
	const name = String(username ?? '').trim().toLowerCase();
	if (!validUsername(name)) return json({ message: 'A user name of 2 to 32 lower-case letters, digits, dots, dashes or underscores.' }, { status: 400 });
	if (!validPassword(password)) return json({ message: 'A password of at least 8 characters.' }, { status: 400 });
	if (!Array.isArray(roles) || !roles.every(validRole)) return json({ message: 'Roles are names of lower-case letters, digits and dashes.' }, { status: 400 });
	try {
		const id = await createUser({ username: name, displayName: String(displayName ?? '').trim() || name, password, roles: [...new Set(roles)] });
		return json({ id }, { status: 201 });
	} catch (e) {
		if (/duplicate key/.test(String(e))) return json({ message: `There is already a user ${name}.` }, { status: 409 });
		throw e;
	}
}
