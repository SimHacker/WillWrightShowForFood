// The signed-in user's saved Snap! Cloud account (users.metadata.snap): which name is saved, save
// one, or remove it.
import { json } from '@sveltejs/kit';
import { getUserMetadata, setUserMetadataKey } from '$lib/server/auth.js';

export const prerender = false;

const unsigned = () => json({ message: 'Sign in to hyperties.org first.' }, { status: 401 });

export async function GET({ locals }) {
	if (!locals.user) return unsigned();
	const saved = (await getUserMetadata(locals.user.id)).snap;
	return json({ username: saved?.username ?? null });
}

export async function PUT({ locals, request }) {
	if (!locals.user) return unsigned();
	const { username, password } = await request.json().catch(() => ({}));
	if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
		return json({ message: 'A Snap! user name and password, please.' }, { status: 400 });
	}
	await setUserMetadataKey(locals.user.id, 'snap', { username: username.trim(), password });
	return json({ username: username.trim() });
}

export async function DELETE({ locals }) {
	if (!locals.user) return unsigned();
	await setUserMetadataKey(locals.user.id, 'snap', null);
	return json({ username: null });
}
