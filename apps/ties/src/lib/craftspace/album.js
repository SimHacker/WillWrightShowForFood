/**
 * A space's family album (packages/craftspace/BLENDING.md, "The family album"): pages you take
 * while you browse, each a picture of the screen, a caption you write, and the whole setup of the
 * space at that moment, so clicking a page goes back into it. Kept in this browser, one album per
 * space, and written out or read in as a file, so albums can be shared and read by another
 * person's CraftSpace. What a page holds that this code doesn't know, it keeps.
 *
 * A page: { id, at (ISO time), caption, picture (a small JPEG data URL), setup: { arrangement,
 * camera: { x, y, scale }, facet, show } }. An album file: { album: 1, space, pages }.
 */

/** @typedef {{ arrangement: any, camera: { x: number, y: number, scale: number }, facet: string, show: string, [k: string]: any }} Setup */
/** @typedef {{ id: string, at: string, caption: string, picture: string, setup: Setup, [k: string]: any }} Page */

const KEY = (/** @type {string} */ space) => `craftspace:${space}:album`;

/** The album kept for a space. @param {string} space @returns {Page[]} */
export function loadAlbum(space) {
	try {
		const v = JSON.parse(globalThis.localStorage?.getItem(KEY(space)) ?? '[]');
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}

/** Keep a space's album. False if the browser had no room. @param {string} space @param {Page[]} pages */
export function saveAlbum(space, pages) {
	try {
		globalThis.localStorage?.setItem(KEY(space), JSON.stringify(pages));
		return true;
	} catch {
		return false;
	}
}

/** A picture of a canvas, small, as a JPEG data URL. @param {HTMLCanvasElement} canvas @param {number} [width] */
export function snapPicture(canvas, width = 320) {
	const w = Math.min(width, canvas.width);
	const h = Math.round((canvas.height * w) / Math.max(1, canvas.width));
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d');
	if (!g) return '';
	g.fillStyle = '#111318';
	g.fillRect(0, 0, w, h);
	g.drawImage(canvas, 0, 0, w, h);
	try {
		return c.toDataURL('image/jpeg', 0.72);
	} catch {
		// A picture drawn from another site taints the canvas; the page keeps its setup without one.
		return '';
	}
}

/** A new page. @param {string} caption @param {string} picture @param {Setup} setup @returns {Page} */
export function newPage(caption, picture, setup) {
	const at = new Date().toISOString();
	return { id: `p-${at.replace(/[^0-9]/g, '').slice(0, 14)}-${Math.random().toString(36).slice(2, 6)}`, at, caption, picture, setup };
}

/** An album as a file to save. @param {string} space @param {Page[]} pages */
export function albumFile(space, pages) {
	return JSON.stringify({ album: 1, space, pages }, null, 1);
}

/**
 * The pages in an album file, for adding to this space's album: those of another space are taken
 * too, since a setup only moves the things it names. Pages already here (by id) are left out.
 * @param {string} text @param {Page[]} have @returns {Page[]}
 */
export function readAlbumFile(text, have) {
	const v = JSON.parse(text);
	const pages = Array.isArray(v) ? v : v?.pages;
	if (!Array.isArray(pages)) throw new Error('not an album: no pages');
	const ids = new Set(have.map((p) => p.id));
	return pages.filter((p) => p && typeof p === 'object' && p.setup && !ids.has(p.id));
}
