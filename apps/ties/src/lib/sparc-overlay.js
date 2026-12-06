// The disk overlay the SPARCstation page keeps in the browser. The disk image stays where it
// is. Each block the machine writes is appended here, and the next load of that disk plays the
// log back over the image. Only a boot from the image keeps one: a snapshot brings the kernel's
// memory with it, and writes made after it on another visit would not match that memory.
//
// The file is the four bytes S P O V, then records of a little-endian block number and 512
// bytes. A later record for the same block replaces the earlier one. A record torn off the end
// is dropped.

export const HEADER = new Uint8Array([0x53, 0x50, 0x4f, 0x56]);
export const RECORD = 4 + 512;

/**
 * A file name for this disk, the image's sha1 when it is known, and, when the page opens a
 * snapshot, that snapshot. With the sha1 in it, an image rebuilt under the same name starts with
 * no writes, rather than with another image's blocks played over it.
 * @param {string} diskUrl @param {string} snapshotUrl @param {string} [sha]
 */
export function overlayName(diskUrl, snapshotUrl, sha = '') {
	const tail = (/** @type {string} */ url) => {
		const path = new URL(url, 'http://local').pathname;
		const at = path.indexOf('/packs/sparc/');
		const rest = at >= 0 ? path.slice(at + '/packs/sparc/'.length) : path.replace(/^\//, '');
		return rest.replace(/[^A-Za-z0-9._-]+/g, '_');
	};
	return `${tail(diskUrl)}${sha ? `_${sha.slice(0, 12)}` : ''}__${snapshotUrl ? tail(snapshotUrl) : 'boot'}`;
}

/**
 * The blocks in a log. A file with the wrong header has none. A short last record is ignored.
 * @param {Uint8Array} bytes
 * @returns {Map<number, Uint8Array>}
 */
export function readOverlay(bytes) {
	/** @type {Map<number, Uint8Array>} */
	const blocks = new Map();
	if (bytes.length < 4 || bytes[0] !== HEADER[0] || bytes[1] !== HEADER[1] || bytes[2] !== HEADER[2] || bytes[3] !== HEADER[3]) return blocks;
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	for (let at = 4; at + RECORD <= bytes.length; at += RECORD) {
		const lba = view.getUint32(at, true);
		blocks.set(lba, bytes.slice(at + 4, at + RECORD));
	}
	return blocks;
}

/** One record. @param {number} lba @param {Uint8Array} block */
export function recordBytes(lba, block) {
	const out = new Uint8Array(RECORD);
	new DataView(out.buffer).setUint32(0, lba, true);
	out.set(block.subarray(0, 512), 4);
	return out;
}
