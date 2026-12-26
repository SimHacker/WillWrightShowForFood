/** The signed-in user, from /api/auth/session: { user, authAvailable }. */
export async function session() {
	const r = await fetch('/api/auth/session').catch(() => null);
	return r?.ok ? r.json() : { user: null, authAvailable: false };
}

/** A JSON request; resolves to [ok, body], with body.message on trouble. */
export async function send(method, url, body) {
	const r = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }).catch((e) => ({ ok: false, json: async () => ({ message: e.message }) }));
	const data = await r.json().catch(() => ({}));
	return [r.ok, data];
}
