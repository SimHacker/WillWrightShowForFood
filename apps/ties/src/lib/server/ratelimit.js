// Attempts per address, so a password or an invitation can't be guessed by trying many: each kind
// of attempt has its own window and count. The address is the last X-Forwarded-For entry, the one
// Caddy adds and a client can't forge, else the socket's.

/** @type {Map<string, number[]>} */
const seen = new Map();

/** The person's address. @param {Request} request @param {() => string} getClientAddress */
export function addressOf(request, getClientAddress) {
	const last = request.headers.get('x-forwarded-for')?.split(',').pop()?.trim();
	return last || getClientAddress();
}

/**
 * True when this address has made `max` attempts of `kind` within the last `seconds`; counts this one.
 * @param {string} kind @param {string} address @param {number} max @param {number} seconds
 */
export function tooMany(kind, address, max, seconds) {
	const now = Date.now();
	const key = `${kind}|${address}`;
	const times = (seen.get(key) ?? []).filter((t) => now - t < seconds * 1000);
	times.push(now);
	seen.set(key, times);
	if (seen.size > 20_000) for (const [k, v] of seen) if (!v.length || now - v[v.length - 1] > 3_600_000) seen.delete(k);
	return times.length > max;
}

/** The answer to an address that has tried too often. */
export const slowDown = () =>
	new Response(JSON.stringify({ message: 'Too many tries from here: wait a few minutes.', errors: ['Too many tries from here: wait a few minutes.'] }), {
		status: 429,
		headers: { 'content-type': 'application/json', 'retry-after': '300' }
	});
