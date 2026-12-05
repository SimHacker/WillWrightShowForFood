// The SPARCstation busy-work benchmark (packages/cabinet/scripts/sparc-busy.mjs) in a browser's
// worker, served by the ties dev server (under /@fs/), which resolves the cabinet's imports. sparc-busy-chrome.mjs
// starts it. The files come from /packs/sparc/; the disk is read in 64 KB chunks with
// synchronous Range requests, as the page's worker reads it, and the chunks are kept, so the
// timed runs after the warm-up do not wait on the network.
import { busyRun } from './sparc-busy.mjs';

const PACKS = '/packs/sparc/';
const CHUNK = 65536;

/** @param {string} path */
const bytes = async (path) => new Uint8Array(await (await fetch(PACKS + path)).arrayBuffer());

/** @type {Map<number, Uint8Array>} */
const chunks = new Map();
let fetched = 0;

/** @param {number} c */
function chunk(c) {
	const have = chunks.get(c);
	if (have) return have;
	const x = new XMLHttpRequest();
	x.open('GET', PACKS + 'disks/sunos413.hd', false);
	x.responseType = 'arraybuffer';
	x.setRequestHeader('Range', `bytes=${c * CHUNK}-${(c + 1) * CHUNK - 1}`);
	x.send();
	const b = new Uint8Array(x.response);
	chunks.set(c, b);
	fetched += b.length;
	return b;
}

/** A block device over those chunks, with this run's writes in memory. @param {number} size */
function disk(size) {
	/** @type {Map<number, Uint8Array>} */
	const written = new Map();
	return {
		blocks: Math.floor(size / 512),
		/** @param {number} lba @param {number} count @param {Uint8Array} into */
		read(lba, count, into) {
			for (let i = 0; i < count; i++) {
				const w = written.get(lba + i);
				if (w) {
					into.set(w, i * 512);
					continue;
				}
				const at = (lba + i) * 512;
				into.set(chunk(Math.floor(at / CHUNK)).subarray(at % CHUNK, (at % CHUNK) + 512), i * 512);
			}
			return true;
		},
		/** @param {number} lba @param {Uint8Array} data */
		write(lba, data) {
			for (let i = 0; i < data.length / 512; i++) written.set(lba + i, data.slice(i * 512, (i + 1) * 512));
			return true;
		},
		writtenBlocks: () => written,
		/** @param {Map<number, Uint8Array>} blocks */
		setWrittenBlocks(blocks) {
			written.clear();
			for (const [lba, b] of blocks) written.set(lba, b.slice());
		}
	};
}

onmessage = async (e) => {
	const { runs, seconds } = e.data;
	try {
		const files = {
			rom: await bytes('roms/sun4_300/ss1v29.rom'),
			nvram: await bytes('nvram/sun4_60/timekpr'),
			fcode: await bytes('roms/sbus/sunw,501-1415.bin'),
			snapshot: await bytes('snaps/sunos413-shell.zip')
		};
		const head = await fetch(PACKS + 'disks/sunos413.hd', { headers: { Range: 'bytes=0-0' } });
		const size = Number(/\/(\d+)$/.exec(head.headers.get('Content-Range') ?? '')?.[1] ?? 0);
		for (let i = 0; i <= runs; i++) {
			const r = await busyRun({ ...files, blocks: disk(size), seconds });
			postMessage({ run: i, ...r, fetched });
		}
		postMessage({ done: true });
	} catch (err) {
		postMessage({ error: String(/** @type {Error} */ (err)?.stack ?? err) });
	}
};
