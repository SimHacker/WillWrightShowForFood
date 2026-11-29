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
