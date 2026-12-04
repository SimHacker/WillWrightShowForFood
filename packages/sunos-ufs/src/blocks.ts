// Disks as 512-byte sectors, the same shape as the cabinet's SPARCstation SCSI disks
// (packages/cabinet/src/sparc/scsi.ts), so one file system code runs over a raw image, an image
// in memory, a partition of either, or an overlay that keeps writes apart from its base.

export const SECTOR = 512;

export interface BlockDevice {
	readonly blocks: number;
	read(lba: number, count: number, into: Uint8Array): boolean;
	write(lba: number, data: Uint8Array): boolean;
}

/** A disk held in memory; writes land in the same bytes. */
export class MemoryBlocks implements BlockDevice {
	constructor(readonly data: Uint8Array) {}
	get blocks(): number {
		return Math.floor(this.data.length / SECTOR);
	}
	read(lba: number, count: number, into: Uint8Array): boolean {
		if (lba < 0 || lba + count > this.blocks) return false;
		into.set(this.data.subarray(lba * SECTOR, (lba + count) * SECTOR));
		return true;
	}
	write(lba: number, data: Uint8Array): boolean {
		if (lba < 0 || lba + data.length / SECTOR > this.blocks) return false;
		this.data.set(data, lba * SECTOR);
		return true;
	}
}

/**
 * A base disk that is never written, with the sectors written since kept in a map. The map is
 * what the cabinet's snapshots and the page's disk overlay store (`writtenBlocks`).
 */
export class OverlayBlocks implements BlockDevice {
	private written: Map<number, Uint8Array>;
	constructor(
		readonly base: BlockDevice,
		written?: Iterable<[number, Uint8Array]>,
	) {
		this.written = new Map(written ?? []);
	}
	get blocks(): number {
		return this.base.blocks;
	}
	read(lba: number, count: number, into: Uint8Array): boolean {
		if (lba < 0 || lba + count > this.blocks) return false;
		let run = 0;
		for (let i = 0; i <= count; i++) {
			const w = i < count ? this.written.get(lba + i) : undefined;
			if (i < count && !w) {
				run++;
				continue;
			}
			if (run) {
				const at = i - run;
				if (!this.base.read(lba + at, run, into.subarray(at * SECTOR, i * SECTOR))) return false;
				run = 0;
			}
			if (w) into.set(w, i * SECTOR);
		}
		return true;
	}
	write(lba: number, data: Uint8Array): boolean {
		const n = data.length / SECTOR;
		if (lba < 0 || lba + n > this.blocks) return false;
		for (let i = 0; i < n; i++) this.written.set(lba + i, data.slice(i * SECTOR, (i + 1) * SECTOR));
		return true;
	}
	writtenBlocks(): ReadonlyMap<number, Uint8Array> {
		return this.written;
	}
	setWrittenBlocks(blocks: Iterable<[number, Uint8Array]>): void {
		this.written = new Map(blocks);
	}
}

/** A disk of zeros that cannot be written; under an OverlayBlocks, a fresh image held in memory. */
export class ZeroBlocks implements BlockDevice {
	constructor(readonly blocks: number) {}
	read(lba: number, count: number, into: Uint8Array): boolean {
		if (lba < 0 || lba + count > this.blocks) return false;
		into.fill(0, 0, count * SECTOR);
		return true;
	}
	write(): boolean {
		return false;
	}
}

/** `count` sectors of a disk starting at `start`: a partition. */
export class SliceBlocks implements BlockDevice {
	constructor(
		readonly dev: BlockDevice,
		readonly start: number,
		readonly blocks: number,
	) {
		if (start < 0 || start + blocks > dev.blocks) throw new Error(`sectors ${start}+${blocks} are past the end of a ${dev.blocks}-sector disk`);
	}
	read(lba: number, count: number, into: Uint8Array): boolean {
		if (lba < 0 || lba + count > this.blocks) return false;
		return this.dev.read(this.start + lba, count, into);
	}
	write(lba: number, data: Uint8Array): boolean {
		if (lba < 0 || lba + data.length / SECTOR > this.blocks) return false;
		return this.dev.write(this.start + lba, data);
	}
}

/** `length` bytes at byte `offset`, which need not fall on sectors. */
export function readBytes(dev: BlockDevice, offset: number, length: number): Uint8Array {
	const first = Math.floor(offset / SECTOR);
	const last = Math.ceil((offset + length) / SECTOR);
	const buf = new Uint8Array((last - first) * SECTOR);
	if (!dev.read(first, last - first, buf)) throw new Error(`cannot read bytes ${offset}+${length}`);
	const skip = offset - first * SECTOR;
	return skip === 0 && buf.length === length ? buf : buf.slice(skip, skip + length);
}

/** Writes `data` at byte `offset`, reading the sectors it only partly covers first. */
export function writeBytes(dev: BlockDevice, offset: number, data: Uint8Array): void {
	const first = Math.floor(offset / SECTOR);
	const last = Math.ceil((offset + data.length) / SECTOR);
	const skip = offset - first * SECTOR;
	let buf: Uint8Array;
	if (skip === 0 && data.length % SECTOR === 0) buf = data;
	else {
		buf = readBytes(dev, first * SECTOR, (last - first) * SECTOR);
		buf.set(data, skip);
	}
	if (!dev.write(first, buf)) throw new Error(`cannot write bytes ${offset}+${data.length}`);
}
