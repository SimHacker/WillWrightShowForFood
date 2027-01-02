import { createReadStream, existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import itsPackList from '../../packages/cabinet/its/packs.json' with { type: 'json' };

/**
 * In dev, the PDP-10's disk packs, with Range requests: ITS's at packs.json's base from ITS_PACKS, and
 * TOPS-10's at /packs/tops10/ from TOPS10_PACKS; ITS's snapshots sit beside its packs under snaps/.
 * The live site serves them from the data disk
 * (packages/cabinet/its/README.md, packages/cabinet/tops10/README.md); they are never built in.
 * The SPARCstation's disks, PROMs, NVRAM, snapshots and their pictures at /packs/sparc/ from SPARC_WORK, by
 * the paths they have there (packages/cabinet/SPARCSTATION.md). The live site serves the same
 * paths from the data disk.
 * CraftSpace's collections at /packs/craftspace/ from CRAFTSPACE_WORK.
 * Shared snapshots at /packs/shared/, by sha1, from SHARED_SNAPS (packages/cabinet/scripts/snapshot-share.mjs).
 * @returns {import('vite').Plugin}
 */
function itsPacks() {
	const sets = [
		{ at: '/packs/shared/', dir: process.env.SHARED_SNAPS ?? fileURLToPath(new URL('./.shared-snaps', import.meta.url)), names: /^[0-9a-f]{40}\.zip$/ },
		{ at: itsPackList.base, dir: process.env.ITS_PACKS ?? join(homedir(), 'GroundUp/git/its/dl/pdp10-ka'), names: /^(rp03\.[0-7]|snaps\/[a-z0-9-]+\.zip)$/ },
		{ at: '/packs/tops10/', dir: process.env.TOPS10_PACKS ?? join(homedir(), 'GroundUp/git/tops10/out'), names: /^ka_dskb[0-3]\.rp3$/ },
		// The IBM PC's disks for PCjs (packages/cabinet/scripts/pc-disks.sh builds them; pc-packs-upload.sh sends them).
		// The Commodore 64's disks for vc64web (packages/cabinet/scripts/c64-disks.sh fetches them; c64-packs-upload.sh sends them).
		// The NES's cartridges for the Korz NES (packages/cabinet/scripts/nes-carts.sh fetches them; nes-packs-upload.sh sends them).
		{ at: '/packs/nes/', dir: process.env.NES_WORK ?? join(homedir(), 'GroundUp/git/nes-packs'), names: /^carts\/[a-z0-9-]+\.nes$/ },
		// The HyperCard players the Machine Room wraps (packages/cabinet/scripts/hypercard-packs.sh builds them), and their stacks.
		{ at: '/packs/hypercard/', dir: process.env.HYPERCARD_WORK ?? join(homedir(), 'GroundUp/git/hypercard-packs'), names: /^hc-web\/([\w.-]+\.(html|js|wasm|stack|png|txt|xml|wav|aiff?|mp3)|VERSION|LICENSE\.txt|sounds\/[\w.-]+|partage\/[\w.\/-]+)$/ },
		{ at: '/packs/c64/', dir: process.env.C64_WORK ?? join(homedir(), 'GroundUp/git/c64-packs'), names: /^disks\/[a-z0-9-]+\.d64$/ },
		{ at: '/packs/pc/', dir: process.env.PC_WORK ?? join(homedir(), 'GroundUp/git/pc-packs'), names: /^((disks|floppies)\/[a-z0-9-]+|private\/[a-z0-9]{16,64}\/disk)\.json$/ },
		// CraftSpace's collections (packages/craftspace/scripts/craftspace-packs-upload.sh sends the same directory).
		{ at: '/packs/craftspace/', dir: process.env.CRAFTSPACE_WORK ?? join(homedir(), 'GroundUp/git/craftspace-packs'), names: /^[a-z0-9-]+\/([a-z0-9-]+\.json|(media|full|pages|atlas)\/[\w.-]+\.(svg|png|jpe?g|webp|html|m4a|mp3|ogg|wav|mp4|webm))$/ },
		{
			at: '/packs/sparc/',
			dir: process.env.SPARC_WORK ?? join(homedir(), 'GroundUp/git/sparcstation'),
			names: /^(disks\/(sunos413|news-workstation|news-workstation-src)\.hd|solaris21\/disks\/solaris21\.hd|roms\/sun4_300\/(ss1v29|ss2-29)\.rom|nvram\/sun4_75\/timekpr|roms\/sbus\/(bw2_525-1081-01|sunw,501-1415)\.bin|nvram\/sun4_60\/timekpr|solaris21\/nvram\/sun4_60\/timekpr|snaps\/([a-z0-9-]+\/)?[a-z0-9-]+\.(zip|png))(\.sha1)?$/
		}
	];
	return {
		name: 'its-packs',
		configureServer(server) {
			for (const { at, dir, names } of sets) {
				server.middlewares.use(at, (req, res, next) => {
					const name = (req.url ?? '').split('?')[0].replace(/^\//, '');
					const file = join(dir, name);
					if (!names.test(name) || !existsSync(file)) return next();
					const size = statSync(file).size;
					const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
					res.setHeader('Accept-Ranges', 'bytes');
					const types = { png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', json: 'application/json', html: 'text/html; charset=utf-8', js: 'text/javascript', wasm: 'application/wasm', wav: 'audio/wav', txt: 'text/plain; charset=utf-8' };
					res.setHeader('Content-Type', types[/** @type {keyof typeof types} */ (name.split('.').pop())] ?? 'application/octet-stream');
					if (!m) {
						res.setHeader('Content-Length', size);
						return createReadStream(file).pipe(res);
					}
					const start = Number(m[1]);
					const end = Math.min(size - 1, m[2] ? Number(m[2]) : size - 1);
					res.statusCode = 206;
					res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
					res.setHeader('Content-Length', end - start + 1);
					createReadStream(file, { start, end }).pipe(res);
				});
			}
		}
	};
}

/**
 * In dev, the room server (apps/rooms) on the dev server's own port, at /rooms/ws, so WebRTC
 * between browsers needs nothing else started. The live site runs it in its own container.
 * @returns {import('vite').Plugin}
 */
function rooms() {
	return {
		name: 'rooms',
		async configureServer(server) {
			if (!server.httpServer) return;
			const { attachRooms } = await import('../rooms/attach.mjs');
			const { createRooms } = await import('../rooms/rooms.mjs');
			attachRooms(/** @type {import('node:http').Server} */ (server.httpServer), { rooms: createRooms({ log: (line) => console.log(line) }) });
		}
	};
}

// The live site and the prerendered site. The offline single file is a separate
// entry point: see vite.bundle.config.js.
export default {
	plugins: [sveltekit(), itsPacks(), rooms()],
	// The PDP-10's worker imports the KA10, so it is a module.
	worker: { format: 'es' },
	// The server build (adapter-node) carries the workspace and MicropolisCore packages inside
	// it, so its image installs only packages from npm (deploy/Dockerfile).
	ssr: { noExternal: [/^@wwsff\//, /^@hyperties\//, /^@micropolis\//] },
	server: {
		// The corpus lives beside the app rather than in static/, so that the same files
		// are imported by the build and inlined into the offline bundle. Dev has to be
		// told they are servable.
		fs: {
			allow: [
				fileURLToPath(new URL('./examples', import.meta.url)),
				fileURLToPath(new URL('../../characters', import.meta.url)),
				fileURLToPath(new URL('../../packages/cabinet', import.meta.url)),
				fileURLToPath(new URL('../../packages/pixie', import.meta.url)),
				fileURLToPath(new URL('../../packages/simcitynet', import.meta.url)),
				// @micropolis/* (city, pie, stream, commands), linked from MicropolisCore beside this repository
				fileURLToPath(new URL('../../../MicropolisCore/packages', import.meta.url)),
				fileURLToPath(new URL('../../repo-shows', import.meta.url))
			]
		},

		// Build output is inside the project, so without this a production build makes the
		// running dev server reload all 138 prerendered pages and report each one.
		watch: { ignored: ['**/build/**', '**/dist-bundle/**'] }
	}
};
