/**
 * After a deploy, a page loaded from the build before asks for code chunks by names that are no
 * longer there, and the import fails ("Failed to fetch dynamically imported module"). Then the
 * page reloads once, onto the new build: once a minute at most, so a chunk that is really missing
 * doesn't reload it forever.
 */
const KEY = 'reloaded-for-new-build';
const STALE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/;

/** Is this the error of a chunk a deploy removed? @param {unknown} err */
export const staleBuild = (err) => STALE.test(String(/** @type {any} */ (err)?.message ?? err));

/** Reload onto the new build, unless that was just tried. Returns whether it reloads. */
export function reloadForNewBuild() {
	if (typeof window === 'undefined') return false;
	const last = Number(sessionStorage.getItem(KEY) ?? 0);
	if (Date.now() - last < 60000) return false;
	sessionStorage.setItem(KEY, String(Date.now()));
	location.reload();
	return true;
}
