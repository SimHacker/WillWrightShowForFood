import type { Card } from "./plus.js";

/**
 * A hard disk of any size, on a card of our own: 512-byte blocks, no motor and no head. A program
 * puts ProDOS's six bytes at `$42`–`$47` (command, unit, buffer, block) and writes anything to
 * `$C0n0`; the block has moved, by DMA, before its next instruction.
 *
 *     $C0n0 write  do the command at $42
 *     $C0n1 read   its error, 0 for none
 *     $C0n2 read   after status: the volume's blocks, low byte; $C0n3 the high byte
 *     $C0n4 r/w    which volume is drive 1; $C0n5 drive 2
 *     $C0n6 read   how many volumes the disk has, 0 meaning 256
 *
 * ProDOS allows 32 megabytes a volume and two drives a slot, so a bigger disk is cut into volumes
 * of 65,536 blocks, 256 at most, and the two drives show whichever two are picked.
 *
 * Blocks come from a `Blocks`, which may have to fetch them. Then `waiting` is set, and whoever
 * runs the 6502 holds it until that settles: the Apple's clock stands still, so the disk is as fast
 * from across the world as from memory, and a recording replays the same whatever the network did.
 * For that the 6502 must stop right after the write, so the compiler leaves the card's ROM alone
 * (`Bus.single`). Writes go into `HardImage.written` and never to where the disk came from.
 */

export const BLOCK = 512;
export const VOLUME_BLOCKS = 0x10000;
const CHUNK_BLOCKS = 128;
const OK = 0;
const IO_ERROR = 0x27;
const NO_DEVICE = 0x28;

/** Where a disk's blocks come from. */
export interface Blocks {
	/** The blocks it has. The disk may be bigger: the rest read as zeros. */
	readonly blocks: number;
	/** The block, or null when it has to be fetched first. */
	read(n: number): Uint8Array | null;
	fetch?(n: number): Promise<void>;
}

export class MemoryBlocks implements Blocks {
	readonly blocks: number;
	constructor(readonly bytes: Uint8Array) {
		this.blocks = Math.floor(bytes.length / BLOCK);
	}
	read(n: number): Uint8Array {
		return this.bytes.subarray(n * BLOCK, (n + 1) * BLOCK);
	}
}

/** A disk image on a web server, 64K at a time by HTTP Range, each piece once, and the piece after it. */
export class RangeBlocks implements Blocks {
	readonly blocks: number;
	/** Bytes fetched so far. */
	fetched = 0;
	private readonly pieces = new Map<number, Uint8Array>();
	private readonly coming = new Map<number, Promise<void>>();
	constructor(readonly url: string, readonly size: number, private readonly get: typeof fetch = (...a) => fetch(...a)) {
		this.blocks = Math.floor(size / BLOCK);
	}

	/** Ask a server how big an image is, and that it answers ranges. */
	static async open(url: string, get: typeof fetch = (...a) => fetch(...a)): Promise<RangeBlocks> {
		const r = await get(url, { headers: { Range: "bytes=0-0" } });
		const size = Number(/\/(\d+)$/.exec(r.headers.get("Content-Range") ?? "")?.[1]);
		await r.body?.cancel();
		if (r.status !== 206 || !size) throw new Error(`${url} answered ${r.status} to a range request`);
		return new RangeBlocks(url, size, get);
	}

	read(n: number): Uint8Array | null {
		const at = (n % CHUNK_BLOCKS) * BLOCK;
		return this.pieces.get(Math.floor(n / CHUNK_BLOCKS))?.subarray(at, at + BLOCK) ?? null;
	}

	fetch(n: number): Promise<void> {
		const c = Math.floor(n / CHUNK_BLOCKS);
		const wanted = this.piece(c);
		if ((c + 1) * CHUNK_BLOCKS < this.blocks) this.piece(c + 1).catch(() => {});
		return wanted;
	}

	private piece(c: number): Promise<void> {
		if (this.pieces.has(c)) return Promise.resolve();
		let p = this.coming.get(c);
		if (!p) {
			p = this.load(c).finally(() => this.coming.delete(c));
			this.coming.set(c, p);
		}
		return p;
	}

	private async load(c: number): Promise<void> {
		const from = c * CHUNK_BLOCKS * BLOCK;
		const to = Math.min(this.size, from + CHUNK_BLOCKS * BLOCK);
		const r = await this.get(this.url, { headers: { Range: `bytes=${from}-${to - 1}` } });
		if (r.status !== 206) throw new Error(`${this.url} answered ${r.status} to a range request`);
		const bytes = new Uint8Array(await r.arrayBuffer());
		if (bytes.length !== to - from) throw new Error(`${this.url} sent ${bytes.length} bytes of ${to - from}`);
		this.fetched += bytes.length;
		this.pieces.set(c, bytes);
	}
}

/** The disk itself, which outlives the Apple it's plugged into: where it came from, and what has been written since. */
export class HardImage {
	readonly written = new Map<number, Uint8Array>();
	/** Told of each block as it's written, to keep it somewhere. */
	onwrite: ((n: number, block: Uint8Array) => void) | null = null;
	/** `blocks` is the disk's size, which may be more than `from` has. */
	constructor(readonly name: string, readonly from: Blocks, readonly blocks: number = from.blocks) {
		if (!(blocks > 0 && blocks <= 256 * VOLUME_BLOCKS)) throw new Error(`a hard disk of ${blocks} blocks; the card takes up to 8 gigabytes`);
	}

	get volumes(): number {
		return Math.ceil(this.blocks / VOLUME_BLOCKS);
	}

	read(n: number): Uint8Array | null {
		return this.written.get(n) ?? (n < this.from.blocks ? this.from.read(n) : ZEROS);
	}

	write(n: number, block: Uint8Array): void {
		this.written.set(n, block);
		this.onwrite?.(n, block);
	}

	/** The whole disk as a file, up to its last block with anything in it. Fetches what it hasn't. */
	async bytes(): Promise<Uint8Array> {
		const end = Math.max(this.from.blocks, ...[...this.written.keys()].map((n) => n + 1));
		const out = new Uint8Array(end * BLOCK);
		for (let n = 0; n < end; n++) {
			if (!this.read(n)) await this.from.fetch?.(n);
			out.set(this.read(n)!, n * BLOCK);
		}
		return out;
	}
}
const ZEROS = new Uint8Array(BLOCK);

/** Written blocks as a file: each a little-endian block number, then its 512 bytes. */
export function packWritten(written: ReadonlyMap<number, Uint8Array>): Uint8Array {
	const out = new Uint8Array(written.size * (4 + BLOCK));
	const view = new DataView(out.buffer);
	let at = 0;
	for (const [n, block] of written) {
		view.setUint32(at, n, true);
		out.set(block, at + 4);
		at += 4 + BLOCK;
	}
	return out;
}

export function unpackWritten(bytes: Uint8Array): Map<number, Uint8Array> {
	const out = new Map<number, Uint8Array>();
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	for (let at = 0; at + 4 + BLOCK <= bytes.length; at += 4 + BLOCK) out.set(view.getUint32(at, true), bytes.slice(at + 4, at + 4 + BLOCK));
	return out;
}

/** The board as the card's DMA sees it: memory as it's banked now, and no bus cycles. */
export type Dma = { peek(addr: number): number; deposit(addr: number, value: number): void };

export type HardDiskState = { slot: number; name: string; blocks: number; picked: [number, number]; error: number; count: number; waiting: boolean };

export class HardDisk implements Card {
	readonly rom: Uint8Array;
	readonly single = true;
	/** The volume each drive shows. A drive past the last volume has no disk. */
	readonly picked: [number, number] = [0, 1];
	/** Set while a block is being fetched. Hold the 6502 until it settles; it never rejects. */
	waiting: Promise<void> | null = null;
	/** Blocks moved, for a light. */
	reads = 0;
	writes = 0;
	private error = OK;
	private count = 0;

	constructor(readonly image: HardImage, readonly slot: number, private readonly board: Dma) {
		this.rom = firmware(slot);
	}

	state(): HardDiskState {
		return { slot: this.slot, name: this.image.name, blocks: this.image.blocks, picked: [...this.picked], error: this.error, count: this.count, waiting: !!this.waiting };
	}

	setState(s: HardDiskState, written: ReadonlyMap<number, Uint8Array>): void {
		if (s.slot !== this.slot || s.blocks !== this.image.blocks) throw new Error(`the saved hard disk is ${s.name}, ${s.blocks} blocks in slot ${s.slot}; this one is ${this.image.name}, ${this.image.blocks} in ${this.slot}`);
		this.image.written.clear();
		for (const [n, block] of written) this.image.written.set(n, block.slice());
		[this.picked[0], this.picked[1]] = s.picked;
		this.error = s.error;
		this.count = s.count;
		this.waiting = null;
		if (s.waiting) this.go();
	}

	reset(): void {
		this.waiting = null;
	}

	readSwitch(a: number): number | null {
		if (a === 1) return this.error;
		if (a === 2) return this.count & 0xff;
		if (a === 3) return this.count >> 8;
		if (a === 4 || a === 5) return this.picked[a - 4]!;
		if (a === 6) return this.image.volumes & 0xff;
		return null;
	}

	writeSwitch(a: number, value: number): void {
		if (a === 0) this.go();
		else if (a === 4 || a === 5) this.picked[a - 4] = value;
	}

	private word(at: number): number {
		return this.board.peek(at) | (this.board.peek(at + 1) << 8);
	}

	private go(): void {
		const command = this.board.peek(0x42);
		const first = this.picked[this.board.peek(0x43) >> 7]! * VOLUME_BLOCKS;
		const count = Math.min(0xffff, this.image.blocks - first);
		this.error = OK;
		if (count <= 0) {
			this.error = NO_DEVICE;
			return;
		}
		if (command === 0) this.count = count;
		if (command === 0 || command === 3) return;
		const block = this.word(0x46);
		const buffer = this.word(0x44);
		if (command > 3 || block >= count) {
			this.error = IO_ERROR;
			return;
		}
		if (command === 2) {
			const out = new Uint8Array(BLOCK);
			for (let i = 0; i < BLOCK; i++) out[i] = this.board.peek((buffer + i) & 0xffff);
			this.image.write(first + block, out);
			this.writes += 1;
			return;
		}
		const bytes = this.image.read(first + block);
		if (bytes) {
			this.deliver(buffer, bytes);
			return;
		}
		const mine: Promise<void> = this.image.from.fetch!(first + block).then(
			() => {
				if (this.waiting === mine) this.deliver(buffer, this.image.read(first + block)!);
			},
			() => {
				if (this.waiting === mine) this.error = IO_ERROR;
			}
		).then(() => {
			if (this.waiting === mine) this.waiting = null;
		});
		this.waiting = mine;
	}

	private deliver(buffer: number, bytes: Uint8Array): void {
		for (let i = 0; i < BLOCK; i++) this.board.deposit((buffer + i) & 0xffff, bytes[i]!);
		this.reads += 1;
	}
}

/**
 * The card's 256 bytes. Its first eight are the signature the Autostart ROM boots and ProDOS
 * looks for, `$20 $00 $03 $3C` in the odd ones; then the boot, which reads block 0 to `$0800`
 * and jumps to `$0801` with the slot in X; then the driver ProDOS calls, at `$CnFF`'s address.
 */
function firmware(slot: number): Uint8Array {
	const rom = new Uint8Array(256);
	const page = 0xc0 | slot;
	const io = 0x80 | (slot << 4);
	const DRIVER = 0x40;
	rom.set([
		0xa2, 0x20, 0xa2, 0x00, 0xa2, 0x03, 0xa2, 0x3c, // LDX #$20, #$00, #$03, #$3C
		0xa9, slot << 4, 0x85, 0x43, // LDA #$n0   STA $43
		0xa9, 0x00, 0x85, 0x44, 0x85, 0x46, 0x85, 0x47, // LDA #0  STA $44, $46, $47
		0xa9, 0x08, 0x85, 0x45, // LDA #8    STA $45
		0xa9, 0x01, 0x85, 0x42, // LDA #1    STA $42
		0x20, DRIVER, page, // JSR DRIVER
		0xb0, 0x0a, // BCS NONE
		0xad, 0x01, 0x08, // LDA $0801, 0 when the disk has no boot block
		0xf0, 0x05, // BEQ NONE
		0xa2, slot << 4, // LDX #$n0
		0x4c, 0x01, 0x08, // JMP $0801
		0x4c, 0x00, 0xc6 // NONE JMP $C600: a disk that doesn't boot leaves it to the floppy
	]);
	rom.set([
		0x8d, io, 0xc0, // STA $C0n0
		0xae, io + 2, 0xc0, // LDX $C0n2
		0xac, io + 3, 0xc0, // LDY $C0n3
		0xad, io + 1, 0xc0, // LDA $C0n1
		0xc9, 0x01, // CMP #1, carry set on an error
		0x60 // RTS
	], DRIVER);
	// Two drives, even when the second has no disk: ProDOS 1.1.1 moves its boot disk to the front of the
	// device list as if it always had two, and with one it leaves a byte on the stack and returns nowhere.
	rom[0xfe] = 0x1f;
	rom[0xff] = DRIVER;
	return rom;
}
