/**
 * The snapshot the page's machine continued from: the last one it loaded or was saved as. The next
 * save names it as `from`. The PDP-7 keeps its own, since an article can hold several.
 * @typedef {import('@wwsff/cabinet').SnapshotParent} SnapshotParent
 */

/** @type {{ cartridge: string, from: SnapshotParent } | null} */
let parent = null;

/**
 * What a snapshot says of itself when another continues from it.
 * @param {{ state?: string, name: string }} info
 * @param {string} [shared] the SHA-1 in the link it was opened from
 * @returns {SnapshotParent | undefined}
 */
export const asParent = (info, shared = '') => (info.state ? { state: info.state, name: info.name, ...(shared ? { shared } : {}) } : undefined);

/** @param {string} cartridge @param {SnapshotParent | undefined} from */
export const continueFrom = (cartridge, from) => void (parent = from ? { cartridge, from } : null);

/** @param {string} cartridge */
export const parentOf = (cartridge) => (parent?.cartridge === cartridge ? parent.from : undefined);

/** The machine was started afresh, so it continues from nothing. */
export const startedAfresh = () => void (parent = null);
