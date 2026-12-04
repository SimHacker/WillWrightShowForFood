// The SPARCstation page's disk overlay (apps/ties/src/lib/sparc-overlay.js): the four bytes
// S P O V, then records of a little-endian sector number and 512 bytes. A later record for a
// sector replaces an earlier one, and a record torn off the end is dropped. Browser-safe.

import { SECTOR } from "./blocks.js";

export const SPOV = new Uint8Array([0x53, 0x50, 0x4f, 0x56]);
export const RECORD = 4 + SECTOR;

export function readOverlay(bytes: Uint8Array): Map<number, Uint8Array> {
	const out = new Map<number, Uint8Array>();
	if (bytes.length < 4 || SPOV.some((b, i) => bytes[i] !== b)) throw new Error("not a disk overlay: it does not start with SPOV");
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	for (let at = 4; at + RECORD <= bytes.length; at += RECORD) out.set(v.getUint32(at, true), bytes.slice(at + 4, at + RECORD));
	return out;
}

/** One record per sector, in sector order. */
export function writeOverlay(blocks: ReadonlyMap<number, Uint8Array>): Uint8Array {
	const lbas = [...blocks.keys()].sort((a, b) => a - b);
	const out = new Uint8Array(4 + lbas.length * RECORD);
	out.set(SPOV);
	const v = new DataView(out.buffer);
	lbas.forEach((lba, i) => {
		v.setUint32(4 + i * RECORD, lba, true);
		out.set(blocks.get(lba)!.subarray(0, SECTOR), 8 + i * RECORD);
	});
	return out;
}
