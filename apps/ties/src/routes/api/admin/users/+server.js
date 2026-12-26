// Admins only: every user, and making one.
import { json } from '@sveltejs/kit';
import { ROLES, createUser, listUsers, validPassword, validUsername } from '$lib/server/auth.js';

export const prerender = false;

const notAdmin = (locals) => (!locals.user ? json({ message: 'Sign in first.' }, { status: 401 }) : locals.user.role !== 'admin' ? json({ message: 'Admins only.' }, { status: 403 }) : null);

export async function GET({ locals }) {
	return notAdmin(locals) ?? json({ users: await listUsers() });
}

export async function POST({ locals, request }) {
	const no = notAdmin(locals);
	if (no) return no;
	const { username, displayName, password, role = 'user' } = await request.json().catch(() => ({}));
	const name = String(username ?? '').trim().toLowerCase();
	if (!validUsername(name)) return json({ message: 'A user name of 2 to 32 lower-case letters, digits, dots, dashes or underscores.' }, { status: 400 });
	if (!validPassword(password)) return json({ message: 'A password of at least 8 characters.' }, { status: 400 });
	if (!ROLES.includes(role)) return json({ message: `A role: ${ROLES.join(' or ')}.` }, { status: 400 });
	try {
		const id = await createUser({ username: name, displayName: String(displayName ?? '').trim() || name, password, role });
		return json({ id }, { status: 201 });
	} catch (e) {
		if (/duplicate key/.test(String(e))) return json({ message: `There is already a user ${name}.` }, { status: 409 });
		throw e;
	}
}
