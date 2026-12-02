// The SPARCstation page's machine, off the page's thread: the cabinet's SPARCstation 1
// (packages/cabinet/src/sparc, SPARCSTATION.md) booting SunOS 4.1.3 or Solaris 2.1 from the disk
// image MAME boots, drawing its frame buffer into the canvas the page hands over, and taking the
// page's keys and mouse as a Type 5 keyboard and a Sun mouse.
//
// The disk is read in 64 KB chunks with HTTP Range requests, each the moment the machine reads
// it, with a synchronous request, which a worker may make and which the ESP needs, since a SCSI
// command is answered inside an instruction. What the machine writes stays here, in memory.
//
// Speed: `rate` keeps the machine's time to wall time times the rate, 1 an SS1's own pace,
// Infinity flat out. In `auto` it runs flat out until the first key or mouse event and at the
// SS1's pace after, since the window system times key repeat and double clicks by the machine's
// clock.
//
// A start with `snapshot` set, a zip from the work directory, loads that machine instead of booting.
//
// In: { type: 'start', system, fb, ram, disk, prom, nvram, fcode, snapshot, canvas }, { type: 'key', code,
// down }, { type: 'allUp' }, { type: 'mouse', dx, dy }, { type: 'button', n, down },
// { type: 'speed', rate, auto }.
// Out: phase ({ text }), tty ({ text }, what the machine sends on ttya), stats, error ({ message }).
import { Bwtwo, Cgthree, SS1, ScsiDisk, SunKeyboard, SunMouse, Sun4c, loadSun4cZip } from '@wwsff/cabinet/sparc';

const CHUNK = 65536;
const SLICE_MS = 12;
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
			into.set(bytes.subarray(at % CHUNK, (at % CHUNK) + 512), i * 512);
		}
		return true;
	}

	/** @param {number} lba @param {Uint8Array} data */
	write(lba, data) {
		const count = data.length / 512;
		if (lba + count > this.blocks) return false;
		for (let i = 0; i < count; i++) this.written.set(lba + i, data.slice(i * 512, (i + 1) * 512));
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

/** @param {string} url */
async function bytesOf(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${url}: ${res.status}`);
	return new Uint8Array(await res.arrayBuffer());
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
/** @type {Bwtwo | Cgthree | null} */
let fb = null;
/** @type {RangeDisk | null} */
let disk = null;
const kbd = new SunKeyboard();
const mouse = new SunMouse();
/** @type {OffscreenCanvasRenderingContext2D | null} */
let ctx = null;
/** @type {ImageData | null} */
let image = null;
/** @type {Uint32Array | null} */
let pixels = null;
let palette = -1;

let rate = Infinity;
let auto = true;
/** The wall time and the machine's cycle count that the pace is measured from. */
let paceWall = 0;
let paceCycles = 0;
let tty = '';
let lastFrame = 0;
let lastStats = 0;
let statsCycles = 0;
let statsWall = 0;

/** @param {number} r */
function setRate(r) {
	rate = r;
	paceWall = performance.now();
	paceCycles = m?.cpu.cycles ?? 0;
}

/** Input from the page: in auto, the first slows the machine to its own pace. */
function touched() {
	if (auto && rate !== 1) setRate(1);
}

/** Copies the rows of video memory written since the last frame into the canvas. */
function draw() {
	if (!fb || !ctx || !image || !pixels) return;
	const dirty = fb.dirty;
	if (fb instanceof Cgthree && fb.dac.generation !== palette) {
		palette = fb.dac.generation;
		dirty.fill(1);
	}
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
	post({
		type: 'stats',
		seconds: cycles / SS1.clock,
		speed: (cycles - statsCycles) / SS1.clock / Math.max(0.001, (now - statsWall) / 1000),
		chunks: disk?.chunks.size ?? 0,
		bytes: disk?.bytes ?? 0,
		written: disk?.written.size ?? 0,
		rate,
		auto
	});
	lastStats = now;
	statsCycles = cycles;
	statsWall = now;
}

function loop() {
	if (!m) return;
	try {
		const start = performance.now();
		const until = start + SLICE_MS;
		const limit = rate === Infinity ? Infinity : paceCycles + ((start - paceWall) / 1000) * SS1.clock * rate;
		while (performance.now() < until && m.cpu.cycles < limit && !m.cpu.errorMode) {
			m.run(Math.min(200_000, limit - m.cpu.cycles));
		}
		// Behind by more than a second (a tab in the background): let the pace go rather than race.
		if (rate !== Infinity && limit - m.cpu.cycles > SS1.clock) setRate(rate);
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
		if (now - lastFrame >= FRAME_MS) {
			draw();
			lastFrame = now;
		}
		stats(now);
		setTimeout(loop, m.cpu.cycles >= limit ? 4 : 0);
	} catch (e) {
		post({ type: 'error', message: e instanceof Error ? e.message : String(e) });
		m = null;
	}
}

/** @param {{ system: string, fb: 'cgthree' | 'bwtwo', ram: number, disk: string, prom: string, nvram: string, fcode: string, canvas: OffscreenCanvas }} start */
async function boot(start) {
	post({ type: 'phase', text: 'Fetching the boot PROM, the NVRAM and the frame buffer PROM' });
	const [prom, nvram, fcode, size] = await Promise.all([bytesOf(start.prom), bytesOf(start.nvram), bytesOf(start.fcode), sizeOf(start.disk)]);
	disk = new RangeDisk(start.disk, size);
	fb = start.fb === 'bwtwo' ? new Bwtwo(fcode) : new Cgthree(fcode);
	ctx = start.canvas.getContext('2d');
	if (!ctx) throw new Error('No 2D context for the canvas.');
	image = ctx.createImageData(WIDTH, HEIGHT);
	pixels = new Uint32Array(image.data.buffer);
	pixels.fill(0xff000000);
	ctx.putImageData(image, 0, 0);
	m = new Sun4c({
		model: SS1,
		rom: prom,
		nvram,
		ramMB: start.ram,
		epoch: Date.UTC(1992, 0, 1) / 1000,
		scsi: [null, null, null, new ScsiDisk(disk)],
		sbus: [fb],
		keyboard: kbd,
		mouse
	});
	m.scc1.a.port = { tx: (b) => (tty += String.fromCharCode(b & 0x7f)) };
	if (start.snapshot) {
		post({ type: 'phase', text: 'Loading the saved machine' });
		await loadSun4cZip(m, await bytesOf(start.snapshot));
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
	switch (msg.type) {
		case 'start':
			boot(msg).catch((err) => post({ type: 'error', message: err instanceof Error ? err.message : String(err) }));
			return;
		case 'key':
			touched();
			if (msg.down) kbd.keyDown(msg.code);
			else kbd.keyUp(msg.code);
			return;
		case 'allUp':
			kbd.allUp();
			return;
		case 'mouse':
			touched();
			mouse.move(msg.dx, msg.dy);
			return;
		case 'button':
			touched();
			mouse.button(msg.n, msg.down);
			return;
		case 'speed':
			auto = !!msg.auto;
			setRate(msg.rate);
			return;
	}
};
