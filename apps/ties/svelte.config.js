// Adapter is chosen at build time by SVELTE_ADAPTER, default static.
//
// HyperTIES prerenders to files today: 138 articles, no process to run, nothing to fall over,
// and Caddy serves the release directory directly. The jump to a server is this one variable.
// What forces it is a same-origin proxy (gwern .md and include-ranges; CORS) and a place
// to save and share views. Mapbox tokens and sessions can ride along later. The corpus
// stays files. Framing: moollm/designs/webtop/hyperties/THE-GOOD-PARTS.md
//
// The import is conditional rather than top-level so a static build never needs adapter-node
// present, which keeps the default path working in a checkout that has not installed it.
const useNode = process.env.SVELTE_ADAPTER === 'node';

const adapter = useNode
	? (await import('@sveltejs/adapter-node')).default()
	: // strict: false lets the static build skip the server-only routes (api, proxy, view),
		// which declare prerender = false and exist only in a node build.
		(await import('@sveltejs/adapter-static')).default({ pages: 'build', assets: 'build', strict: false });

/** @type {import('@sveltejs/kit').Config} */
export default {
	kit: {
		// Every article prerenders to a real HTML file: server-rendered at build time,
		// then hydrated so the popups and target applets are live. One codebase, both modes.
		adapter,
		// Relative asset paths keep a static build servable from any root. A node build is
		// served from its own origin, where absolute paths are correct and relative ones are
		// merely harmless, so this stays on for both.
		paths: { relative: true },
		// Every few minutes the page asks whether a newer build is deployed; once there is one,
		// the next link followed loads the whole page afresh instead of asking for code chunks
		// the deploy removed.
		version: { pollInterval: 120000 },
		prerender: {
			// The packs (disks, snapshots and their pictures) are on the data disk beside the
			// releases, never in the build, so a link into them is not a broken one.
			handleHttpError: ({ path, message }) => {
				if (path.startsWith('/packs/')) return;
				throw new Error(message);
			}
		}
	}
};
