// The snapshot library the machine pages share: the origin private file system, or local
// storage where there is none, which holds only small snapshots. Each machine lists its own by
// cartridge.
import { ByteShelf, MemoryShelf, SnapshotLibrary, openOpfsShelf } from '@wwsff/cabinet';
import { asParent, continueFrom } from './snapshot-parent.js';

/** @type {Promise<{ lib: SnapshotLibrary, where: string }> | null} */
let opened = null;

export function snapshotShelf() {
	opened ??= (async () => {
		try {
			return { lib: new SnapshotLibrary(await openOpfsShelf()), where: 'Kept in this browser.' };
		} catch {
			return { lib: new SnapshotLibrary(new ByteShelf(localStorage)), where: 'Kept in this browser, in local storage, which holds only small snapshots.' };
		}
	})();
	return opened;
}

/** Fired on the window when a snapshot is saved, renamed, replaced, deleted or uploaded. */
export const SHELF_CHANGED = 'snapshot-shelf-changed';

/**
 * The cartridge an entry's snapshots are kept under, which any entry with the same one can load:
 * the SPARCstation's system, the KA10's system or the bare machine, the Apple ][+, the PDP-7's program.
 * @param {import('@wwsff/catalog').Entry | undefined} entry
 */
export function cartridgeOf(entry) {
	const runs = entry?.runs ?? {};
	if (runs.machine === 'sparc') return `sparc-${String(runs.system ?? 'sunos413')}`;
	if (runs.machine === 'pdp10') return `pdp10-${runs.boot === 'tape' ? 'tape' : runs.boot === 'tops10' ? 'tops10' : 'its'}`;
	if (runs.machine === 'apple2') return 'apple2plus';
	if (runs.machine === 'pdp7') return String(runs.program ?? '');
	return '';
}

/**
 * The address's ?snapshot=, loaded once the machine runs: the slug of a snapshot on the shelf, or
 * `sha1:` and the hash of a shared one, which any browser can open.
 */
export const snapshotAsked = () => (typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('snapshot') ?? ''));

/** Where shared snapshots are served, each named by its sha1 (packages/cabinet/scripts/snapshot-share.mjs). */
const SHARED = '/packs/shared/';

/** @param {string} asked @returns {string} the hash of a shared snapshot, or '' for one on the shelf */
export const sharedHash = (asked) => /^sha1:([0-9a-f]{40})$/.exec(asked)?.[1] ?? '';

/**
 * A shared snapshot in a library of its own, off the visitor's shelf. The bytes have to match the
 * hash in the link, so a link always opens what it was made for.
 * @param {string} hash
 */
async function fetchShared(hash) {
	const res = await fetch(`${SHARED}${hash}.zip`);
	if (res.status === 404) throw new Error('That shared snapshot is not on the server. It may have been taken down.');
	if (!res.ok) throw new Error(`The server answered ${res.status} for that shared snapshot.`);
	const bytes = new Uint8Array(await res.arrayBuffer());
	const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-1', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
	if (sum !== hash) throw new Error('That shared snapshot did not arrive whole. Reload to try again.');
	const lib = new SnapshotLibrary(new MemoryShelf());
	return { lib, slug: (await lib.importZip(bytes)).slug };
}

/**
 * The files of the snapshot the address asks for, if it is one of `cartridge`'s.
 * @param {string} cartridge
 * @returns {Promise<{ name: string, from: import('@wwsff/cabinet').SnapshotParent | undefined, files: Map<string, Uint8Array> } | null>}
 */
async function askedSnapshot(cartridge) {
	const asked = snapshotAsked();
	if (!asked) return null;
	const hash = sharedHash(asked);
	const { lib, slug } = hash ? await fetchShared(hash) : { lib: (await snapshotShelf()).lib, slug: asked };
	const info = await lib.info(slug);
	if (info.cartridge !== cartridge) throw new Error(`The snapshot ${info.name} is of ${info.cartridge}, not ${cartridge}.`);
	/** @type {import('@wwsff/cabinet').MemoryStore | null} */
	let got = null;
	const loaded = await lib.load(slug, { cycles: 0, saveSnapshot() {}, loadSnapshot: (store) => (got = store) });
	if (!got) throw new Error('The snapshot is empty.');
	return { name: info.name, from: asParent(loaded, hash), files: /** @type {import('@wwsff/cabinet').MemoryStore} */ (got).files };
}

/** Fired on the window as the address's snapshot loads: detail is `{ state: 'loading' | 'loaded' | 'failed', name, message }`. */
export const SNAPSHOT_ASKED = 'snapshot-asked';

/** @param {'loading' | 'loaded' | 'failed'} state @param {string} [name] @param {string} [message] */
const tell = (state, name = '', message = '') => dispatchEvent(new CustomEvent(SNAPSHOT_ASKED, { detail: { state, name, message } }));

/**
 * Load the snapshot the address asks for into a running machine, and say how it went. Nothing
 * happens when the address asks for none; a failure leaves the machine running as it was.
 * @param {string} cartridge
 * @param {(files: Map<string, Uint8Array>, from: import('@wwsff/cabinet').SnapshotParent | undefined) => unknown} put
 */
export async function openAsked(cartridge, put) {
	if (!snapshotAsked()) return;
	tell('loading');
	try {
		const snap = await askedSnapshot(cartridge);
		if (!snap) return;
		await put(snap.files, snap.from);
		continueFrom(cartridge, snap.from);
		tell('loaded', snap.name);
	} catch (e) {
		console.warn(e);
		tell('failed', '', e instanceof Error ? e.message : String(e));
	}
}
