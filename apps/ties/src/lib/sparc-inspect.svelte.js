// What the SPARCstation page's panels ask its worker (sparc-worker.js) and what it answers: the
// memory node's words and registers, the virtual memory node's map, the running kernel's
// symbols, and the SunOS node's processes and counters. Nothing asked changes the machine.

/**
 * @typedef {{ seconds: number, pc: number, npc: number, psr: number, wim: number, tbr: number, y: number, regs: number[], boot: boolean, context: number, contexts: number }} SparcCpu
 * @typedef {{ from: number, ctx: number, fetch: boolean, words: (number | null)[], cpu: SparcCpu }} SparcMem
 * @typedef {{ va: number, pa: number, pages: number, pte: number }} SparcRun
 * @typedef {{ ctx: number, context: number, contexts: number, runs: SparcRun[] }} SparcMap
 * @typedef {import('@wwsff/cabinet/sparc').SunosProc} SunosProc
 * @typedef {import('@wwsff/cabinet/sparc').SunosStats} SunosStats
 * @typedef {{ procs: SunosProc[] | null, stats: SunosStats | null, note: string, at: number }} SunosNow
 * @typedef {{ cpu: number[], disks: number[] }} SunosDelta
 */

export class SparcInspect {
	/** @type {SparcMem | null} */
	mem = $state.raw(null);
	/** @type {SparcMap | null} */
	map = $state.raw(null);
	/** Where another panel asked the memory node to go. @type {{ va: number, ctx: number | null, seq: number } | null} */
	goto = $state.raw(null);
	/** The kernel's symbols by value, once the worker has read them. @type {{ values: Uint32Array, names: string[] } | null} */
	symbols = $state.raw(null);
	/** Why there are no symbols, or how many there are. */
	symbolsNote = $state('');
	/** @type {SunosNow | null} */
	sunos = $state.raw(null);
	/** Since the answer before: the CPU's split (user, nice, system, idle) and each disk's transfers a second. @type {SunosDelta | null} */
	sunosDelta = $state.raw(null);
	#send;
	#askedSymbolsAt = -Infinity;
	#seq = 0;

	/** @param {(msg: object) => void} send */
	constructor(send) {
		this.#send = send;
	}

	/** Words from `from`, in context `ctx` (null for the current one); `fetch` reads as instructions do. @param {number} from @param {number} count @param {number | null} ctx @param {boolean} fetch */
	peek(from, count, ctx, fetch) {
		this.#send({ type: 'peek', from, count, ctx, fetch });
	}

	/** @param {number | null} ctx */
	askMap(ctx) {
		this.#send({ type: 'mmu', ctx });
	}

	/** The symbols, until they come, at most every five seconds: before the kernel is up there are none. */
	askSymbols() {
		const now = performance.now();
		if (this.symbols || now - this.#askedSymbolsAt < 5000) return;
		this.#askedSymbolsAt = now;
		this.#send({ type: 'symbols' });
	}

	askSunos() {
		this.#send({ type: 'sunos' });
	}

	/** An address as symbol+offset, or '' if no symbol is near below it. @param {number} va */
	name(va) {
		const s = this.symbols;
		if (!s) return '';
		const v = s.values;
		const at = va >>> 0;
		let lo = 0;
		let hi = v.length - 1;
		if (hi < 0 || at < /** @type {number} */ (v[0])) return '';
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (/** @type {number} */ (v[mid]) <= at) lo = mid;
			else hi = mid - 1;
		}
		const off = at - /** @type {number} */ (v[lo]);
		if (off > 0x10000) return '';
		return off ? `${s.names[lo]}+${off.toString(16)}` : /** @type {string} */ (s.names[lo]);
	}

	/** A symbol's value, with or without its leading underscore; null if there is none. @param {string} name */
	valueOf(name) {
		const s = this.symbols;
		if (!s) return null;
		let i = s.names.indexOf(name);
		if (i < 0 && !name.startsWith('_')) i = s.names.indexOf(`_${name}`);
		return i < 0 ? null : /** @type {number} */ (s.values[i]);
	}

	/** @param {number} va @param {number | null} ctx */
	show(va, ctx) {
		this.goto = { va, ctx, seq: ++this.#seq };
	}

	/** Takes the worker's answer if it is one of these; false otherwise. @param {any} msg */
	hear(msg) {
		if (msg.type === 'mem') {
			this.mem = msg;
			this.askSymbols();
		}
		else if (msg.type === 'mmu') this.map = msg;
		else if (msg.type === 'symbols') {
			this.symbols = msg.values ? { values: msg.values, names: msg.names.split('\n') } : null;
			this.symbolsNote = msg.note;
		} else if (msg.type === 'sunos') {
			const before = this.sunos;
			this.sunos = { procs: msg.procs, stats: msg.stats, note: msg.note, at: performance.now() };
			this.sunosDelta = before?.stats && msg.stats ? delta(before.stats, msg.stats, (this.sunos.at - before.at) / 1000) : null;
			this.askSymbols();
		} else return false;
		return true;
	}
}

/** @param {SunosStats} a @param {SunosStats} b @param {number} secs @returns {SunosDelta | null} */
function delta(a, b, secs) {
	const ticks = b.cpTime.map((t, i) => t - (a.cpTime[i] ?? 0));
	const total = ticks.reduce((x, y) => x + y, 0);
	if (total <= 0 || secs <= 0) return null;
	return { cpu: ticks.map((t) => t / total), disks: b.diskXfers.map((x, i) => (x - (a.diskXfers[i] ?? 0)) / secs) };
}

export const hex8 = (/** @type {number} */ n) => (n >>> 0).toString(16).padStart(8, '0');
