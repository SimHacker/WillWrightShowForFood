/**
 * Personal marks on things: read, to read, and a rating from one to five. They're yours, kept in
 * this browser, one set per space, and shown on the things as color: a blue frame for to read, the
 * picture dimmed with a green corner for read, and gold pips along the top for the rating. Other
 * people's marks, gathered, come later, from the CraftSpace database (server/CRAFTSPACES.md), as
 * the same records.
 *
 * Hidden is a mark too: a thing you're not interested in leaves the space, and comes back, faint,
 * when you ask to see the hidden ones.
 *
 * A mark: { state?: 'read' | 'toread', rating?: 1..5, hidden?: true, at: ISO time }.
 */

/** @typedef {{ state?: 'read' | 'toread', rating?: number, hidden?: boolean, at: string }} Mark */

const KEY = (/** @type {string} */ space) => `craftspace:${space}:marks`;

/** The marks kept for a space, by thing id. @param {string} space @returns {Record<string, Mark>} */
export function loadMarks(space) {
	try {
		const v = JSON.parse(globalThis.localStorage?.getItem(KEY(space)) ?? '{}');
		return v && typeof v === 'object' ? v : {};
	} catch {
		return {};
	}
}

/**
 * Change a thing's mark and keep them all: `state` to set or clear (null), `rating` 1 to 5 or 0 to
 * clear, or 'clear' for both. Returns the marks as they are now.
 * @param {string} space @param {Record<string, Mark>} marks @param {string} id @param {{ state?: 'read' | 'toread' | null, rating?: number, hidden?: boolean } | 'clear'} change
 */
export function setMark(space, marks, id, change) {
	const next = { ...marks };
	if (change === 'clear') delete next[id];
	else {
		const m = { ...(next[id] ?? {}), at: new Date().toISOString() };
		if ('state' in change) {
			if (change.state) m.state = change.state;
			else delete m.state;
		}
		if ('rating' in change) {
			if (change.rating) m.rating = Math.max(1, Math.min(5, Math.round(change.rating)));
			else delete m.rating;
		}
		if ('hidden' in change) {
			if (change.hidden) m.hidden = true;
			else delete m.hidden;
		}
		if (m.state || m.rating || m.hidden) next[id] = m;
		else delete next[id];
	}
	try {
		globalThis.localStorage?.setItem(KEY(space), JSON.stringify(next));
	} catch {}
	return next;
}

/** The colors the marks are drawn in. */
export const MARK_COLORS = { toread: '#4da3ff', read: '#58c770', rating: '#ffd60a' };

/**
 * Clear one kind of mark from every thing: 'hidden' unhides all, 'rating' clears every rating,
 * 'read' and 'toread' clear those, 'all' forgets every mark. Returns the marks as they are now.
 * @param {string} space @param {Record<string, Mark>} marks @param {'hidden' | 'rating' | 'read' | 'toread' | 'all'} what
 */
export function clearMarks(space, marks, what) {
	/** @type {Record<string, Mark>} */
	const next = {};
	if (what !== 'all')
		for (const [id, m0] of Object.entries(marks)) {
			const m = { ...m0 };
			if (what === 'hidden') delete m.hidden;
			if (what === 'rating') delete m.rating;
			if ((what === 'read' || what === 'toread') && m.state === what) delete m.state;
			if (m.state || m.rating || m.hidden) next[id] = m;
		}
	try {
		globalThis.localStorage?.setItem(KEY(space), JSON.stringify(next));
	} catch {}
	return next;
}

/** How many things have each kind of mark. @param {Record<string, Mark>} marks */
export function markCounts(marks) {
	const c = { hidden: 0, rating: 0, read: 0, toread: 0, all: 0 };
	for (const m of Object.values(marks)) {
		c.all++;
		if (m.hidden) c.hidden++;
		if (m.rating) c.rating++;
		if (m.state === 'read') c.read++;
		if (m.state === 'toread') c.toread++;
	}
	return c;
}
