// SCSI targets: a command goes in, data comes out or goes in, a status byte ends it. The disk
// follows MAME's nscsi hard disk (bus/nscsi/hd.cpp and machine/nscsi_hle.cpp) in its replies,
// so the PROM and SunOS see what they see there: identify accepted, other messages ignored,
// no disconnection.

export const GOOD = 0x00;
export const CHECK_CONDITION = 0x02;

/** What a target does with a command. */
export interface ScsiResult {
	status: number;
	/** Bytes for the data-in phase. */
	dataIn?: Uint8Array;
	/** Bytes the target wants in the data-out phase, handed to onData when they have arrived. */
	dataOut?: number;
	onData?: (data: Uint8Array) => number;
}

export interface ScsiTarget {
	reset(): void;
	command(cdb: Uint8Array, lun: number): ScsiResult;
}

/** The length of a command descriptor block, from its group code. */
export function cdbLength(op: number): number {
	switch (op >>> 5) {
		case 0: return 6;
		case 1: case 2: return 10;
		case 4: return 16;
		case 5: return 12;
	}
	return 6;
}

/** Block storage for a disk: a file, or memory for tests. */
export interface BlockDevice {
	readonly blocks: number;
	read(lba: number, count: number, into: Uint8Array): boolean;
	write(lba: number, data: Uint8Array): boolean;
}

export class MemoryBlocks implements BlockDevice {
	constructor(readonly data: Uint8Array) {}
	get blocks(): number {
		return Math.floor(this.data.length / 512);
	}
	read(lba: number, count: number, into: Uint8Array): boolean {
		if (lba + count > this.blocks) return false;
		into.set(this.data.subarray(lba * 512, (lba + count) * 512));
		return true;
	}
	write(lba: number, data: Uint8Array): boolean {
		if (lba + data.length / 512 > this.blocks) return false;
		this.data.set(data, lba * 512);
		return true;
	}
}

/** MAME's geometry for a raw image (lib/util/harddisk.cpp): the most sectors up to 63, then the most heads up to 16. */
export function guessGeometry(blocks: number): { cylinders: number; heads: number; sectors: number } {
	for (let total = blocks; ; total++)
		for (let s = 63; s > 1; s--)
			if (total % s === 0) {
				const th = total / s;
				for (let h = 16; h > 1; h--) if (th % h === 0) return { cylinders: th / h, heads: h, sectors: s };
			}
}

const put32 = (b: Uint8Array, i: number, v: number): void => {
	b[i] = v >>> 24;
	b[i + 1] = v >>> 16;
	b[i + 2] = v >>> 8;
	b[i + 3] = v;
};
const put24 = (b: Uint8Array, i: number, v: number): void => {
	b[i] = v >>> 16;
	b[i + 1] = v >>> 8;
	b[i + 2] = v;
};
const put16 = (b: Uint8Array, i: number, v: number): void => {
	b[i] = v >>> 8;
	b[i + 1] = v;
};

const SK_ILLEGAL_REQUEST = 0x05;
const ASC_INVALID_COMMAND = 0x20;
const ASC_INVALID_FIELD = 0x24;
const ASC_LUN_NOT_SUPPORTED = 0x25;

export class ScsiDisk implements ScsiTarget {
	private sense = new Uint8Array(18);
	/** The geometry MAME's hard disk reports for a raw image. */
	readonly heads: number;
	readonly sectors: number;
	readonly cylinders: number;
	/**
	 * A snapshot's scsi/N/disk.yml: the image this disk's writes are over, when the image tools have
	 * flushed a snapshot's writes into a new image (packages/sunos-ufs). Loaded and saved as is.
	 */
	image: Uint8Array | null = null;

	constructor(
		readonly dev: BlockDevice,
		readonly model = " SEAGATE          ST225N1.00",
	) {
		const g = guessGeometry(dev.blocks);
		this.cylinders = g.cylinders;
		this.heads = g.heads;
		this.sectors = g.sectors;
		this.reset();
	}

	reset(): void {
		this.sense.fill(0);
		this.sense[0] = 0x70;
		this.sense[7] = 10;
	}

	/** The 18 sense bytes, for a snapshot. */
	senseBytes(): Uint8Array {
		return this.sense.slice();
	}

	/** Puts back what `senseBytes` returned. */
	setSense(b: Uint8Array): void {
		if (b.length !== this.sense.length) throw new Error(`sense is ${b.length} bytes, not ${this.sense.length}`);
		this.sense.set(b);
	}

	private fail(key: number, asc: number): ScsiResult {
		this.sense.fill(0);
		this.sense[0] = 0x70;
		this.sense[2] = key;
		this.sense[7] = 10;
		this.sense[12] = asc;
		return { status: CHECK_CONDITION };
	}

	private ok(): ScsiResult {
		this.reset();
		return { status: GOOD };
	}

	command(cdb: Uint8Array, lun: number): ScsiResult {
		const op = cdb[0]!;
		if (lun && op !== 0x12 && op !== 0x03) return this.fail(SK_ILLEGAL_REQUEST, ASC_LUN_NOT_SUPPORTED);
		switch (op) {
			case 0x00: // test unit ready
			case 0x01: // rezero unit
			case 0x0b: // seek
			case 0x1b: // start/stop unit
			case 0x1e: // prevent/allow medium removal
			case 0x2b: // seek (10)
			case 0x35: // synchronize cache
			case 0x16: // reserve
			case 0x17: // release
				return this.ok();
			case 0x03: { // request sense
				const n = Math.min(18, cdb[4]!);
				const data = this.sense.slice(0, n);
				this.reset();
				return { status: GOOD, dataIn: data };
			}
			case 0x04: // format unit
				return this.ok();
			case 0x08:
			case 0x28: { // read (6), read (10)
				const lba = op === 0x08 ? ((cdb[1]! & 0x1f) << 16) | (cdb[2]! << 8) | cdb[3]! : ((cdb[2]! << 24) | (cdb[3]! << 16) | (cdb[4]! << 8) | cdb[5]!) >>> 0;
				let count = op === 0x08 ? cdb[4]! : (cdb[7]! << 8) | cdb[8]!;
				if (op === 0x08 && count === 0) count = 256;
				const data = new Uint8Array(count * 512);
				if (!this.dev.read(lba, count, data)) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD);
				this.reset();
				return { status: GOOD, dataIn: data };
			}
			case 0x0a:
			case 0x2a: { // write (6), write (10)
				const lba = op === 0x0a ? ((cdb[1]! & 0x1f) << 16) | (cdb[2]! << 8) | cdb[3]! : ((cdb[2]! << 24) | (cdb[3]! << 16) | (cdb[4]! << 8) | cdb[5]!) >>> 0;
				let count = op === 0x0a ? cdb[4]! : (cdb[7]! << 8) | cdb[8]!;
				if (op === 0x0a && count === 0) count = 256;
				if (lba + count > this.dev.blocks) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD);
				if (!count) return this.ok();
				return {
					status: GOOD,
					dataOut: count * 512,
					onData: (d) => (this.dev.write(lba, d) ? GOOD : this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD).status),
				};
			}
			case 0x12: { // inquiry
				if (cdb[1]! & 1) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD);
				const b = new Uint8Array(56);
				b[0] = lun ? 0x7f : 0x00;
				b[2] = 0x05;
				b[3] = 0x01;
				b[4] = 52;
				for (let i = 0; i < 28; i++) b[8 + i] = i < this.model.length ? this.model.charCodeAt(i) : 0x20;
				b.set([0x00, 0x08, 0x00, 0x99, 0xa0, 0x27, 0x34, 0x01, 0x04, 0xa0, 0x01, 0x18, 0x07, 0x00, 0xa0, 0x00, 0x00, 0xff], 36);
				return { status: GOOD, dataIn: b.slice(0, Math.min(56, cdb[4]!)) };
			}
			case 0x15: { // mode select (6)
				const n = cdb[4]!;
				return n ? { status: GOOD, dataOut: n, onData: () => GOOD } : this.ok();
			}
			case 0x1a: // mode sense (6)
				return this.modeSense(cdb);
			case 0x1d: // send diagnostic
				return this.ok();
			case 0x25: { // read capacity
				const b = new Uint8Array(8);
				put32(b, 0, this.cylinders * this.heads * this.sectors - 1);
				put32(b, 4, 512);
				return { status: GOOD, dataIn: b };
			}
			case 0x2f: // verify
				return cdb[1]! & 2 ? this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_COMMAND) : this.ok();
		}
		return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_COMMAND);
	}

	private modeSense(cdb: Uint8Array): ScsiResult {
		const page = cdb[2]! & 0x3f;
		const b = new Uint8Array(256);
		let pos = 1;
		b[pos++] = 0;
		b[pos++] = 0;
		b[pos++] = 8;
		b[pos++] = 0;
		put24(b, pos, this.cylinders * this.heads * this.sectors - 1);
		pos += 3;
		b[pos++] = 0;
		put24(b, pos, 512);
		pos += 3;
		const hi = page === 0x3f ? 0x3e : page;
		const lo = page === 0x3f ? 0 : page;
		for (let p = hi; p >= lo; p--) {
			switch (p) {
				case 0x00:
					b.set([0x80, 0x02, 0, 0], pos);
					pos += 4;
					break;
				case 0x01:
					b.set([0x01, 0x0a, 0x26], pos);
					pos += 12;
					break;
				case 0x02:
					b.set([0x02, 0x0e], pos);
					pos += 16;
					break;
				case 0x03:
					b.set([0x83, 0x16], pos);
					put16(b, pos + 2, (this.cylinders * this.heads) & 0xffff);
					put16(b, pos + 10, this.sectors);
					put16(b, pos + 12, 512);
					pos += 24;
					break;
				case 0x04:
					b.set([0x84, 0x16], pos);
					put24(b, pos + 2, this.cylinders);
					b[pos + 5] = this.heads;
					put16(b, pos + 20, 10000);
					pos += 24;
					break;
				case 0x08:
					b.set([0x08, 0x0a], pos);
					pos += 12;
					break;
				case 0x38:
					b.set([0x38, 0x0e], pos);
					pos += 16;
					break;
				default:
					if (page !== 0x3f) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD);
			}
		}
		b[0] = pos - 1;
		return { status: GOOD, dataIn: b.slice(0, Math.min(pos, cdb[4]!)) };
	}
}
