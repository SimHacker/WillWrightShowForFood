// The signed-in user's own account: what they may change about themselves, their display name,
// their email and their password (the current one first). Roles and user names are the Admin page's.
import { json } from '@sveltejs/kit';
import { SESSION_COOKIE, checkEmail, checkPassword, updateUser, validPassword } from '$lib/server/auth.js';

export const prerender = false;

export async function PATCH({ locals, request, cookies }) {
	if (!locals.user) return json({ message: 'Sign in first.' }, { status: 401 });
	const { displayName, password, currentPassword, email } = await request.json().catch(() => ({}));
	const change = {};
	if (displayName !== undefined) {
		if (typeof displayName !== 'string' || !displayName.trim() || displayName.length > 80) return json({ message: 'A display name of 1 to 80 characters.' }, { status: 400 });
		change.displayName = displayName.trim();
	}
	if (email !== undefined) {
		const [value, problem] = await checkEmail(email, locals.user.id);
		if (problem) return json({ message: problem }, { status: 400 });
		change.email = value;
	}
	if (password !== undefined) {
		if (!validPassword(password)) return json({ message: 'A password of at least 8 characters.' }, { status: 400 });
		if (!(await checkPassword(locals.user.id, String(currentPassword ?? '')))) return json({ message: 'Your current password is not right.' }, { status: 403 });
		change.password = password;
	}
	await updateUser(locals.user.id, change, cookies.get(SESSION_COOKIE) ?? null);
	return json({ ok: true, displayName: change.displayName ?? locals.user.displayName, email: change.email === undefined ? locals.user.email : change.email });
}
