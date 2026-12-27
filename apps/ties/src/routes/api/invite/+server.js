// An invitation's link: what it is for (GET ?t=), and using it to make the account and sign in (POST).
import { json } from '@sveltejs/kit';
import { SESSION_COOKIE, createSession, newSessionToken, sessionCookieOptions, validPassword, validUsername } from '$lib/server/auth.js';
import { acceptInvite, openInvite } from '$lib/server/invites.js';
import { addressOf, slowDown, tooMany } from '$lib/server/ratelimit.js';

export const prerender = false;

export async function GET({ url, request, getClientAddress }) {
	if (tooMany('invite', addressOf(request, getClientAddress), 30, 600)) return slowDown();
	const invite = await openInvite(url.searchParams.get('t'));
	return invite ? json({ email: invite.email }) : json({ message: 'This invitation is used, has expired, or was taken back.' }, { status: 404 });
}

export async function POST({ request, cookies, getClientAddress }) {
	if (tooMany('invite', addressOf(request, getClientAddress), 30, 600)) return slowDown();
	const { token, username, displayName, password } = await request.json().catch(() => ({}));
	const name = String(username ?? '').trim().toLowerCase();
	if (!validUsername(name)) return json({ message: 'A user name of 2 to 32 lower-case letters, digits, dots, dashes or underscores.' }, { status: 400 });
	if (!validPassword(password)) return json({ message: 'A password of at least 8 characters.' }, { status: 400 });
	let id;
	try {
		id = await acceptInvite(String(token ?? ''), { username: name, displayName: String(displayName ?? '').trim() || name, password });
	} catch (e) {
		if (/duplicate key/.test(String(e))) return json({ message: `The name ${name} is taken: choose another.` }, { status: 409 });
		throw e;
	}
	if (!id) return json({ message: 'This invitation is used, has expired, or was taken back.' }, { status: 404 });
	const session = newSessionToken();
	cookies.set(SESSION_COOKIE, session, sessionCookieOptions(await createSession(id, session)));
	return json({ ok: true });
}
