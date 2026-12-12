// The snapshot library the machine pages share: the origin private file system, or local
// storage where there is none, which holds only small snapshots. Each machine lists its own by
// cartridge.
import { ByteShelf, SnapshotLibrary, openOpfsShelf } from '@wwsff/cabinet';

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
 * the SPARCstation's system, the KA10's system or the bare machine, the Apple ][+.
 * @param {import('@wwsff/catalog').Entry | undefined} entry
 */
export function cartridgeOf(entry) {
	const runs = entry?.runs ?? {};
	if (runs.machine === 'sparc') return `sparc-${String(runs.system ?? 'sunos413')}`;
	if (runs.machine === 'pdp10') return `pdp10-${runs.boot === 'tape' ? 'tape' : runs.boot === 'tops10' ? 'tops10' : 'its'}`;
	if (runs.machine === 'apple2') return 'apple2plus';
	return '';
}

/** The address's ?snapshot=, the slug of a snapshot on the shelf to load once the machine runs. */
export const snapshotAsked = () => (typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('snapshot') ?? ''));

/**
 * The files of the snapshot the address asks for, if it is one of `cartridge`'s.
 * @param {string} cartridge
 * @returns {Promise<{ name: string, files: Map<string, Uint8Array> } | null>}
 */
export async function askedSnapshot(cartridge) {
	const slug = snapshotAsked();
	if (!slug) return null;
	const { lib } = await snapshotShelf();
	const info = await lib.info(slug);
	if (info.cartridge !== cartridge) throw new Error(`The snapshot ${info.name} is of ${info.cartridge}, not ${cartridge}.`);
	/** @type {import('@wwsff/cabinet').MemoryStore | null} */
	let got = null;
	await lib.load(slug, { cycles: 0, saveSnapshot() {}, loadSnapshot: (store) => (got = store) });
	if (!got) throw new Error('The snapshot is empty.');
	return { name: info.name, files: /** @type {import('@wwsff/cabinet').MemoryStore} */ (got).files };
}
