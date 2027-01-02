// The PDP-10 page's machine: the worker running the KA10 (its-worker.js), and the console
// teletype, a Pdp10Tty (packages/cabinet/src/lines/tty.ts) that TextConsole draws, which the page
// registers as the port pdp10 tty (console-ports.js). One per page; starting another entry
// starts a fresh worker.
//
// The paper prints at the baud rate the person picks, on this page's clock, whatever speed the
// KA10 runs at; what ITS sent ahead waits here. The bus dance hears what the worker reports
// (its-worker.js), each character as it prints, and each key typed; its seed is the console's
// 36 data switches, which a program reads with .RDSW.
//
// The console is shown as paper or as a glass teletype's screen (glass-screen.js); both are fed
// the same characters, and on glass ITS is told the terminal is Glass (`:tctyp glass`), so it
// erases rubouts and stops a long typeout with --More--. As a display, ITS is told it is an
// Imlac, a software TTY: it sends its display codes, cursor moves and line and character insert
// and delete, and the console's screen (ItsDisplay, packages/cabinet) draws them, as a SUPDUP
// terminal would. Either way the bell rings, and what
// prints is announced to screen readers and, with Speak on, read aloud (tty-voice.svelte.js).

import { MachineTape } from './machine-tape.svelte.js';
import dskdmpUrl from '../../../../packages/cabinet/its/dskdmp.rim?url';
import hhtestUrl from '../../../../packages/cabinet/its/hhtest.rim?url';
import warm from '../../../../packages/cabinet/its/warm.json';
import itsPacks from '../../../../packages/cabinet/its/packs.json';
import tops10Warm from '../../../../packages/cabinet/tops10/warm.json';
import { ItsDisplay, lookSourceOf, lookWord } from '@wwsff/cabinet/ka10';
import { SvelteMap } from 'svelte/reactivity';
import { endOf, Paper, Pdp10Tty } from '@wwsff/cabinet/lines';
import { consolePorts } from './console-ports.js';
import { ITS_CALLS, PDP10_REGIONS, PDP10_VOICES, Tally, dataSwitchWord, dataSwitchesSeedText, dataSwitchesSeedWord } from '@wwsff/cabinet/dance';
import { asset } from '$app/paths';
import { createBeeper } from './beeper.js';
import { BusDance } from './bus-dance.svelte.js';
import { GlassScreen } from './glass-screen.js';
import { TtyVoice } from './tty-voice.svelte.js';
import { programFor } from './its-programs.js';
import { grue } from './grue.svelte.js';
import { MudSong } from './mud-song.js';

/** ITS's packs in unit order, and where they and their snapshots are served (packages/cabinet/its/packs.json). */
export const ITS_PACKS = itsPacks.units;
const PACKS = ITS_PACKS.map((f) => `${itsPacks.base}${f}`);
/** TOPS-10 6.03's four packs, DSKB0 to 3 (packages/cabinet/tops10/README.md). */
export const TOPS10_PACKS = ['ka_dskb0.rp3', 'ka_dskb1.rp3', 'ka_dskb2.rp3', 'ka_dskb3.rp3'];
/**
 * Booting TOPS-10 as tops10/run.ini does on SIMH: the monitor's questions, startup option NO
 * INITIA so OPSER leaves the console alone, then [100,100]'s login, where MUD lives. Each answer
 * waits half a second, since a key typed before the monitor's prompt is lost. The date is a
 * Saturday: MUD keeps Essex's opening hours, and from Saturday 02:00 to Monday 07:00 it is open.
 * TTY NO CRLF leaves MUD's lines as MUD breaks them.
 */
const TOPS10_BOOT = [
	{ wait: '\r\n', phase: 'Loading TOPS-10 6.03 from the packs' },
	...[
		['SYSTEM', 'WHY RELOAD:'],
		['SCHED', 'DATE:'],
		['DEC-1-79', 'TIME:'],
		['1400', 'STARTUP OPTION'],
		['NO INITIA', 'OFF-LINE\r\n.', 'Starting TOPS-10'],
		['login 100,100', 'Password:', 'Logging in as [100,100]'],
		['demo1', '\n.'],
		['tty no crlf', '\n.']
	].flatMap(([keys, wait, phase]) => [{ idle: 0.5 }, { keys: `${keys}\r`, wait, ...(phase ? { phase } : {}) }])
];
/**
 * A directory for `login`, and the `_MSGS_` file Zork's SAVE looks for in it, as ITS's
 * doc/games.md makes them. DDT answers the directory with FILE NOT FOUND, as the docs say it will.
 * @param {string} login
 */
const homeSteps = (login) => [
	{ keys: `:print ${login};..new. (udir)\r`, wait: 'FILE NOT FOUND', phase: `Making ${login.toUpperCase()}; a directory, for saved games` },
	{ idle: 0.5 },
	{ keys: `:create ${login};_msgs_ ${login}\r`, wait: 'for help.' },
	{ keys: '\x03', wait: '*' },
	{ idle: 1 }
];
const TAPES = /** @type {Record<string, string>} */ ({ 'dskdmp.rim': dskdmpUrl, 'hhtest.rim': hhtestUrl });
/** Stands in what is waiting to print for something to do when the paper gets there (`#cues`). */
const CUE = '\uE000';
/** The KA10's user-mode flag (USER in ka10/defs.ts). */
const USER_FLAG = 0o200;
const RATE_KEY = 'pdp10-rate';
const ZOOM_KEY = 'pdp10-zoom';
const BAUD_KEY = 'pdp10-baud';
const SWITCHES_KEY = 'pdp10-switches';
const VIEW_KEY = 'pdp10-view';
const BELL_KEY = 'pdp10-bell-mute';
/** Set when the system job's log (LOGIN, GUNNER, the time…) should type on the console, as ITS starts. */
const SYSLOG_KEY = 'pdp10-system-log';
/** Set when GUNNER may log out an idle console, as it did at MIT. */
const IDLE_KEY = 'pdp10-idle-logout';

const CALLS = new Map(ITS_CALLS.map((c) => [c.addr, c]));

/** @typedef {{ instructions: number, seconds: number, mips: number, fast: boolean, pc: number, reads: number, writes: number, packs: { chunks: number, bytes: number, dirty: number }[], coprocessed: [number, number][] }} Stats */

/** The KA10's paces, slowest first, as the PDP-7's and the Apple's speed sliders have them; 1× is a real KA10. */
export const RATES = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 20, 30, 50, 100, Infinity].map((rate) => ({
	rate,
	label: rate === Infinity ? 'MAX' : `${String(rate).replace(/^0/, '')}×`,
	title:
		rate === Infinity
			? 'As fast as this computer can go'
			: rate === 1
				? '1× is a real KA10: simulated time kept to wall time'
				: `${rate}× a real KA10${rate > 20 ? ', if this computer keeps up' : ''}`
}));

/** What Zoom does, for its checkbox. */
export const ZOOM_TIP = 'Zoom through turns: flat out while you type and the machine answers, back to the speed set once it has been quiet for 3 seconds. In MUD, whose monsters move on the clock, only your typing and its replies are hurried, not the time between them.';

/** The console's speeds. 0 prints as fast as ITS sends. */
export const BAUDS = [
	{ baud: 0, label: 'Instant', title: 'Printed as fast as ITS sends it, at any speed the KA10 runs' },
	{ baud: 110, label: '110 baud', title: "A Teletype Model 33's 10 characters a second" },
	{ baud: 300, label: '300 baud', title: '30 characters a second, a DECwriter' },
	{ baud: 1200, label: '1200 baud', title: '120 characters a second' },
	{ baud: 2400, label: '2400 baud', title: '240 characters a second' },
	{ baud: 9600, label: '9600 baud', title: "960 characters a second, a glass terminal's fastest" }
];
/** A program prints at this until the person picks a baud: the boot before it prints Instant. */
const FIRST_BAUD = 9600;
/** @typedef {'paper' | 'glass' | 'display'} View */
export const VIEWS = /** @type {{ id: View, label: string, title: string }[]} */ ([
	{ id: 'paper', label: 'Paper', title: 'A printing teletype: everything printed stays on the paper, to scroll back through' },
	{ id: 'glass', label: 'Glass', title: 'A glass teletype: 24 lines on a screen, scrolling; ITS erases rubouts and stops at --More-- for each screenful' },
	{ id: 'display', label: 'Display', title: 'A display terminal, 80 by 24, as SUPDUP gives: ITS moves the cursor, clears and inserts lines, scrolls at the bottom, and stops a long listing at --More--' }
]);
/**
 * What tells ITS the console is each view. `width 79`: ITS keeps the last column for its ! at a
 * wrapped line. `scroll`: at the bottom ITS sends a new line, which rolls the screen up, rather
 * than going back to the top, where a game's newest lines would land above its oldest.
 * `scrlcount 1`: the screen rolls one line, as ItsDisplay does; an Imlac's TTYROL is 10
 * (SYSENG; TCTYP), and ITS would put the cursor nine lines above where the page has it.
 */
export const TCTYP = /** @type {Record<View, string>} */ ({ paper: ':tctyp printing', glass: ':tctyp glass', display: ':tctyp imlac height 24 width 79 scroll scrlcount 1' });
/**
 * Control-L after the display's `:tctyp`: DDT clears the screen (%TDCLR, 0177 0022 on the 7-bit
 * line), so ITS's cursor and the page's both start at the top. Without it ITS counts the rows
 * the printing boot left, the page's screen has scrolled past them, and a program that moves
 * the cursor itself, :CREATE's prompt or EMACS, writes on the wrong line.
 */
const CLEAR = { keys: '\x0c', wait: '\x12' };
const DISPLAY = { cols: 80, rows: 24 };
/** The console's part of a snapshot, beside the worker's files. */
const CONSOLE_FILE = 'page/console.json';

/** What each thing a person notices adds to the dance's stir, the most it holds, and below what it is quiet. */
const STIR = { key: 0.12, printed: 0.006, seek: 0.08, most: 1.2, quiet: 0.05 };
/** How far each report moves an interrupt level's usual count toward what it just was. */
const PI_USUAL = 0.05;
/** Milliseconds for the stir to fade by half. */
const STIR_HALF = 1500;

/**
 * A job whose language has a reader, and what it says of itself.
 * @typedef {{ job: number, uname: string, jname: string, state: string, tty: number | null, current: boolean, language: string, facts: { label: string, text: string }[] }} ItsWorld
 */

/** What a panel wants read. @typedef {{ zork?: boolean, worlds?: boolean, browse?: { job: number | null, globals: boolean, open: string[] } | null }} Watch */

/** A terminal on one of the TK10's lines: its paper, and what is being typed at it for you. */
export class PluggedTty {
	tty = new Pdp10Tty({}, new Paper({ tabs: 8, dropEscapes: true }));
	phase = $state('');
	#port;

	/** @param {string} name @param {(text: string) => void} type */
	constructor(name, type) {
		this.type = type;
		this.#port = endOf(type);
		this.tty.setSystem('its');
		this.tty.kind = name;
		this.tty.plug(this.#port.line);
	}

	/** @param {string} text */
	hear(text) {
		this.#port.hear(text);
	}
}

/** Characters a second: 11 bits a character at 110 baud, 10 above. @param {number} baud */
const cps = (baud) => (baud === 110 ? 10 : baud / 10);

class Pdp10 {
	/** The console teletype: what prints goes on its paper, and what is typed on it goes to the KA10. */
	tty = new Pdp10Tty();
	#port = endOf((text) => this.type(text));
	/** The paper's lines, as last printed. @type {string[]} */
	lines = $state.raw(['']);
	phase = $state('');
	error = $state('');
	/** @type {Stats | null} */
	stats = $state.raw(null);
	/**
	 * The words the memory node last asked for, the PC and its mode, and the accumulators.
	 * @type {{ from: number, user: boolean, words: (number | null)[], pc: number, pcUser: boolean, acs: number[] } | null}
	 */
	mem = $state.raw(null);
	/** Exec DDT's symbols, once ITS is up. @type {import('@wwsff/cabinet/ka10').ItsSym[]} */
	symbols = $state.raw([]);
	/** ITS's jobs and their trees, read out of core every half second while ITS is up. @type {import('@wwsff/cabinet/ka10').ItsJobs | null} */
	jobs = $state.raw(null);
	/** TOPS-10's jobs, read out of core through GETTAB's tables every half second. @type {import('@wwsff/cabinet/ka10').Tops10Job[] | null} */
	jobs10 = $state.raw(null);
	/** Zork's state, while its dashboard watches. @type {import('@wwsff/cabinet/ka10').ZorkState | null} */
	zork = $state.raw(null);
	/** Every job whose objects can be read, while a panel watches. @type {ItsWorld[]} */
	worlds = $state.raw([]);
	/** The objects of one of them: the one asked for, or the console's. @type {{ job: number | null, view: import('@wwsff/cabinet/ka10').ObjectView | null } | null} */
	browsed = $state.raw(null);
	/** @type {{ zork: boolean, worlds: boolean, browse: { job: number | null, globals: boolean, open: string[] } | null }} */
	#watching = { zork: false, worlds: false, browse: null };
	/** Terminals plugged into the TK10, by line: ITS's TTY is the line and one. @type {SvelteMap<number, PluggedTty>} */
	plugged = new SvelteMap();
	/** @type {{ pc: string, pass: boolean | null } | null} */
	halt = $state.raw(null);
	/** The KA10's pace while it is quiet, or all the time without `zoom`: 1 a real KA10, Infinity flat out. */
	rate = $state(keptRate());
	/** Flat out while the console is busy. */
	zoom = $state(globalThis.localStorage?.getItem(ZOOM_KEY) !== 'off');
	/** A game that keeps its world's time on the machine's clock is being played: zoom only hurries keys still waiting to be read. */
	clocked = $state(false);
	running = $state(false);
	/** What was started: an entry's title. */
	title = $state('');
	/** What it boots: ITS, TOPS-10, or a tape on the bare machine. @type {'its' | 'tops10' | 'tape'} */
	system = $state('its');
	/** What plays a game's events in the dance, if the program has one. @type {MudSong | null} */
	#song = null;
	/** @type {Worker | null} */
	#worker = null;
	/**
	 * The worker's core and registers in shared memory, when the page is cross-origin isolated:
	 * `peek` reads them itself instead of asking. An optimization; null means ask, as always.
	 * @type {{ L: Uint32Array, R: Uint32Array, regs: Float64Array, memWords: number } | null}
	 */
	#shared = null;
	/** Whether the memory node is reading shared memory directly. */
	sharedMemory = $state(false);
	baud = $state(keptBaud());
	/** Characters ITS has sent that the paper has not printed yet. */
	waiting = $state(0);
	/** Characters the paper has printed since the page loaded: where in the output a prompt came, though the paper keeps only its last lines. */
	printed = 0;
	#pending = '';
	/** What to do when the paper reaches each CUE in what is waiting, in order. @type {(() => void)[]} */
	#cues = [];
	#credit = 0;
	#raf = 0;
	#then = 0;
	/** The console's 36 data switches. */
	switches = $state(keptSwitches());
	dance = new BusDance(PDP10_VOICES, 'diesel', 'pdp10');
	/** @type {View} */
	view = $state(keptView());
	#glass = new GlassScreen();
	/** The glass screen's lines and cursor, as last printed. */
	glass = $state.raw({ lines: /** @type {string[]} */ ([]), row: 0, col: 0 });
	#display = new ItsDisplay({ ...DISPLAY, reply: (keys) => this.#worker?.postMessage({ type: 'keys', text: keys, auto: true }) });
	/** The display's lines as runs of plain and inverse text, and the cursor. */
	display = $state.raw(this.#shown());
	/** What ITS thinks the console is, as far as this page has told it: null before it is up. @type {View | null} */
	told = $state(null);
	/** Read aloud; `start` points it at the program's own choice. */
	voice = new TtyVoice('pdp10-speak-ddt', false);
	bellMuted = $state(keptFlag(BELL_KEY));
	/** Whether the system job types its log on the console; off, ITS sends it to the null device. */
	systemLog = $state(keptFlag(SYSLOG_KEY));
	/** Whether GUNNER may log out an idle console; off, the page keeps the console's last input time current. */
	idleLogout = $state(keptFlag(IDLE_KEY));
	/** Lit for a moment when the bell rings, muted or not. */
	ringing = $state(false);
	#beeper = createBeeper({ resolve: asset });
	/** The view the boot script told ITS about. @type {View} */
	#bootView = 'paper';
	#hits = { ka10: new Tally(), rp03: new Tally(), pi: new Tally() };
	/** @type {Map<number, number>} */
	#calls = new Map();
	#gauges = { load: 0, fill: 0 };
	/**
	 * How much is going on that a person would notice: keys typed, characters printed, disk
	 * seeks. It drives the drums with the programs' share of the time, and fades by half every
	 * STIR_HALF ms, so a game waiting for its next command goes quiet. ITS idling flat out would
	 * otherwise keep the drums at full drive.
	 */
	#stir = 0;
	#user = 0;
	/**
	 * Each interrupt level's usual count a report. The interrupts voice plays only what rises
	 * above it, and only while there is a stir: the clock interrupts on its level at the same
	 * rate all the time, and would ring the same note on every beat.
	 * @type {number[]}
	 */
	#piUsual = [];
	/** The program's own baud rate, set when it starts, for a person who has not picked one. */
	#programBaud = 0;
	#toldDance = false;

	constructor() {
		this.dance.regions = PDP10_REGIONS;
		this.dance.switches = dataSwitchWord(this.switches);
		this.#beeper.muted = this.bellMuted;
		this.glass = { lines: this.#glass.lines(), row: 0, col: 0 };
		this.tty.plug(this.#port.line);
		this.tty.on((e) => {
			if (e.kind === 'paper') this.lines = [...this.tty.paper.lines];
		});
	}

	/**
	 * @param {{ title: string, runs?: Record<string, unknown> }} entry
	 * @param {{ login?: unknown }} values
	 */
	start(entry, values) {
		this.stop();
		const runs = entry.runs ?? {};
		const seeded = dataSwitchesSeedWord(new URLSearchParams(globalThis.location?.search ?? '').get('seed') ?? '') ?? (runs.switches === undefined ? null : dataSwitchesSeedWord(String(runs.switches)));
		if (seeded !== null) this.setSwitches(seeded);
		// ITS checks switch 0 on every clock tick and stops in DDT while it is up (BUG DDT,
		// [SWITCH 0 IS UP], ITS 1652), so a boot starts with it down.
		if (this.switchOn(0)) this.flip(0);
		const boot = runs.boot === 'tape' || runs.boot === 'tops10' ? runs.boot : 'its';
		const login = String(values.login ?? 'guest').replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || 'guest';
		// A snapshot beside the packs (runs.snapshot, snaps/<id>.zip): the worker loads it instead of
		// booting, for an instant start already in the program (its-worker.js). It was made logged
		// in as GUEST, so another login boots and logs in as that name instead. One made at DDT
		// (runs.snapshotAt: ddt, or monitor for TOPS-10) gets a few commands that show the system is
		// real, then the program's start typed, so the program's opening prints, and is read aloud,
		// as after a boot.
		const snapshot = runs.snapshot && login.toLowerCase() === 'guest' ? new URL(`${boot === 'tops10' ? '/packs/tops10/' : itsPacks.base}${runs.snapshot}`, location.href).href : '';
		const program = programFor(String(runs.program ?? 'ddt'));
		// A program that needs a display (its-programs.js `view`) gets one for this visit; the
		// person's own choice stays kept for the others.
		// TOPS-10's programs too: MUD is told on paper, where the whole game stays on the printout.
		if (program?.view && (boot === 'its' || boot === 'tops10')) this.view = program.view;
		this.voice.use(`pdp10-speak-${program?.id ?? (boot === 'tape' ? 'tape' : 'ddt')}`, false);
		this.#programBaud = program && !keptBaudChoice() ? (program.baud ?? FIRST_BAUD) : 0;
		this.#song = program?.song === 'mud' ? new MudSong(this.dance) : null;
		const started = (program?.start ?? []).map((s, i) => ({ ...s, ...(i === 0 ? { phase: `Starting ${program?.title}` } : {}) }));
		const told =
			this.view === 'paper'
				? []
				: [{ keys: `${TCTYP[this.view]}\r`, wait: '*', phase: `Telling ITS the console is ${this.view === 'glass' ? 'glass' : 'a display'}` }, ...(this.view === 'display' ? [CLEAR] : []), { idle: 1 }];
		/** @type {{ keys?: string, wait?: string, idle?: number, phase?: string }[]} */
		// A snapshot made at DDT shows it's really ITS before the program starts: who's on, and how
		// busy the system is, printed, and read aloud if the voice is on.
		const proof =
			boot === 'its'
				? [
						{ keys: ':who\r', wait: '*', phase: 'Asking ITS who is on' },
						{ keys: ':sstatus\r', wait: '*', phase: 'Asking ITS how busy it is' },
						{ idle: 1 }
					]
				: boot === 'tops10'
					? [{ keys: 'systat\r', wait: '\n.', phase: 'Asking TOPS-10 who is on and how busy it is' }, { idle: 1 }]
					: [];
		const steps =
			snapshot && (runs.snapshotAt === 'ddt' || runs.snapshotAt === 'monitor')
				? [{ idle: 3 }, ...told, ...proof, ...started]
				: snapshot
				? (program?.resume ?? [])
				: boot === 'tape'
				? []
				: boot === 'tops10'
					? [...TOPS10_BOOT, ...started]
					: [
						{ wait: 'DSKDMP', phase: 'Reading DSKDMP off paper tape' },
						{ keys: 'its\r', wait: '\n', phase: 'Loading ITS from the packs' },
						{ keys: '\x1bg', wait: 'IN OPERATION', phase: 'Starting ITS' },
						{ keys: '\x1a', wait: '\n', phase: 'Waking DDT' },
						{ idle: 1 },
						{ keys: `:login ${login}\r`, wait: 'Happy hacking', phase: `Logging in as ${login.toUpperCase()}` },
						{ idle: 2 },
						...told,
						...(program?.home ? homeSteps(login) : []),
						...started
					];
		this.tty.setSystem(boot);
		this.tty.setPaper('');
		consolePorts.reset('pdp10', 'tty');
		this.#pending = '';
		this.#cues = [];
		this.waiting = 0;
		if (steps.length) this.voice.boot();
		this.#glass.clear();
		this.glass = { lines: this.#glass.lines(), row: 0, col: 0 };
		this.#display = new ItsDisplay({ ...DISPLAY, reply: (keys) => this.#worker?.postMessage({ type: 'keys', text: keys, auto: true }) });
		this.display = this.#shown();
		this.told = boot === 'its' ? null : this.view;
		this.system = boot;
		this.#bootView = this.view;
		this.#beeper.preload();
		this.phase = snapshot ? 'Loading the snapshot' : boot === 'tape' ? `Reading ${runs.tape} off paper tape` : 'Starting the worker';
		this.error = '';
		this.halt = null;
		this.stats = null;
		this.mem = null;
		this.#shared = null;
		this.sharedMemory = false;
		this.symbols = [];
		this.jobs = null;
		this.jobs10 = null;
		this.zork = null;
		this.worlds = [];
		this.browsed = null;
		this.plugged.clear();
		this.title = entry.title;
		this.running = true;
		const w = new Worker(new URL('./its-worker.js', import.meta.url), { type: 'module' });
		this.#worker = w;
		w.postMessage({ type: 'watch', watching: this.#watching });
		w.onmessage = (e) => this.#heard(e.data);
		w.onerror = (e) => {
			this.error = e.message || 'the worker failed';
			this.running = false;
		};
		const abs = (/** @type {string} */ u) => new URL(u, location.href).href;
		w.postMessage({
			type: 'start',
			boot,
			tape: abs(TAPES[boot === 'tape' ? String(runs.tape) : 'dskdmp.rim'] ?? ''),
			packs: (boot === 'tops10' ? TOPS10_PACKS.map((f) => `/packs/tops10/${f}`) : PACKS).map(abs),
			warm: boot === 'tops10' ? tops10Warm : warm,
			steps,
			pass: runs.pass === undefined ? '' : String(runs.pass),
			snapshot
		});
		w.postMessage({ type: 'speed', rate: this.rate, zoom: this.zoom, clocked: this.clocked });
		w.postMessage({ type: 'switches', word: this.switches });
		w.postMessage({ type: 'syslog', tty: this.systemLog ? 0 : -1 });
		w.postMessage({ type: 'idle', logout: this.idleLogout });
		this.#toldDance = false;
		if (this.dance.on) w.postMessage({ type: 'dance', on: (this.#toldDance = true) });
		this.#then = 0;
		this.#raf = requestAnimationFrame(this.#frame);
	}

	/** Questions to the worker waiting for their answers, by number. @type {Map<number, { ok: (v: any) => void, no: (e: Error) => void }>} */
	#asked = new Map();
	#askN = 0;

	/** @param {Record<string, unknown>} msg @returns {Promise<any>} */
	#ask(msg) {
		const w = this.#worker;
		if (!w) return Promise.reject(new Error('Start the machine first.'));
		const n = ++this.#askN;
		return new Promise((ok, no) => {
			this.#asked.set(n, { ok, no });
			w.postMessage({ ...msg, n });
		});
	}

	/** Recording and playing back (machine-tape.svelte.js). */
	tape = new MachineTape({
		begin: (name) => this.snapshot(name),
		finish: async () => (await this.#ask({ type: 'tape', op: 'finish' })).stream,
		play: (files, recording) => this.restore(new Map(files), recording),
		stop: () => this.#worker?.postMessage({ type: 'tape', op: 'stop' }),
		note: (id, json) => this.#worker?.postMessage({ type: 'tape', op: 'note', id, json })
	});

	/**
	 * The machine now, as a snapshot directory: the worker's files, and the console's paper and
	 * what ITS was told it is, which only this page knows.
	 * @param {string} [recording] the name of a recording that starts from it
	 * @returns {Promise<{ cycles: number, files: [string, Uint8Array][] }>}
	 */
	async snapshot(recording) {
		const saved = await this.#ask({ type: 'save', recording });
		const shown = { lines: this.lines, told: this.told };
		return { cycles: saved.cycles, files: [...saved.files, [CONSOLE_FILE, new TextEncoder().encode(JSON.stringify(shown))]] };
	}

	/**
	 * Put a snapshot back: the worker's files into the machine, the paper as it was, and the
	 * glass screen as the paper's last lines. The display starts blank; ^L has ITS draw it again.
	 * @param {Map<string, Uint8Array>} files @param {import('@wwsff/cabinet/stream').Stream} [recording] one to play from there
	 */
	async restore(files, recording) {
		await this.#ask({ type: 'load', files: [...files].filter(([path]) => path !== CONSOLE_FILE), recording });
		if (!recording) {
			this.tape.dropped();
			this.tape.found(files);
		}
		const saved = files.get(CONSOLE_FILE);
		this.#showPaper(saved ? JSON.parse(new TextDecoder().decode(saved)) : {});
		this.phase = '';
		this.error = '';
		this.halt = null;
		this.running = true;
	}

	/**
	 * Show a snapshot's console: the paper as it was, the glass as the paper's last lines, and what
	 * ITS was told the terminal is. The display starts blank; ^L has ITS draw it again. Used both
	 * for a restore from the shelf and for a start from a snapshot, whose paper the worker hands back.
	 * @param {{ lines?: unknown, told?: unknown }} shown
	 */
	#showPaper(shown) {
		this.tty.setPaper(Array.isArray(shown.lines) ? shown.lines.map(String).join('\n') : '');
		this.#pending = '';
		this.#cues = [];
		this.waiting = 0;
		this.#glass.clear();
		this.#glass.feed(this.lines.join('\r\n'));
		this.glass = { lines: this.#glass.lines(), row: this.#glass.row, col: this.#glass.col };
		this.#display = new ItsDisplay({ ...DISPLAY, reply: (keys) => this.#worker?.postMessage({ type: 'keys', text: keys, auto: true }) });
		this.display = this.#shown();
		if (shown.told !== undefined) this.told = /** @type {View | null} */ (shown.told);
	}

	/** What each panel watches. @type {Map<string, Watch>} */
	#watchers = new Map();

	/** Look into the jobs' memory for one panel, or with null stop looking for it. @param {string} who @param {Watch | null} what */
	watch(who, what) {
		if (what) this.#watchers.set(who, what);
		else this.#watchers.delete(who);
		const all = [...this.#watchers.values()];
		this.#watching = { zork: all.some((w) => w.zork), worlds: all.some((w) => w.worlds), browse: all.find((w) => w.browse)?.browse ?? null };
		this.#worker?.postMessage({ type: 'watch', watching: this.#watching });
	}

	/**
	 * Plug a terminal into a free line, ITS's TTY line + 1, and type `steps` at it.
	 * @param {number} line @param {import('./its-programs.js').ItsStep[]} steps
	 */
	plug(line, steps) {
		const t = this.plugged.get(line) ?? new PluggedTty(`ITS TTY ${line + 1}`, (text) => this.#worker?.postMessage({ type: 'lineKeys', line, text }));
		this.plugged.set(line, t);
		this.#worker?.postMessage({ type: 'line', line, on: true, steps: $state.snapshot(steps) });
		return t;
	}

	/** Ask for `count` words from `from`, as ITS sees them or, with `user`, the job running now; `mem` gets them. @param {number} from @param {number} count @param {boolean} user */
	peek(from, count, user) {
		const core = this.#shared;
		if (!core) {
			this.#worker?.postMessage({ type: 'peek', from, count, user });
			return;
		}
		const s = lookSourceOf(core);
		const n = Math.max(0, Math.min(256, count | 0));
		const words = Array.from({ length: n }, (_, i) => lookWord(s, (from + i) & 0o777777, user));
		this.mem = { from, user, words, pc: s.PC, pcUser: (s.FLAGS & USER_FLAG) !== 0, acs: Array.from(s.FM) };
	}

	stop() {
		this.tape.dropped();
		this.#worker?.terminate();
		this.#worker = null;
		this.#shared = null;
		this.sharedMemory = false;
		for (const { no } of this.#asked.values()) no(new Error('The machine stopped.'));
		this.#asked.clear();
		this.running = false;
		cancelAnimationFrame(this.#raf);
		this.dance.rest();
		this.voice.stop();
	}

	/** Keys to the console, as the teletype sends them; `read` false keeps them from being read aloud, as a password. @param {string} text @param {boolean} [read] */
	type(text, read = true) {
		this.#worker?.postMessage({ type: 'keys', text });
		this.voice.handOver();
		this.voice.typed(text, read);
		this.#song?.typed(text);
		this.#stirUp(STIR.key * text.length);
		for (const ch of text) this.dance.touch({ kind: 'key', code: ch.charCodeAt(0) });
	}

	/**
	 * Keys typed a step at a time: each step waits for its `wait` text, or for the output to
	 * end with its `prompt`, before the next is typed.
	 * @param {{ keys: string, wait?: string, prompt?: string }[]} steps
	 */
	typeSteps(steps) {
		this.#worker?.postMessage({ type: 'steps', steps: steps.map((s) => ({ ...s })) });
		for (const s of steps) {
			this.#song?.typed(s.keys);
			for (const ch of s.keys) this.dance.touch({ kind: 'key', code: ch.charCodeAt(0) });
		}
	}

	/** @param {number} baud */
	setBaud(baud) {
		this.baud = baud;
		keep(BAUD_KEY, String(baud));
	}

	/**
	 * Show the console as paper, glass or a display. Nothing is typed: the machine may be in a
	 * program, or not be ITS at all. `tell` types the `:tctyp` when the person asks.
	 * @param {View} v
	 */
	setView(v) {
		this.view = v;
		keep(VIEW_KEY, v);
	}

	/** Type the `:tctyp` that tells ITS what the console is now; only on ITS, at DDT's star. */
	tell() {
		// The Control-L waits for DDT's star: typed ahead, :TCTYP reads it and echoes ^L.
		this.typeSteps([{ keys: `${TCTYP[this.view]}\r`, wait: '*' }, ...(this.view === 'display' ? [{ keys: CLEAR.keys }] : [])]);
		this.voice.handOver();
		this.told = this.view;
	}

	/** @param {boolean} on */
	muteBell(on) {
		this.bellMuted = on;
		this.#beeper.muted = on;
		keep(BELL_KEY, on ? '1' : '');
	}

	/** Let the system job type its log on the console, or send it nowhere. @param {boolean} on */
	setSystemLog(on) {
		this.systemLog = on;
		keep(SYSLOG_KEY, on ? '1' : '');
		this.#worker?.postMessage({ type: 'syslog', tty: on ? 0 : -1 });
	}

	/** Let GUNNER log out an idle console, or keep the console looking typed on. @param {boolean} on */
	setIdleLogout(on) {
		this.idleLogout = on;
		keep(IDLE_KEY, on ? '1' : '');
		this.#worker?.postMessage({ type: 'idle', logout: on });
	}

	#ring() {
		this.ringing = true;
		setTimeout(() => (this.ringing = false), 200);
		this.#beeper.ring();
	}

	/** Print everything that is waiting, now. */
	flush() {
		const text = this.#pending;
		this.#pending = '';
		this.waiting = 0;
		this.#print(text);
	}

	/** Set the data switches; a program reads them with .RDSW. @param {number} word */
	setSwitches(word) {
		this.switches = Math.max(0, Math.min(2 ** 36 - 1, Math.floor(word)));
		this.dance.switches = dataSwitchWord(this.switches);
		this.#worker?.postMessage({ type: 'switches', word: this.switches });
		keep(SWITCHES_KEY, dataSwitchesSeedText(this.switches));
	}

	/** Flip switch `bit`, 0 the leftmost, as DEC numbers them. @param {number} bit */
	flip(bit) {
		const v = 2 ** (35 - bit);
		this.setSwitches(this.switches + (Math.floor(this.switches / v) % 2 ? -v : v));
	}

	/** @param {number} bit */
	switchOn(bit) {
		return Math.floor(this.switches / 2 ** (35 - bit)) % 2 === 1;
	}

	/** The paper at its baud rate, and the dance. @param {number} now */
	#frame = (now) => {
		this.#raf = requestAnimationFrame(this.#frame);
		const dt = this.#then ? Math.min(250, now - this.#then) : 0;
		this.#then = now;
		this.#stir *= 0.5 ** (dt / STIR_HALF);
		this.#gauges = { ...this.#gauges, load: this.#load() };
		if (this.#pending) {
			let n = this.#pending.length;
			if (this.baud) {
				this.#credit += (dt * cps(this.baud)) / 1000;
				n = Math.min(n, Math.floor(this.#credit));
				this.#credit -= n;
			}
			if (n > 0) {
				const text = this.#pending.slice(0, n);
				this.#pending = this.#pending.slice(n);
				this.#print(text);
			}
		} else this.#credit = Math.min(this.#credit, 1);
		if (this.waiting !== this.#pending.length) this.waiting = this.#pending.length;
		if (this.dance.on !== this.#toldDance) this.#worker?.postMessage({ type: 'dance', on: (this.#toldDance = this.dance.on) });
		this.dance.frame(
			now,
			() => ({ ka10: this.#hits.ka10.take(), rp03: this.#hits.rp03.take(), pi: this.#hits.pi.take() }),
			() => this.#gauges,
			undefined,
			() => {
				const called = [...this.#calls].flatMap(([op, calls]) => {
					const c = CALLS.get(op);
					return c ? [{ name: c.name, calls, sound: c.sound }] : [];
				});
				this.#calls.clear();
				return called;
			}
		);
	};

	/** @param {number} rate */
	setRate(rate) {
		this.rate = rate;
		this.#tellSpeed();
		keep(RATE_KEY, rate === 1 ? null : String(rate));
	}

	toggleZoom() {
		this.zoom = !this.zoom;
		this.#tellSpeed();
		keep(ZOOM_KEY, this.zoom ? null : 'off');
	}

	/** @param {boolean} on */
	setClocked(on) {
		if (this.clocked === on) return;
		this.clocked = on;
		this.#tellSpeed();
	}

	#tellSpeed() {
		this.#worker?.postMessage({ type: 'speed', rate: this.rate, zoom: this.zoom, clocked: this.clocked });
	}

	/** The paper as plain text, for copying; on the display, the lines gone off its top and the screen. */
	get text() {
		if (this.view !== 'display') return this.lines.join('\n');
		const screen = this.display.text.map((l) => l.trimEnd());
		while (screen.length && !screen.at(-1)) screen.pop();
		return [...this.#display.saved, ...screen].join('\n');
	}

	/** @param {any} msg */
	#heard(msg) {
		if (msg.type === 'out') {
			if (this.baud || this.#pending) this.#pending += msg.text;
			else this.#print(msg.text);
		} else if (msg.type === 'keyed') {
			const keys = String(msg.keys);
			this.#cue(() => {
				this.voice.mark();
				this.voice.typed(keys, false);
			});
		} else if (msg.type === 'dance') this.#danced(msg);
		else if (msg.type === 'phase') {
			if (!msg.text) this.#cue(() => this.voice.handOver());
			if (!msg.text && this.phase && this.told === null) this.told = this.#bootView;
			if (this.#programBaud && msg.text?.startsWith('Starting ')) {
				this.baud = this.#programBaud;
				this.#programBaud = 0;
			}
			this.phase = msg.text;
		}
		else if (msg.type === 'stats') this.stats = msg;
		else if (msg.type === 'mem') this.mem = msg;
		else if (msg.type === 'shared') {
			const { L, R, regs, memWords } = msg.core;
			this.#shared = { L: new Uint32Array(L), R: new Uint32Array(R), regs: new Float64Array(regs), memWords };
			this.sharedMemory = true;
		}
		else if (msg.type === 'symbols') this.symbols = msg.list;
		else if (msg.type === 'jobs') this.jobs = { jobs: msg.jobs, trees: msg.trees };
		else if (msg.type === 'jobs10') this.jobs10 = msg.jobs;
		else if (msg.type === 'zork') this.zork = msg.zork;
		else if (msg.type === 'worlds') this.worlds = msg.list;
		else if (msg.type === 'browse') this.browsed = msg;
		else if (msg.type === 'lineOut') this.plugged.get(msg.line)?.hear(msg.text);
		else if (msg.type === 'linePhase') {
			const t = this.plugged.get(msg.line);
			if (t) t.phase = msg.text;
		}
		else if (msg.type === 'console') this.#showPaper(msg.shown);
		else if (msg.type === 'tape') this.tape.heard(msg);
		else if (msg.type === 'saved' || msg.type === 'loaded' || msg.type === 'snapError') {
			const asked = this.#asked.get(msg.n);
			this.#asked.delete(msg.n);
			if (msg.type === 'snapError') asked?.no(new Error(msg.message));
			else asked?.ok(msg);
		} else if (msg.type === 'halt') {
			this.halt = { pc: msg.pc, pass: msg.pass };
			this.phase = '';
			this.running = false;
		} else if (msg.type === 'error') {
			this.error = msg.message;
			this.phase = '';
			this.running = false;
		}
	}

	/**
	 * What the worker heard since its last report. The load is how fast simulated time runs
	 * against the wall's, the fill how much of it the programs had rather than ITS.
	 * @param {{ pcs: [number, number][], cylinders: [number, number][], interrupts: [number, number][], calls: [number, number][], user: number, rate: number }} msg
	 */
	#danced(msg) {
		for (const [k, w] of msg.pcs) this.#hits.ka10.add(k, w);
		for (const [k, w] of msg.cylinders) this.#hits.rp03.add(k, w);
		for (const [k, w] of msg.interrupts) {
			const usual = this.#piUsual[k] ?? w;
			this.#piUsual[k] = usual + PI_USUAL * (w - usual);
			if (this.#stir > STIR.quiet && w > 1.5 * usual) this.#hits.pi.add(k, w - usual);
		}
		for (const [op, n] of msg.calls) if (CALLS.has(op)) this.#calls.set(op, (this.#calls.get(op) ?? 0) + n);
		for (const [, w] of msg.cylinders) this.#stirUp(STIR.seek * Math.min(1, w));
		this.#user = Math.max(0, Math.min(1, msg.user));
		this.#gauges = { load: this.#load(), fill: Math.sqrt(this.#user) };
	}

	/** @param {number} n */
	#stirUp(n) {
		this.#stir = Math.min(STIR.most, this.#stir + n);
	}

	/** The drums' drive: what a person notices, and what the programs are doing besides ITS. */
	#load() {
		return Math.min(1, this.#stir + 0.5 * this.#user);
	}

	/** Do `fn` when the paper has printed what is waiting now: at once if nothing is. @param {() => void} fn */
	#cue(fn) {
		if (!this.#pending) return fn();
		this.#cues.push(fn);
		this.#pending += CUE;
	}

	/** What the teletype prints: Return goes to the left, Line Feed up a line in the same column. @param {string} text */
	#print(text) {
		const at = text.indexOf(CUE);
		if (at >= 0) {
			if (at > 0) this.#print(text.slice(0, at));
			this.#cues.shift()?.();
			if (at + 1 < text.length) this.#print(text.slice(at + 1));
			return;
		}
		if (this.view === 'display') return this.#draw(text);
		grue.heard(text);
		this.#song?.heard(text);
		this.#stirUp(STIR.printed * text.length);
		this.printed += text.length;
		const bells = this.#glass.feed(text);
		if (bells) this.#ring();
		this.glass = { lines: this.#glass.lines(), row: this.#glass.row, col: this.#glass.col };
		for (const ch of text) {
			this.dance.printed(ch.charCodeAt(0));
			this.voice.hear(ch.charCodeAt(0));
		}
		this.#port.hear(text);
		this.lines = [...this.tty.paper.lines];
	}

	/** What the display draws: ITS's codes go to the screen; the voice, the dance, the grue and the port hear the text drawn. @param {string} text */
	#draw(text) {
		const d = this.#display;
		const bells = d.bells;
		const said = d.feed([...text].map((ch) => ch.charCodeAt(0)));
		if (d.bells > bells) this.#ring();
		grue.heard(said);
		this.#song?.heard(said);
		this.#stirUp(STIR.printed * said.length);
		for (const ch of said) {
			this.dance.printed(ch.charCodeAt(0));
			this.voice.hear(ch.charCodeAt(0));
		}
		if (said) {
			this.#port.hear(said);
			this.lines = [...this.tty.paper.lines];
		}
		this.display = this.#shown();
	}

	/** The display for the page: each line's runs of plain and inverse text, the cursor split out. */
	#shown() {
		const d = this.#display;
		const runs = d.cells.map((cells, r) => {
			/** @type {{ text: string, inverse: boolean, cursor: boolean }[]} */
			const out = [];
			const end = r === d.row ? Math.max(d.col + 1, lastUsed(cells, d.marks[r] ?? [])) : lastUsed(cells, d.marks[r] ?? []);
			for (let c = 0; c < end; c++) {
				const inverse = !!d.marks[r]?.[c];
				const cursor = r === d.row && c === d.col;
				const prev = out.at(-1);
				const ch = cells[c] ?? ' ';
				if (prev && prev.inverse === inverse && !prev.cursor && !cursor) prev.text += ch;
				else out.push({ text: ch, inverse, cursor });
			}
			return out;
		});
		return { runs, text: d.screenLines(), row: d.row, col: d.col };
	}
}

/** One past the last cell with a character or inverse video in it. @param {string[]} cells @param {boolean[]} marks */
function lastUsed(cells, marks) {
	let n = cells.length;
	while (n > 0 && cells[n - 1] === ' ' && !marks[n - 1]) n--;
	return n;
}

/** @returns {View} */
function keptView() {
	try {
		const v = globalThis.localStorage?.getItem(VIEW_KEY);
		return v === 'glass' || v === 'display' ? v : 'paper';
	} catch {
		return 'paper';
	}
}

/** @param {string} key */
function keptFlag(key) {
	try {
		return globalThis.localStorage?.getItem(key) === '1';
	} catch {
		return false;
	}
}

/** @param {string} key @param {string | null} value null forgets it */
function keep(key, value) {
	try {
		if (value === null) globalThis.localStorage?.removeItem(key);
		else globalThis.localStorage?.setItem(key, value);
	} catch {
		/* Storage forbidden: it lasts until the page goes. */
	}
}

/** Whether the person has picked a baud rate on this browser. */
function keptBaudChoice() {
	try {
		return globalThis.localStorage?.getItem(BAUD_KEY) != null;
	} catch {
		return false;
	}
}

function keptBaud() {
	try {
		const n = Number(globalThis.localStorage?.getItem(BAUD_KEY) ?? 0);
		return BAUDS.some((b) => b.baud === n) ? n : 0;
	} catch {
		return 0;
	}
}

function keptSwitches() {
	try {
		return dataSwitchesSeedWord(globalThis.localStorage?.getItem(SWITCHES_KEY) ?? '') ?? 0;
	} catch {
		return 0;
	}
}

/** @returns {Speed} */
/** The pace kept, if it is one of RATES; a real KA10's otherwise. */
function keptRate() {
	try {
		const r = Number(globalThis.localStorage?.getItem(RATE_KEY) ?? 1);
		if (RATES.some((x) => x.rate === r)) return r;
	} catch {
		/* Storage forbidden: a real KA10's pace. */
	}
	return 1;
}

export const pdp10 = new Pdp10();
