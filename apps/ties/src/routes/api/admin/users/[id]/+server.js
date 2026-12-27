// Admins only: change one user (display name, roles, a new password) or delete them. An admin can't
// delete themselves or take away their own admin role, so the site always keeps one.
import { json } from '@sveltejs/kit';
import { checkEmail, deleteUser, isAdmin, updateUser, validPassword, validRole } from '$lib/server/auth.js';

export const prerender = false;

const notAdmin = (locals) => (!locals.user ? json({ message: 'Sign in first.' }, { status: 401 }) : !isAdmin(locals.user) ? json({ message: 'Admins only.' }, { status: 403 }) : null);

export async function PATCH({ locals, params, request }) {
	const no = notAdmin(locals);
	if (no) return no;
	const { displayName, roles, password, email } = await request.json().catch(() => ({}));
	const change = {};
	if (displayName !== undefined) {
		if (typeof displayName !== 'string' || !displayName.trim()) return json({ message: 'A display name, please.' }, { status: 400 });
		change.displayName = displayName.trim();
	}
	if (roles !== undefined) {
		if (!Array.isArray(roles) || !roles.every(validRole)) return json({ message: 'Roles are names of lower-case letters, digits and dashes.' }, { status: 400 });
		if (params.id === locals.user.id && !roles.includes('admin')) return json({ message: 'You can\'t take away your own admin role.' }, { status: 400 });
		change.roles = [...new Set(roles)];
	}
	if (email !== undefined) {
		const [value, problem] = await checkEmail(email, params.id);
		if (problem) return json({ message: problem }, { status: 400 });
		change.email = value;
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
