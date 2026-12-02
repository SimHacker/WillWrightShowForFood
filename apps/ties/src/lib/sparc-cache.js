// The pack bytes the SPARCstation page keeps, so a later visit does not download them again.
// The file is the four bytes S P C H, the pack's sha1 as forty hex characters (forty zeros when
// the pack has no sidecar), the file size and the chunk size as little-endian uint32, then
// records of a chunk index, a byte length and the bytes. A torn record at the end is dropped.
// A file whose header is not this pack's is not its cache.

export const MAGIC = new Uint8Array([0x53, 0x50, 0x43, 0x48]);
export const HEAD = 4 + 40 + 4 + 4;

/** Forty bytes of hex, or forty zeros when there is no sha1. @param {string} sha */
export function shaField(sha) {
	const hex = /^[0-9a-fA-F]{40}$/.test(sha) ? sha.toLowerCase() : '0'.repeat(40);
	const out = new Uint8Array(40);
	for (let i = 0; i < 40; i++) out[i] = hex.charCodeAt(i);
	return out;
}

/** @param {string} sha @param {number} size @param {number} chunkSize */
export function headerBytes(sha, size, chunkSize) {
	const out = new Uint8Array(HEAD);
	out.set(MAGIC);
	out.set(shaField(sha), 4);
	const view = new DataView(out.buffer);
	view.setUint32(44, size, true);
	view.setUint32(48, chunkSize, true);
	return out;
}

/** One record. @param {number} index @param {Uint8Array} bytes */
export function chunkRecord(index, bytes) {
	const out = new Uint8Array(8 + bytes.length);
	const view = new DataView(out.buffer);
	view.setUint32(0, index, true);
	view.setUint32(4, bytes.length, true);
	out.set(bytes, 8);
	return out;
}

/**
 * The chunks in a cache file, or null when the header is not this pack's.
 * A size or chunk size of 0 accepts whatever the header says.
 * @param {Uint8Array} bytes
 * @param {{ sha: string, size: number, chunkSize: number }} expect
 * @returns {{ size: number, chunkSize: number, chunks: Map<number, Uint8Array> } | null}
 */
export function readCache(bytes, expect) {
	if (bytes.length < HEAD) return null;
	for (let i = 0; i < 4; i++) if (bytes[i] !== MAGIC[i]) return null;
	const want = shaField(expect.sha);
	for (let i = 0; i < 40; i++) if (bytes[4 + i] !== want[i]) return null;
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const size = view.getUint32(44, true);
	const chunkSize = view.getUint32(48, true);
	if (expect.size && size !== expect.size) return null;
	if (expect.chunkSize && chunkSize !== expect.chunkSize) return null;
	/** @type {Map<number, Uint8Array>} */
	const chunks = new Map();
	let at = HEAD;
	while (at + 8 <= bytes.length) {
		const index = view.getUint32(at, true);
		const length = view.getUint32(at + 4, true);
		if (at + 8 + length > bytes.length) break;
		chunks.set(index, bytes.slice(at + 8, at + 8 + length));
		at += 8 + length;
	}
	return { size, chunkSize, chunks };
}

/** A file name for a pack URL and its sha1, or its size when there is no sidecar. @param {string} url @param {string} sha @param {number} size */
export function cacheName(url, sha, size) {
	const path = new URL(url, 'http://local').pathname;
	const at = path.indexOf('/packs/sparc/');
	const rest = at >= 0 ? path.slice(at + '/packs/sparc/'.length) : path.replace(/^\//, '');
	const safe = rest.replace(/[^A-Za-z0-9._-]+/g, '_');
	const tag = /^[0-9a-fA-F]{40}$/.test(sha) ? sha.toLowerCase().slice(0, 12) : `sz${size}`;
	return `${safe}__${tag}`;
}
