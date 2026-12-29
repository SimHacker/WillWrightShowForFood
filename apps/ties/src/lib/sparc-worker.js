// The SPARCstation page's machine, off the page's thread: the cabinet's SPARCstation 1
// (packages/cabinet/src/sparc, SPARCSTATION.md) booting SunOS 4.1.3 or Solaris 2.1 from the disk
// image MAME boots, drawing its frame buffers into the canvases the page hands over, and taking
// the page's keys and mouse as a Type 5 keyboard and a Sun mouse.
//
// The disk is read in 64 KB chunks with HTTP Range requests, each the moment the machine reads
// it, with a synchronous request, which a worker may make and which the ESP needs, since a SCSI
// command is answered inside an instruction. A fetched chunk, and the PROM, NVRAM, FCode and
// snapshot, are appended to a cache in the browser's origin private file system (sparc-cache.js)
// and read back on the next visit. What a machine booted from the disk writes is appended to a
// separate log (sparc-overlay.js) and played back on the next boot, which checks the file
// systems as after a power cut. A machine started from a snapshot keeps no log: the snapshot
// holds the kernel's memory, and writes from another visit would not match it.
//
// Speed: `rate` keeps the machine's time to wall time times the rate, 1 the model's own pace (an
// SS1's 20 MHz, an SS2's 40), Infinity flat out, the start. Flat out, the instructions run as fast
// as they can and idle time passes at the wall clock's pace (the board's `idleBudget`): SunOS's
// idle loop is found, and the worker sleeps through it, so a machine with nothing to do costs
// almost nothing. With `skip` the idle loop jumps to the next timer instead, and the machine's
// clock races, except for a second after a key or a mouse button, since the window system times
// double clicks by that clock (a held key keeps the wall clock's pace anyway, `keysDown`).
//
// A start with `snapshot` set, a zip from the work directory, loads that machine instead of booting.
// `disks` lists each disk with its SCSI target: 3 is the boot disk (sd0), 1 the NeWS
// workstation's source disk (sd1). Each has its own cache and its own log.
//
// Each screen, one a frame buffer by slot, is drawn only while it has a view: a canvas the page
// hands over with `view`, in the page, in an outline node, or in a window of its own
// (node-window.js). A canvas cannot be taken back once handed over, so each place a screen goes
// makes a new one and sends it with a new `id`; `unview` with an older id is a place already
// left, and is ignored. A new view is drawn whole. A screen with no view costs nothing to draw.
//
// In: { type: 'start', system, model ('ss1' or 'ss2'), cards: [{ kind, fcode }], desktop, ram, disks: [{ id, url }], prom, nvram, snapshot }, with a card
// for each SBus slot from 1, the first the console, and desktop the slots (from 0) that one window
// system spans left to right, whose x `moveTo` runs across; { type: 'view', slot, id,
// canvas }, { type: 'unview', slot, id }, { type: 'key', code,
// down }, { type: 'allUp' }, { type: 'mouse', dx, dy } (pointer lock's motion), { type: 'moveTo',
// x, y } (the browser's cursor, without), { type: 'button', n, down }, { type: 'speed', rate, skip },
// { type: 'flush' }, { type: 'snapshot', id }, { type: 'restore', bytes }, { type: 'inspect' },
// { type: 'ttya', text } and { type: 'ttyb', text } (bytes for the serial ports' receivers),
// { type: 'listen', port } (connections to that port of Titan's address, 192.168.60.1, go to the
// page as calls), { type: 'dial', port } (Titan connects to that port of the guest, and the
// connection goes to the page as a call, or dialFailed { port, why }), { type: 'callWrite', id,
// text } and { type: 'callClose', id },
// { type: 'quiet', on } (what the guest sends a player who left is acknowledged, not reset),
// { type: 'rsh', id, command } (run on the guest as root, answered by rshDone { id, status, output }),
// { type: 'peek', from, count, ctx, fetch } (words through the MMU, `ctx` null for the current
// context, `fetch` for instructions, which come from the PROM in the boot state), { type: 'mmu', ctx },
// { type: 'symbols' }, { type: 'sunos' }. The symbols are /vmunix's on the boot disk's root, read
// once, through a device that refuses writes, as the disk is now (a file the kernel has in its
// buffers and not yet written is as it was); they count only if the kernel in memory says the
// version /vmunix does. Solaris's kernel is not an a.out, and has none.
// Out: phase ({ text }), tty ({ text }, what the machine sends on ttya), ttyb ({ text }, and on
// ttyb), call ({ id, port, remote }, a connection to a port the page listens on), callData
// ({ id, text }), callClosed ({ id, why }), stats, audio ({ samples }),
// cursor ({ slot, x, y }, the OpenWindows cursor found on that screen) and warp ({ x, y }, moved by a program, on the desktop), snapshot
// ({ id, bytes, cycles }), error ({ message }), inspect (the pointer, the mouse and the cursor
// watch as they are, for a test driving the page), mem ({ from, ctx, fetch, words, cpu }, a word
// null where nothing is mapped), mmu ({ ctx, context, contexts, runs }), symbols ({ values, names,
// note }: a Uint32Array and the names joined by newlines, or no values and a note why) and sunos
// ({ procs, stats }, null each before the kernel's tables are there), for the panels.
import { Adapter, Bwtwo, Cgthree, GUEST_IP, SS1, SS2, ScsiDisk, SunKeyboard, SunMouse, Sun4c, aoutSymbolsRead, loadSun4cZip, reachableIn, saveSun4c, saveSun4cZip, run as rshRun, sunosProcs, sunosStats } from '@wwsff/cabinet/sparc';
import { Ufs, partitionDevice, readLabel } from '@wwsff/sunos-ufs';
import { TitanWeb, columns, frameBufferPicture, machinesReport, since, size, sunosReport } from '@wwsff/cabinet/titan';
import { cacheName, chunkRecord, headerBytes, readCache } from './sparc-cache.js';
import { HEADER, RECORD, overlayName, readOverlay, recordBytes } from './sparc-overlay.js';
import { CursorWatch, Pointer } from './sparc-pointer.js';
import { Tape, sumOf } from '@wwsff/cabinet/stream';
import { MemoryStore, packZip } from '@wwsff/cabinet';

const CHUNK = 65536;
const SLICE_MS = 12;
/**
 * How long after a key or a mouse button idle time keeps the wall clock's pace, with `skip`: a
 * double click's second press is timed by the machine's clock. Pointer motion does not count;
 * the browser's cursor resting on the screen sends it all the time.
 */
const PACE_AFTER_INPUT_MS = 1000;
const FRAME_MS = 16;
const STATS_MS = 500;
const WIDTH = 1152;
const HEIGHT = 900;

/** @param {any} msg @param {Transferable[]} [transfer] */
const post = (msg, transfer) => postMessage(msg, { transfer });

/** A disk image over HTTP, a SCSI block device: chunks fetched on first read, writes kept here. */
class RangeDisk {
	/** @param {string} url @param {number} size */
	constructor(url, size) {
		this.url = url;
		this.blocks = Math.floor(size / 512);
		/** @type {Map<number, Uint8Array>} */
		this.chunks = new Map();
		/** @type {Map<number, Uint8Array>} */
		this.written = new Map();
		/** @type {OverlayLog | null} */
		this.overlay = null;
		/** @type {ChunkCache | null} */
		this.cache = null;
		this.bytes = 0;
	}

	/** @param {number} c */
	chunk(c) {
		const have = this.chunks.get(c);
		if (have) return have;
		const x = new XMLHttpRequest();
		x.open('GET', this.url, false);
		x.responseType = 'arraybuffer';
		x.setRequestHeader('Range', `bytes=${c * CHUNK}-${(c + 1) * CHUNK - 1}`);
		x.send();
		if (x.status !== 206) throw new Error(`${this.url} answered ${x.status} to a range request`);
		const bytes = new Uint8Array(x.response);
		this.chunks.set(c, bytes);
		this.bytes += bytes.length;
		this.cache?.append(c, bytes);
		return bytes;
	}

	/** @param {number} lba @param {number} count @param {Uint8Array} into */
	read(lba, count, into) {
		if (lba + count > this.blocks) return false;
		for (let i = 0; i < count; i++) {
			const block = lba + i;
			const kept = this.written.get(block);
			if (kept) {
				into.set(kept, i * 512);
				continue;
			}
			const at = block * 512;
			const bytes = this.chunk(Math.floor(at / CHUNK));
			const slice = bytes.subarray(at % CHUNK, (at % CHUNK) + 512);
			if (slice.length !== 512) return false;
			into.set(slice, i * 512);
		}
		return true;
	}

	/** @param {number} lba @param {Uint8Array} data */
	write(lba, data) {
		const count = data.length / 512;
		if (lba + count > this.blocks) return false;
		for (let i = 0; i < count; i++) {
			const block = data.slice(i * 512, (i + 1) * 512);
			this.written.set(lba + i, block);
			this.overlay?.note(lba + i, block);
		}
		return true;
	}

	/** The blocks written since the image, for a snapshot. */
	writtenBlocks() {
		return this.written;
	}

	/** Replaces those blocks. Each is copied, so the snapshot's buffer stays as it was. */
	setWrittenBlocks(blocks) {
		this.written.clear();
		for (const [lba, b] of blocks) this.written.set(lba, b.slice());
	}
}

/**
 * The log of blocks written to one disk, held open for the life of the worker. Records are
 * appended, and flushed about once a second so a reload keeps them.
 */
class OverlayLog {
	constructor() {
		/** @type {FileSystemSyncAccessHandle | null} */
		this.handle = null;
		this.size = 0;
		/** @type {{ lba: number, block: Uint8Array }[]} */
		this.pending = [];
		this.lastFlush = 0;
		this.kept = false;
	}

	/** @param {string} name @returns {Promise<Map<number, Uint8Array>>} */
	async open(name) {
		try {
			const root = await navigator.storage.getDirectory();
			const dir = await root.getDirectoryHandle('cabinet-sparc-disks', { create: true });
			const file = await dir.getFileHandle(name, { create: true });
			const handle = await file.createSyncAccessHandle();
			const size = handle.getSize();
			const buf = new Uint8Array(size);
			if (size) handle.read(buf, { at: 0 });
			const blocks = readOverlay(buf);
			const valid = blocks.size ? 4 + Math.floor((size - 4) / RECORD) * RECORD : size >= 4 && buf[0] === HEADER[0] && buf[1] === HEADER[1] && buf[2] === HEADER[2] && buf[3] === HEADER[3] ? 4 : 0;
			if (valid !== size) handle.truncate(valid);
			if (!valid) {
				handle.write(HEADER, { at: 0 });
				handle.flush();
				this.size = 4;
			} else this.size = valid;
			this.handle = handle;
			this.kept = true;
			navigator.storage.persist?.();
			return blocks;
		} catch {
			return new Map();
		}
	}

	/** @param {number} lba @param {Uint8Array} block */
	note(lba, block) {
		if (this.kept) this.pending.push({ lba, block });
	}

	/** Writes what is pending and keeps nothing more: the disk now belongs to a loaded snapshot. */
	stop() {
		this.flush(true);
		this.kept = false;
		try {
			this.handle?.close();
		} catch {
			/* Already closed. */
		}
		this.handle = null;
	}

	/**
	 * Removes a log. A snapshot restores the kernel's memory as it was saved, and blocks written
	 * after it on another visit disagree with that memory: SunOS panics with "freeing free frag".
	 * @param {string} name
	 */
	static async forget(name) {
		try {
			const root = await navigator.storage.getDirectory();
			const dir = await root.getDirectoryHandle('cabinet-sparc-disks', { create: true });
			await dir.removeEntry(name);
		} catch {
			/* No log, or storage forbidden. */
		}
	}

	/** @param {boolean} [force] */
	flush(force) {
		if (!this.handle || !this.pending.length) return;
		const now = performance.now();
		if (!force && now - this.lastFlush < 1000 && this.pending.length < 64) return;
		try {
			for (const rec of this.pending) {
				const bytes = recordBytes(rec.lba, rec.block);
				this.size += this.handle.write(bytes, { at: this.size });
			}
			this.pending.length = 0;
			this.handle.flush();
			this.lastFlush = now;
		} catch {
			this.kept = false;
			this.pending.length = 0;
			this.handle = null;
		}
	}
}

/**
 * Fetched pack bytes, held open for the life of the worker. Records are appended and flushed
 * about once a second. A file whose header is not this pack's is replaced.
 */
class ChunkCache {
	/**
	 * @param {FileSystemSyncAccessHandle} handle
	 * @param {Map<number, Uint8Array>} chunks
	 * @param {number} end
	 * @param {number} fileSize
	 */
	constructor(handle, chunks, end, fileSize) {
		this.handle = handle;
		this.chunks = chunks;
		this.end = end;
		this.fileSize = fileSize;
		/** @type {{ index: number, bytes: Uint8Array }[]} */
		this.pending = [];
		this.lastFlush = 0;
		this.kept = true;
	}

	/**
	 * @param {string} name
	 * @param {{ sha: string, size: number, chunkSize: number }} expect
	 * @returns {Promise<ChunkCache | null>}
	 */
	static async open(name, expect) {
		try {
			const root = await navigator.storage.getDirectory();
			const dir = await root.getDirectoryHandle('cabinet-sparc-cache', { create: true });
			const file = await dir.getFileHandle(name, { create: true });
			const handle = await file.createSyncAccessHandle();
			navigator.storage.persist?.();
			const size = handle.getSize();
			const buf = new Uint8Array(size);
			if (size) handle.read(buf, { at: 0 });
			const parsed = size ? readCache(buf, expect) : null;
			if (parsed) return new ChunkCache(handle, parsed.chunks, size, parsed.size);
			handle.truncate(0);
			if (expect.size > 0 && expect.chunkSize > 0) {
				const head = headerBytes(expect.sha, expect.size, expect.chunkSize);
				handle.write(head, { at: 0 });
				handle.flush();
				return new ChunkCache(handle, new Map(), head.length, expect.size);
			}
			return new ChunkCache(handle, new Map(), 0, 0);
		} catch {
			return null;
		}
	}

	/** @param {{ sha: string, size: number, chunkSize: number }} expect */
	reset(expect) {
		const head = headerBytes(expect.sha, expect.size, expect.chunkSize);
		this.handle.truncate(0);
		this.handle.write(head, { at: 0 });
		this.handle.flush();
		this.chunks = new Map();
		this.end = head.length;
		this.fileSize = expect.size;
		this.pending.length = 0;
	}

	/** @param {number} index @param {Uint8Array} bytes */
	append(index, bytes) {
		if (!this.kept) return;
		this.chunks.set(index, bytes);
		this.pending.push({ index, bytes });
	}

	/** @param {boolean} [force] */
	flush(force) {
		if (!this.kept || !this.pending.length) return;
		const now = performance.now();
		if (!force && now - this.lastFlush < 1000 && this.pending.length < 32) return;
		try {
			for (const rec of this.pending) {
				const bytes = chunkRecord(rec.index, rec.bytes);
				this.end += this.handle.write(bytes, { at: this.end });
			}
			this.pending.length = 0;
			this.handle.flush();
			this.lastFlush = now;
		} catch {
			this.kept = false;
			this.pending.length = 0;
		}
	}
}

/** The pack's sha1 sidecar, or '' when the server has none. @param {string} url */
async function shaOf(url) {
	try {
		const res = await fetch(`${url}.sha1`);
		if (!res.ok) return '';
		const hex = (await res.text()).trim().split(/\s+/)[0] ?? '';
		return /^[0-9a-fA-F]{40}$/.test(hex) ? hex.toLowerCase() : '';
	} catch {
		return '';
	}
}

/** @param {string} url */
async function bytesOf(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${url}: ${res.status}`);
	return new Uint8Array(await res.arrayBuffer());
}

/** A whole file from the cache, or from the network the first time. @param {string} url @param {string} sha */
async function cachedBytes(url, sha) {
	const cache = await ChunkCache.open(cacheName(url, sha, 0), { sha, size: 0, chunkSize: 0 });
	const hit = cache?.chunks.get(0);
	if (hit && cache && hit.length === cache.fileSize && cache.fileSize > 0) return hit;
	const bytes = await bytesOf(url);
	if (cache) {
		cache.reset({ sha, size: bytes.length, chunkSize: bytes.length });
		cache.append(0, bytes);
		cache.flush(true);
	}
	return bytes;
}

/** @param {string} url */
async function sizeOf(url) {
	const res = await fetch(url, { headers: { Range: 'bytes=0-0' } });
	const total = /\/(\d+)$/.exec(res.headers.get('Content-Range') ?? '');
	await res.body?.cancel();
	if (res.status !== 206 || !total) throw new Error(`${url} does not answer range requests (${res.status})`);
	return Number(total[1]);
}

/** @type {Sun4c | null} */
let m = null;
/** The machine's network adapter, plugged into the LANCE and bridged to the switch SharedWorker. */
const net = new Adapter();
/** Titan's web on port 80, http://titan/ to the guest's browsers (VIRTUAL-NETWORK.md, "Titan's web"). */
const web = new TitanWeb(net);
/** What the page started the machine with, for Titan's machines page. @type {any} */
let started = null;
/** The machine's speed over the last stats interval, as a multiple of its own clock. */
let lastSpeed = 0;
/** What a screen is, for Titan's pages. @param {number} i */
const screenTitle = (i) => `${cards[i] instanceof Cgthree ? 'cgthree, 1152 by 900, 8-bit color' : 'bwtwo, 1152 by 900, monochrome'}, in SBus slot ${i + 1}${i === 0 ? ', the console' : ''}${desktop.includes(i) ? ', on the desktop' : ''}`;
web.add(
	machinesReport(() => {
		const sun = m;
		if (!sun) return [];
		return [
			{
				name: web.names[0] ?? 'player0',
				summary: () => {
					const s = sun.cpu.cycles / sun.model.clock;
					return `${sun.model.name}, ${sun.model.clock / 1e6} MHz, ${started?.ram ?? '?'} MB, ${cards.length} screen${cards.length === 1 ? '' : 's'}\n${since(s * 1000)} of its time, lately at ${lastSpeed.toFixed(2)} times its own speed`;
				},
				blocks: () => {
					const s = sun.cpu.cycles / sun.model.clock;
					return [
						{
							heading: 'The machine',
							pre: columns(
								[
									['model', sun.model.name],
									['CPU clock', `${sun.model.clock / 1e6} MHz`],
									['memory', `${started?.ram ?? '?'} MB`],
									['system', started?.system ?? '?'],
									['started from', started?.snapshot ? `the snapshot ${started.snapshot.split('/').pop()}` : 'its disk, booted']
								],
								[0, 1]
							)
						},
						{
							heading: 'Its time',
							pre: columns(
								[
									['cycles', sun.cpu.cycles],
									['its time', `${since(s * 1000)} (${s.toFixed(1)} seconds)`],
									['lately', `${lastSpeed.toFixed(2)} times its own speed`],
									['pace', rate === Infinity ? 'flat out' : `${rate} times its own speed`],
									['idle time', skip ? 'skipped to the next timer' : "kept to the wall clock's pace"]
								],
								[0, 1]
							)
						},
						{
							heading: 'Disks',
							table: {
								head: ['target', 'image', 'size', 'fetched', 'written', 'kept'],
								rows: disks.map((d, i) => [diskIds[i] ?? '?', d.url.split('/').pop() ?? d.url, size(d.blocks * 512), size(d.bytes), `${d.written.size} blocks`, d.overlay?.kept ? 'yes' : 'no']),
								left: [1]
							}
						},
						{ p: 'A disk is fetched 64K at a time, the moment the machine reads it, and kept in the browser. What the machine writes is kept apart, in a log played back on the next boot, unless it started from a snapshot.' }
					];
				},
				screens: () => cards.map((c, i) => ({ name: String(i + 1), title: screenTitle(i), picture: () => frameBufferPicture(c) }))
			}
		];
	})
);
web.add(sunosReport(() => (m ? { m, syms: readSymbols(), note: symbolsNote } : null)));
/** Connections to the ports the page listens on at Titan's address, by call id: SimCity's 7777. @type {Map<number, import('@wwsff/cabinet/sparc').Conn>} */
const calls = new Map();
/** @type {Set<number>} */
const listening = new Set();
let lastCall = 0;
/** Listens on `port` of Titan's TCP; each connection goes to the page as a call. @param {number} port */
function listenForPage(port) {
	if (listening.has(port)) return;
	listening.add(port);
	net.tcp.listen(port, (c) => callForPage(c, port));
}
/** Gives a connection to the page as a call. @param {import('@wwsff/cabinet/sparc').Conn} c @param {number} port */
function callForPage(c, port) {
	const id = ++lastCall;
	calls.set(id, c);
	post({ type: 'call', id, port, remote: c.remote });
	c.read((text) => post({ type: 'callData', id, text }));
	c.closed((why) => {
		calls.delete(id);
		post({ type: 'callClosed', id, why });
	});
}
/** The fleet's addresses, as `a.b.c.d` strings, pushed from the switch, for the adapter to proxy-ARP from. @type {Set<string>} */
let members = new Set();
/** This fleet's player number in its room, and the players whose channels are open, from the switch. */
let player = 0;
/** @type {Set<number>} */
let players = new Set([0]);

/** /vmunix's symbols from the boot disk's root, read once, if they are the running kernel's. */
function readSymbols() {
	if (!m) return null;
	if (fileSymbols === undefined) fileSymbols = readVmunix();
	if (!fileSymbols) return null;
	if (kernelMatches) return fileSymbols;
	const version = /** @type {import('@wwsff/cabinet/sparc').Symbol} */ (fileSymbols.get('_version'));
	let said = '';
	for (let i = 0; i < 8; i += 4) {
		const w = m.peek(version.value + i);
		if (w == null) break;
		for (let b = 24; b >= 0; b -= 8) said += String.fromCharCode((w >>> b) & 0xff);
	}
	kernelMatches = said.startsWith('SunOS');
	symbolsNote = kernelMatches ? `${fileSymbols.list.length} symbols from /vmunix` : "The kernel running is not the boot disk's /vmunix, or has not started yet.";
	return kernelMatches ? fileSymbols : null;
}

function readVmunix() {
	const disk = disks[diskIds.indexOf(3)] ?? disks[0];
	if (!disk) {
		symbolsNote = 'There is no boot disk to read /vmunix from.';
		return null;
	}
	const device = { blocks: disk.blocks, read: (/** @type {number} */ lba, /** @type {number} */ n, /** @type {Uint8Array} */ into) => disk.read(lba, n, into), write: () => false };
	try {
		const fs = new Ufs(partitionDevice(device, readLabel(device), 'a'));
		const ino = fs.lookup('/vmunix', true);
		if (ino == null) {
			symbolsNote = 'The boot disk has no /vmunix.';
			return null;
		}
		const syms = aoutSymbolsRead((at, n) => fs.readRange(ino, at, n));
		if (!syms?.get('_version')) {
			symbolsNote = '/vmunix has no symbols.';
			return null;
		}
		return syms;
	} catch (e) {
		symbolsNote = `The boot disk's root holds no SunOS 4 file system (${e instanceof Error ? e.message : e}).`;
		return null;
	}
}
/** The frame buffers, by slot from SBus slot 1: the first is the console. @type {(Bwtwo | Cgthree)[]} */
let cards = [];
/** @type {RangeDisk[]} */
let disks = [];
/** Each disk's sha1 by SCSI target, for a snapshot saved here. @type {Record<number, string | undefined>} */
let diskShas = {};
/** The SCSI target of each of `disks`. @type {number[]} */
let diskIds = [];
/** /vmunix's symbols: undefined before they are read, null if there are none. @type {import('@wwsff/cabinet/sparc').Symbols | null | undefined} */
let fileSymbols;
/** The kernel in memory said /vmunix's version: the symbols are its. */
let kernelMatches = false;
let symbolsNote = '';
const kbd = new SunKeyboard();
const mouse = new SunMouse();
/**
 * Each screen's view, while it has one, by slot. A screen with none costs nothing to draw: its
 * rows stay marked until a view comes, which draws it whole.
 * @type {({ ctx: OffscreenCanvasRenderingContext2D, id: number, image: ImageData, pixels: Uint32Array, palette: number } | null)[]}
 */
const views = [];

/**
 * The first screen with a view as a PNG a third its size, a snapshot's PICTURE.png (CARTRIDGES.md
 * §7a); null when no screen is shown.
 * @returns {Promise<Uint8Array | null>}
 */
async function screenPicture() {
	const shown = views.find((v) => !!v);
	if (!shown) return null;
	const full = new OffscreenCanvas(WIDTH, HEIGHT);
	full.getContext('2d')?.putImageData(shown.image, 0, 0);
	const small = new OffscreenCanvas(WIDTH / 3, HEIGHT / 3);
	const ctx = small.getContext('2d');
	if (!ctx) return null;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(full, 0, 0, small.width, small.height);
	return new Uint8Array(await (await small.convertToBlob({ type: 'image/png' })).arrayBuffer());
}

/**
 * Screen `slot` as a PNG at the frame buffer's own size, for Copy screen and Copy clip; null when
 * it has no view.
 * @param {number} slot @returns {Promise<Uint8Array | null>}
 */
async function screenPng(slot) {
	const shown = views[slot];
	if (!shown) return null;
	const canvas = new OffscreenCanvas(WIDTH, HEIGHT);
	canvas.getContext('2d')?.putImageData(shown.image, 0, 0);
	return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
}

/** @param {number} slot @param {number} id @param {OffscreenCanvas} canvas */
function view(slot, id, canvas) {
	const ctx = canvas.getContext('2d');
	if (!ctx) return;
	const image = views[slot]?.image ?? new ImageData(WIDTH, HEIGHT);
	const pixels = new Uint32Array(image.data.buffer);
	if (!views[slot]) pixels.fill(0xff000000);
	views[slot] = { ctx, id, image, pixels, palette: -1 };
	ctx.putImageData(image, 0, 0);
	cards[slot]?.dirty.fill(1);
	draw();
}

let rate = Infinity;
/** Flat out, idle time is skipped rather than kept to the wall clock. */
let skip = false;
/** When the page last sent a key or mouse event. */
let lastInput = -Infinity;
let lastLoop = 0;
/** The wall time and the machine's cycle count that the pace is measured from. */
let paceWall = 0;
let paceCycles = 0;
let tty = '';
let ttyb = '';
/** Bytes waiting for ttya's and ttyb's receivers, which hold three each. @type {number[]} */
const ttyaIn = [];
/** @type {number[]} */
const ttybIn = [];
let lastFrame = 0;
let lastStats = 0;
let statsCycles = 0;
let statsWall = 0;

/** @param {number} r */
function setRate(r) {
	const was = rate;
	rate = r;
	paceWall = performance.now();
	paceCycles = m?.cpu.cycles ?? 0;
	if (keysDown.size && was > 1 !== r > 1) heldNow();
}

/** A key or a button from the page: with `skip`, idle time keeps the wall clock's pace for a while. */
function touched() {
	lastInput = performance.now();
}

/**
 * The keys the page holds down. While any is, the machine runs no faster than the wall clock:
 * the boot PROM, SunOS's console and the window system repeat a key held past a delay timed by
 * the machine's clock, and faster than the wall a quick press is held long enough to repeat.
 * The page's "Keys at real speed" turns it off (`keyPace`).
 * @type {Set<number>}
 */
const keysDown = new Set();
let keyPace = true;
/** The wall time and the cycle count when the first of `keysDown` went down. */
let heldWall = 0;
let heldCycles = 0;

/** @param {number} code @param {boolean} down */
function keyHeld(code, down) {
	if (down && !keysDown.size) {
		heldWall = performance.now();
		heldCycles = m?.cpu.cycles ?? 0;
	}
	const was = keysDown.size > 0;
	if (down) keysDown.add(code);
	else keysDown.delete(code);
	if (was !== keysDown.size > 0) heldNow();
}

/** Tells the page whether a held key is keeping the machine to the wall clock now. */
function heldNow() {
	post({ type: 'held', on: keyPace && keysDown.size > 0 && rate > 1 });
}

const heard = new Float32Array(2048);

/** The codec's new samples, 8000 a second of machine time. Empty while nothing is playing. */
function pumpAudio() {
	if (!m) return;
	for (;;) {
		const n = m.audio.take(heard);
		if (!n) return;
		post({ type: 'audio', samples: heard.slice(0, n) });
		if (n < heard.length) return;
	}
}

/**
 * What reaches the Sun from its keyboard, mouse and serial ports goes through here, to be recorded
 * and played back (machine-tape.svelte.js), as the devices have it: the pointer's homing and
 * pacing are done by then. The network is not on the tape: what other machines send is theirs.
 */
const tape = new Tape({
	now: () => m?.cpu.cycles ?? 0,
	hz: () => m?.model.clock ?? 1,
	devices: {
		keyboard: { dialect: 'sun-type5', kinds: { down: (code) => (touched(), kbd.keyDown(Number(code))), up: (code) => kbd.keyUp(Number(code)) } },
		mouse: { dialect: 'sun-mouse', kinds: { move: (dx, dy) => (touched(), mouse.move(Number(dx), Number(dy))), button: (n, down) => mouse.button(Number(n), !!down) } },
		ttya: { dialect: 'serial', kinds: { text: (c) => m?.scc1.a.receive(String(c).charCodeAt(0)) } },
		ttyb: { dialect: 'serial', kinds: { text: (c) => m?.scc1.b.receive(String(c).charCodeAt(0)) } }
	},
	page: (id, json) => post({ type: 'tape', op: 'page', id, json }),
	ended: (s) => {
		// The Sun's pointer is wherever the recording left it: the next motion finds it again.
		pointer.est = null;
		post({ type: 'tape', op: 'ended', same: s.sum === undefined ? null : s.sum === sum() });
	}
});

/** The machine as it is, as a sum: SNAPSHOT.yml only names it. */
function sum() {
	const store = new MemoryStore();
	if (m) saveSun4c(store, m, 'sparc', diskShas);
	return sumOf(store.files, (path) => path === 'SNAPSHOT.yml');
}

/** The mouse as the pointer moves it: through the tape. */
const tapedMouse = {
	/** @param {number} dx @param {number} dy */
	move: (dx, dy) => void tape.put('mouse', 'move', dx, dy),
	/** @param {number} n @param {boolean} down */
	button: (n, down) => void tape.put('mouse', 'button', n, down ? 1 : 0),
	get moving() {
		return mouse.moving;
	}
};

/** What a person does to the machine while a recording plays ends it: the machine is theirs from here. */
const TAKES_OVER = new Set(['key', 'button', 'ttya', 'ttyb']);
function takeOver() {
	if (tape.mode !== 'playing') return;
	tape.stop();
	kbd.allUp();
	for (let n = 0; n < 3; n++) mouse.button(n, false);
	pointer.est = null;
	post({ type: 'tape', op: 'taken' });
}

/** The page's pointer as the mouse, and the cursor OpenWindows draws on the cgthree (sparc-pointer.js). */
const pointer = new Pointer(tapedMouse, () => (m ? m.cpu.cycles / m.model.clock : 0));
/**
 * The slots, from 0, that one window system runs on side by side, left to right (`start.desktop`):
 * the pointer's x runs across them. Empty for one screen.
 * @type {number[]}
 */
let desktop = [];
/** A cursor watch for each cgthree, by slot, since each keeps its own copy of the screen. @type {CursorWatch[]} */
const watches = [];
/** The watch that saw the cursor last, for `inspect`. */
let watch = new CursorWatch();

/** Whether the page has been told a screen's cursor is lost, by slot. @type {boolean[]} */
const lostSaid = [];

/** The cursor OpenWindows draws, looked for on a cgthree, before its rows are drawn. @param {Cgthree} fb @param {number} slot */
function watchCursor(fb, slot) {
	const i = desktop.indexOf(slot);
	if (desktop.length && i < 0) return;
	const left = Math.max(0, i) * WIDTH;
	const w = (watches[slot] ??= new CursorWatch());
	const est = pointer.est;
	const hint = est && est.x >= left && est.x < left + WIDTH ? { x: est.x - left, y: est.y } : null;
	const at = w.look(fb.vram, fb.dirty, hint, pointer.since);
	if (w.lost !== !!lostSaid[slot]) {
		lostSaid[slot] = w.lost;
		if (w.lost) post({ type: 'cursor', slot, lost: true });
	}
	if (!at) return;
	watch = w;
	pointer.saw(left + at.x, at.y, at.clean, at.picture);
	post({ type: 'cursor', slot, ...pointer.hot(at), clean: at.clean });
}

/** Where keys pressed on the page go, on the desktop: the Sun pointer's place when it last rested. @type {{ x: number, y: number } | null} */
let anchor = null;

/**
 * A machine just resumed is slow to answer its first mouse motion: the window system stops for
 * about eight seconds and drops most of what is sent meanwhile. So the mouse is moved a little to
 * and fro as soon as the machine runs, until the cursor is seen to move, which also teaches the
 * watch its picture. The page's own first motion ends it.
 */
const WARM_UPS = 60;
/** How far each way, in pixels: clear of the cursor's old place, so the watch sees two pictures. */
const WARM_BY = 48;
let warmUps = 0;
let warmAt = 0;
let warmSide = 1;
function warmPointer() {
	if (!warmUps) return;
	if (pointer.homing || pointer.target || pointer.buttons.length) warmUps = 0;
	else if (pointer.est) {
		// Seen to move: back to where it was, and done.
		if (warmSide < 0) pointer.moveBy(-WARM_BY, 0);
		warmUps = 0;
	} else if (!pointer.moving && !mouse.moving && pointer.now() >= warmAt) {
		pointer.send(WARM_BY * warmSide, 0);
		warmSide = -warmSide;
		warmAt = pointer.now() + 0.25;
		warmUps--;
	}
}

function pumpPointer() {
	warmPointer();
	if (pointer.pump() === 'warp' && pointer.est) post({ type: 'warp', ...pointer.est });
}

/** Copies the rows of video memory written since the last frame into each screen's view. */
function draw() {
	cards.forEach((fb, slot) => {
		const v = views[slot];
		if (v) drawCard(fb, v, slot);
	});
}

/** @param {Bwtwo | Cgthree} fb @param {NonNullable<(typeof views)[number]>} view @param {number} slot */
function drawCard(fb, view, slot) {
	const { ctx, image, pixels } = view;
	const dirty = fb.dirty;
	if (fb instanceof Cgthree && fb.dac.generation !== view.palette) {
		view.palette = fb.dac.generation;
		dirty.fill(1);
	}
	if (fb instanceof Cgthree) watchCursor(fb, slot);
	let lo = HEIGHT;
	let hi = -1;
	for (let y = 0; y < HEIGHT; y++) {
		if (!dirty[y]) continue;
		dirty[y] = 0;
		if (y < lo) lo = y;
		hi = y;
		const row = y * WIDTH;
		if (fb instanceof Cgthree) {
			const v = fb.vram;
			const abgr = fb.dac.abgr;
			for (let x = 0; x < WIDTH; x++) pixels[row + x] = abgr[v[row + x]];
		} else {
			const v = fb.vram;
			const w0 = row >> 5;
			for (let w = 0; w < WIDTH / 32; w++) {
				const bits = v[w0 + w];
				const at = row + w * 32;
				for (let b = 0; b < 32; b++) pixels[at + b] = (bits << b) < 0 ? 0xff000000 : 0xffffffff;
			}
		}
	}
	if (hi >= 0) ctx.putImageData(image, 0, 0, 0, lo, WIDTH, hi - lo + 1);
}

function stats(now) {
	if (!m || now - lastStats < STATS_MS) return;
	const cycles = m.cpu.cycles;
	lastSpeed = (cycles - statsCycles) / m.model.clock / Math.max(0.001, (now - statsWall) / 1000);
	post({
		type: 'stats',
		model: m.model.name,
		seconds: cycles / m.model.clock,
		speed: lastSpeed,
		chunks: disks.reduce((n, d) => n + d.chunks.size, 0),
		bytes: disks.reduce((n, d) => n + d.bytes, 0),
		written: disks.reduce((n, d) => n + d.written.size, 0),
		kept: disks.length > 0 && disks.every((d) => d.overlay?.kept),
		rate,
		leds: kbd.leds
	});
	post({ net: 'adapter', counts: { ...net.counts } });
	lastStats = now;
	statsCycles = cycles;
	statsWall = now;
}

/** Bytes into a serial port's receiver, as many as it has room for. @param {string} name @param {{ receive: (b: number) => boolean }} port @param {number[]} bytes */
function feed(name, port, bytes) {
	while (bytes.length && port.receive(/** @type {number} */ (bytes[0]))) tape.log(name, 'text', String.fromCharCode(/** @type {number} */ (bytes.shift())));
}

function loop() {
	if (!m) return;
	try {
		const start = performance.now();
		const until = start + SLICE_MS;
		const paced = rate === Infinity ? Infinity : paceCycles + ((start - paceWall) / 1000) * m.model.clock * rate;
		const limit = keyPace && keysDown.size ? Math.min(paced, heldCycles + ((start - heldWall) / 1000) * m.model.clock) : paced;
		if (rate === Infinity && (!skip || start - lastInput < PACE_AFTER_INPUT_MS)) {
			const held = m.idleBudget === Infinity ? 0 : m.idleBudget;
			m.idleBudget = Math.min(m.model.clock / 50, held + ((start - lastLoop) / 1000) * m.model.clock);
		} else m.idleBudget = Infinity;
		m.idleHeld = false;
		lastLoop = start;
		while (performance.now() < until && m.cpu.cycles < limit && !m.cpu.errorMode && !m.idleHeld) {
			const from = m.cpu.cycles;
			const to = tape.until(from + Math.min(200_000, limit - from));
			if (to > from) m.run(to - from);
			tape.poll();
			if (tape.mode === 'playing') continue;
			pumpPointer();
			feed('ttya', m.scc1.a, ttyaIn);
			feed('ttyb', m.scc1.b, ttybIn);
		}
		// Behind by more than a second (a tab in the background): let the pace go rather than race.
		if (rate !== Infinity && paced - m.cpu.cycles > m.model.clock) setRate(rate);
		if (m.cpu.errorMode) {
			post({ type: 'error', message: `The CPU stopped in error mode (trap ${m.cpu.errorTT.toString(16)}).` });
			m = null;
			return;
		}
		const now = performance.now();
		if (tty) {
			post({ type: 'tty', text: tty });
			tty = '';
		}
		if (ttyb) {
			post({ type: 'ttyb', text: ttyb });
			ttyb = '';
		}
		if (now - lastFrame >= FRAME_MS) {
			draw();
			pumpAudio();
			lastFrame = now;
		}
		stats(now);
		for (const d of disks) {
			d.overlay?.flush();
			d.cache?.flush();
		}
		setTimeout(loop, m.cpu.cycles >= limit || m.idleHeld ? 4 : 0);
	} catch (e) {
		post({ type: 'error', message: e instanceof Error ? e.message : String(e) });
		m = null;
	}
}

/** @param {{ system: string, model: 'ss1' | 'ss2', cards: { kind: 'cgthree' | 'bwtwo', fcode: string }[], desktop?: number[], ram: number, disks: { id: number, url: string }[], prom: string, nvram: string, snapshot?: string }} start */
async function boot(start) {
	// A disk the address or a private code put in a spare slot (2 or 0) is optional: one that is
	// not there, or a wrong code, is left out with a word, and the machine starts without it.
	const optional = (/** @type {{ id: number }} */ d) => d.id === 2 || d.id === 0;
	const there = await Promise.all(start.disks.map((d) => (optional(d) ? sizeOf(d.url).then(() => true, () => false) : true)));
	const dropped = start.disks.filter((d, i) => !there[i]);
	if (dropped.length) {
		post({ type: 'phase', text: `No disk at ${dropped.map((d) => d.url.replace(/^.*\/packs\/sparc\//, '')).join(', ')}: starting without it` });
		start = { ...start, disks: start.disks.filter((d, i) => there[i]) };
	}
	started = start;
	post({ type: 'phase', text: 'Fetching the boot PROM, the NVRAM and the frame buffer PROM' });
	const listed = [start.prom, start.nvram, ...start.cards.map((c) => c.fcode), ...start.disks.map((d) => d.url), start.snapshot].filter((url) => !!url);
	/** @type {Record<string, string>} */
	const shas = {};
	await Promise.all(listed.map(async (url) => (shas[url] = await shaOf(url))));
	const fcodes = await Promise.all(start.cards.map((c) => cachedBytes(c.fcode, shas[c.fcode] ?? '')));
	const [prom, nvram, ...sizes] = await Promise.all([
		cachedBytes(start.prom, shas[start.prom] ?? ''),
		cachedBytes(start.nvram, shas[start.nvram] ?? ''),
		...start.disks.map((d) => sizeOf(d.url))
	]);
	disks = start.disks.map((d, i) => new RangeDisk(d.url, sizes[i] ?? 0));
	diskShas = Object.fromEntries(start.disks.map((d) => [d.id, shas[d.url] || undefined]));
	diskIds = start.disks.map((d) => d.id);
	fileSymbols = undefined;
	kernelMatches = false;
	for (const disk of disks) {
		const sha = shas[disk.url] ?? '';
		const size = disk.blocks * 512;
		const cache = await ChunkCache.open(cacheName(disk.url, sha, size), { sha, size, chunkSize: CHUNK });
		if (!cache) continue;
		disk.cache = cache;
		for (const [index, bytes] of cache.chunks) {
			disk.chunks.set(index, bytes);
			disk.bytes += bytes.length;
		}
	}
	const cached = disks.reduce((n, d) => n + d.bytes, 0);
	if (cached) post({ type: 'phase', text: `Disk cache has ${Math.round(cached / 1e6)} MB from last time` });
	/** @type {(ScsiDisk | null)[]} */
	const scsi = [];
	start.disks.forEach((d, i) => (scsi[d.id] = new ScsiDisk(/** @type {RangeDisk} */ (disks[i]))));
	for (let id = 0; id < scsi.length; id++) scsi[id] ??= null;
	cards = start.cards.map((c, i) => (c.kind === 'bwtwo' ? new Bwtwo(fcodes[i]) : new Cgthree(fcodes[i])));
	desktop = (start.desktop ?? []).filter((slot) => cards[slot] instanceof Cgthree);
	pointer.width = WIDTH * Math.max(1, desktop.length);
	m = new Sun4c({
		model: start.model === 'ss2' ? SS2 : SS1,
		rom: prom,
		nvram,
		ramMB: start.ram,
		epoch: Math.floor(Date.now() / 1000),
		scsi,
		sbus: cards,
		keyboard: kbd,
		mouse
	});
	m.scc1.a.port = { tx: (b) => (tty += String.fromCharCode(b & 0x7f)) };
	// ttyb is 8 bits as sent; its text has parity in bit 7, which the page drops.
	m.scc1.b.port = { tx: (b) => (ttyb += String.fromCharCode(b & 0xff)) };
	// The cabinet's adapter on the LANCE: the router at 192.168.60.1, and 1:1 NAT to the switch
	// (VIRTUAL-NETWORK.md). The switch is a SharedWorker; the page bridges these `net` messages to
	// it (sparc-switch.js). Its frames to other machines go up as transferred ArrayBuffers.
	const sun = m;
	net.toGuest = (f) => sun.receiveFrame(f);
	net.uplink = (packet) => post({ net: 'frame', packet: packet.buffer }, [packet.buffer]);
	net.reachable = (ip) => reachableIn(ip, members, player, players);
	net.player = () => player;
	m.plug(net);
	post({ net: 'join' });
	if (start.snapshot) {
		post({ type: 'phase', text: 'Loading the saved machine' });
		await loadSun4cZip(m, await cachedBytes(start.snapshot, shas[start.snapshot] ?? ''), diskShas);
		warmUps = WARM_UPS;
	}
	m.setTime(Date.now() / 1000);
	if (start.snapshot) for (const disk of disks) await OverlayLog.forget(overlayName(disk.url, start.snapshot, shas[disk.url]));
	else {
		post({ type: 'phase', text: 'Opening the saved disk writes' });
		for (const disk of disks) {
			const overlay = new OverlayLog();
			const prior = await overlay.open(overlayName(disk.url, '', shas[disk.url]));
			for (const [lba, block] of prior) disk.written.set(lba, block);
			disk.overlay = overlay;
		}
	}
	// Shorter than a real character, so the serial console's text arrives promptly. Set after a
	// snapshot load, which puts the saved character time back.
	m.scc1.txCycles = 40;
	setRate(rate);
	post({ type: 'phase', text: '' });
	loop();
}

onmessage = (e) => {
	const msg = e.data;
	// From the switch SharedWorker, bridged by the page (sparc-switch.js).
	if (msg.net === 'frame') return void net.deliverPacket(new Uint8Array(msg.packet));
	if (msg.net === 'joined' || msg.net === 'members') {
		if (msg.net === 'joined') net.address = msg.address;
		members = new Set(msg.members.map((/** @type {number[]} */ ip) => ip.join('.')));
		player = msg.player ?? 0;
		players = new Set(msg.players ?? [player]);
		return;
	}
	if (tape.mode === 'playing' && (msg.type === 'mouse' || msg.type === 'moveTo' || msg.type === 'anchor')) return;
	if (TAKES_OVER.has(msg.type) && (msg.type !== 'key' || msg.down)) takeOver();
	switch (msg.type) {
		case 'tape':
			if (msg.op === 'note') tape.note(msg.id, msg.json);
			else if (msg.op === 'stop') tape.stop();
			else if (msg.op === 'finish') {
				const stream = tape.finish();
				if (stream) stream.sum = sum();
				post({ type: 'taped', stream });
			}
			return;
		case 'start':
			boot(msg).catch((err) => post({ type: 'error', message: err instanceof Error ? err.message : String(err) }));
			return;
		case 'view':
			view(msg.slot, msg.id, msg.canvas);
			return;
		case 'unview':
			if (views[msg.slot]?.id === msg.id) views[msg.slot] = null;
			return;
		case 'key': {
			const go = () => {
				touched();
				keyHeld(msg.code, msg.down);
				tape.put('keyboard', msg.down ? 'down' : 'up', msg.code);
			};
			// A key pressed at the anchor waits for the pointer to get there (INPUT-PROFILES.md).
			if (msg.after && (pointer.moving || pointer.homing || pointer.buttons.length || pointer.later.length)) pointer.later.push(go);
			else go();
			return;
		}
		case 'keyboard':
			// Which keyboard the input stack's machine layer has: the layout byte it reports
			// (keyboards.yml's layout-code), read by the system when it asks, at boot.
			if (typeof msg.layout === 'number') kbd.layout = msg.layout & 0x3f;
			return;
		case 'anchor':
			// Where keys pressed on the page go: the Sun pointer's place, kept, and gone back to.
			if (msg.op === 'set') {
				// Kept once the pointer's motion has gone out: on a machine just resumed, the first
				// motion homes the pointer through a corner first, and until then where it is isn't known.
				const keep = () => {
					if (!pointer.est) return;
					anchor = { ...pointer.est };
					post({ type: 'anchor', ...anchor });
				};
				if (pointer.moving || pointer.homing || pointer.buttons.length || pointer.later.length || !pointer.est) pointer.later.push(keep);
				else keep();
			} else if (msg.op === 'go' && anchor) pointer.moveTo(anchor.x, anchor.y);
			return;
		case 'allUp':
			for (const code of keysDown) tape.put('keyboard', 'up', code);
			keysDown.clear();
			heldNow();
			if (tape.mode !== 'playing') kbd.allUp();
			return;
		case 'mouse':
			pointer.moveBy(msg.dx, msg.dy);
			return;
		case 'moveTo':
			if (msg.from && desktop.length) {
				// Across to another screen of the desktop: its watch looks for the same cursor.
				const to = desktop[Math.floor(msg.x / WIDTH)];
				const was = watches[desktop[Math.floor(msg.from.x / WIDTH)]];
				if (to !== undefined && was) (watches[to] ??= new CursorWatch()).adopt(was);
			}
			pointer.moveTo(msg.x, msg.y, { from: msg.from, over: msg.over });
			return;
		case 'button':
			touched();
			pointer.button(msg.n, msg.down);
			return;
		case 'inspect':
			post({ type: 'inspect', pointer: { ...pointer, mouse: undefined, now: pointer.now(), hotSpots: [...pointer.hotSpots] }, mouse: mouse.state(), at: watch.at, picture: watch.picture, rate });
			return;
		case 'peek': {
			if (!m) return;
			const ctx = msg.ctx ?? m.context;
			const words = [];
			for (let i = 0; i < msg.count; i++) words.push(m.peek((msg.from + i * 4) | 0, ctx, !!msg.fetch));
			const c = m.cpu;
			post({
				type: 'mem',
				from: msg.from,
				ctx,
				fetch: !!msg.fetch,
				words,
				cpu: { seconds: c.cycles / m.model.clock, pc: c.pc, npc: c.npc, psr: c.psr, wim: c.wim, tbr: c.tbr, y: c.y, regs: Array.from({ length: 32 }, (_, i) => c.reg(i)), boot: m.boot, context: m.context, contexts: m.model.ctxMask + 1 }
			});
			return;
		}
		case 'mmu': {
			if (!m) return;
			const ctx = msg.ctx ?? m.context;
			post({ type: 'mmu', ctx, context: m.context, contexts: m.model.ctxMask + 1, runs: m.mapOf(ctx) });
			return;
		}
		case 'symbols': {
			if (!m) return;
			const syms = readSymbols();
			if (!syms) {
				post({ type: 'symbols', values: null, names: '', note: symbolsNote });
				return;
			}
			const values = new Uint32Array(syms.list.map((x) => x.value));
			post({ type: 'symbols', values, names: syms.list.map((x) => x.name).join('\n'), note: symbolsNote }, [values.buffer]);
			return;
		}
		case 'sunos': {
			if (!m) return;
			const syms = readSymbols();
			const machine = m;
			post({ type: 'sunos', procs: syms ? sunosProcs(machine, syms) : null, stats: syms ? sunosStats(machine, syms) : null, note: symbolsNote });
			return;
		}
		case 'speed':
			skip = !!msg.skip;
			setRate(msg.rate);
			return;
		case 'ttya':
			for (const ch of msg.text) ttyaIn.push(ch.charCodeAt(0) & 0xff);
			return;
		case 'ttyb':
			for (const ch of msg.text) ttybIn.push(ch.charCodeAt(0) & 0xff);
			return;
		case 'listen':
			listenForPage(Number(msg.port));
			return;
		case 'quiet':
			net.quiet = !!msg.on;
			return;
		case 'rsh':
			rshRun(net.tcp, GUEST_IP.join('.'), String(msg.command)).then(
				(r) => post({ type: 'rshDone', id: msg.id, status: r.status, output: r.output }),
				(e) => post({ type: 'rshDone', id: msg.id, status: -1, output: String(e?.message ?? e) })
			);
			return;
		case 'dial':
			// A connection from Titan to a port on the guest, given to the page as a call: the NeWS
			// console's 2000. One that fails comes back as a call closed with its reason.
			net.tcp.connect(GUEST_IP.join('.'), Number(msg.port)).then(
				(c) => callForPage(c, Number(msg.port)),
				(e) => post({ type: 'dialFailed', port: Number(msg.port), why: String(e?.message ?? e) })
			);
			return;
		case 'callWrite':
			calls.get(msg.id)?.write(msg.text);
			return;
		case 'callClose':
			calls.get(msg.id)?.close();
			return;
		case 'keyPace':
			keyPace = !!msg.on;
			heldNow();
			return;
		case 'flush':
			for (const d of disks) {
				d.overlay?.flush(true);
				d.cache?.flush(true);
			}
			return;
		case 'snapshot':
			if (!m) return;
			if (msg.recording) {
				// The clock is set as `restore` sets it, so both runs start from the same second.
				tape.record(msg.recording, 'sun4c');
				m.setTime(tape.wall() / 1000);
			}
			Promise.all([saveSun4cZip(m, 'sparc', diskShas), screenPicture().catch(() => null)]).then(([bytes, picture]) =>
				post({ type: 'snapshot', id: msg.id, bytes, cycles: m.cpu.cycles, ...(picture ? { picture } : {}) })
			);
			return;
		case 'screenPng':
			screenPng(msg.slot).then(
				(png) => post({ type: 'screenPng', id: msg.id, png }),
				() => post({ type: 'screenPng', id: msg.id, png: null })
			);
			return;
		case 'restore':
			if (!m) return;
			for (const d of disks) d.overlay?.stop();
			kernelMatches = false;
			tape.stop();
			loadSun4cZip(m, msg.bytes).then(() => {
				m.setTime(Number(msg.recording?.from?.wall ?? Date.now()) / 1000);
				m.scc1.txCycles = 40;
				pointer.est = null;
				for (const w of watches) w?.reset();
				warmUps = WARM_UPS;
				warmSide = 1;
				for (const card of cards) card.dirty.fill(1);
				keysDown.clear();
				ttyaIn.length = ttybIn.length = 0;
				if (rate !== Infinity) setRate(rate);
				if (msg.recording) tape.play(msg.recording);
			});
			return;
	}
};
