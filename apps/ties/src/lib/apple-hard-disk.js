// The Apple's hard disk on the page: opening one from the server, a file or nothing, and keeping
// what the Apple writes to it in this browser. The card is packages/cabinet/src/korz/apple2/hard.ts.
//
// The disk itself is never changed. Each block written goes into IndexedDB under the disk's name,
// and opening that disk again puts them back over it. A disk restored from a snapshot isn't kept:
// its writes belong to that snapshot.
import { HardImage, MemoryBlocks, RangeBlocks, VOLUME_BLOCKS } from '@wwsff/cabinet/korz/apple2';
import { ProDOSVolume } from '@wwsff/cabinet/prodos';

/** @typedef {{ name: string, url?: string, bytes?: Uint8Array, megabytes?: number }} HardSource */

const BLOCKS_PER_MB = 2048;
const STORE = 'blocks';

/** @type {Promise<IDBDatabase> | undefined} */
let opened;
function database() {
	opened ??= new Promise((yes, no) => {
		const r = indexedDB.open('apple-hard-disk', 1);
		r.onupgradeneeded = () => r.result.createObjectStore(STORE);
		r.onsuccess = () => yes(r.result);
		r.onerror = () => no(r.error);
	});
	return opened;
}
/** @template T @param {IDBRequest<T>} r @returns {Promise<T>} */
const done = (r) => new Promise((yes, no) => ((r.onsuccess = () => yes(r.result)), (r.onerror = () => no(r.error))));
/** @param {string} disk */
const all = (disk) => IDBKeyRange.bound([disk, 0], [disk, Infinity]);

/** One disk's writes in this browser, by one page at a time. */
class Keeper {
	/** @type {Map<number, Uint8Array>} */
	#pending = new Map();
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	#timer;
	#release = () => {};
	#flushNow = () => void this.flush();
	/** @param {string} disk */
	constructor(disk) {
		this.disk = disk;
	}

	/** Take the disk, or false when another tab has it or the browser keeps nothing. */
	async open() {
		try {
			await database();
			const mine = await new Promise((yes) => {
				navigator.locks
					.request(`apple-hard-disk:${this.disk}`, { ifAvailable: true }, (lock) => {
						yes(!!lock);
						return lock ? new Promise((free) => (this.#release = () => free(undefined))) : undefined;
					})
					.catch(() => yes(false));
			});
			if (mine) addEventListener('pagehide', this.#flushNow);
			return mine;
		} catch {
			return false;
		}
	}

	/** @returns {Promise<[number, Uint8Array][]>} */
	async read() {
		const store = (await database()).transaction(STORE).objectStore(STORE);
		const [keys, blocks] = await Promise.all([done(store.getAllKeys(all(this.disk))), done(store.getAll(all(this.disk)))]);
		return keys.map((k, i) => [/** @type {[string, number]} */ (k)[1], blocks[i]]);
	}

	/** @param {number} n @param {Uint8Array} block */
	note(n, block) {
		this.#pending.set(n, block);
		this.#timer ??= setTimeout(this.#flushNow, 500);
	}

	async flush() {
		clearTimeout(this.#timer);
		this.#timer = undefined;
		if (!this.#pending.size) return;
		const batch = this.#pending;
		this.#pending = new Map();
		const store = (await database()).transaction(STORE, 'readwrite').objectStore(STORE);
		for (const [n, block] of batch) store.put(block, [this.disk, n]);
	}

	async forget() {
		this.#pending.clear();
		await done((await database()).transaction(STORE, 'readwrite').objectStore(STORE).delete(all(this.disk)));
	}

	async close() {
		await this.flush().catch(() => {});
		removeEventListener('pagehide', this.#flushNow);
		this.#release();
	}
}

/** Empty ProDOS volumes, /HARD1 up, adding up to `megabytes`. @param {number} megabytes @returns {[number, Uint8Array][]} */
function blank(megabytes) {
	/** @type {[number, Uint8Array][]} */
	const out = [];
	const total = megabytes * BLOCKS_PER_MB;
	const full = total >= VOLUME_BLOCKS ? ProDOSVolume.format('HARD', 65535) : null;
	for (let v = 0; v * VOLUME_BLOCKS < total; v++) {
		const size = Math.min(65535, total - v * VOLUME_BLOCKS);
		const name = `HARD${v + 1}`;
		const volume = size === 65535 && full ? full : ProDOSVolume.format(name, size);
		const directory = ProDOSVolume.format(name, 7).block(2).slice();
		directory[0x29] = size & 0xff;
		directory[0x2a] = size >> 8;
		for (let b = 2; b < 6 + Math.ceil(size / 4096); b++) out.push([v * VOLUME_BLOCKS + b, b === 2 ? directory : volume.block(b).slice()]);
	}
	return out;
}

/** The disk's own size when a ProDOS volume starts it: an image may stop at its last used block. @param {import('@wwsff/cabinet/korz/apple2').RangeBlocks | MemoryBlocks} from */
async function sizeOf(from) {
	if (from.blocks < 3) return from.blocks;
	if ('fetch' in from) await from.fetch(2);
	const h = from.read(2);
	return h && h[4] >> 4 === 0xf ? Math.max(from.blocks, h[0x29] | (h[0x2a] << 8)) : from.blocks;
}

/** @param {Uint8Array} bytes a disk image, perhaps a 2MG, whose header says where the disk is */
function inside(bytes) {
	if (String.fromCharCode(...bytes.subarray(0, 4)) !== '2IMG') return bytes;
	const v = new DataView(bytes.buffer, bytes.byteOffset);
	return bytes.subarray(v.getUint32(0x18, true), v.getUint32(0x18, true) + v.getUint32(0x1c, true));
}

/** Whether a disk image is for the hard disk: an .hdv, or bigger than a floppy. @param {string} name @param {number} [length] */
export const isHard = (name, length = 0) => /\.hdv$/i.test(name) || length > 300_000;

/**
 * Open a hard disk, with what this browser has kept for it.
 * @param {HardSource} source
 */
export async function openHard({ name, url, bytes, megabytes = 32 }) {
	const from = url ? await RangeBlocks.open(url) : new MemoryBlocks(bytes ? inside(bytes) : new Uint8Array(0));
	const image = new HardImage(name, from, url || bytes ? await sizeOf(from) : megabytes * BLOCKS_PER_MB);
	const keeper = new Keeper(url ?? `${name}:${bytes?.length ?? megabytes}`);
	const kept = await keeper.open();
	const before = kept ? await keeper.read() : [];
	if (kept) image.onwrite = (n, block) => keeper.note(n, block);
	for (const [n, block] of before) image.written.set(n, block);
	if (!url && !bytes && !before.length) for (const [n, block] of blank(megabytes)) image.write(n, block);
	return { image, keeper: kept ? keeper : null };
}

/** What a snapshot needs to find the disk again: its address, or, with none, the disk itself. @param {HardImage} image */
export function hardRef(image) {
	const { from, name, blocks } = image;
	return from instanceof RangeBlocks ? { ref: { name, blocks, url: from.url, size: from.size }, bytes: null } : { ref: { name, blocks }, bytes: /** @type {MemoryBlocks} */ (from).bytes };
}

/** @param {{ name: string, blocks: number, url?: string, size?: number }} ref @param {Uint8Array | undefined} bytes @param {HardImage | null} now the disk in the Apple, whose fetched pieces will do when it's the same one */
export function hardFrom(ref, bytes, now) {
	const same = now?.from instanceof RangeBlocks && now.from.url === ref.url ? now.from : null;
	return new HardImage(ref.name, same ?? (ref.url ? new RangeBlocks(ref.url, ref.size ?? 0) : new MemoryBlocks(bytes ?? new Uint8Array(0))), ref.blocks);
}
