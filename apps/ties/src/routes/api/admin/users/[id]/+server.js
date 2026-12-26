// Admins only: change one user (display name, role, a new password) or delete them. An admin can't
// delete themselves or take away their own admin role, so the site always keeps one.
import { json } from '@sveltejs/kit';
import { ROLES, deleteUser, updateUser, validPassword } from '$lib/server/auth.js';

export const prerender = false;

const notAdmin = (locals) => (!locals.user ? json({ message: 'Sign in first.' }, { status: 401 }) : locals.user.role !== 'admin' ? json({ message: 'Admins only.' }, { status: 403 }) : null);

export async function PATCH({ locals, params, request }) {
	const no = notAdmin(locals);
	if (no) return no;
	const { displayName, role, password } = await request.json().catch(() => ({}));
	const change = {};
	if (displayName !== undefined) {
		if (typeof displayName !== 'string' || !displayName.trim()) return json({ message: 'A display name, please.' }, { status: 400 });
		change.displayName = displayName.trim();
	}
	if (role !== undefined) {
		if (!ROLES.includes(role)) return json({ message: `A role: ${ROLES.join(' or ')}.` }, { status: 400 });
		if (params.id === locals.user.id && role !== 'admin') return json({ message: 'You can\'t take away your own admin role.' }, { status: 400 });
		change.role = role;
	}
	if (password !== undefined) {
		if (!validPassword(password)) return json({ message: 'A password of at least 8 characters.' }, { status: 400 });
		change.password = password;
	}
	await updateUser(params.id, change);
	return json({ ok: true });
}

export async function DELETE({ locals, params }) {
	const no = notAdmin(locals);
	if (no) return no;
	if (params.id === locals.user.id) return json({ message: 'You can\'t delete yourself.' }, { status: 400 });
	await deleteUser(params.id);
	return json({ ok: true });
}
