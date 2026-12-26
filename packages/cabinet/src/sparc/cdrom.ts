// A SCSI CD-ROM drive: the SunCD, a Sony CDU-8012 on target 6, where SunOS 4.1.x's GENERIC kernel
// looks for sr0 and the PROM's `boot cdrom` goes. The disc is an ISO 9660 image, read only. Sun's
// drives were set to 512-byte blocks, so that is where this one starts; a mode select whose block
// descriptor asks for 2048 switches it, and back. A disc can be put in and taken out while the
// machine runs: the next command after a change answers unit attention, as a drive did.

import { CHECK_CONDITION, GOOD, type BlockDevice, type ScsiResult, type ScsiTarget } from "./scsi.js";

const SK_NOT_READY = 0x02;
const SK_ILLEGAL_REQUEST = 0x05;
const SK_UNIT_ATTENTION = 0x06;
const SK_DATA_PROTECT = 0x07;
const ASC_INVALID_COMMAND = 0x20;
const ASC_LBA_OUT_OF_RANGE = 0x21;
const ASC_INVALID_FIELD = 0x24;
const ASC_LUN_NOT_SUPPORTED = 0x25;
const ASC_WRITE_PROTECTED = 0x27;
const ASC_MEDIUM_CHANGED = 0x28;
const ASC_MEDIUM_NOT_PRESENT = 0x3a;
const ASC_REMOVAL_PREVENTED = 0x53;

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

/** A logical block of 2048 bytes as minutes, seconds and frames, with the two-second lead-in. */
export function msf(lba2048: number): [number, number, number] {
	const f = lba2048 + 150;
	return [Math.floor(f / 4500), Math.floor(f / 75) % 60, f % 75];
}

/** What a snapshot keeps of the drive: the disc itself is the image file, named by the run. */
export interface CdromSaved {
	sense: number[];
	blockSize: number;
	attention: boolean;
	prevent: boolean;
	/** The disc's size in 512-byte blocks when the snapshot was taken, or 0 for no disc. */
	discBlocks: number;
}

export class ScsiCdrom implements ScsiTarget {
	private sense = new Uint8Array(18);
	/** The disc's image in 512-byte blocks, or null when the tray is empty. */
	disc: BlockDevice | null = null;
	/** The size of a logical block, 512 as Sun's drives were set, or 2048. */
	blockSize = 512;
	/** Set by a disc change; the next command but inquiry and request sense reports it. */
	attention = false;
	/** Prevent medium removal: an eject is refused while it is set. */
	prevent = false;
	/** Told when the guest ejects the disc, so the page can show an empty drive. */
	onEject: (() => void) | null = null;

	constructor(
		disc: BlockDevice | null = null,
		readonly model = "SONY    CD-ROM CDU-8012 3.1a",
	) {
		this.disc = disc;
		this.reset();
	}

	reset(): void {
		this.clearSense();
		this.blockSize = 512;
		this.prevent = false;
	}

	/** Puts a disc in the drive (or takes it out with null), as a person at the drive would. */
	insert(disc: BlockDevice | null): void {
		this.disc = disc;
		this.prevent = false;
		this.attention = true;
	}

	/** The disc's size in logical blocks of the current size. */
	get capacity(): number {
		return this.disc ? Math.floor((this.disc.blocks * 512) / this.blockSize) : 0;
	}

	save(): CdromSaved {
		return { sense: [...this.sense], blockSize: this.blockSize, attention: this.attention, prevent: this.prevent, discBlocks: this.disc?.blocks ?? 0 };
	}

	/** Puts back what `save` returned. A different disc in the drive now reads as a change. */
	load(s: CdromSaved): void {
		this.sense.set(s.sense.slice(0, 18));
		this.blockSize = s.blockSize === 2048 ? 2048 : 512;
		this.prevent = s.prevent;
		this.attention = s.attention || s.discBlocks !== (this.disc?.blocks ?? 0);
	}

	private clearSense(): void {
		this.sense.fill(0);
		this.sense[0] = 0x70;
		this.sense[7] = 10;
	}

	private fail(key: number, asc: number): ScsiResult {
		this.clearSense();
		this.sense[2] = key;
		this.sense[12] = asc;
		return { status: CHECK_CONDITION };
	}

	private ok(dataIn?: Uint8Array): ScsiResult {
		this.clearSense();
		return dataIn ? { status: GOOD, dataIn } : { status: GOOD };
	}

	command(cdb: Uint8Array, lun: number): ScsiResult {
		const op = cdb[0]!;
		if (op === 0x12) return this.inquiry(cdb, lun);
		if (op === 0x03) {
			const data = this.sense.slice(0, Math.min(18, cdb[4]!));
			this.clearSense();
			return { status: GOOD, dataIn: data };
		}
		if (lun) return this.fail(SK_ILLEGAL_REQUEST, ASC_LUN_NOT_SUPPORTED);
		if (this.attention) {
			this.attention = false;
			return this.fail(SK_UNIT_ATTENTION, ASC_MEDIUM_CHANGED);
		}
		switch (op) {
			case 0x1b: // start/stop unit: LoEj with Start clear ejects, with Start set loads
				if (cdb[4]! & 2) {
					if (cdb[4]! & 1) return this.ok();
					if (this.prevent) return this.fail(SK_ILLEGAL_REQUEST, ASC_REMOVAL_PREVENTED);
					this.disc = null;
					this.onEject?.();
				}
				return this.ok();
			case 0x1e: // prevent/allow medium removal
				this.prevent = !!(cdb[4]! & 1);
				return this.ok();
			case 0x15: // mode select (6): the block descriptor's length sets the block size
				return cdb[4] ? { status: GOOD, dataOut: cdb[4]!, onData: (d) => this.modeSelect(d) } : this.ok();
			case 0x1a: // mode sense (6)
				return this.modeSense(cdb);
			case 0x16: // reserve
			case 0x17: // release
			case 0x1d: // send diagnostic
				return this.ok();
			case 0x0a:
			case 0x2a: // write: never, on a CD
				return this.fail(SK_DATA_PROTECT, ASC_WRITE_PROTECTED);
		}
		if (!this.disc) return this.fail(SK_NOT_READY, ASC_MEDIUM_NOT_PRESENT);
		switch (op) {
			case 0x00: // test unit ready
			case 0x01: // rezero unit
			case 0x0b: // seek
			case 0x2b: // seek (10)
				return this.ok();
			case 0x08:
			case 0x28: { // read (6), read (10), in logical blocks
				const lba = op === 0x08 ? ((cdb[1]! & 0x1f) << 16) | (cdb[2]! << 8) | cdb[3]! : ((cdb[2]! << 24) | (cdb[3]! << 16) | (cdb[4]! << 8) | cdb[5]!) >>> 0;
				let count = op === 0x08 ? cdb[4]! : (cdb[7]! << 8) | cdb[8]!;
				if (op === 0x08 && count === 0) count = 256;
				if (lba + count > this.capacity) return this.fail(SK_ILLEGAL_REQUEST, ASC_LBA_OUT_OF_RANGE);
				const per = this.blockSize / 512;
				const data = new Uint8Array(count * this.blockSize);
				if (count && !this.disc.read(lba * per, count * per, data)) return this.fail(SK_ILLEGAL_REQUEST, ASC_LBA_OUT_OF_RANGE);
				return this.ok(data);
			}
			case 0x25: { // read capacity
				const b = new Uint8Array(8);
				put32(b, 0, this.capacity - 1);
				put32(b, 4, this.blockSize);
				return this.ok(b);
			}
			case 0x43: // read TOC
				return this.readToc(cdb);
			case 0x42: { // read sub-channel: no audio is playing
				const n = Math.min((cdb[7]! << 8) | cdb[8]!, 4);
				const b = new Uint8Array(4);
				b[1] = 0x15; // audio status: none to report
				return this.ok(b.slice(0, n));
			}
			case 0x2f: // verify
				return this.ok();
		}
		return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_COMMAND);
	}

	private inquiry(cdb: Uint8Array, lun: number): ScsiResult {
		if (cdb[1]! & 1) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD);
		const b = new Uint8Array(36);
		b[0] = lun ? 0x7f : 0x05; // a CD-ROM, or no such unit
		b[1] = 0x80; // removable
		b[2] = 0x02; // SCSI-2
		b[3] = 0x02;
		b[4] = 31;
		for (let i = 0; i < 28; i++) b[8 + i] = i < this.model.length ? this.model.charCodeAt(i) : 0x20;
		return { status: GOOD, dataIn: b.slice(0, Math.min(36, cdb[4]!)) };
	}

	/** One data track, track 1 from the start of the disc, and the lead-out after the last block. */
	private readToc(cdb: Uint8Array): ScsiResult {
		const useMsf = !!(cdb[1]! & 2);
		const start = cdb[6]!;
		const alloc = (cdb[7]! << 8) | cdb[8]!;
		const tracks: [number, number][] = [];
		if (start <= 1) tracks.push([1, 0]);
		if (start <= 0xaa) tracks.push([0xaa, Math.floor((this.disc!.blocks * 512) / 2048)]);
		if (!tracks.length) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD);
		const b = new Uint8Array(4 + tracks.length * 8);
		b[1] = b.length - 2;
		b[2] = 1;
		b[3] = 1;
		tracks.forEach(([n, lba2048], i) => {
			const p = 4 + i * 8;
			b[p + 1] = 0x14; // ADR 1, a data track
			b[p + 2] = n;
			if (useMsf) b.set([0, ...msf(lba2048)], p + 4);
			else put32(b, p + 4, Math.floor((lba2048 * 2048) / this.blockSize));
		});
		return this.ok(b.slice(0, Math.min(b.length, alloc)));
	}

	private modeSelect(d: Uint8Array): number {
		if (d.length >= 12 && d[3]! >= 8) {
			const size = (d[9]! << 16) | (d[10]! << 8) | d[11]!;
			if (size !== 512 && size !== 2048) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD).status;
			this.blockSize = size;
		}
		return GOOD;
	}

	/** The header and block descriptor (density 0, the disc's blocks, the block size), and page 0x0e for audio when asked. */
	private modeSense(cdb: Uint8Array): ScsiResult {
		const page = cdb[2]! & 0x3f;
		const b = new Uint8Array(64);
		let pos = 4;
		b[2] = 0x80; // write protected
		b[3] = 8;
		put24(b, pos + 1, this.capacity);
		put24(b, pos + 5, this.blockSize);
		pos += 8;
		if (page === 0x0e || page === 0x3f) {
			b.set([0x0e, 0x0e, 0x04], pos); // CD audio control: immediate, both channels at full volume
			b.set([0x01, 0xff, 0x02, 0xff], pos + 8);
			pos += 16;
		} else if (page !== 0x00 && page !== 0x01) return this.fail(SK_ILLEGAL_REQUEST, ASC_INVALID_FIELD);
		b[0] = pos - 1;
		return { status: GOOD, dataIn: b.slice(0, Math.min(pos, cdb[4]!)) };
	}
}
