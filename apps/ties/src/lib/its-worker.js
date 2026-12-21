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
// flat out only for keys not yet read, so the game's time goes by at the rate.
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
// MDL: watch ({ globals, zork, open }) asks for the memory of the job the console types to, read
// at the same pace while anything is wanted, and only while that job waits for a key, so nothing
// is half changed. Answers mdl when it differs: { job, globals, opened, zork }, or { job, none }
// when the job is not an MDL. `open` holds paths into the globals (ka10/mdl.ts, follow), as JSON.
//
// Snapshots, between slices: save ({ n }) answers saved ({ n, cycles, files }), the machine's
// snapshot directory (ka10/snapshot.ts) with PAGE_FILE beside it; load ({ n, files }) puts one
// back into the machine running, which must be the same system on the same packs, and answers
// loaded ({ n }). Either answers snapError ({ n, message }) instead.
import { ItsMachine, MemoryStore, Tops10Machine, Mdl, itsJobCore, itsJobOnTty, itsJobTable, itsJobs, itsPageMaps, itsSymbols, keepTtyPresent, setSystemLog, tops10JobTable, tops10Jobs, unpackZip, zorkState } from '@wwsff/cabinet/ka10';

const BLOCK = 1024;
const QUIET_MS = 3000;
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
/** Output since the current step began, for its wait. */
let since = '';
/** @type {Step[]} */
let steps = [];
let stepStarted = false;
let idleUntil = 0;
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
/** What the page is looking at in MDL. @type {{ globals: boolean, zork: boolean, open: string[] }} */
let watching = { globals: false, zork: false, open: [] };
let mdlAt = 0;
let mdlKey = '';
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

/** Run the boot script's next step as far as it can go now. */
function script() {
	const cpu = m?.cpu;
	while (cpu && steps.length) {
		const s = steps[0];
		if (!stepStarted) {
			stepStarted = true;
			since = '';
			if (s.phase) post({ type: 'phase', text: s.phase });
			if (s.keys) {
				m?.cty.type(s.keys);
				if (out) post({ type: 'out', text: out });
				out = '';
				post({ type: 'keyed', keys: s.keys });
			}
			if (s.idle) idleUntil = cpu.events.now + s.idle * tps;
		}
		if (s.wait && !since.includes(s.wait)) return;
		if (s.prompt && !since.endsWith(s.prompt)) return;
		if (s.idle && cpu.events.now < idleUntil) return;
		steps.shift();
		stepStarted = false;
		if (!steps.length) post({ type: 'phase', text: '' });
	}
}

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

/** @param {import('@wwsff/cabinet/ka10').Ka10} cpu @param {import('@wwsff/cabinet/ka10').ItsJobTable} table */
function lookAtMdl(cpu, table) {
	const job = itsJobOnTty(itsJobs(cpu, table), 0)?.job;
	if (!job || job.state !== 'blocked') return;
	pageMaps ??= itsPageMaps(cpu);
	if (pageMaps === null) return;
	jobCore = itsJobCore(cpu, table, pageMaps, job.number, jobCore);
	const mdl = Mdl.find(jobCore.words);
	const name = job.xjname || job.jname;
	/** @param {import('@wwsff/cabinet/ka10').MdlValue} v */
	const row = (v) => ({ type: v.type, text: mdl?.print(v, 1).slice(0, 300) ?? '', more: !!mdl?.inside(v, 1) });
	const answer = !mdl
		? { job: name, none: true }
		: {
				job: name,
				globals: watching.globals ? mdl.globals().map((g) => ({ name: g.name, oblist: g.oblist, ...row(g.value) })) : null,
				opened: Object.fromEntries(
					watching.open.map((key) => {
						const [global, oblist, ...path] = JSON.parse(key);
						const v = mdl.follow(global, oblist, path);
						return [key, (v && mdl.inside(v)?.map(row)) ?? null];
					})
				),
				zork: watching.zork ? zorkState(mdl) : null
			};
	const key = JSON.stringify(answer);
	if (key !== mdlKey) post({ type: 'mdl', ...answer });
	mdlKey = key;
}

function slice() {
	if (stopped || !m) return;
	const cpu = m.cpu;
	const t0 = performance.now();
	try {
		fastNow = rate === Infinity || (zoom && (steps.length > 0 || m.cty.typeahead > 0 || (!clocked && t0 - lastActive < QUIET_MS)));
		if (fastNow) {
			anchor = null;
			while (performance.now() - t0 < SLICE_MS) {
				if (halted(cpu.run(dancing ? 2_000 : 10_000))) break;
				if (dancing) samplePc();
				script();
			}
		} else {
			anchor ??= { wall: t0, sim: cpu.events.now };
			const target = anchor.sim + ((t0 - anchor.wall) / 1000) * tps * rate;
			while (cpu.events.now < target && performance.now() - t0 < SLICE_MS) {
				if (halted(cpu.run(1_000))) break;
				if (dancing) samplePc();
				script();
			}
		}
	} catch (e) {
		stopped = true;
		post({ type: 'error', message: e instanceof Error ? e.message : String(e) });
	}
	if (up && sysLogSet !== sysLog && setSystemLog(cpu, sysLog)) sysLogSet = sysLog;
	if (up && !idleLogout && t0 - presentAt > 1000 && keepTtyPresent(cpu, 0)) presentAt = t0;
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
	if (up && jobTable && (watching.globals || watching.zork) && t0 - mdlAt > JOBS_MS) {
		mdlAt = t0;
		lookAtMdl(cpu, jobTable);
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
		if (steps.length) since += c;
		if (!up && !tops10) up = (tail = (tail + c).slice(-12)) === 'IN OPERATION';
		lastActive = performance.now();
	};
	onTops10 = tops10;
	// Core in shared memory when the page is cross-origin isolated, so the memory panel reads it
	// without asking; otherwise it asks with peek, as before.
	const shared = !!globalThis.crossOriginIsolated;
	m = tops10 ? new Tops10Machine({ rung: 'halves', shared, print }) : new ItsMachine({ rung: 'halves', shared, print });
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
		if (store.has(CONSOLE_FILE)) post({ type: 'console', shown: JSON.parse(store.text(CONSOLE_FILE)) });
		steps = start.steps;
		if (!steps.length) post({ type: 'phase', text: '' });
	} else {
		if (m instanceof Tops10Machine) m.boot();
		else {
			m.pt.attach(await bytesOf(start.tape));
			m.bootPtr();
		}
		steps = start.steps;
	}
	m.cpu.SW = switches;
	danceFrom(performance.now());
	lastActive = performance.now();
	lastStatsWall = performance.now();
	ready = true;
	slice();
}

/** @param {number} n */
function saveSnapshot(n) {
	if (!m || !ready) throw new Error('The machine is still starting.');
	const store = new MemoryStore();
	m.saveSnapshot(store, system);
	store.put(PAGE_FILE, JSON.stringify({ system, packs: packNames, up }));
	const files = [...store.files];
	postMessage({ type: 'saved', n, cycles: m.cycles, files }, files.map(([, bytes]) => bytes.buffer));
}

/** @param {number} n @param {[string, Uint8Array][]} files */
function loadSnapshot(n, files) {
	if (!m || !ready) throw new Error('The machine is still starting.');
	const store = new MemoryStore();
	for (const [path, bytes] of files) store.put(path, bytes);
	const page = store.has(PAGE_FILE) ? JSON.parse(store.text(PAGE_FILE)) : {};
	if (page.system && page.system !== system) throw new Error(`This snapshot is of ${page.system}; this page is running ${system}.`);
	if (Array.isArray(page.packs) && page.packs.join() !== packNames.join()) throw new Error(`This snapshot was taken on other packs: ${page.packs.join(', ')}.`);
	m.loadSnapshot(store);
	m.cpu.SW = switches;
	steps = [];
	stepStarted = false;
	since = out = tail = '';
	up = !!page.up;
	symbolsSent = false;
	sysLogSet = null;
	jobTable = jobTable10 = null;
	pageMaps = null;
	jobsKey = mdlKey = '';
	anchor = null;
	lastActive = performance.now();
	lastInstructions = m.cpu.instructions;
	danceFrom(performance.now());
	post({ type: 'phase', text: '' });
	post({ type: 'loaded', n, cycles: m.cycles });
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
		m.cty.type(msg.text);
		lastActive = performance.now();
	} else if (msg.type === 'steps' && m) {
		steps.push(...msg.steps);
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
		switches = Number(msg.word) || 0;
		if (m) m.cpu.SW = switches;
	} else if (msg.type === 'save' || msg.type === 'load') {
		try {
			if (msg.type === 'save') saveSnapshot(msg.n);
			else loadSnapshot(msg.n, msg.files);
		} catch (err) {
			post({ type: 'snapError', n: msg.n, message: err instanceof Error ? err.message : String(err) });
		}
	} else if (msg.type === 'watch') {
		watching = msg.watching;
		mdlAt = 0;
		mdlKey = '';
	} else if (msg.type === 'peek' && m) {
		const cpu = m.cpu;
		const user = !!msg.user;
		const count = Math.max(0, Math.min(256, Number(msg.count) || 0));
		const at = (/** @type {number} */ i) => (msg.from + i) & 0o777777;
		const words = Array.from({ length: count }, (_, i) => (cpu.look ? cpu.look(at(i), user) : Number(cpu.examine(at(i)))));
		post({ type: 'mem', from: msg.from, user, words, pc: cpu.PC, pcUser: (cpu.FLAGS & USER) !== 0, acs: Array.from({ length: 16 }, (_, i) => Number(cpu.examine(i))) });
	}
};
