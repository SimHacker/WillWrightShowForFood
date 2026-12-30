// The PDP-10 page's KA10, off the page's thread: ITS on the halves rung, booted as
// packages/cabinet/scripts/ka10-its.mjs boots it; TOPS-10 6.03 from its own packs, as
// ka10-tops10.mjs boots it (packages/cabinet/tops10/README.md); or a RIM tape on the bare machine.
//
// A pack is read in 32 KB chunks with HTTP Range requests. The chunks a boot needs (warm.json)
// are fetched first, eight at a time; any other is fetched the moment ITS reads it, with a
// synchronous request, which a worker may make and which the RP10 needs, since it reads a block
// inside an instruction. What ITS writes stays here, in memory.
//
// Speed: `rate` keeps simulated time to wall time times the rate, 1 a KA10's own pace, Infinity
// flat out. With `zoom` it runs flat out while the console is busy, and at the rate once it has
// been quiet for QUIET_MS: a game's turn goes by at once, and an idle ITS does not hold a core.
// While `clocked` (a game whose world moves on the machine's clock, as MUD's mobiles do) it runs
// flat out only for keys not yet read and while the game is sending text, within SENDING_MS of
// its last character: printing takes the same simulated time either way, so the mobiles get no
// more moves for it, but a reply comes at the page's baud rate instead of MDL's pace at 1x.
//
// Waiting: once ITS is up, when the job on the console (TTY 0) is hung waiting for a typed
// character (its flush instruction is the TTY code's SKIPG TICC(I), or SKIPG TACC(I) for a line)
// and no keys are
// waiting, the program you're talking to is waiting for you. Then the machine runs at the rate set
// but never faster than a KA10's own pace, MAX and Zoom too, so what a program times by the clock
// while you think (ANIMAL's reminder after 11 seconds with no period) takes that long on this
// page's clock too; the daemons (COMSAT, the dragon) go on at their own pace meanwhile. A key, or
// the job hanging on anything else (the disk, its output), ends it.
//
// The bus dance (bus-dance.svelte.js), while the page has it on: where the PC is after each run,
// ITS's or a program's; the cylinders the packs are read and written at; and, from the KA10's
// own counters, the interrupts by level, the system calls by opcode and the share of the
// instructions run in user mode; all since the last DANCE_MS.
//
// In: { type: 'start', ... }, { type: 'keys', text }, { type: 'speed', rate, zoom, clocked }, { type: 'dance', on },
// { type: 'switches', word }.
// Out: out (text), phase (what it is doing), keyed (the keys a step typed, in order with the
// output), stats, dance, halt, error, console (a snapshot's paper, for the page to show on a
// start from one). In also: syslog (where
// the system job types its log: tty 0 for the console, -1 for nowhere), idle (whether GUNNER may
// log out an idle console; if not, the console's last input time is kept current once a second).
//
// The memory node: peek ({ from, count, user }) answers mem, the words as ITS or the running job
// sees them, with the PC and the accumulators. When the page is cross-origin isolated, core is in
// shared memory: the worker posts shared ({ core }) once, publishes the registers after every
// slice, and the page reads words itself; once ITS is up, symbols posts exec DDT's table.
// Jobs: every JOBS_MS, read out of core: on ITS as PEEK reads them (ka10/its-jobs.ts), posted as
// { type: 'jobs', jobs, trees }; on TOPS-10 as SYSTAT reads them through GETTAB's tables
// (ka10/tops10-jobs.ts), posted as { type: 'jobs10', jobs }; each when anything but a PC changed.
//
// Objects: watch ({ zork, worlds, browse }) asks for what is in the memory of the jobs whose
// language has a reader (ka10/maclisp.ts, ka10/mdl.ts), at the same pace while anything is wanted.
// A job is read only while it waits in a system call or is stopped, so nothing is half changed.
// Answers, each when it differs: worlds ({ list }), every such job with its number bases and
// other facts; browse ({ job, view }), one job's globals, roots and what is open (objects.ts), for
// `browse: { job, globals, open }`, where a null job is the console's; and zork ({ zork }).
//
// Lines: line ({ line, on, steps }) plugs a terminal into the TK10's line, ITS's TTY line + 1, and
// types the steps at it; lineKeys ({ line, text }) types. Answers lineOut ({ line, text }) and
// linePhase ({ line, text }), empty when its steps are done.
//
// Snapshots, between slices: save ({ n }) answers saved ({ n, cycles, files }), the machine's
// snapshot directory (ka10/snapshot.ts) with PAGE_FILE beside it; load ({ n, files }) puts one
// back into the machine running, which must be the same system on the same packs, and answers
// loaded ({ n }). Either answers snapError ({ n, message }) instead.
import { ItsMachine, MemoryStore, Tops10Machine, MacLisp, Mdl, browseObjects, itsAcTable, itsAddress, itsJobAcs, itsJobCore, itsJobOnTty, itsJobTable, itsJobs, itsPageMaps, itsSymbols, keepTtyPresent, setSystemLog, tops10JobTable, tops10Jobs, unpackZip, zorkState } from '@wwsff/cabinet/ka10';
import { Tape, sumOf } from '@wwsff/cabinet/stream';

const BLOCK = 1024;
const QUIET_MS = 3000;
const SENDING_MS = 40;
const SLICE_MS = 25;
const STATS_MS = 500;
const JOBS_MS = 500;
const DANCE_MS = 100;
/** RP03 blocks per cylinder: 20 surfaces of 10 sectors. */
const CYLINDER = 200;
/** The KA10's user-mode flag (USER in ka10/defs.ts), and what a user PC is keyed above. */
const USER = 0o200;
const USER_KEY = 0o1000000;

/** What the worker knows about a snapshot that the machine doesn't. */
const PAGE_FILE = 'page/worker.json';
/** The console's part of a snapshot, which the page keeps; the worker only forwards it on a start. */
const CONSOLE_FILE = 'page/console.json';

/** @typedef {{ keys?: string, wait?: string, prompt?: string, idle?: number, phase?: string }} Step */

class RangePack {
	/** @param {string} url @param {number} chunk bytes per fetch @param {number} unit its drive */
	constructor(url, chunk, unit) {
		this.url = url;
		this.unit = unit;
		this.chunk = chunk;
		this.per = chunk / BLOCK;
		/** @type {Map<number, Uint8Array>} */
		this.chunks = new Map();
		/** @type {Map<number, BigUint64Array>} */
		this.dirty = new Map();
		this.bytes = 0;
	}

	/** @param {number} c */
	range(c) {
		return `bytes=${c * this.chunk}-${(c + 1) * this.chunk - 1}`;
	}

	/** @param {number} c @param {ArrayBuffer} buffer @param {number} status */
	keep(c, buffer, status) {
		if (status !== 206) throw new Error(`${this.url} answered ${status} to a range request`);
		const bytes = new Uint8Array(buffer);
		this.chunks.set(c, bytes);
		this.bytes += bytes.length;
		return bytes;
	}

	/** @param {number} c */
	async prefetch(c) {
		if (this.chunks.has(c)) return;
		const res = await fetch(this.url, { headers: { Range: this.range(c) } });
		this.keep(c, await res.arrayBuffer(), res.status);
	}

	/** @param {number} c */
	fetchNow(c) {
		const x = new XMLHttpRequest();
		x.open('GET', this.url, false);
		x.responseType = 'arraybuffer';
		x.setRequestHeader('Range', this.range(c));
		x.send();
		return this.keep(c, x.response, x.status);
	}

	/** @param {number} block @param {BigUint64Array} into */
	read(block, into) {
		if (dancing) seek(this.unit, block);
		const kept = this.dirty.get(block);
		if (kept) return into.set(kept);
		const c = Math.floor(block / this.per);
		const bytes = this.chunks.get(c) ?? this.fetchNow(c);
		const at = (block % this.per) * BLOCK;
		const view = new DataView(bytes.buffer, bytes.byteOffset);
		for (let i = 0; i < 128; i++) into[i] = at + i * 8 + 8 <= bytes.length ? view.getBigUint64(at + i * 8, true) : 0n;
	}

	/** @param {number} block @param {BigUint64Array} from */
	write(block, from) {
		if (dancing) seek(this.unit, block);
		this.dirty.set(block, BigUint64Array.from(from));
	}
}

let dancing = false;
let lastDance = 0;
/** @type {Map<number, number>} */
const pcs = new Map();
/** @type {Map<number, number>} */
const cylinders = new Map();
/** The KA10's dance counters as last posted. */
let danced = { uuos: new Float64Array(0o100), interrupts: new Float64Array(8), user: 0, instructions: 0, sim: 0, wall: 0 };

/** @param {Map<number, number>} map @param {number} key */
const tally = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
/** @param {number} unit @param {number} block */
const seek = (unit, block) => tally(cylinders, unit * 1000 + Math.floor(block / CYLINDER));

/** Where the PC is now, after a run: a program's address is keyed above ITS's. */
function samplePc() {
	const cpu = m?.cpu;
	if (cpu) tally(pcs, cpu.PC + (cpu.FLAGS & USER ? USER_KEY : 0));
}

/** Start the dance's counts from now, so turning it on is not a burst of old news. */
function danceFrom(now) {
	const cpu = m?.cpu;
	pcs.clear();
	cylinders.clear();
	lastDance = now;
	if (cpu) danced = { uuos: Float64Array.from(cpu.uuos ?? []), interrupts: Float64Array.from(cpu.interrupts ?? []), user: cpu.userInstructions ?? 0, instructions: cpu.instructions, sim: cpu.events.now, wall: now };
}

/** @param {Float64Array | undefined} now @param {Float64Array} was @returns {[number, number][]} */
const deltas = (now, was) => (now ? [...now].flatMap((n, i) => (n > (was[i] ?? 0) ? [/** @type {[number, number]} */ ([i, n - (was[i] ?? 0)])] : [])) : []);

function dance(now) {
	const cpu = m?.cpu;
	if (!dancing || !cpu || now - lastDance < DANCE_MS) return;
	const ran = cpu.instructions - danced.instructions;
	post({
		type: 'dance',
		pcs: [...pcs],
		cylinders: [...cylinders],
		interrupts: deltas(cpu.interrupts, danced.interrupts),
		calls: deltas(cpu.uuos, danced.uuos),
		user: ran > 0 ? ((cpu.userInstructions ?? 0) - danced.user) / ran : 0,
		rate: (cpu.events.now - danced.sim) / tps / Math.max(0.001, (now - danced.wall) / 1000)
	});
	danceFrom(now);
}

/** @type {ItsMachine | Tops10Machine | null} */
let m = null;
/** @type {RangePack[]} */
let packs = [];
/** Simulated seconds a wall second: 1 is a KA10's own pace, Infinity flat out. */
let rate = 1;
let zoom = true;
let clocked = false;
let lastActive = 0;
let out = '';
/** Types steps at a terminal, each when what it waits for has printed. */
class Typist {
	/** @param {(keys: string) => void} type @param {(text: string) => void} phase */
	constructor(type, phase) {
		this.type = type;
		this.phase = phase;
		/** @type {Step[]} */
		this.steps = [];
		/** Output since the current step began, for its wait. */
		this.since = '';
		this.started = false;
		this.idleUntil = 0;
	}

	/** @param {string} c */
	heard(c) {
		if (this.steps.length) this.since += c;
	}

	drop() {
		this.steps = [];
		this.started = false;
		this.since = '';
	}

	/** The next step as far as it can go now. @param {number} now simulated time */
	run(now) {
		while (this.steps.length) {
			const s = this.steps[0];
			if (!this.started) {
				this.started = true;
				this.since = '';
				if (s.phase) this.phase(s.phase);
				if (s.keys) this.type(s.keys);
				if (s.idle) this.idleUntil = now + s.idle * tps;
			}
			if (s.wait && !this.since.includes(s.wait)) return;
			if (s.prompt && !this.since.endsWith(s.prompt)) return;
			if (s.idle && now < this.idleUntil) return;
			this.steps.shift();
			this.started = false;
			if (!this.steps.length) this.phase('');
		}
	}
}

/**
 * What reaches the machine from outside goes through here, to be recorded and played back
 * (machine-tape.svelte.js). Out: tape, a page event played back, or `ended` with whether the
 * machine is as it was when the recording stopped, or `taken` when a person typed over it.
 */
const tape = new Tape({
	now: () => m?.cpu.events.now ?? 0,
	hz: () => tps,
	devices: {
		tty: {
			dialect: 'ksr33',
			kinds: {
				text: (text) => {
					m?.cty.type(String(text));
					lastActive = performance.now();
				}
			}
		},
		sw: { dialect: 'ka10-switches', kinds: { set: (word) => setSwitches(Number(word)) } },
		its: {
			dialect: 'ka10-its',
			kinds: {
				line: (line, on) => plugIn(Number(line), !!on),
				text: (line, text) => {
					if (m instanceof ItsMachine) m.tk.type(Number(line), String(text));
					lastActive = performance.now();
				},
				present: (tty) => m && keepTtyPresent(m.cpu, Number(tty)),
				log: (tty) => m && setSystemLog(m.cpu, Number(tty))
			}
		}
	},
	page: (id, json) => post({ type: 'tape', op: 'page', id, json }),
	ended: (s) => post({ type: 'tape', op: 'ended', same: s.sum === undefined ? null : s.sum === sum() })
});

/** The machine as it is, as a sum: SNAPSHOT.yml only names it. */
function sum() {
	const store = new MemoryStore();
	m?.saveSnapshot(store, system);
	return sumOf(store.files, (path) => path === 'SNAPSHOT.yml');
}

/** A person typed over a recording: the machine is theirs from here. */
function takeOver() {
	if (tape.mode !== 'playing') return;
	tape.stop();
	post({ type: 'tape', op: 'taken' });
}

/** @param {number} word */
function setSwitches(word) {
	switches = word;
	if (m) m.cpu.SW = word;
}

/** Run for `n` of the machine's time, or to the next thing on the tape. @param {import('@wwsff/cabinet/ka10').Ka10} cpu @param {number} n */
function run(cpu, n) {
	const now = cpu.events.now;
	const end = tape.until(now + n);
	const why = end > now ? cpu.run(end - now) : 'budget';
	tape.poll();
	return why;
}

const operator = new Typist(
	(keys) => {
		tape.put('tty', 'text', keys);
		if (out) post({ type: 'out', text: out });
		out = '';
		post({ type: 'keyed', keys });
	},
	(text) => post({ type: 'phase', text })
);
/** The terminals plugged into the TK10, by line. @type {Map<number, { out: string, typist: Typist }>} */
const lines = new Map();

/** @param {number} line @param {boolean} on @param {Step[]} steps */
function plug(line, on, steps) {
	if (!(m instanceof ItsMachine)) return;
	tape.put('its', 'line', line, on ? 1 : 0);
	lines.get(line)?.typist.steps.push(...steps);
	lastActive = performance.now();
}

/** @param {number} line @param {boolean} on */
function plugIn(line, on) {
	if (!(m instanceof ItsMachine)) return;
	m.tk.connect(line, on);
	if (!on) return void lines.delete(line);
	const typist = lines.get(line)?.typist ?? new Typist((keys) => tape.put('its', 'text', line, keys), (text) => post({ type: 'linePhase', line, text }));
	lines.set(line, { out: '', typist });
}
/** @type {{ wall: number, sim: number } | null} */
let anchor = null;
/** The PC a tape passes by halting at, octal; empty for ITS. */
let passAt = '';
let stopped = false;
let lastStats = 0;
let lastInstructions = 0;
let lastStatsWall = 0;
let tps = 1_000_000;
/** The console's 36 data switches, which a program reads with .RDSW (.OPER 20). */
let switches = 0;
let fastNow = true;
/** ITS is waiting for you or its clock (see Waiting, above). */
let waiting = false;
/** The console's job by number, looked up each slice; null when there is none. @type {number | null} */
let consoleJob = null;
/** Where ITS keeps each terminal's counts of characters typed (TICC) and of activation characters (TACC), once it is up. @type {number | null} */
let ticc = null;
/** @type {number | null} */
let tacc = null;

/** Whether the console's job is hung waiting for a typed character, with no keys waiting (see Waiting). @param {any} cpu */
function waitingNow(cpu) {
	if (!up || !jobTable || consoleJob === null || !(m instanceof ItsMachine) || typing()) return false;
	ticc ??= itsAddress(cpu, 'TICC');
	tacc ??= itsAddress(cpu, 'TACC');
	if (ticc === null || tacc === null) return false;
	const L = jobTable.LUBLK;
	if (cpu.examine(jobTable.USTP + consoleJob * L) !== 0n) return false;
	// SKIPG TICC(I) or SKIPG TACC(I), the console being TTY 0: opcode 337, the address resolved.
	const fl = cpu.examine(jobTable.FLSINS + consoleJob * L);
	const y = Number(fl & 0o777777n);
	return fl >> 27n === 0o337n && (y === ticc || y === tacc);
}
/** Where the system job types its log: 0 the console, -1 nowhere. Set once ITS is up, and again on change. */
let sysLog = -1;
/** @type {number | null} */
let sysLogSet = null;
let idleLogout = false;
let presentAt = 0;
/** ITS has said IN OPERATION: its symbols are in core, and writing them sticks. */
let up = false;
let tail = '';
let symbolsSent = false;
/** @type {import('@wwsff/cabinet/ka10').ItsJobTable | null} */
let jobTable = null;
/** @type {import('@wwsff/cabinet/ka10').Tops10JobTable | null} */
let jobTable10 = null;
let onTops10 = false;
let jobsAt = 0;
let jobsKey = '';
/** What the page is looking at in the jobs' memory. @type {{ zork: boolean, worlds: boolean, browse: { job: number | null, globals: boolean, open: string[] } | null }} */
let watching = { zork: false, worlds: false, browse: null };
let looksAt = 0;
/** What was last posted, by message. @type {Map<string, string>} */
const said = new Map();
/** The jobs a reader knows, as last read, and the rest with when to try again. @type {Map<string, { world: Record<string, unknown> | null, again: number }>} */
const known = new Map();
/** A job no reader knows is tried again after this: DDT loads a program into a job it has made. */
const AGAIN_MS = 3000;
/** @type {import('@wwsff/cabinet/ka10').ItsAcTable | null} */
let acTable = null;
/** @type {number | null} */
let pageMaps = null;
/** @type {import('@wwsff/cabinet/ka10').JobCore | undefined} */
let jobCore;
/** What `start` booted, and the packs' file names: a snapshot loads only onto the same. */
let system = '';
/** @type {string[]} */
let packNames = [];
/** The packs are fetched and attached, and the machine is booted: a snapshot can be saved or loaded. */
let ready = false;

/** @param {Record<string, unknown>} msg */
const post = (msg) => postMessage(msg);

/** Every typist's next step, as far as it can go now. */
function script() {
	const now = m?.cpu.events.now ?? 0;
	operator.run(now);
	for (const { typist } of lines.values()) typist.run(now);
}

/** Someone is being typed to, or has keys waiting to be read. */
const typing = () => operator.steps.length > 0 || (m?.cty.typeahead ?? 0) > 0 || [...lines].some(([line, l]) => l.typist.steps.length > 0 || (m instanceof ItsMachine && m.tk.typeahead(line) > 0));

/** What the halves rung has handed the SIMH port, as [opcode, count] pairs, most first. @returns {[number, number][]} */
function handedOver(cpu) {
	const counts = cpu.coprocessed;
	if (!counts) return [];
	const out = [];
	for (let op = 0; op < counts.length; op++) if (counts[op]) out.push([op, counts[op]]);
	return out.sort((a, b) => b[1] - a[1]);
}

function stats(now) {
	const cpu = m?.cpu;
	if (!cpu || now - lastStats < STATS_MS) return;
	const mips = (cpu.instructions - lastInstructions) / ((now - lastStatsWall) * 1000);
	lastStats = lastStatsWall = now;
	lastInstructions = cpu.instructions;
	post({
		type: 'stats',
		instructions: cpu.instructions,
		seconds: cpu.events.now / tps,
		mips,
		fast: fastNow,
		pc: cpu.PC,
		reads: m?.dp.reads ?? 0,
		writes: m?.dp.writes ?? 0,
		coprocessed: handedOver(cpu),
		packs: packs.map((p) => ({ chunks: p.chunks.size, bytes: p.bytes, dirty: p.dirty.size }))
	});
}

/** @param {'halt' | string} why */
function halted(why) {
	if (why !== 'halt' || !m) return false;
	stopped = true;
	const pc = m.cpu.PC.toString(8);
	post({ type: 'halt', pc, pass: passAt ? pc === passAt : null });
	return true;
}

/** @param {string} type @param {Record<string, unknown>} msg */
function postChanged(type, msg) {
	const key = JSON.stringify(msg);
	if (said.get(type) !== key) post({ type, ...msg });
	said.set(type, key);
}

/** @param {import('@wwsff/cabinet/ka10').Ka10} cpu @param {import('@wwsff/cabinet/ka10').ItsJobTable} table @param {number} now */
function lookAtObjects(cpu, table, now) {
	pageMaps ??= itsPageMaps(cpu);
	acTable ??= itsAcTable(cpu);
	if (pageMaps === null || acTable === null) return;
	const all = itsJobs(cpu, table);
	const mine = itsJobOnTty(all, 0)?.job?.number ?? null;
	const key = (/** @type {import('@wwsff/cabinet/ka10').ItsJob} */ j) => `${j.number} ${j.uname} ${j.jname}`;
	const wanted = (/** @type {number} */ n) => watching.worlds || n === mine || n === watching.browse?.job;
	/** @type {number | null} */
	let shown = watching.browse ? (watching.browse.job ?? mine) : null;
	const isWorld = (/** @type {number | null} */ n) => all.jobs.some((j) => j.number === n && known.get(key(j))?.world);
	if (watching.browse && !isWorld(shown)) shown = all.jobs.find((j) => isWorld(j.number))?.number ?? shown;
	for (const k of known.keys()) if (!all.jobs.some((j) => key(j) === k)) known.delete(k);
	let browsed = false;
	for (const job of all.jobs) {
		const before = known.get(key(job));
		if (!wanted(job.number) || job.state === 'running' || (before && !before.world && now < before.again)) continue;
		jobCore = itsJobCore(cpu, table, pageMaps, job.number, jobCore);
		const mdl = Mdl.find(jobCore.words);
		const world = mdl ?? MacLisp.find(jobCore.words);
		known.set(key(job), { world: world && { language: world.language, facts: world.facts() }, again: now + AGAIN_MS });
		if (mdl && watching.zork && job.number === mine) postChanged('zork', { zork: zorkState(mdl) });
		if (world && watching.browse && job.number === shown) {
			browsed = true;
			postChanged('browse', { job: job.number, view: browseObjects(world, itsJobAcs(cpu, table, acTable, job), watching.browse) });
		}
	}
	if (watching.browse && !browsed && !isWorld(shown)) postChanged('browse', { job: null, view: null });
	if (watching.worlds) {
		const list = all.jobs.flatMap((j) => {
			const world = known.get(key(j))?.world;
			const tree = all.trees.find((t) => t.jobs.includes(j.number));
			return world ? [{ job: j.number, uname: j.uname, jname: j.jname, state: j.state, tty: tree?.tty ?? null, current: tree?.current === j.number, ...world }] : [];
		});
		postChanged('worlds', { list });
	}
}

function slice() {
	if (stopped || !m) return;
	const cpu = m.cpu;
	const t0 = performance.now();
	try {
		if (up && jobTable) consoleJob = itsJobOnTty(itsJobs(cpu, jobTable), 0)?.job?.number ?? null;
		if (waiting && !waitingNow(cpu)) {
			waiting = false;
			anchor = null;
		}
		fastNow = !waiting && (rate === Infinity || (zoom && (typing() || t0 - lastActive < (clocked ? SENDING_MS : QUIET_MS))));
		if (fastNow) {
			anchor = null;
			while (performance.now() - t0 < SLICE_MS) {
				if (halted(run(cpu, dancing ? 2_000 : 10_000))) break;
				if (dancing) samplePc();
				script();
				if (waitingNow(cpu)) {
					waiting = true;
					break;
				}
			}
		} else {
			// Waiting goes at a KA10's own pace at most; otherwise the rate set.
			const pace = waiting ? Math.min(rate, 1) : rate;
			anchor ??= { wall: t0, sim: cpu.events.now };
			const target = anchor.sim + ((t0 - anchor.wall) / 1000) * tps * pace;
			while (cpu.events.now < target && performance.now() - t0 < SLICE_MS) {
				if (halted(run(cpu, 1_000))) break;
				if (dancing) samplePc();
				script();
				const now = waitingNow(cpu);
				if (now !== waiting && (waiting || rate > 1)) {
					// Waiting starts or ends: the pace changes, from here.
					waiting = now;
					anchor = null;
					break;
				}
			}
		}
	} catch (e) {
		stopped = true;
		post({ type: 'error', message: e instanceof Error ? e.message : String(e) });
	}
	// A recording being played has these in it, at the moments they were done.
	const mine = up && tape.mode !== 'playing';
	if (mine && sysLogSet !== sysLog && setSystemLog(cpu, sysLog)) {
		sysLogSet = sysLog;
		tape.log('its', 'log', sysLog);
	}
	if (mine && !idleLogout && t0 - presentAt > 1000 && keepTtyPresent(cpu, 0)) {
		presentAt = t0;
		tape.log('its', 'present', 0);
		for (const line of lines.keys()) if (keepTtyPresent(cpu, line + 1)) tape.log('its', 'present', line + 1);
	}
	if (up && !symbolsSent) {
		const list = itsSymbols(cpu);
		if (list.length) post({ type: 'symbols', list });
		symbolsSent = list.length > 0;
	}
	if (up && t0 - jobsAt > JOBS_MS) {
		jobsAt = t0;
		jobTable ??= itsJobTable(cpu);
		if (jobTable) {
			const all = itsJobs(cpu, jobTable);
			const key = JSON.stringify([all.trees, all.jobs.map(({ pc: _, ...j }) => j)]);
			if (key !== jobsKey) post({ type: 'jobs', ...all });
			jobsKey = key;
		}
	}
	if (up && jobTable && (watching.worlds || watching.zork || watching.browse) && t0 - looksAt > JOBS_MS) {
		looksAt = t0;
		lookAtObjects(cpu, jobTable, t0);
	}
	if (onTops10 && t0 - jobsAt > JOBS_MS) {
		jobsAt = t0;
		jobTable10 ??= tops10JobTable(cpu);
		if (jobTable10) {
			const jobs = tops10Jobs(cpu, jobTable10);
			const key = JSON.stringify(jobs);
			if (key !== jobsKey) post({ type: 'jobs10', jobs });
			jobsKey = key;
		}
	}
	if (out) {
		post({ type: 'out', text: out });
		out = '';
	}
	for (const [line, l] of lines) {
		if (l.out) post({ type: 'lineOut', line, text: l.out });
		l.out = '';
	}
	cpu.publishLook?.();
	stats(performance.now());
	dance(performance.now());
	if (!stopped) setTimeout(slice, fastNow ? 0 : 10);
}

/** @param {string} url */
async function bytesOf(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${url}: ${res.status}`);
	return new Uint8Array(await res.arrayBuffer());
}

/**
 * @param {{ boot: 'its' | 'tops10' | 'tape', tape: string, packs: string[], warm: { chunk: number, packs: Record<string, number[]> }, steps: Step[], pass?: string, snapshot?: string }} start
 */
async function begin(start) {
	const tops10 = start.boot === 'tops10';
	/** @param {number} ch */
	const print = (ch) => {
		const c = String.fromCharCode(ch);
		out += c;
		operator.heard(c);
		if (!up && !tops10) up = (tail = (tail + c).slice(-12)) === 'IN OPERATION';
		lastActive = performance.now();
	};
	/** @param {number} line @param {number} ch */
	const lineOut = (line, ch) => {
		const l = lines.get(line);
		if (!l) return;
		const c = String.fromCharCode(ch);
		l.out += c;
		l.typist.heard(c);
		lastActive = performance.now();
	};
	onTops10 = tops10;
	// Core in shared memory when the page is cross-origin isolated, so the memory panel reads it
	// without asking; otherwise it asks with peek, as before.
	const shared = !!globalThis.crossOriginIsolated;
	m = tops10 ? new Tops10Machine({ rung: 'halves', shared, print }) : new ItsMachine({ rung: 'halves', shared, print, lineOut, now: () => new Date(tape.wall()) });
	const core = m.cpu.sharedCore?.() ?? null;
	if (core) {
		m.cpu.publishLook?.();
		post({ type: 'shared', core });
	}
	tps = 1_000_000 * m.cpu.events.ticksPerUsec;
	passAt = start.pass ?? '';
	if (start.boot !== 'tape') {
		packs = start.packs.map((url, unit) => new RangePack(url, start.warm.chunk, unit));
		// A snapshot restores core and the written blocks, so its program is up without the boot's
		// reads; the rest of a pack is still fetched the moment ITS reads it. Only a boot warms them.
		if (!start.snapshot) {
			const todo = packs.flatMap((p) => (start.warm.packs[p.url.slice(p.url.lastIndexOf('/') + 1)] ?? []).map((c) => [p, c]));
			let done = 0;
			post({ type: 'phase', text: `Fetching the packs: 0 of ${todo.length} chunks` });
			const next = async () => {
				for (let job = todo.shift(); job; job = todo.shift()) {
					await /** @type {RangePack} */ (job[0]).prefetch(/** @type {number} */ (job[1]));
					done++;
					if (done % 8 === 0 || !todo.length) post({ type: 'phase', text: `Fetching the packs: ${done} of ${done + todo.length} chunks` });
				}
			};
			await Promise.all(Array.from({ length: 8 }, next));
		}
		packs.forEach((p, u) => m?.dp.attach(u, p));
	}
	system = start.boot;
	packNames = packs.map((p) => p.url.slice(p.url.lastIndexOf('/') + 1));
	if (start.snapshot) {
		// Load the machine straight from the snapshot, no boot: its state, core and written blocks
		// (ka10/snapshot.ts), after the same checks the page's load makes. The console's paper is
		// the page's to keep, so it is handed back rather than loaded here.
		post({ type: 'phase', text: 'Loading the snapshot' });
		const res = await fetch(start.snapshot);
		if (!res.ok) throw new Error(`${start.snapshot} answered ${res.status}`);
		const store = await unpackZip(new Uint8Array(await res.arrayBuffer()));
		const page = store.has(PAGE_FILE) ? JSON.parse(store.text(PAGE_FILE)) : {};
		if (page.system && page.system !== system) throw new Error(`This snapshot is of ${page.system}; this page is running ${system}.`);
		if (Array.isArray(page.packs) && page.packs.join() !== packNames.join()) throw new Error(`This snapshot was taken on other packs: ${page.packs.join(', ')}.`);
		m.loadSnapshot(store);
		up = !!page.up;
		ticc = tacc = null;
		if (store.has(CONSOLE_FILE)) post({ type: 'console', shown: JSON.parse(store.text(CONSOLE_FILE)) });
		operator.steps = start.steps;
		if (!start.steps.length) post({ type: 'phase', text: '' });
	} else {
		if (m instanceof Tops10Machine) m.boot();
		else {
			m.pt.attach(await bytesOf(start.tape));
			m.bootPtr();
		}
		operator.steps = start.steps;
	}
	m.cpu.SW = switches;
	danceFrom(performance.now());
	lastActive = performance.now();
	lastStatsWall = performance.now();
	ready = true;
	slice();
}

/** @param {number} n @param {string} [recording] the name of a recording that starts here */
function saveSnapshot(n, recording) {
	if (!m || !ready) throw new Error('The machine is still starting.');
	if (recording) {
		if (operator.steps.length) throw new Error('The page is still typing; record when it is done.');
		tape.record(recording, 'ka10');
		tape.log('sw', 'set', switches);
	}
	const store = new MemoryStore();
	m.saveSnapshot(store, system);
	store.put(PAGE_FILE, JSON.stringify({ system, packs: packNames, up }));
	const files = [...store.files];
	postMessage({ type: 'saved', n, cycles: m.cycles, files }, files.map(([, bytes]) => bytes.buffer));
}

/** @param {number} n @param {[string, Uint8Array][]} files @param {import('@wwsff/cabinet/stream').Stream} [recording] one to play from there */
function loadSnapshot(n, files, recording) {
	if (!m || !ready) throw new Error('The machine is still starting.');
	const store = new MemoryStore();
	for (const [path, bytes] of files) store.put(path, bytes);
	const page = store.has(PAGE_FILE) ? JSON.parse(store.text(PAGE_FILE)) : {};
	if (page.system && page.system !== system) throw new Error(`This snapshot is of ${page.system}; this page is running ${system}.`);
	if (Array.isArray(page.packs) && page.packs.join() !== packNames.join()) throw new Error(`This snapshot was taken on other packs: ${page.packs.join(', ')}.`);
	tape.stop();
	m.loadSnapshot(store);
	m.cpu.SW = switches;
	operator.drop();
	for (const [line, l] of lines) {
		l.typist.drop();
		if (m instanceof ItsMachine) m.tk.connect(line);
	}
	out = tail = '';
	up = !!page.up;
	ticc = tacc = null;
	symbolsSent = false;
	sysLogSet = null;
	jobTable = jobTable10 = null;
	pageMaps = acTable = null;
	jobsKey = '';
	said.clear();
	known.clear();
	anchor = null;
	lastActive = performance.now();
	lastInstructions = m.cpu.instructions;
	danceFrom(performance.now());
	post({ type: 'phase', text: '' });
	post({ type: 'loaded', n, cycles: m.cycles });
	if (recording) tape.play(recording);
	if (stopped) {
		stopped = false;
		slice();
	}
}

onmessage = (e) => {
	const msg = e.data;
	if (msg.type === 'start')
		begin(msg).catch((err) => {
			stopped = true;
			post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
		});
	else if (msg.type === 'keys' && m) {
		// The page's display answers for itself (`auto`); a recording has those answers in it.
		if (!msg.auto) takeOver();
		tape.put('tty', 'text', msg.text);
	} else if (msg.type === 'steps' && m) {
		takeOver();
		operator.steps.push(...msg.steps);
		lastActive = performance.now();
	} else if (msg.type === 'speed') {
		rate = Number(msg.rate) > 0 ? Number(msg.rate) : 1;
		zoom = !!msg.zoom;
		clocked = !!msg.clocked;
		anchor = null;
	} else if (msg.type === 'dance') {
		dancing = !!msg.on;
		danceFrom(performance.now());
	} else if (msg.type === 'syslog') {
		sysLog = Number(msg.tty);
	} else if (msg.type === 'idle') {
		idleLogout = !!msg.logout;
	} else if (msg.type === 'switches') {
		takeOver();
		tape.put('sw', 'set', Number(msg.word) || 0);
	} else if (msg.type === 'tape') {
		if (msg.op === 'note') tape.note(msg.id, msg.json);
		else if (msg.op === 'stop') tape.stop();
		else if (msg.op === 'finish') {
			const stream = tape.finish();
			if (stream) stream.sum = sum();
			post({ type: 'saved', n: msg.n, stream });
		}
	} else if (msg.type === 'save' || msg.type === 'load') {
		try {
			if (msg.type === 'save') saveSnapshot(msg.n, msg.recording);
			else loadSnapshot(msg.n, msg.files, msg.recording);
		} catch (err) {
			post({ type: 'snapError', n: msg.n, message: err instanceof Error ? err.message : String(err) });
		}
	} else if (msg.type === 'watch') {
		watching = msg.watching;
		looksAt = 0;
		said.clear();
	} else if (msg.type === 'line') {
		plug(Number(msg.line), !!msg.on, msg.steps ?? []);
	} else if (msg.type === 'lineKeys') {
		takeOver();
		tape.put('its', 'text', Number(msg.line), String(msg.text));
	} else if (msg.type === 'peek' && m) {
		const cpu = m.cpu;
		const user = !!msg.user;
		const count = Math.max(0, Math.min(256, Number(msg.count) || 0));
		const at = (/** @type {number} */ i) => (msg.from + i) & 0o777777;
		const words = Array.from({ length: count }, (_, i) => (cpu.look ? cpu.look(at(i), user) : Number(cpu.examine(at(i)))));
		post({ type: 'mem', from: msg.from, user, words, pc: cpu.PC, pcUser: (cpu.FLAGS & USER) !== 0, acs: Array.from({ length: 16 }, (_, i) => Number(cpu.examine(i))) });
	}
};
