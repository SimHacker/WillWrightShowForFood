// The Apple ][+ on a Korz rung. The motherboard ROM, the Disk II ROM, and the character
// generator are the files in packages/cabinet/roms/apple2. A rung change carries the Apple
// across as a snapshot (korz/apple2/snapshot.ts): a new board on the new rung goes on where the
// old one was. A cartridge's chargen ROM replaces the character generator.
// A Videx Videoterm sits in slot 3, as in Don's Apple: PR#3 turns it on. Its 80 columns show
// on the page's second canvas while annunciator 0 is on and the Apple is in text mode.
// Hi-res color is one pixel per 14 MHz clock. Each of the seven bits lasts two
// clocks, and bit 7 delays that byte by one clock, so the two halves of a bit
// can be different colors. The palette is the scan renderer's.

import { APPLE_HZ } from '@wwsff/cabinet/angel';
import { Tape, sumOf } from '@wwsff/cabinet/stream';
import { hardFrom, hardRef, isHard, openHard } from './apple-hard-disk.js';
import { hushWhenHidden } from './hidden-hush.js';
import { MachineTape } from './machine-tape.svelte.js';
import { startedAfresh } from './snapshot-parent.js';
import {
	Apple2Plus,
	Apple2e,
	appleOf,
	paintIIe,
	textOf,
	COUT1,
	DiskII,
	HardDisk,
	HIRES_PALETTE,
	Korz6502,
	PASS_CYCLES,
	RangeBlocks,
	M6502,
	MemoryStore,
	ScreenTalk,
	Talk,
	Trace65,
	VIDEX_COLUMNS,
	VIDEX_PICTURE_HEIGHT,
	VIDEX_PICTURE_WIDTH,
	Mockingboard,
	Videx,
	glyphsFromRom,
	hiresLine,
	loadApple,
	parsePokes,
	saveApple,
	textRows
} from '@wwsff/cabinet/korz/apple2';
import { APPLE2_CALLS, APPLE2_REGIONS, switchWord, panelSeedBytes, panelSeedText, enoLayers, APPLE2_VOICES, Deltas, Tally } from '@wwsff/cabinet/dance';

/** The ROM routines the dance listens for, by entry address. */
const CALLS = new Map(APPLE2_CALLS.map((c) => [c.addr, c]));
import { BusDance, speedLoad } from './bus-dance.svelte.js';
import { block65Node, compiler65Node, dispatchNode, lister65, sea65Node, slots65 } from '@wwsff/cabinet/korz/inspect';
import { FRAME_BYTES, FRAME_HEIGHT, FRAME_WIDTH, appleKey } from '@wwsff/cabinet/microm8';
import eRomUrl from '../../../../packages/cabinet/roms/apple2/apple2e-enhanced.rom?url';
import eCharsUrl from '../../../../packages/cabinet/roms/apple2/apple2e-chr.rom?url';
import plusRomUrl from '../../../../packages/cabinet/roms/apple2/apple2plus.rom?url';
import diskRomUrl from '../../../../packages/cabinet/roms/apple2/diskii.rom?url';
import chargenRomUrl from '../../../../packages/cabinet/roms/apple2/chargen.rom?url';
import videxFirmwareUrl from '../../../../packages/cabinet/roms/apple2/videx-fw24.rom?url';
import videxCharsUrl from '../../../../packages/cabinet/roms/apple2/videx-chr.rom?url';

const BLACK = [0, 0, 0];
/**
 * The speeds the speaker plays at. Slower, its flips are a click per instruction, not a tone;
 * faster, the samples outrun the page's audio. Outside, the dance and the ROM calls still play.
 */
const SPEAKER_SPEEDS = { min: 0.01, max: 4 };
/**
 * The dance ducks under the speaker's own music: flips an Apple second, smoothed over about
 * DUCK_TAU seconds, above DUCK_ON fades it down, and it comes back once below DUCK_OFF. A tone
 * flips hundreds to thousands of times a second; footsteps and ticks are a few clicks, well
 * under, so they never duck it. The gap between the two keeps it from flapping.
 */
const DUCK_ON = 500;
const DUCK_OFF = 150;
const DUCK_TAU = 0.3;
/** The speaker cone's pull back to rest, per sample: a level held still is silence. */
const CONE = 0.995;
const WHITE = [0xf0, 0xf0, 0xf0];
const hiresByte = new Uint8Array(40);
const LORES = [
	[0, 0, 0],
	[148, 12, 125],
	[32, 54, 212],
	[194, 54, 255],
	[0, 118, 26],
	[128, 128, 128],
	[20, 140, 255],
	[174, 174, 255],
	[80, 80, 0],
	[255, 108, 0],
	[128, 128, 128],
	[255, 140, 255],
	[0, 203, 0],
	[220, 220, 0],
	[80, 255, 80],
	[255, 255, 255]
];

/** @param {import('@wwsff/cabinet/korz/apple2').Apple2Plus} board */
function modes(board) {
	const m = board.mode();
	const out = [];
	if (!m.graphics) out.push(m.page2 ? 'TXT2' : 'TEXT');
	else if (m.hires) out.push(m.page2 ? 'HGR2' : 'HGR');
	else out.push(m.page2 ? 'GR2' : 'GR');
	if (m.mixed) out.push('MIXED');
	return out;
}

/**
 * What the CPU and I/O panels show: the 6502's registers and the board's soft switches.
 * @param {import('@wwsff/cabinet/korz/apple2').M6502} cpu
 * @param {import('@wwsff/cabinet/korz/apple2').Apple2Plus} board
 */
function snapshot(cpu, board) {
	return { pc: cpu.pc, a: cpu.a, x: cpu.x, y: cpu.y, sp: cpu.s, p: cpu.p, cycles: board.cycles, modes: modes(board), switches: board.mode() };
}

/**
 * @param {Uint8Array} ram
 * @param {ReturnType<import('@wwsff/cabinet/korz/apple2').Apple2Plus['mode']>} mode
 * @param {Uint8Array} face
 * @param {Uint8ClampedArray} into
 * @param {boolean} flash
 */
function paint(ram, mode, face, into, flash) {
	for (let y = 0; y < FRAME_HEIGHT; y++) {
		const hires = mode.graphics && mode.hires && !(mode.mixed && y >= 160);
		const lores = mode.graphics && !mode.hires && !(mode.mixed && y >= 160);
		for (let col = 0; col < 40; col++) {
			let addr;
			if (hires) {
				const base = mode.page2 ? 0x4000 : 0x2000;
				addr = base + (y & 7) * 0x400 + ((y >> 3) & 7) * 0x80 + (y >> 6) * 0x28 + col;
			} else {
				const base = mode.page2 ? 0x800 : 0x400;
				const row = y >> 3;
				addr = base + (row & 7) * 0x80 + (row >> 3) * 0x28 + col;
			}
			const byte = ram[addr] ?? 0;
			const x0 = (y * FRAME_WIDTH + col * 14) * 4;
			if (hires) {
				hiresByte[col] = byte;
			} else if (lores) {
				const color = LORES[(y & 4 ? byte >> 4 : byte) & 0xf] ?? BLACK;
				for (let d = 0; d < 14; d++) {
					const at = x0 + d * 4;
					into[at] = color[0];
					into[at + 1] = color[1];
					into[at + 2] = color[2];
					into[at + 3] = 255;
				}
			} else {
				const inverse = byte < 0x40 || (byte < 0x80 && flash);
				const raw = face[(byte & 0x3f) * 8 + (y & 7)] ?? 0;
				let bits = raw;
				if (inverse) bits ^= 0x7f;
				for (let b = 0; b < 7; b++) {
					const on = (bits >> b) & 1;
					const color = on ? WHITE : BLACK;
					for (let d = 0; d < 2; d++) {
						const at = x0 + (b * 2 + d) * 4;
						into[at] = color[0];
						into[at + 1] = color[1];
						into[at + 2] = color[2];
						into[at + 3] = 255;
					}
				}
			}
		}
		if (hires) paintHires(y, into);
	}
}

/** One hi-res scan line, 560 pixels. The colors are `hiresLine`. */
function paintHires(y, into) {
	const colors = hiresLine(hiresByte);
	const row = y * FRAME_WIDTH * 4;
	for (let x = 0; x < FRAME_WIDTH; x++) {
		const color = HIRES_PALETTE[colors[x]] ?? BLACK;
		const at = row + x * 4;
		into[at] = color[0];
		into[at + 1] = color[1];
		into[at + 2] = color[2];
		into[at + 3] = 255;
	}
}

/**
 * @param {string} url
 * @param {number} bytes
 */
async function romFile(url, bytes) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`could not read ${url}`);
	const rom = new Uint8Array(await res.arrayBuffer());
	if (rom.length !== bytes) throw new Error(`${url} is ${rom.length} bytes; it is ${bytes}`);
	return rom;
}

/** Drive 2 is the hard disk. One with a `url` is read from there as it's wanted; one with neither is made blank, of `megabytes`.
 * @typedef {{ name: string, bytes?: Uint8Array, url?: string, megabytes?: number, drive: number, protect?: boolean, profile?: string }} DiskIn */
/** The hard disk's number among the drives, and its expansion slot, the first the Apple tries to boot. */
export const HARD = 2;
const HARD_SLOT = 7;
/** `?ram=`, in K: which RAM card a ][+ has. A megabyte is the biggest Legend made; 4 is as many as its switch can count. */
/** @type {Record<string, import('@wwsff/cabinet/korz/apple2').RamCard>} */
const RAM_CARDS = { 16: { select: 'apple', banks: 1 }, 128: { select: 'saturn', banks: 8 }, 1024: { select: 'legend', banks: 64 }, 4096: { select: 'legend', banks: 256 } };
/** @typedef {{ board: Apple2Plus, cpu: M6502, disk: DiskII, videx: Videx | null, mockingboard: Mockingboard, hard: HardDisk | null, inDrive: string[] }} Made */

/** What the page knows of a snapshot's disks and the cabinet doesn't: their names. */
const PAGE_FILE = 'page/apple.json';
/** A hard disk with no address, itself. */
const HARD_FILE = 'page/hard-disk.bin';
/** Where the disks put in during a recording are kept beside it, by number. */
const INSERTED = 'inserted/';

class KorzApple {
	/** @type {'compile' | 'switch' | 'resolve' | 'interpret'} */
	rung = 'compile';
	/** Which Apple the next board is. @type {'apple2plus' | 'apple2e'} */
	machine = $state('apple2plus');
	/** @type {'idle' | 'loading' | 'running' | 'error'} */
	phase = $state('idle');
	error = $state('');
	/** @type {string[]} */
	drives = $state(['', '', '']);
	/** The hard disk, as the page shows it. @type {{ name: string, blocks: number, volumes: number, picked: number[], fetched: number, written: number, kept: boolean, waiting: boolean } | null} */
	hard = $state(null);
	caps = $state(true);
	sound = $state(true);
	warp = $state(1);
	/** Trace pace: one instruction every this many ms, the views following; 0 runs by `warp`. */
	traceMs = 0;
	/** Held still: the frames go on, the 6502 doesn't, but for `stepOne`. */
	paused = $state(false);
	#traceOwed = 0;
	/** Pictures per game second while running flat out. 0 paints every animation frame. */
	picturesPerSecond = 0;
	locked = $state('');
	mouseStick = $state(false);
	gamepad = $state('');
	annunciators = $state(0);
	/** The panel's bytes at `$C041`–`$C04F`, as last read: what the program and the person have set. */
	panel = $state(/** @type {number[]} */ ([]));
	videxShowing = $state(false);
	mhz = $state(0);
	/** @type {ReturnType<typeof snapshot> | null} */
	status = $state(null);

	/** @type {import('@wwsff/cabinet/korz/apple2').Apple2Plus | null} */
	#board = null;
	/** @type {import('@wwsff/cabinet/korz/apple2').M6502 | null} */
	#cpu = null;
	/** @type {import('@wwsff/cabinet/korz/apple2').DiskII | null} */
	#disk = null;
	/** @type {{ rom: Uint8Array, slot: Uint8Array, chargen: Uint8Array, videxFirmware: Uint8Array, videxChars: Uint8Array, eRom: Uint8Array, eChars: Uint8Array } | null} */
	#rom = null;
	/** The Videx sits in slot 3 of every board, so PR#3 gives 80 columns. */
	#wantVidex = true;
	/** @type {import('@wwsff/cabinet/korz/apple2').Videx | null} */
	#videx = null;
	/** The Mockingboard is in slot 4 of every board: music for the games that look for one. */
	/** @type {import('@wwsff/cabinet/korz/apple2').Mockingboard | null} */
	#mockingboard = null;
	/** The hard disk, which outlives each board, and its writes' place in this browser. @type {import('@wwsff/cabinet/korz/apple2').HardImage | null} */
	#hardImage = null;
	/** @type {Awaited<ReturnType<typeof openHard>>['keeper']} */
	#keeper = null;
	/** @type {import('@wwsff/cabinet/korz/apple2').HardDisk | null} */
	#hard = null;
	#hardShownAt = 0;
	#left = new Float32Array(44100);
	#right = new Float32Array(44100);
	#videxPixels = new Uint8ClampedArray(VIDEX_PICTURE_WIDTH * VIDEX_PICTURE_HEIGHT * 4);
	#fields = 0;
	/** A cartridge's character ROM, in the motherboard socket's layout. Null uses the ][+ generator. */
	/** @type {Uint8Array | null} */
	#chargen = null;
	/** @type {(DiskIn | null)[]} */
	#images = [null, null];
	/** @type {number[]} */
	#keys = [];
	#pixels = new Uint8ClampedArray(FRAME_BYTES);
	#mark = 0;
	#last = 0;
	/** Cycle the speaker samples have been generated up to. */
	#heard = 0;
	/** The speaker's flips an Apple second, smoothed, and when it was last measured. */
	#busy = { rate: 0, at: 0 };
	/** The cone filter's last input and output, carried from one buffer to the next. */
	#cone = { x: 0, y: 0 };
	/** @type {{ ctx: AudioContext, out: AudioNode, gain: GainNode, next: number } | null} */
	#audio = null;
	#samples = new Float32Array(44100);
	/** @type {Promise<void> | null} */
	#booting = null;

	/**
	 * Reading aloud: 'printed' hears what passes COUT1, 'screen' reads the text rows showing,
	 * for a program that draws its own text. Each batch goes to `heard` (apple-reader.js says it).
	 * The step loop reads the plain field; the page reads the state.
	 */
	#reading = /** @type {'off' | 'printed' | 'screen'} */ ('off');
	#readingShown = $state(/** @type {'off' | 'printed' | 'screen'} */ ('off'));
	/** @type {((h: import('@wwsff/cabinet/korz/apple2').Heard) => void) | null} */
	heard = null;
	#talk = new Talk();
	#screenTalk = new ScreenTalk();
	#listenedAt = 0;

	get reading() {
		return this.#readingShown;
	}
	set reading(how) {
		this.#reading = how;
		this.#readingShown = how;
		this.#talk.clear();
		this.#screenTalk.clear();
	}

	/** @param {number} code a key that went to the Apple */
	#keyed(code) {
		if (this.#reading === 'printed') this.#talk.key(code, this.#board?.cycles ?? 0);
		else if (this.#reading === 'screen') this.#screenTalk.key(code);
	}

	/** What reading aloud has heard since last time, to `heard`. */
	#listen() {
		const board = this.#board;
		if (this.#reading === 'off' || !board) return;
		if (this.#reading === 'screen') {
			const m = board.mode();
			const rows = this.#rows(board, m.page2);
			this.#screenTalk.look(m.graphics ? rows.map((r, i) => (m.mixed && i >= 20 ? r : '')) : rows, board.cycles);
		}
		const h = this.#reading === 'screen' ? this.#screenTalk.take(board.cycles) : this.#talk.take(board.cycles);
		if (h.said.length || h.typed.length) this.heard?.(h);
	}

	get picture() {
		return { width: FRAME_WIDTH, height: FRAME_HEIGHT, data: this.#pixels };
	}

	/** The text rows on show; 80 characters each when the //e shows 80 columns. @param {import('@wwsff/cabinet/korz/apple2').Apple2Plus} board @param {boolean} page2 */
	#rows(board, page2) {
		return board instanceof Apple2e ? textOf(board) : textRows((a) => board.peek(a), page2 ? 0x800 : 0x400);
	}

	/** The 24 text rows on show, trimmed; in graphics, only a mixed screen's last four. @returns {string[]} */
	text() {
		const board = this.#board;
		if (!board) return [];
		const m = board.mode();
		const rows = this.#rows(board, m.page2);
		return m.graphics ? rows.map((r, i) => (m.mixed && i >= 20 ? r : '')) : rows;
	}

	seconds() {
		return (this.#board?.cycles ?? 0) / APPLE_HZ;
	}

	/** The KORZ panel's tree: the 6502's compiled blocks, its sea, and the dispatch methods. */
	korzRoots() {
		const cpu = this.#cpu;
		const out = [];
		const korz = cpu instanceof Korz6502 ? cpu : null;
		if (korz?.compiler) out.push(compiler65Node(korz.compiler, lister65(korz)));
		if (korz) out.push(sea65Node(korz));
		if (out.length) out.push(dispatchNode());
		else out.push({ id: 'none', label: 'No Korz structures', note: 'the switch-statement 6502 has none; pick a Korz level in the Emulator menu above' });
		return out;
	}

	/** @type {{ cpu: object, generation: number, seas: readonly import('@wwsff/cabinet/korz/inspect').SeaList[] } | null} */
	#seaLists = null;
	/** The Slots view: the slots that answer the opcode at the PC, the compiler's counts, the sea; null off Korz. */
	korzSlots() {
		const cpu = this.#cpu;
		if (!(cpu instanceof Korz6502)) return null;
		const kept = this.#seaLists;
		const view = slots65(cpu, kept && kept.cpu === cpu && kept.generation === cpu.sea.generation ? kept.seas : undefined);
		this.#seaLists = { cpu, generation: cpu.sea.generation, seas: view.seas };
		return view;
	}

	/** The compiled block that starts at the PC, if there is one. */
	korzFollow() {
		const cpu = this.#cpu;
		if (!(cpu instanceof Korz6502) || !cpu.compiler) return null;
		const b = cpu.compiler.list().find((x) => x.entry === (cpu.pc & 0xffff));
		return b ? block65Node(b, lister65(cpu)) : null;
	}

	async #ensureRom() {
		if (this.#rom) return;
		const [rom, slot, chargen, videxFirmware, videxChars, eRom, eChars] = await Promise.all([
			romFile(plusRomUrl, 0x3000),
			romFile(diskRomUrl, 0x100),
			romFile(chargenRomUrl, 64 * 8),
			romFile(videxFirmwareUrl, 0x400),
			romFile(videxCharsUrl, 0x800),
			romFile(eRomUrl, 0x4000),
			romFile(eCharsUrl, 0x1000)
		]);
		this.#rom = { rom, slot, chargen: glyphsFromRom(chargen), videxFirmware, videxChars, eRom, eChars };
	}

	/**
	 * Plug a character ROM into the motherboard socket, or pass null for the emulator's
	 * ][+ generator. `rom` is 64 glyphs of 8 bytes, low 7 bits, bit 0 at the left.
	 * @param {Uint8Array | null} rom
	 */
	set chargen(rom) {
		this.#chargen = rom ? glyphsFromRom(rom) : null;
	}

	/**
	 * What reaches the Apple from outside, on tape (packages/cabinet/src/stream/tape.ts), at the
	 * board's own cycle count. `#step` runs one instruction at a time close to an event, so each
	 * one goes in at the cycle it did.
	 */
	#reel = new Tape({
		now: () => this.#board?.cycles ?? 0,
		hz: () => APPLE_HZ,
		devices: {
			keyboard: { dialect: 'apple2-keyboard', kinds: {
				key: (byte) => this.#key(Number(byte) & 0x7f),
				buttons: (bits) => {
					if (this.#board) this.#board.buttons = Number(bits);
				},
				held: (down) => {
					if (this.#board instanceof Apple2e) this.#board.keyDown = !!down;
				}
			} },
			gameport: { dialect: 'apple2-gameport', kinds: {
				paddle: (n, value) => {
					if (this.#board) this.#board.paddles[Number(n)] = Number(value);
				}
			} },
			board: {
				dialect: 'apple2-board',
				kinds: {
					reset: () => {
						this.#board?.reset();
						this.#cpu?.reset();
					},
					flip: (bit) => (this.#board?.flip(Number(bit)), this.#readPanel()),
					panel: (...bytes) => (this.#board?.panel.set(bytes.map(Number)), this.#readPanel()),
					volume: (drive, volume) => this.#hard?.writeSwitch(4 + Number(drive), Number(volume)),
					insert: (drive, name, file, protect, profile) => {
						const bytes = this.#inserted.get(String(file));
						if (bytes) this.#putIn({ name: String(name), bytes: bytes.slice(), drive: Number(drive), protect: !!Number(protect), profile: String(profile) });
					}
				}
			}
		},
		page: (id, json) => this.tape.heard({ op: 'page', id, json }),
		ended: (stream) => this.tape.heard({ op: 'ended', same: stream.sum ? stream.sum === this.#sum() : null })
	});
	/** The disks put in during the recording in hand, by file. @type {Map<string, Uint8Array>} */
	#inserted = new Map();

	/** Recording and playing back (machine-tape.svelte.js). */
	tape = new MachineTape({
		begin: async (name) => {
			const { files } = this.snapshot();
			this.#inserted = new Map();
			this.#reel.record(name, this.machine);
			return { files };
		},
		finish: async () => {
			const stream = this.#reel.finish();
			if (stream) stream.sum = this.#sum();
			return stream;
		},
		extra: () => [...this.#inserted],
		play: async (files, recording) => {
			await this.#ensureRom();
			this.#inserted = new Map(files.filter(([path]) => path.startsWith(INSERTED)));
			this.#load(new Map(files));
			this.#reel.play(recording);
		},
		stop: () => this.#reel.stop(),
		note: (id, json) => this.#reel.note(id, json)
	});

	#sum() {
		return sumOf(this.snapshot().files, (path) => path === 'SNAPSHOT.yml');
	}

	/** The person did something to the Apple: a replay stops there, and the Apple is theirs. */
	#mine() {
		if (this.#reel.mode !== 'playing') return;
		this.#reel.stop();
		this.tape.heard({ op: 'taken' });
	}

	/** The board is about to be replaced: a recording ends here, and is kept; so does a replay. */
	#newBoard() {
		if (this.#reel.mode === 'recording') return this.tape.stop();
		else if (this.#reel.mode === 'playing') {
			this.#reel.stop();
			this.tape.dropped();
		}
	}

	/** The name of the disk the board's controller holds, by drive. */
	#inDrive = ['', ''];

	/** Keep what the drives have written, then build a new board on `rung` and reset. */
	#build() {
		if (!this.#rom) return;
		if (this.#disk) {
			for (let i = 0; i < 2; i++) {
				const cur = this.#images[i];
				// A boot may have put another disk in this drive: the old one's writes are not its.
				const written = cur && cur.name === this.#inDrive[i] ? this.#disk.image(/** @type {1 | 2} */ (i + 1)) : null;
				if (cur && written) this.#images[i] = { ...cur, bytes: written };
			}
		}
		this.#install(this.#make());
	}

	/** A new board on `rung` with the drives' disks in, reset, not yet the page's. @returns {Made} */
	#make() {
		const rom = this.#rom;
		if (!rom) throw new Error('The Apple has no ROMs yet.');
		const e = this.machine === 'apple2e';
		const board = e ? new Apple2e(rom.eRom) : new Apple2Plus(rom.rom);
		// Switches stay where they were flipped, as on a front panel: a reboot leaves them.
		if (this.#board) board.panel.set(this.#board.panel);
		else {
			const seed = urlSeed() ?? this.#seed;
			if (seed) board.panel.set(seed);
			for (const { addr, bytes } of urlPokes()) bytes.forEach((b, i) => board.poke(addr + i, b));
		}
		this.#seed = null;
		if (!e) board.installLanguageCard(RAM_CARDS[urlParam('ram') ?? ''] ?? RAM_CARDS[1024]);
		const disk = new DiskII(rom.slot);
		const inDrive = ['', ''];
		for (const image of this.#images) {
			if (!image) continue;
			disk.insert(/** @type {1 | 2} */ (image.drive + 1), image.bytes ?? new Uint8Array(143360), image.name);
			if (image.protect) disk.protect(/** @type {1 | 2} */ (image.drive + 1), true);
			inDrive[image.drive] = image.name;
		}
		board.plug(6, disk);
		// The //e has its own 80 columns, and their firmware is where slot 3's would be.
		const videx = this.#wantVidex && !e ? new Videx(rom.videxFirmware, rom.videxChars) : null;
		if (videx) board.plug(3, videx);
		const mockingboard = new Mockingboard();
		board.plug(4, mockingboard);
		const hard = this.#hardImage ? new HardDisk(this.#hardImage, HARD_SLOT, board) : null;
		if (hard) board.plug(HARD_SLOT, hard);
		const cpu = this.rung === 'switch' ? new M6502(board, e ? 'wdc65c02' : 'nmos') : new Korz6502(board, { korz: this.rung, after: 64, flavor: e ? 'wdc65c02' : 'nmos' });
		board.wire(cpu);
		cpu.reset();
		return { board, cpu, disk, videx, mockingboard, hard, inDrive };
	}

	/** Make it the page's Apple: its timing, picture, status and panel from where it is now. @param {Made} made */
	#install({ board, cpu, disk, videx, mockingboard, hard, inDrive }) {
		this.#board = board;
		this.#cpu = cpu;
		this.#disk = disk;
		this.#videx = videx;
		this.#mockingboard = mockingboard;
		this.#hard = hard;
		this.#showHard();
		this.#inDrive = inDrive;
		this.#mark = board.cycles;
		this.#heard = board.cycles;
		board.takeSpeaker();
		this.#paint();
		this.status = snapshot(cpu, board);
		this.annunciators = board.annunciators;
		this.#readPanel();
	}

	#showHard() {
		this.#hardShownAt = performance.now();
		const image = this.#hardImage;
		if (!image) {
			if (this.hard) this.hard = null;
			return;
		}
		const now = { name: image.name, blocks: image.blocks, volumes: image.volumes, picked: [...(this.#hard?.picked ?? [0, 1])], fetched: image.from instanceof RangeBlocks ? image.from.fetched : 0, written: image.written.size, kept: !!this.#keeper, waiting: !!this.#hard?.waiting };
		if (JSON.stringify(now) !== JSON.stringify(this.hard)) this.hard = now;
	}

	/** Put in the hard disk `entry` names, or take it out. The board is built again after. @param {DiskIn | null} entry */
	async #mount(entry) {
		await this.#keeper?.close();
		this.#keeper = this.#hardImage = null;
		if (!entry) return;
		const { image, keeper } = await openHard(entry);
		this.#hardImage = image;
		this.#keeper = keeper;
	}

	/** Another hard disk, or none, and the power off and on: the Apple boots from it if it can. @param {DiskIn | null} entry */
	async mountHard(entry) {
		if (this.phase !== 'running') {
			const entries = /** @type {DiskIn[]} */ (this.#images.filter((e) => e));
			return this.boot(entry ? [...entries, { ...entry, drive: HARD }] : entries);
		}
		this.#newBoard();
		await this.#mount(entry);
		this.reboot();
		this.drives = [this.drives[0], this.drives[1], entry?.name ?? ''];
	}

	/** Drop what's been written, here and in this browser, and boot the disk as it came. */
	async forgetHard() {
		const image = this.#hardImage;
		if (!image) return;
		await this.#keeper?.forget();
		const { from, name } = image;
		await this.mountHard(from instanceof RangeBlocks ? { name, url: from.url, drive: HARD } : from.blocks ? { name, bytes: /** @type {import('@wwsff/cabinet/korz/apple2').MemoryBlocks} */ (from).bytes, drive: HARD } : { name, megabytes: image.blocks / 2048, drive: HARD });
	}

	/** Show volume `volume` as the hard disk's drive 1 or 2 (0 or 1). ProDOS sees it at the next access. @param {number} drive @param {number} volume */
	pickVolume(drive, volume) {
		if (!this.#hard) return;
		this.#mine();
		this.#reel.put('board', 'volume', drive, volume);
		this.#showHard();
	}

	/** The whole hard disk as a file, with what's been written. */
	async savedHard() {
		return (await this.#hardImage?.bytes()) ?? null;
	}

	/** Bring `panel` and the dance's twist up to date with the board's bits. */
	#readPanel() {
		const bits = this.#board?.panel;
		if (!bits) return;
		if (bits.some((b, i) => b !== this.panel[i])) this.panel = [...bits];
		this.dance.switches = switchWord(bits);
	}

	/** A music seed waiting for the first board. @type {Uint8Array | null} */
	#seed = null;

	/** Set all 15 panel bytes, a cartridge's or a pasted music seed, now or on the first board. @param {Uint8Array} bytes */
	seedPanel(bytes) {
		this.#panelBefore = null;
		if (!this.#board) {
			this.#seed = bytes.slice();
			return;
		}
		this.#mine();
		this.#reel.put('board', 'panel', ...bytes);
	}

	/** The person flips panel bit `n`, 0 to 119: `$C041` holds bits 0–7, bit 0 its low bit. @param {number} n */
	flip(n) {
		if (!this.#board) return;
		this.#mine();
		this.#reel.put('board', 'flip', n);
	}

	/** @param {import('@wwsff/cabinet/korz/apple2').Apple2Plus} board */
	#plugVidex(board) {
		const rom = this.#rom;
		if (!rom) return;
		this.#videx = new Videx(rom.videxFirmware, rom.videxChars);
		board.plug(3, this.#videx);
	}

	#paint() {
		const board = this.#board;
		const face = this.#chargen ?? this.#rom?.chargen;
		if (!board || !face) return;
		const flash = ((Date.now() / 500) | 0) % 2 === 0;
		if (board instanceof Apple2e) paintIIe(board, this.#rom.eChars, this.#pixels, flash, WHITE, BLACK, HIRES_PALETTE, LORES);
		else paint(board.ram, board.mode(), face, this.#pixels, flash);
		const showing = !!this.#videx && Videx.showing(board.annunciators, board.graphics);
		if (showing) this.#videx?.paint(this.#videxPixels, this.#fields++, WHITE, BLACK);
		if (this.videxShowing !== showing) this.videxShowing = showing;
	}

	#pump() {
		const board = this.#board;
		if (!board || !this.#keys.length || board.key & 0x80) return;
		this.#reel.put('keyboard', 'key', (this.#keys.shift() ?? 0) | 0x80);
	}

	/** A key reaches the keyboard's latch. @param {number} code */
	#key(code) {
		this.#board?.press(code);
		this.#keyed(code);
	}

	/** The instructions run, while the memory panel's trace view shows them; null otherwise. */
	#trace = /** @type {Trace65 | null} */ (null);
	#ring = new Trace65();

	/** The trace records only while asked: a compiled block runs as one step, so recording steps one instruction at a time. @param {boolean} on */
	tracing(on) {
		this.#trace = on ? this.#ring : null;
	}
	get trace() {
		return this.#ring;
	}
	/** The byte at `addr` with no bus cycle: soft switches are not touched, the panel and RAM and ROM are read. @param {number} addr */
	peek(addr) {
		return this.#board?.peek(addr & 0xffff) ?? 0;
	}
	/** The 6502's PC now, or -1 before a board. */
	get pc() {
		return this.#cpu?.pc ?? -1;
	}

	/** @param {number} limit */
	#step(limit) {
		const cpu = this.#cpu;
		const board = this.#board;
		if (!cpu || !board || board.cycles >= limit || this.#hard?.waiting) return;
		const playing = this.#reel.mode === 'playing';
		if (playing) limit = this.#reel.until(limit);
		const trace = this.#trace;
		if (trace) {
			const pc = cpu.pc;
			trace.record(pc, board.peek(pc), board.peek((pc + 1) & 0xffff), board.peek((pc + 2) & 0xffff), cpu.a, cpu.x, cpu.y, cpu.p, cpu.s);
		}
		const compiled = 'compiler' in cpu && !!cpu.compiler;
		const alone = compiled && (trace || this.traceMs > 0 || limit - board.cycles <= PASS_CYCLES);
		if (alone) cpu.one();
		else if (compiled) cpu.step(cpu.cycles + (limit - board.cycles) - PASS_CYCLES);
		else cpu.step();
		if (this.#reading === 'printed' && cpu.pc === COUT1) this.#talk.print(cpu.a, board.cycles, board.key >= 0x80);
		// A lone instruction runs no block, so it counts where its PC lands.
		if (this.dance.on && (!compiled || alone)) {
			this.#dancePcs.add(cpu.pc);
			if (CALLS.has(cpu.pc)) this.#callPcs.add(cpu.pc);
		}
		if (playing) this.#reel.poll();
		else this.#pump();
	}

	/**
	 * The bus dance: the 6502's blocks (or, without a compiler, where its PC was), the Disk II's
	 * head while the motor runs, and the speaker's click rate, over a diesel engine that throbs
	 * faster with the speed and opens up with Applesoft's free memory.
	 */
	dance = new BusDance(APPLE2_VOICES, 'diesel');
	constructor() {
		this.dance.regions = APPLE2_REGIONS;
	}
	#danceBlocks = new Deltas();
	#callBlocks = new Deltas();
	#callPcs = new Tally();
	#callsAt = -Infinity;
	#dancePcs = new Tally();
	#danceHead = -1;
	#danceClicks = 0;
	#danceAt = { cycles: 0, ms: 0 };
	/** Which prompt the Apple was at, at the last frame, or null. */
	#dancePrompt = /** @type {Prompt | null | undefined} */ (null);
	#followPrompts = $state(true);
	/** The panel as it was before a prompt's seed went in; null when no prompt's seed is in. */
	#panelBefore = /** @type {Uint8Array | null} */ (null);

	/**
	 * Whether the music follows the Apple's prompts: each prompt's style, riff and panel seed
	 * (PROMPT_MUSIC, PROMPT_PANELS). Off, they leave the music and the panel alone, for a game
	 * that brings its own seed. Turned off, the panel gets back what the prompt's seed replaced.
	 */
	get followPrompts() {
		return this.#followPrompts;
	}
	set followPrompts(on) {
		if (on === this.#followPrompts) return;
		this.#followPrompts = on;
		if (on) this.#dancePrompt = undefined;
		else this.#promptPanel(null);
	}

	/**
	 * What the person set at each prompt, kept as they leave it: the panel's seed and the dance's
	 * style, tempo and tracks. Coming back to the prompt brings them back instead of its own.
	 * @type {Partial<Record<Prompt, { seed: string, style: string, bpm: number, loops: number }>>}
	 */
	#promptKept = keptPromptMusic();

	/** Whether any prompt has music the person set, which forgetPromptMusic gives back. */
	promptMusicKept = $state(Object.keys(keptPromptMusic()).length > 0);

	/** Leaving prompt `mode`: keep what is playing as its music, unless it is the prompt's own. @param {Prompt} mode */
	#keepPromptMusic(mode) {
		const board = this.#board;
		if (!board) return;
		const now = { seed: panelSeedText(board.panel), ...this.dance.settings };
		const own = PROMPT_MUSIC[mode];
		if (now.seed === PROMPT_PANELS[mode] && now.style === own.style && now.bpm === own.bpm && now.loops === enoLayers(own.loops)) delete this.#promptKept[mode];
		else this.#promptKept[mode] = now;
		this.#savePromptMusic();
	}

	#savePromptMusic() {
		this.promptMusicKept = Object.keys(this.#promptKept).length > 0;
		try {
			if (this.promptMusicKept) localStorage.setItem(PROMPT_KEPT, JSON.stringify(this.#promptKept));
			else localStorage.removeItem(PROMPT_KEPT);
		} catch {
			/* Storage forbidden: kept until the page goes. */
		}
	}

	/** Every prompt back to its own music; the one the Apple is at changes now. */
	forgetPromptMusic() {
		this.#promptKept = {};
		this.#savePromptMusic();
		if (this.#followPrompts) this.#dancePrompt = undefined;
	}

	/** Put prompt `mode`'s seed in the panel, or with null put back what it replaced. @param {Prompt | null} mode */
	#promptPanel(mode) {
		const board = this.#board;
		// While a recording plays, the panel is what the recording says it was.
		if (!board || this.#reel.mode === 'playing') return;
		const seed = mode ? panelSeedBytes(this.#promptKept[mode]?.seed ?? PROMPT_PANELS[mode]) : null;
		if (seed) {
			this.#panelBefore ??= board.panel.slice();
			this.#reel.put('board', 'panel', ...seed);
		} else if (this.#panelBefore) {
			this.#reel.put('board', 'panel', ...this.#panelBefore);
			this.#panelBefore = null;
		}
	}

	/**
	 * Each prompt has its own song: Applesoft's sunny, another while an Applesoft program runs,
	 * Integer BASIC's techno in C minor, the Monitor's (CALL -151) dark and industrial, and
	 * Forth's Dorian walk, each with its own riff and drums, which go when the Apple leaves its
	 * prompts for a program of its own. The two BASICs keep one tempo: they differ in key, riff
	 * and instruments. A BASIC program's length is a watched track and the harmony's depth: as it
	 * gets longer, the pad reaches an octave down, then two. The Monitor is as deep as it goes.
	 * What the person sets at a prompt stays with it (#promptKept).
	 */
	#danceWatched() {
		const board = this.#board;
		if (!board) return [];
		const at = this.#promptAt(board);
		if (at.mode !== this.#dancePrompt && this.#followPrompts) {
			if (this.#dancePrompt) this.#keepPromptMusic(this.#dancePrompt);
			this.dance.mode(at.mode ? PROMPT_MUSIC[at.mode] : { riff: null });
			const kept = at.mode ? this.#promptKept[at.mode] : undefined;
			if (kept) this.dance.apply(kept);
			this.#promptPanel(at.mode);
		}
		this.#dancePrompt = at.mode;
		if (at.mode === null) return [];
		this.dance.depth = at.mode === 'monitor' ? 1 : at.mode === 'forth' ? 0.5 : Math.log2(Math.max(1, at.length / 32)) / 7;
		return at.mode === 'monitor' || at.mode === 'forth' ? [] : [{ name: 'program', value: at.length }];
	}

	/**
	 * The prompt, as `prompt` reads it from PROMPT ($33), or Forth's: on the Videx, the cursor's
	 * row or the one above it ending in Forth's "Ok.". Forth holds while a word runs, until a
	 * ROM prompt that $33 agrees with starts the cursor's row.
	 * @param {Apple2Plus} board
	 */
	#promptAt(board) {
		const rom = prompt(board.ram);
		const card = this.#videx;
		if (!card || !Videx.showing(board.annunciators, board.graphics)) return rom;
		const rows = card.text();
		const y = Math.floor(((card.cursor - card.start) & 0x7ff) / VIDEX_COLUMNS);
		const row = (/** @type {number} */ i) => (rows[i] ?? '').trimEnd();
		const mark = { applesoft: ']', running: ']', integer: '>', monitor: '*' };
		if (rom.mode && row(y).startsWith(mark[rom.mode])) return rom;
		if (/Ok\.$/.test(row(y)) || /Ok\.$/.test(row(y - 1)) || this.#dancePrompt === 'forth') return { mode: /** @type {Prompt} */ ('forth'), length: 0 };
		return rom;
	}

	/**
	 * The ROM routines entered since the last beat (APPLE2_CALLS). Compiled, a call is a run of
	 * the block that starts at the routine, since a JSR's target starts a block; stepped, it is
	 * the PC landing on the entry.
	 */
	#danceCalls() {
		const cpu = this.#cpu;
		const compiler = cpu && 'compiler' in cpu ? cpu.compiler : null;
		const pcs = this.#callPcs.take();
		const hits = compiler
			? [...this.#callBlocks.step(compiler.list().flatMap((b) => (CALLS.has(b.entry) ? [/** @type {[number, number]} */ ([b.entry, b.runs])] : []))), ...pcs]
			: pcs;
		// After a gap (the dance just turned on, the tab came back) the counts are history, not news.
		const ms = performance.now();
		const fresh = ms - this.#callsAt > 1000;
		this.#callsAt = ms;
		if (fresh) return [];
		return hits.flatMap((h) => {
			const c = CALLS.get(h.key);
			return c ? [{ name: c.name, calls: h.weight, sound: c.sound }] : [];
		});
	}

	#danceHits() {
		const cpu = this.#cpu;
		const board = this.#board;
		const disk = this.#disk;
		const compiler = cpu && 'compiler' in cpu ? cpu.compiler : null;
		const head = disk?.head ?? 0;
		const moved = head !== this.#danceHead;
		this.#danceHead = head;
		const clicks = (board?.speakerClicks ?? 0) - this.#danceClicks;
		this.#danceClicks = board?.speakerClicks ?? 0;
		return {
			'6502': compiler
				? [...this.#danceBlocks.step(compiler.list().map((b) => /** @type {[number, number]} */ ([b.entry, b.retired]))), ...this.#dancePcs.take()]
				: this.#dancePcs.take(),
			disk: disk?.motor ? [{ key: head, weight: moved ? 4 : 1 }] : [],
			speaker: clicks > 0 ? [{ key: Math.round(Math.log2(clicks)), weight: clicks }] : []
		};
	}

	#danceGauges() {
		const board = this.#board;
		const ms = performance.now();
		const cycles = board?.cycles ?? 0;
		const ratio = (cycles - this.#danceAt.cycles) / Math.max(1, ms - this.#danceAt.ms) / (APPLE_HZ / 1000);
		this.#danceAt = { cycles, ms };
		return { load: speedLoad(ratio), fill: board ? applesoftFree(board.ram) : 0 };
	}

	/** One instruction, then held still. */
	stepOne() {
		const board = this.#board;
		if (!board) return;
		this.paused = true;
		this.#step(board.cycles + 1);
		this.#heard = board.cycles;
		this.#paint();
	}

	/** @param {number} [_now] */
	#run(_now) {
		const board = this.#board;
		if (!board) return;
		// The frame's own timestamp is already late by the time this runs, and a budget
		// measured from it does no work at all. Measure the slice from now.
		const start = performance.now();
		const budget = start + 12;
		const dt = this.#last ? Math.min(50, start - this.#last) : 1000 / 60;
		this.#last = start;
		if (this.#hard && start - this.#hardShownAt > 400) this.#showHard();
		if (this.paused) {
			this.#traceOwed = 0;
			this.#heard = board.cycles;
			this.#listenForMusic(0);
			this.#paint();
			return;
		}
		if (this.traceMs > 0) {
			this.#traceOwed = Math.min(this.#traceOwed + dt, 4 * this.traceMs);
			while (this.#traceOwed >= this.traceMs) {
				this.#traceOwed -= this.traceMs;
				this.#step(board.cycles + 1);
			}
			this.#paint();
			this.#speak();
			return;
		}
		if (this.picturesPerSecond > 0) {
			const span = APPLE_HZ / this.picturesPerSecond;
			if (this.#mark <= board.cycles) this.#mark = board.cycles + span;
			while (performance.now() < budget && board.cycles < this.#mark && !this.#hard?.waiting) this.#step(this.#mark);
			if (board.cycles >= this.#mark) {
				this.#paint();
				this.#mark += span;
			}
			this.#speak();
			return;
		}
		const end = board.cycles + Math.round((APPLE_HZ * Math.max(this.warp, 0) * dt) / 1000);
		while (performance.now() < budget && board.cycles < end && !this.#hard?.waiting) this.#step(end);
		this.#paint();
		this.#speak();
	}

	/**
	 * Open the page's audio. Browsers start sound only after a click or key.
	 */
	listen() {
		if (this.#audio) {
			if (this.#audio.ctx.state === 'suspended') this.#audio.ctx.resume();
			return;
		}
		if (typeof AudioContext === 'undefined') return;
		const ctx = new AudioContext();
		hushWhenHidden(ctx);
		const highpass = ctx.createBiquadFilter();
		highpass.type = 'highpass';
		highpass.frequency.value = 20;
		const gain = ctx.createGain();
		gain.gain.value = 0.3 * this.#volume;
		highpass.connect(gain).connect(ctx.destination);
		this.#audio = { ctx, out: highpass, gain, next: 0 };
	}

	/**
	 * Mix the cassette output (`$C020`, what SAVE writes) into the speaker, as a tape recorder's
	 * monitor would. Recording to and playing from devices and files is still to come.
	 */
	hearTape = $state(false);

	#volume = 1;
	/** The speaker's loudness, 0 to 1, on top of the page's own level. */
	get volume() {
		return this.#volume;
	}
	set volume(v) {
		this.#volume = v;
		if (this.#audio) this.#audio.gain.gain.value = 0.3 * v;
	}

	/** Duck the dance while the speaker plays tones, not clicks. @param {number} rate flips an Apple second */
	#listenForMusic(rate) {
		const now = performance.now() / 1000;
		const dt = Math.min(1, Math.max(0, now - this.#busy.at));
		this.#busy.at = now;
		this.#busy.rate += (rate - this.#busy.rate) * (1 - Math.exp(-dt / DUCK_TAU));
		if (!this.dance.ducked && this.#busy.rate > DUCK_ON) this.dance.duck(true);
		else if (this.dance.ducked && this.#busy.rate < DUCK_OFF) this.dance.duck(false);
	}

	/**
	 * Turn the speaker flips since last time into samples and queue them. Slower than the Apple,
	 * the samples are stretched to the time that passed, so each flip is a click when it comes.
	 */
	#speak() {
		const board = this.#board;
		if (!board) return;
		const flips = board.takeSpeaker();
		const tapeFlips = board.takeTape();
		const end = board.cycles;
		const start = this.#heard;
		this.#heard = end;
		const audio = this.#audio;
		const warp = this.traceMs > 0 ? 0 : this.warp;
		const heard = this.sound && !!audio && warp >= SPEAKER_SPEEDS.min && warp <= SPEAKER_SPEEDS.max;
		const card = this.#mockingboard;
		const music = !!card?.loud;
		this.#listenForMusic(!heard || end <= start ? 0 : music ? 2 * DUCK_ON : (flips.length * APPLE_HZ) / (end - start));
		if (!heard) card?.skip();
		if (!this.sound || !audio || end <= start) return;
		if (warp < SPEAKER_SPEEDS.min || warp > SPEAKER_SPEEDS.max) {
			this.#cone = { x: board.speaker & 1 ? 1 : -1, y: 0 };
			return;
		}
		const rate = 44100;
		const stretch = this.warp > 0 && this.warp < 1 ? 1 / this.warp : 1;
		const n = Math.min(this.#samples.length, Math.max(1, Math.round(((end - start) * rate * stretch) / APPLE_HZ)));
		const speaker = new Line(flips, board.speaker, start);
		const tape = this.hearTape ? new Line(tapeFlips, board.tape, start) : null;
		const span = end - start;
		const samples = this.#samples;
		let { x, y } = this.#cone;
		for (let s = 0; s < n; s++) {
			const cycle = start + ((s + 0.5) * span) / n;
			const v = tape ? (speaker.at(cycle) + tape.at(cycle)) / 2 : speaker.at(cycle);
			y = v - x + CONE * y;
			x = v;
			samples[s] = 0.5 * y;
		}
		this.#cone = { x, y };
		if (card) {
			card.render(this.#left, this.#right, n, start, end);
			for (let s = 0; s < n; s++) {
				this.#left[s] += samples[s];
				this.#right[s] += samples[s];
			}
		}
		const now = audio.ctx.currentTime;
		if (audio.next < now + 0.02) audio.next = now + 0.05;
		if (audio.next > now + 0.3) return;
		const buffer = audio.ctx.createBuffer(2, n, rate);
		buffer.copyToChannel((card ? this.#left : samples).subarray(0, n), 0);
		buffer.copyToChannel((card ? this.#right : samples).subarray(0, n), 1);
		const src = audio.ctx.createBufferSource();
		src.buffer = buffer;
		src.connect(audio.out);
		src.start(audio.next);
		audio.next += n / rate;
	}

	/**
	 * @param {DiskIn[]} entries
	 */
	boot(entries) {
		this.#booting ??= this.#boot(entries);
		return this.#booting.finally(() => {
			this.#booting = null;
		});
	}

	/** @param {DiskIn[]} entries */
	async #boot(entries) {
		startedAfresh();
		this.#newBoard();
		this.phase = 'loading';
		this.error = '';
		try {
			await this.#ensureRom();
			if (entries.some((e) => e.profile?.includes('videx'))) this.#wantVidex = true;
			this.#images = [null, null];
			const hard = entries.find((e) => e.drive === HARD || isHard(e.name, e.bytes?.length)) ?? null;
			for (const e of entries) if (e !== hard) this.#images[e.drive] = e;
			await this.#mount(hard);
			this.drives = [this.#images[0]?.name ?? '', this.#images[1]?.name ?? '', hard?.name ?? ''];
			this.#build();
			// No disk: run the monitor's opening delay here, so the first picture is the
			// Applesoft banner rather than the power-on screen of inverse @.
			if (!this.#images[0] && !this.#images[1] && !this.#hardImage && this.#board) {
				const deadline = performance.now() + 800;
				const goal = this.#board.cycles + 200_000;
				while (performance.now() < deadline && this.#board.cycles < goal) this.#step(goal);
				this.#paint();
			}
			this.phase = 'running';
		} catch (e) {
			this.error = e instanceof Error ? e.message : String(e);
			this.phase = 'error';
			throw e;
		}
	}

	/** Switch on with whatever is already in the drives. */
	power() {
		if (this.phase === 'running' || this.phase === 'loading') return Promise.resolve();
		return this.boot(this.#images.filter((e) => e !== null));
	}

	/** Another rung, the Apple carried across as a snapshot: it goes on where it was. @param {'compile' | 'switch' | 'resolve' | 'interpret'} rung */
	use(rung) {
		this.#newBoard();
		const files = this.#rom && this.phase === 'running' ? new Map(this.snapshot().files) : null;
		this.rung = rung;
		if (files) this.#load(files, true);
	}

	/**
	 * The Apple now, as the cabinet saves it (`saveApple`: the 6502, RAM and switches, the language
	 * card, the Disk II with its disks as written, the Videx, the Mockingboard), and the names of the disks.
	 */
	snapshot() {
		const board = this.#board;
		const cpu = this.#cpu;
		if (!board || !cpu || this.phase !== 'running') throw new Error('The Apple is not running.');
		const store = new MemoryStore();
		saveApple(store, { board, cpu, disk: this.#disk, videx: this.#videx, mockingboard: this.#mockingboard, hard: this.#hard }, 'apple');
		const drives = this.#inDrive.map((name, i) => (name ? { name, profile: this.#images[i]?.name === name ? (this.#images[i]?.profile ?? '') : '' } : null));
		const hard = this.#hardImage ? hardRef(this.#hardImage) : null;
		if (hard?.bytes) store.put(HARD_FILE, hard.bytes);
		store.put(PAGE_FILE, new TextEncoder().encode(JSON.stringify({ drives, ...(hard && { hard: hard.ref }) })));
		return { cycles: board.cycles, files: [...store.files] };
	}

	/** Put a snapshot back on this page's rung, its disks in the drives. @param {Map<string, Uint8Array>} files */
	async restore(files) {
		await this.#ensureRom();
		await this.#newBoard();
		this.#load(files);
		this.tape.found(files);
	}

	/** @param {Map<string, Uint8Array>} files @param {boolean} [same] the Apple as it was a moment ago, so its hard disk stays the one in it */
	#load(files, same = false) {
		const store = new MemoryStore();
		for (const [path, bytes] of files) store.put(path, bytes);
		const page = files.get(PAGE_FILE);
		/** @type {{ drives?: ({ name: string, profile: string } | null)[], hard?: { name: string, blocks: number, url?: string, size?: number } }} */
		const told = page ? JSON.parse(new TextDecoder().decode(page)) : {};
		const machine = this.machine;
		this.machine = appleOf(store) ?? machine;
		const wantVidex = this.#wantVidex;
		const images = this.#images;
		const hardImage = this.#hardImage;
		if (!same) this.#hardImage = told.hard ? hardFrom(told.hard, files.get(HARD_FILE), hardImage) : null;
		this.#wantVidex ||= store.has('devices/videx/state.yml');
		this.#images = [null, null];
		let made;
		try {
			made = this.#make();
			loadApple(store, made);
		} catch (e) {
			this.machine = machine;
			this.#wantVidex = wantVidex;
			this.#images = images;
			this.#hardImage = hardImage;
			throw e;
		}
		if (!same) {
			this.#keeper?.close();
			this.#keeper = null;
		}
		const shelf = made.disk.state().state.drives;
		for (let i = 0; i < 2; i++) {
			const bytes = made.disk.image(/** @type {1 | 2} */ (i + 1));
			const name = bytes ? (told.drives?.[i]?.name ?? `drive ${i + 1}`) : '';
			this.#images[i] = bytes ? { name, bytes, drive: i, protect: shelf[i]?.protected, profile: told.drives?.[i]?.profile ?? '' } : null;
			made.inDrive[i] = name;
		}
		this.#keys.length = 0;
		this.#talk.clear();
		this.#screenTalk.clear();
		this.#panelBefore = null;
		this.#install(made);
		this.drives = [...made.inDrive, this.#hardImage?.name ?? ''];
		this.error = '';
		this.phase = 'running';
	}

	/**
	 * @param {string} name
	 * @param {Uint8Array} bytes
	 * @param {number} drive
	 * @param {string} [profile]
	 * @param {boolean} [protect]
	 */
	async insert(name, bytes, drive = 0, profile = '', protect = false) {
		const entry = { name, bytes, drive, protect, profile };
		if (drive === HARD || isHard(name, bytes.length)) return this.mountHard({ name, bytes, drive: HARD });
		if (this.phase !== 'running') {
			if (profile.includes('videx')) this.#wantVidex = true;
			const next = [...this.#images];
			next[drive] = entry;
			await this.boot(/** @type {DiskIn[]} */ (next.filter((e) => e)));
			return;
		}
		this.#mine();
		if (this.#reel.mode === 'recording') {
			const file = `${INSERTED}${this.#inserted.size + 1}`;
			this.#inserted.set(file, bytes.slice());
			this.#reel.log('board', 'insert', drive, name, file, protect ? 1 : 0, profile);
		}
		this.#putIn(entry);
	}

	/** A disk goes into a drive of the running Apple, with the Videx if it asks for one. @param {DiskIn} entry */
	#putIn(entry) {
		const { name, bytes, drive, protect, profile } = entry;
		if (profile?.includes('videx')) {
			this.#wantVidex = true;
			if (this.#board && !this.#videx && this.machine !== 'apple2e') this.#plugVidex(this.#board);
		}
		this.#images[drive] = entry;
		if (bytes) this.#disk?.insert(/** @type {1 | 2} */ (drive + 1), bytes, name);
		this.#inDrive[drive] = name;
		if (protect) this.#disk?.protect(/** @type {1 | 2} */ (drive + 1), true);
		const names = [...this.drives];
		names[drive] = name;
		this.drives = names;
	}

	reboot() {
		if (!this.#rom) return;
		this.#newBoard();
		this.#keys.length = 0;
		this.#talk.clear();
		this.#screenTalk.clear();
		this.#build();
		this.phase = 'running';
	}

	reset() {
		this.#mine();
		this.#keys.length = 0;
		this.#reel.put('board', 'reset');
	}

	/** @param {string} text */
	type(text) {
		this.#mine();
		for (const ch of text.replaceAll('\n', '\r')) {
			const c = ch.charCodeAt(0);
			if (c < 128) this.#keys.push(c);
		}
	}

	/** Pushbuttons 0-2 as bits, as each source holds them; the Apple sees any source holding one. */
	#held = { key: 0, mouse: 0, pad: 0 };

	/**
	 * A game port pushbutton. 0 and 1 are the //e's Open and Closed Apple keys too.
	 * @param {'key' | 'mouse' | 'pad'} source @param {number} n @param {boolean} down
	 */
	button(source, n, down) {
		const bit = 1 << n;
		this.#held[source] = down ? this.#held[source] | bit : this.#held[source] & ~bit;
		const board = this.#board;
		const bits = this.#held.key | this.#held.mouse | this.#held.pad;
		if (!board || this.locked || bits === board.buttons) return;
		this.#mine();
		this.#reel.put('keyboard', 'buttons', bits);
	}

	/** Turn paddle `n`, 0-3, to `value`, 0 to 255: what PDL(n) gives. @param {number} n @param {number} value */
	paddle(n, value) {
		const board = this.#board;
		const v = Math.min(255, Math.max(0, Math.round(value)));
		if (!board || this.locked || board.paddles[n] === v) return;
		this.#mine();
		this.#reel.put('gameport', 'paddle', n, v);
	}

	/** @type {number[]} */
	#padAxes = [];
	/** The board the gamepad was last read for: a new one hears every axis again. @type {unknown} */
	#padBoard = null;

	/**
	 * The first gamepad: left stick paddles 0 and 1, right stick 2 and 3, its first three buttons
	 * pushbuttons 0-2. Only changes go to the Apple, so the mouse can drive between.
	 */
	#pollGamepad() {
		const pad = navigator.getGamepads?.().find((p) => p?.connected);
		const id = pad?.id ?? '';
		if (id !== this.gamepad) this.gamepad = id;
		if (this.#padBoard !== this.#board) {
			this.#padBoard = this.#board;
			this.#padAxes = [];
		}
		if (!pad) {
			for (const n of [0, 1, 2]) if (this.#held.pad & (1 << n)) this.button('pad', n, false);
			return;
		}
		pad.axes.slice(0, 4).forEach((a, n) => {
			const v = Math.round(((a + 1) / 2) * 255);
			if (v === this.#padAxes[n]) return;
			this.#padAxes[n] = v;
			this.paddle(n, v);
		});
		for (const n of [0, 1, 2]) {
			const down = !!pad.buttons[n]?.pressed;
			if (down !== ((this.#held.pad >> n) & 1) > 0) this.button('pad', n, down);
		}
	}

	/** The keys down now, by their place on the keyboard: the //e tells a program whether there is one. @type {Set<string>} */
	#down = new Set();

	#holding() {
		const board = this.#board;
		const down = this.#down.size > 0;
		if (board instanceof Apple2e && !this.locked && board.keyDown !== down) this.#reel.put('keyboard', 'held', down ? 1 : 0);
	}

	/** A key let go, or all of them when the page loses the keyboard. @param {KeyboardEvent} [ev] */
	release(ev) {
		// A Mac sends no keyup for a key let go while Command is down.
		if (!ev || ev.key === 'Meta') this.#down.clear();
		else this.#down.delete(ev.code);
		this.#holding();
	}

	/** The other Apple, switched on afresh with the same disks. @param {'apple2plus' | 'apple2e'} machine */
	become(machine) {
		if (machine === this.machine) return;
		this.machine = machine;
		if (this.phase === 'running') this.reboot();
	}

	/** @param {KeyboardEvent} ev */
	press(ev) {
		if (this.locked || !this.#board) return false;
		const code = appleKey(ev, this.caps);
		if (code === null) return false;
		this.#mine();
		this.#reel.put('keyboard', 'key', code | 0x80);
		this.#down.add(ev.code);
		this.#holding();
		return true;
	}

	/** @param {number} drive */
	saved(drive = 0) {
		return this.#disk?.image(/** @type {1 | 2} */ (drive + 1)) ?? null;
	}

	/**
	 * The screen as a PNG, a snapshot's PICTURE.png (CARTRIDGES.md §7a). Not named `picture`: that
	 * is the getter the screen angel reads the live frame from, and a method of the same name would
	 * replace it. @returns {Promise<Uint8Array>}
	 */
	async picturePng() {
		const canvas = new OffscreenCanvas(FRAME_WIDTH, FRAME_HEIGHT);
		canvas.getContext('2d')?.putImageData(new ImageData(this.#pixels.slice(), FRAME_WIDTH, FRAME_HEIGHT), 0, 0);
		return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
	}

	/** @param {HTMLCanvasElement} canvas @param {HTMLCanvasElement | null} [videxCanvas] */
	attach(canvas, videxCanvas = null) {
		const ctx = canvas.getContext('2d');
		if (!ctx) return () => {};
		ctx.imageSmoothingEnabled = false;
		const image = new ImageData(this.#pixels, FRAME_WIDTH, FRAME_HEIGHT);
		const vctx = videxCanvas?.getContext('2d') ?? null;
		const videxImage = new ImageData(this.#videxPixels, VIDEX_PICTURE_WIDTH, VIDEX_PICTURE_HEIGHT);
		let raf = 0;
		let polled = 0;
		let lastCycles = 0;
		/** @param {number} now */
		const tick = (now) => {
			raf = requestAnimationFrame(tick);
			if (!this.#cpu || !this.#board) return;
			this.#pollGamepad();
			try {
				this.#run(now);
			} catch (e) {
				this.error = e instanceof Error ? e.stack ?? e.message : String(e);
				this.phase = 'error';
				cancelAnimationFrame(raf);
				return;
			}
			this.dance.frame(now, () => this.#danceHits(), () => this.#danceGauges(), () => this.#danceWatched(), () => this.#danceCalls());
			if (now - this.#listenedAt > 100) {
				this.#listenedAt = now;
				this.#listen();
			}
			ctx.putImageData(image, 0, 0);
			if (vctx && this.videxShowing) vctx.putImageData(videxImage, 0, 0);
			if (now - polled > (this.traceMs ? 40 : 250)) {
				const cycles = this.#board.cycles;
				if (polled) this.mhz = (cycles - lastCycles) / (now - polled) / 1000;
				polled = now;
				lastCycles = cycles;
				this.status = snapshot(this.#cpu, this.#board);
				this.annunciators = this.#board.annunciators;
				this.#readPanel();
			}
		};
		raf = requestAnimationFrame(tick);
		if (this.#board) ctx.putImageData(image, 0, 0);
		return () => {
			cancelAnimationFrame(raf);
			this.dance.rest();
		};
	}
}

/**
 * Applesoft's free memory as a fraction of its whole, what FRE(0) counts: from the end of the
 * arrays (STREND, $6D) up to the strings (FRETOP, $6F), over program start (TXTTAB, $67) to
 * HIMEM ($73). 0 when the pointers don't look like Applesoft's.
 * @param {Uint8Array} ram
 */
function applesoftFree(ram) {
	const word = (/** @type {number} */ a) => (ram[a] ?? 0) | ((ram[a + 1] ?? 0) << 8);
	const start = word(0x67);
	const strend = word(0x6d);
	const fretop = word(0x6f);
	const himem = word(0x73);
	if (!(start >= 0x800 && start < strend && strend <= fretop && fretop <= himem && himem <= 0xc000)) return 0;
	return (fretop - strend) / (himem - start);
}

/** @typedef {'applesoft' | 'running' | 'integer' | 'monitor' | 'forth'} Prompt */

/** Where the music the person set at each prompt is kept (KorzApple's #promptKept). */
const PROMPT_KEPT = 'apple-prompt-music';
const PROMPTS = ['applesoft', 'running', 'integer', 'monitor', 'forth'];

/** @returns {Partial<Record<Prompt, { seed: string, style: string, bpm: number, loops: number }>>} */
function keptPromptMusic() {
	try {
		const kept = JSON.parse(globalThis.localStorage?.getItem(PROMPT_KEPT) ?? '{}');
		return Object.fromEntries(
			Object.entries(kept ?? {}).filter(
				([mode, m]) => PROMPTS.includes(mode) && /^[0-9a-f]{30}$/i.test(m?.seed) && typeof m.style === 'string' && typeof m.bpm === 'number' && typeof m.loops === 'number'
			)
		);
	} catch {
		return {};
	}
}

/**
 * Each prompt's music seed, the 15 panel bytes that go in while the Apple is at it, picked at
 * random to start. The panel goes back to what it held when the Apple leaves its prompts.
 * @type {Record<Prompt, string>}
 */
const PROMPT_PANELS = {
	applesoft: '2bc002b9499777f5d15da3b9cff4b8',
	running: '1bfa3841a72807da0c2d4b6d6aba91',
	integer: '187d5a76b8ed21c35d2de4ea37d96b',
	monitor: '7c4850969b3d612eb0d29c53bf88d0',
	forth: '5e21c08fa4d93b7716ce02a9f45b3d'
};

/** @type {Record<Prompt, import('@wwsff/cabinet/dance').Music>} */
const PROMPT_MUSIC = {
	applesoft: { style: 'straight', bpm: 112, loops: true, mute: ['drums'], riff: 'sunny' },
	running: { style: 'jazz', bpm: 120, loops: false, mute: [], riff: 'walk' },
	integer: { style: 'minor', bpm: 112, loops: false, mute: ['loops', 'drums'], riff: 'techno' },
	monitor: { style: 'bp', bpm: 72, loops: false, mute: ['loops', 'reply', 'drums'], riff: 'industrial' },
	forth: { style: 'dorian', bpm: 96, loops: false, mute: ['drums'], riff: 'walk' }
};

/**
 * Which prompt the Apple is at, by the character in PROMPT ($33), and the BASIC program's
 * length in bytes:
 * - "]" Applesoft, from TXTTAB ($67) to VARTAB ($69); running a program when CURLIN's high
 *   byte ($76) isn't $FF;
 * - ">" Integer BASIC, whose program sits from PP ($CA) up to HIMEM ($4C);
 * - "*" the Monitor.
 * @param {Uint8Array} ram
 * @returns {{ mode: Prompt | null, length: number }}
 */
function prompt(ram) {
	const word = (/** @type {number} */ a) => (ram[a] ?? 0) | ((ram[a + 1] ?? 0) << 8);
	const span = (/** @type {number} */ from, /** @type {number} */ to) => (from >= 0x800 && from <= to && to <= 0xc000 ? to - from : -1);
	switch (ram[0x33]) {
		case 0xdd: {
			const length = span(word(0x67), word(0x69));
			return length < 0 ? { mode: null, length: 0 } : { mode: ram[0x76] === 0xff ? 'applesoft' : 'running', length };
		}
		case 0xbe: {
			const length = span(word(0xca), word(0x4c));
			return length < 0 ? { mode: null, length: 0 } : { mode: 'integer', length };
		}
		case 0xaa:
			return { mode: 'monitor', length: 0 };
		default:
			return { mode: null, length: 0 };
	}
}

/** A one-bit line, the speaker or the cassette output, as ±1 over the cycles one buffer covers. */
class Line {
	/** @param {number[]} flips cycles it flipped at, in order @param {number} now its level at the end @param {number} start */
	constructor(flips, now, start) {
		this.flips = flips;
		this.level = now & 1;
		for (let i = flips.length - 1; i >= 0; i--) if ((flips[i] ?? 0) > start) this.level ^= 1;
		this.i = 0;
		while (this.i < flips.length && (flips[this.i] ?? 0) <= start) this.i++;
	}
	/** The level at `cycle`, which only goes forward from call to call. @param {number} cycle */
	at(cycle) {
		while (this.i < this.flips.length && (this.flips[this.i] ?? 0) <= cycle) {
			this.level ^= 1;
			this.i++;
		}
		return this.level ? 1 : -1;
	}
}

const urlParam = (/** @type {string} */ name) => (globalThis.location ? new URLSearchParams(globalThis.location.search).get(name) : null);

/** The page URL's `?seed=`, 30 hex digits for the panel's 15 bytes; null when absent or not that. */
export const urlSeed = () => panelSeedBytes(urlParam('seed') ?? '');

/** The page URL's `?poke=c041:5e008f,0300:a9`, stored at power on into RAM and the panel. */
const urlPokes = () => parsePokes(urlParam('poke') ?? '');

export const korzApple = new KorzApple();
