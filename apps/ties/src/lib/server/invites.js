// Invitations to make an account (db/init/004_invites.sql): an admin makes one for an email
// address, with the roles the account will have; the link's token is shown once and only its
// SHA-256 kept; the invitee uses it once, before it expires, to choose a name and a password.
import { createHash, randomBytes } from 'node:crypto';
import { getDb } from './db.js';
import { createUser } from './auth.js';

const DAYS = 14;
const hash = (token) => createHash('sha256').update(token).digest('hex');
export const validEmail = (e) => typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

/** A new invite; returns its token, which is not kept. */
export async function createInvite({ email, roles = [], note = '', createdBy }) {
	const sql = getDb();
	const token = randomBytes(24).toString('base64url');
	const expires = new Date(Date.now() + DAYS * 86_400_000);
	const rows = await sql`
		INSERT INTO invites (email, token_hash, roles, note, created_by, expires_at)
		VALUES (${email}, ${hash(token)}, ${roles}, ${note}, ${createdBy}, ${expires})
		RETURNING id, expires_at`;
	return { id: rows[0].id, token, expiresAt: rows[0].expires_at };
}

/** Every invite, newest first, for the Admin page. */
export async function listInvites() {
	const sql = getDb();
	const rows = await sql`
		SELECT i.id, i.email, i.roles, i.note, i.created_at, i.expires_at, i.used_at, u.username AS used_as, c.username AS made_by
		FROM invites i LEFT JOIN users u ON u.id = i.used_by LEFT JOIN users c ON c.id = i.created_by
		ORDER BY i.created_at DESC`;
	return rows.map((r) => ({ id: r.id, email: r.email, roles: r.roles, note: r.note, createdAt: r.created_at, expiresAt: r.expires_at, usedAt: r.used_at, usedAs: r.used_as, madeBy: r.made_by }));
}

export async function deleteInvite(id) {
	await getDb()`DELETE FROM invites WHERE id = ${id}`;
}

/** The invite a token opens, if it can still be used. */
export async function openInvite(token) {
	if (typeof token !== 'string' || token.length < 16) return null;
	const rows = await getDb()`SELECT id, email, roles FROM invites WHERE token_hash = ${hash(token)} AND used_at IS NULL AND expires_at > now() LIMIT 1`;
	return rows[0] ?? null;
}

/** Uses an invite: makes the account with its roles and marks it used, together. Returns the new user's id. */
export async function acceptInvite(token, { username, displayName, password }) {
	const sql = getDb();
	return sql.begin(async (tx) => {
		const rows = await tx`SELECT id, roles, email FROM invites WHERE token_hash = ${hash(token)} AND used_at IS NULL AND expires_at > now() LIMIT 1 FOR UPDATE`;
		const invite = rows[0];
		if (!invite) return null;
		const taken = await tx`SELECT 1 FROM users WHERE lower(email) = lower(${invite.email}) LIMIT 1`;
		const id = await createUser({ username, displayName, password, roles: invite.roles, email: taken.length ? null : invite.email }, tx);
		await tx`UPDATE invites SET used_at = now(), used_by = ${id} WHERE id = ${invite.id}`;
		return id;
	});
}
