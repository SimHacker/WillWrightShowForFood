/**
 * hyperties.org's own Snap! Cloud: the API Snap!'s editor calls (its cloud.js), answered from this
 * site's Postgres, so Snap! here logs in with a hyperties.org account and saves its projects here.
 * Snap!'s `snap-cloud-domain` setting (SnapMachine.svelte) points it at `/api/snapcloud`, and it
 * calls `/api/snapcloud/api/v1/...`: same origin, so the site's own session cookie is the login.
 *
 * Its answers follow Berkeley's server, snapCloud (github.com/snap-cloud/snapCloud: api.lua and
 * controllers/project.lua, user.lua), field for field: `{ message }` for success, `{ errors: [m] }`
 * with a status for failure, a project as `<snapdata remixID="id"><project/><media/></snapdata>`,
 * lists as `{ projects: [...] }` with snapCloud's column names. What only a community site does
 * (sign-up, password resets, collections, flags, followers) answers that it isn't here.
 *
 * Accounts are this site's (users): a Snap! login checks the SHA-512 Snap! sends against
 * users.metadata.snap.loginHash (auth.js), and logging out of Snap! signs out of the site.
 */
import { createSession, deleteSession, newSessionToken, sessionCookieOptions, SESSION_COOKIE, verifySnapLogin, isAdmin } from './auth.js';
import { getDb } from './db.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const ok = (message) => json(message === undefined ? {} : { message });
const fail = (message, status = 400) => json({ errors: [message] }, status);
const xml = (text) =>
	new Response(text, {
		headers: { 'content-type': 'application/xml; charset=utf-8', 'content-disposition': 'attachment; filename="project.xml"', 'content-security-policy': "default-src 'none'; sandbox", 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' }
	});
const NOT_HERE = "That isn't on hyperties.org's Snap! Cloud. Accounts are made on hyperties.org, by invitation; projects are saved here.";
const NO_PROJECT = 'That project does not exist.';

/** The columns of a project the editor lists, with snapCloud's names. */
const LISTED = ['id', 'projectname', 'notes', 'ispublic', 'ispublished', 'created', 'lastupdated', 'lastshared', 'firstpublished'];
function listed(row, username, withThumbnail) {
	const out = Object.fromEntries(LISTED.map((k) => [k, row[k]]));
	out.username = username;
	if (withThumbnail) out.thumbnail = row.thumbnail;
	return out;
}

/** The account a Snap! path names, by user name. */
async function userNamed(sql, name) {
	const rows = await sql`SELECT id, username FROM users WHERE username = ${String(name).toLowerCase()} LIMIT 1`;
	return rows[0] ?? null;
}
async function projectOf(sql, userId, name) {
	const rows = await sql`SELECT * FROM snap_projects WHERE user_id = ${userId} AND projectname = ${name} AND deleted IS NULL LIMIT 1`;
	return rows[0] ?? null;
}
const mine = (user, owner) => !!user && !!owner && user.id === owner.id;
const flag = (v) => (v === 'true' ? true : v === 'false' ? false : undefined);

/**
 * Answers one cloud request. `path` is after `/api/snapcloud/api/v1/`; `user` the signed-in
 * hyperties.org user or null; `cookies` SvelteKit's, for signing in and out.
 * @param {{ method: string, path: string, url: URL, request: Request, user: any, cookies: import('@sveltejs/kit').Cookies }} r
 */
export async function answer({ method, path, url, request, user, cookies }) {
	const sql = getDb();
	if (!sql) return fail('The Snap! Cloud is not available here.', 503);
	const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
	const q = url.searchParams;
	const [a, b, c, d] = parts;

	// The session.
	if (a === 'init' || a === 'version' || a === 'health_check' || a === 'set_locale') return a === 'version' ? json({ name: 'hyperties.org Snap! Cloud', version: '1' }) : ok();
	if ((a === 'users' && b === 'c' && !c) || a === 'my_user') {
		if (method === 'DELETE') return fail(NOT_HERE, 403);
		return json(user ? { username: user.username, role: isAdmin(user) ? 'admin' : 'standard', verified: true, id: user.id } : { username: '', verified: false });
	}
	if (a === 'logout') {
		const token = cookies.get(SESSION_COOKIE);
		if (token) await deleteSession(token);
		cookies.delete(SESSION_COOKIE, { path: '/' });
		return ok();
	}
	if (a === 'users' && b && c === 'login' && method === 'POST') {
		// The SHA-512 as Snap!'s client sends it, raw; quoted, as other clients may.
		const sha512 = (await request.text()).trim().replace(/^"(.*)"$/, '$1');
		const found = await verifySnapLogin(b, sha512);
		if (!found) return fail('Wrong user name or password.', 401);
		const token = newSessionToken();
		cookies.set(SESSION_COOKIE, token, sessionCookieOptions(await createSession(found.id, token)));
		return ok(`User ${found.username} logged in`);
	}
	if (a === 'users' && b && c === 'newpassword') return fail('Change your password on your hyperties.org account page.', 400);
	if (a === 'signup' || (a === 'users' && b && !c && method === 'POST')) return fail('Accounts are made on hyperties.org, by invitation.', 403);
	if (a === 'users' || a === 'collections' || a === 'collection' || a === 'zombies' || a === 'emails' || a === 'set_totm' || a === 'feature_carousel' || a === 'banned_ip' || a === 'unbecome' || a === 'change_my_email' || a === 'change_my_password') return fail(NOT_HERE, 404);

	// Projects by id: share, publish, open, delete.
	if (a === 'project' && b) {
		const rows = await sql`SELECT p.*, u.username FROM snap_projects p JOIN users u ON u.id = p.user_id WHERE p.id = ${Number(b) || 0} AND p.deleted IS NULL LIMIT 1`;
		const p = rows[0];
		if (!p) return fail(NO_PROJECT, 404);
		const owner = { id: p.user_id };
		if (!c) {
			if (method === 'GET') return p.ispublic || mine(user, owner) || isAdmin(user) ? xml(snapdata(p)) : fail(NO_PROJECT, 404);
			if (method === 'DELETE') return removeProject(sql, p, user, owner);
		}
		if (!mine(user, owner) && !isAdmin(user)) return fail('You can only change your own projects.', 403);
		if (c === 'share') await sql`UPDATE snap_projects SET ispublic = ${method !== 'DELETE'}, ispublished = false, lastupdated = now(), lastshared = CASE WHEN ${method !== 'DELETE'} THEN now() ELSE lastshared END WHERE id = ${p.id}`;
		else if (c === 'publish') await sql`UPDATE snap_projects SET ispublished = ${method !== 'DELETE'}, ispublic = ispublic OR ${method !== 'DELETE'}, lastupdated = now(), firstpublished = COALESCE(firstpublished, CASE WHEN ${method !== 'DELETE'} THEN now() END) WHERE id = ${p.id}`;
		else return fail(NOT_HERE, 404);
		return ok();
	}

	// Your projects, and someone's published ones.
	if (a === 'projects' && !b) {
		if (!user) return fail('You are not logged in', 401);
		const rows = await sql`SELECT * FROM snap_projects WHERE user_id = ${user.id} AND deleted IS NULL ORDER BY lastupdated DESC`;
		return json({ projects: rows.map((r) => listed(r, user.username, q.get('withthumbnail') === 'true')) });
	}
	if (a !== 'projects') return fail(NOT_HERE, 404);
	const owner = await userNamed(sql, b);
	if (!owner) return c ? fail(NO_PROJECT, 404) : json({ projects: [] });
	if (!c) {
		const all = mine(user, owner) && q.get('show_public') !== 'true';
		const rows = all
			? await sql`SELECT * FROM snap_projects WHERE user_id = ${owner.id} AND deleted IS NULL ORDER BY lastupdated DESC`
			: await sql`SELECT * FROM snap_projects WHERE user_id = ${owner.id} AND ispublished AND deleted IS NULL ORDER BY lastupdated DESC`;
		return json({ projects: rows.map((r) => listed(r, owner.username, q.get('withthumbnail') === 'true')) });
	}

	// One project, by its owner's name and its own.
	const name = c;
	const p = await projectOf(sql, owner.id, name);
	const canSee = !!p && (p.ispublic || mine(user, owner) || isAdmin(user));
	if (!d) {
		if (method === 'GET') return canSee ? xml(snapdata(p)) : fail(NO_PROJECT, 404);
		if (method === 'POST') return saveProject(sql, request, q, user, owner, name, p);
		if (method === 'DELETE') return p ? removeProject(sql, p, user, owner) : fail(NO_PROJECT, 404);
	}
	if (d === 'thumbnail') return canSee ? new Response(p.thumbnail || '', { headers: { 'content-type': 'text/plain' } }) : fail(NO_PROJECT, 404);
	if (d === 'versions') return canSee ? json([{ lastupdated: Math.round((Date.now() - new Date(p.lastupdated).getTime()) / 1000), thumbnail: p.thumbnail, notes: p.notes, delta: 0 }]) : fail(NO_PROJECT, 404);
	if (d === 'metadata') {
		if (method === 'GET') return canSee ? json(listed(p, owner.username, true)) : fail(NO_PROJECT, 404);
		if (!mine(user, owner)) return fail('You can only change your own projects.', 403);
		if (!p) return fail(NO_PROJECT, 404);
		const pub = flag(q.get('ispublic'));
		const published = flag(q.get('ispublished'));
		const ispublic = published === true ? true : pub ?? p.ispublic;
		const ispublished = pub === false ? false : published ?? p.ispublished;
		if (q.has('notes')) await sql`UPDATE snap_projects SET notes = ${q.get('notes')} WHERE id = ${p.id}`;
		if (q.has('projectname')) {
			const to = q.get('projectname').trim();
			if (!to) return fail('A project needs a name.');
			if (await projectOf(sql, owner.id, to)) return fail(`You already have a project called ${to}.`, 409);
			await sql`UPDATE snap_projects SET projectname = ${to} WHERE id = ${p.id}`;
		}
		await sql`
			UPDATE snap_projects SET ispublic = ${ispublic}, ispublished = ${ispublished}, lastupdated = now(),
				lastshared = CASE WHEN ${ispublic} AND NOT ispublic THEN now() ELSE lastshared END,
				firstpublished = COALESCE(firstpublished, CASE WHEN ${ispublished} THEN now() END)
			WHERE id = ${p.id}`;
		return ok(`project ${name} updated`);
	}
	return fail(NOT_HERE, 404);
}

/** A project as Snap! opens it: its XML and its media, with its id to remix from. */
const snapdata = (p) => `<snapdata remixID="${p.id}">${p.xml || '<project></project>'}${p.media || '<media></media>'}</snapdata>`;

async function saveProject(sql, request, q, user, owner, name, existing) {
	if (!mine(user, owner)) return fail('You are not logged in', 401);
	let body;
	try {
		body = JSON.parse(await request.text());
	} catch {
		return fail('The project data could not be read.');
	}
	if (!body || typeof body.xml !== 'string') return fail('The project data could not be read.');
	const notes = typeof body.notes === 'string' ? body.notes : '';
	const media = typeof body.media === 'string' ? body.media : '';
	const thumbnail = typeof body.thumbnail === 'string' ? body.thumbnail : '';
	const ispublic = flag(q.get('ispublic'));
	const ispublished = flag(q.get('ispublished'));
	if (existing) {
		await sql`
			UPDATE snap_projects SET xml = ${body.xml}, media = ${media}, thumbnail = ${thumbnail}, notes = ${notes}, lastupdated = now(),
				ispublic = ispublic OR ${ispublic === true}, ispublished = ispublished OR ${ispublished === true},
				firstpublished = COALESCE(firstpublished, CASE WHEN ${ispublished === true} THEN now() END)
			WHERE id = ${existing.id}`;
	} else {
		const from = Number(body.remixID) || null;
		const remixed = from ? (await sql`SELECT id FROM snap_projects WHERE id = ${from} LIMIT 1`)[0]?.id ?? null : null;
		await sql`
			INSERT INTO snap_projects (user_id, projectname, xml, media, thumbnail, notes, ispublic, ispublished, remixed_from, firstpublished, lastshared)
			VALUES (${owner.id}, ${name}, ${body.xml}, ${media}, ${thumbnail}, ${notes}, ${ispublic === true || ispublished === true}, ${ispublished === true}, ${remixed},
				${ispublished === true ? new Date() : null}, ${ispublic === true ? new Date() : null})`;
	}
	return ok(`Project ${name} saved.`);
}

async function removeProject(sql, p, user, owner) {
	if (!mine(user, owner) && !isAdmin(user)) return fail('You can only delete your own projects.', 403);
	await sql`UPDATE snap_projects SET deleted = now() WHERE id = ${p.id}`;
	return json({ title: 'Project deleted', message: `Project ${p.projectname} has been deleted.`, redirect: '/account/' });
}
