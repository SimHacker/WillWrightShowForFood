import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from './db.js';

export const SESSION_COOKIE = 'hyperties_session';
const SESSION_DAYS = 30;

function hashToken(token) {
	return createHash('sha256').update(token).digest('hex');
}

export function newSessionToken() {
	return randomBytes(32).toString('hex');
}

export async function verifyLogin(username, password) {
	const sql = getDb();
	if (!sql) return null;

	const rows = await sql`
		SELECT id, username, display_name, roles, password_hash, metadata
		FROM users
		WHERE username = ${username.trim().toLowerCase()}
		LIMIT 1
	`;

	const row = rows[0];
	if (!row || !(await bcrypt.compare(password, row.password_hash))) {
		return null;
	}
	// Snap!'s login dialog sends the SHA-512 of the password: keep a bcrypt of that, the first time.
	if (!row.metadata?.snap?.loginHash) await setSnapLoginHash(row.id, password).catch(() => {});

	return {
		id: row.id,
		username: row.username,
		displayName: row.display_name,
		roles: row.roles ?? []
	};
}

export async function createSession(userId, token) {
	const sql = getDb();
	if (!sql) throw new Error('Database not configured');

	const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

	await sql`
		INSERT INTO sessions (user_id, token_hash, expires_at)
		VALUES (${userId}, ${hashToken(token)}, ${expiresAt})
	`;

	return expiresAt;
}

export async function deleteSession(token) {
	if (!token) return;
	const sql = getDb();
	if (!sql) return;

	await sql`
		DELETE FROM sessions
		WHERE token_hash = ${hashToken(token)}
	`;
}

export async function getSessionUser(token) {
	if (!token) return null;
	const sql = getDb();
	if (!sql) return null;

	const rows = await sql`
		SELECT u.id, u.username, u.display_name, u.roles, u.email, s.expires_at
		FROM sessions s
		JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = ${hashToken(token)}
		LIMIT 1
	`;

	const row = rows[0];
	if (!row) return null;

	if (new Date(row.expires_at).getTime() <= Date.now()) {
		await deleteSession(token);
		return null;
	}

	return {
		id: row.id,
		username: row.username,
		displayName: row.display_name,
		roles: row.roles ?? [],
		email: row.email ?? null
	};
}

export function sessionCookieOptions(expiresAt) {
	const secure = process.env.NODE_ENV === 'production';
	return {
		path: '/',
		httpOnly: true,
		secure,
		sameSite: 'lax',
		expires: expiresAt
	};
}

export function clearSessionCookieOptions() {
	const secure = process.env.NODE_ENV === 'production';
	return {
		path: '/',
		httpOnly: true,
		secure,
		sameSite: 'lax',
		maxAge: 0
	};
}

/** The signed-in user's metadata (users.metadata), {} when there is none. */
export async function getUserMetadata(userId) {
	const sql = getDb();
	if (!sql) return {};
	const rows = await sql`SELECT metadata FROM users WHERE id = ${userId} LIMIT 1`;
	return rows[0]?.metadata ?? {};
}

/** Sets one key of the user's metadata, or removes it with null. */
export async function setUserMetadataKey(userId, key, value) {
	const sql = getDb();
	if (!sql) return;
	if (value === null) await sql`UPDATE users SET metadata = metadata - ${key} WHERE id = ${userId}`;
	else await sql`UPDATE users SET metadata = jsonb_set(metadata, ${[key]}, ${sql.json(value)}, true) WHERE id = ${userId}`;
}

/** The roles the code acts on, with what each allows, for the Admin page to offer. Any other name is kept and shown, and does nothing until code reads it. */
export const ROLES = { admin: 'Lists, makes, changes and deletes accounts (the Admin page)' };
/** A role name: lower case, digits and dashes, starting with a letter, up to 32. */
export const validRole = (r) => typeof r === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(r);
export const isAdmin = (user) => !!user?.roles?.includes('admin');
const BCRYPT_ROUNDS = 12;
export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);

/** A user name: lower case letters, digits, dot, dash and underscore, 2 to 32 of them. */
export const validUsername = (u) => typeof u === 'string' && /^[a-z0-9._-]{2,32}$/.test(u);
/** A password long enough to mean something. */
export const validPassword = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 200;

/** Every user, for the Admin page: never their hashes or saved secrets, only which accounts are saved. */
export async function listUsers() {
	const sql = getDb();
	if (!sql) return [];
	const rows = await sql`
		SELECT u.id, u.username, u.display_name, u.roles, u.email, u.created_at,
		       (SELECT count(*) FROM snap_projects p WHERE p.user_id = u.id AND p.deleted IS NULL)::int AS snap_projects
		FROM users u ORDER BY u.username`;
	return rows.map((r) => ({ id: r.id, username: r.username, displayName: r.display_name, roles: r.roles ?? [], email: r.email, createdAt: r.created_at, snapProjects: r.snap_projects }));
}

/** Makes an account; `tx`, inside a transaction (an invite being used). */
export async function createUser({ username, displayName, password, roles = [], email = null }, tx = null) {
	const sql = tx ?? getDb();
	const hash = await hashPassword(password);
	const metadata = { snap: { loginHash: await snapHash(password) } };
	const rows = await sql`
		INSERT INTO users (username, display_name, password_hash, roles, email, metadata)
		VALUES (${username}, ${displayName}, ${hash}, ${roles}, ${email}, ${sql.json(metadata)})
		RETURNING id`;
	return rows[0].id;
}

/** The SHA-512 Snap!'s client sends for a password, as lower-case hex. */
export const snapSha512 = (password) => createHash('sha512').update(password).digest('hex');
/** What is kept to check a Snap! login: a bcrypt of that SHA-512. */
const snapHash = (password) => bcrypt.hash(snapSha512(password), BCRYPT_ROUNDS);

/** Keeps the Snap! login hash for a password just checked or set (users.metadata.snap.loginHash). */
export async function setSnapLoginHash(id, password) {
	const sql = getDb();
	await sql`UPDATE users SET metadata = jsonb_set(jsonb_set(metadata, '{snap}', COALESCE(metadata -> 'snap', '{}'::jsonb), true), '{snap,loginHash}', ${sql.json(await snapHash(password))}, true) WHERE id = ${id}`;
}

/** A Snap! login: the user, if `sha512` is the SHA-512 of their password. */
export async function verifySnapLogin(username, sha512) {
	const sql = getDb();
	if (!sql || typeof sha512 !== 'string' || !/^[0-9a-f]{128}$/i.test(sha512)) return null;
	const rows = await sql`SELECT id, username, display_name, roles, metadata FROM users WHERE username = ${String(username).trim().toLowerCase()} LIMIT 1`;
	const row = rows[0];
	const kept = row?.metadata?.snap?.loginHash;
	if (!row || !kept || !(await bcrypt.compare(sha512.toLowerCase(), kept))) return null;
	return { id: row.id, username: row.username, displayName: row.display_name, roles: row.roles ?? [] };
}

/** Changes a user's display name, roles or password; each only when given. `keepToken`: the session making the change, which a new password leaves signed in. */
export async function updateUser(id, { displayName, roles, password, email }, keepToken = null) {
	const sql = getDb();
	if (displayName !== undefined) await sql`UPDATE users SET display_name = ${displayName} WHERE id = ${id}`;
	if (roles !== undefined) await sql`UPDATE users SET roles = ${roles} WHERE id = ${id}`;
	if (email !== undefined) await sql`UPDATE users SET email = ${email} WHERE id = ${id}`;
	if (password !== undefined) {
		await sql`UPDATE users SET password_hash = ${await hashPassword(password)} WHERE id = ${id}`;
		await setSnapLoginHash(id, password);
		// A new password ends that user's other sessions.
		const keep = keepToken ? hashToken(keepToken) : '';
		await sql`DELETE FROM sessions WHERE user_id = ${id} AND token_hash <> ${keep}`;
	}
}

export async function deleteUser(id) {
	const sql = getDb();
	await sql`DELETE FROM users WHERE id = ${id}`;
}

/** Whether `password` is this user's password now. */
export async function checkPassword(id, password) {
	const sql = getDb();
	const rows = await sql`SELECT password_hash FROM users WHERE id = ${id} LIMIT 1`;
	return !!rows[0] && (await bcrypt.compare(password, rows[0].password_hash));
}

/** An email address, or null to clear it: lower-cased, checked, and not another account's. Returns [value, problem]. */
export async function checkEmail(raw, ownId) {
	if (raw === null || raw === '') return [null, ''];
	const email = String(raw).trim().toLowerCase();
	if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return [null, 'That does not look like an email address.'];
	const rows = await getDb()`SELECT id FROM users WHERE lower(email) = ${email} AND id <> ${ownId ?? '00000000-0000-0000-0000-000000000000'} LIMIT 1`;
	return rows.length ? [null, 'Another account has that email address.'] : [email, ''];
}
