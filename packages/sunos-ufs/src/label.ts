// The Sun disk label in sector 0 (SunOS 4 `struct dk_label`): 128 bytes of text, the geometry,
// eight partitions as a starting cylinder and a length in sectors, the magic 0xDABE, and a
// checksum that makes the XOR of the sector's 256 big-endian shorts zero.

import { type BlockDevice, SECTOR, SliceBlocks } from "./blocks.js";

export const LABEL_MAGIC = 0xdabe;
export const LETTERS = "abcdefgh";

export interface Partition {
	letter: string;
	startCylinder: number;
	/** First sector, `startCylinder` times sectors per cylinder. */
	start: number;
	/** Length in sectors. */
	blocks: number;
}

export interface SunLabel {
	ascii: string;
	rpm: number;
	pcyl: number;
	apc: number;
	interleave: number;
	ncyl: number;
	acyl: number;
	nhead: number;
	nsect: number;
	/** a to h; a partition of length 0 is null. */
	partitions: (Partition | null)[];
}

export function parseLabel(sector: Uint8Array): SunLabel {
	if (sector.length < SECTOR) throw new Error("a label is a whole sector");
	const v = new DataView(sector.buffer, sector.byteOffset, SECTOR);
	if (v.getUint16(508) !== LABEL_MAGIC) throw new Error(`no Sun disk label: magic ${v.getUint16(508).toString(16)}, not dabe`);
	let sum = 0;
	for (let i = 0; i < SECTOR; i += 2) sum ^= v.getUint16(i);
	if (sum !== 0) throw new Error("the Sun disk label's checksum is wrong");
	const end = sector.indexOf(0);
	const ascii = new TextDecoder("latin1").decode(sector.subarray(0, end >= 0 && end < 128 ? end : 128));
	const s = (i: number): number => v.getUint16(0x1a4 + i * 2);
	const nhead = s(8);
	const nsect = s(9);
	const partitions = [...LETTERS].map((letter, i) => {
		const startCylinder = v.getUint32(0x1bc + i * 8);
		const blocks = v.getUint32(0x1bc + i * 8 + 4);
		return blocks ? { letter, startCylinder, start: startCylinder * nhead * nsect, blocks } : null;
	});
	return { ascii, rpm: s(0), pcyl: s(1), apc: s(2), interleave: s(5), ncyl: s(6), acyl: s(7), nhead, nsect, partitions };
}

export function readLabel(dev: BlockDevice): SunLabel {
	const sector = new Uint8Array(SECTOR);
	if (!dev.read(0, 1, sector)) throw new Error("cannot read sector 0");
	return parseLabel(sector);
}

/** The partition as a disk of its own. */
export function partitionDevice(dev: BlockDevice, label: SunLabel, letter: string): SliceBlocks {
	const p = label.partitions[LETTERS.indexOf(letter)];
	if (!p) throw new Error(`the label has no partition ${letter}`);
	return new SliceBlocks(dev, p.start, p.blocks);
}
