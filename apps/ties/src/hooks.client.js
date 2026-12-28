// A code chunk a deploy removed: reload onto the new build (lib/new-build.js).
import { reloadForNewBuild, staleBuild } from '$lib/new-build.js';

if (typeof window !== 'undefined') {
	window.addEventListener('vite:preloadError', (e) => {
		if (reloadForNewBuild()) e.preventDefault();
	});
	window.addEventListener('unhandledrejection', (e) => {
		if (staleBuild(e.reason)) reloadForNewBuild();
	});
}

/** @type {import('@sveltejs/kit').HandleClientError} */
export function handleError({ error }) {
	if (staleBuild(error)) reloadForNewBuild();
	return { message: error instanceof Error ? error.message : String(error) };
}
