// The SPARC V7 integer unit and floating-point unit of the sun4c machines (the Fujitsu
// MB86901A of the SPARCstation 1 and the Cypress 7C601 of the SPARCstation 2), following
// the ISP descriptions of the SPARC Architecture Manual and MAME's sparc.cpp, which this
// emulator is compared against.
//
// Memory goes through a SparcBus in MAME's terms: a 32-bit word at a word-aligned address in
// one of the address spaces named by an ASI, with a mask of the byte lanes used. A bus that
// fails an access sets the CPU's mae flag (memory access exception), and the instruction
// then traps.

import { compileBlock, type BlockContext, type BlockCpu, type BlockFn } from "./compile.js";

export interface SparcBus {
	read(asi: number, addr: number, mask: number): number;
	write(asi: number, addr: number, data: number, mask: number): void;
}

/** Trap types. */
export const TT = {
	RESET: 0x00,
	INSTRUCTION_ACCESS: 0x01,
	ILLEGAL: 0x02,
	PRIVILEGED: 0x03,
	FP_DISABLED: 0x04,
	WINDOW_OVERFLOW: 0x05,
	WINDOW_UNDERFLOW: 0x06,
	ALIGNMENT: 0x07,
	FP_EXCEPTION: 0x08,
	DATA_ACCESS: 0x09,
	TAG_OVERFLOW: 0x0a,
	CP_DISABLED: 0x24,
	INTERRUPT: 0x10,
	TRAP_INSTRUCTION: 0x80,
} as const;

// Integer condition codes, packed as in PSR bits 23..20.
const N = 8;
const Z = 4;
const V = 2;
const C = 1;

// FSR fields.
const FSR_CEXC = 0x1f;
const FSR_AEXC_SHIFT = 5;
const FSR_FCC_SHIFT = 10;
const FSR_QNE = 1 << 13;
const FSR_FTT_SHIFT = 14;
const FSR_FTT = 7 << FSR_FTT_SHIFT;
const FSR_VER = 7 << 17;
const FSR_TEM_SHIFT = 23;
const FTT_IEEE = 1;
const FTT_UNIMPLEMENTED = 3;
const FTT_SEQUENCE = 4;

// IEEE exception bits in cexc.
const NV = 0x10;
const OF = 0x08;
const UF = 0x04;
const DZ = 0x02;
const NX = 0x01;

const MASK8 = [0xff000000 | 0, 0x00ff0000, 0x0000ff00, 0x000000ff];
const MASK16 = [0xffff0000 | 0, 0, 0x0000ffff, 0];
/** Entries in the compiled-block table, which is direct-mapped. */
const BLOCKS = 65536;

// The extra cycles MAME charges for each load and store, indexed by op3.
const LDST_CYCLES = [1, 1, 1, 2, 2, 2, 2, 3, 0, 1, 1, 0, 0, 3, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 0, 1, 1, 0, 0, 3, 0, 0];

// Scratch for moving bits between the FP registers and JavaScript numbers (little-endian host).
const fbuf = new ArrayBuffer(8);
const fbits = new Int32Array(fbuf);
const fsingle = new Float32Array(fbuf);
const fdouble = new Float64Array(fbuf);

const SNAN32 = (b: number): boolean => (b & 0x7f800000) === 0x7f800000 && (b & 0x3fffff) !== 0 && (b & 0x400000) === 0;
const SNAN64 = (hi: number, lo: number): boolean =>
	(hi & 0x7ff00000) === 0x7ff00000 && ((hi & 0x7ffff) !== 0 || lo !== 0) && (hi & 0x80000) === 0;

/** The odd part of a finite double's significand, as an integer below 2^53; zero for zero. */
const oddSignificand = (x: number): number => {
	fdouble[0] = x;
	const hi = fbits[1]!, lo = fbits[0]!;
	const top = (hi & 0xfffff) | (hi & 0x7ff00000 ? 0x100000 : 0);
	if (!top && !lo) return 0;
	const tz = lo ? 31 - Math.clz32(lo & -lo) : 63 - Math.clz32(top & -top);
	return (top * 4294967296 + (lo >>> 0)) / 2 ** tz;
};

/** Whether the product of two finite doubles is itself a double. Exact while the product is normal. */
const exactProduct = (a: number, b: number): boolean => oddSignificand(a) * oddSignificand(b) <= 9007199254740991;

/** Whether a double operation on finite operands, with a finite result, rounded it. */
const inexactD = (opf: number, x: number, y: number, r: number): boolean => {
	if (opf === 0x42 || opf === 0x46) {
		const b = opf === 0x42 ? y : -y;
		const bb = r - x;
		return x - (r - bb) + (b - bb) !== 0;
	}
	if (opf === 0x4a) return !exactProduct(x, y);
	if (opf === 0x4e) return r === 0 ? x !== 0 : !(exactProduct(r, y) && r * y === x);
	return !(exactProduct(r, r) && r * r === x);
};

/** What `Sparc.state` saves. The register file is not in it. */
export interface SparcState {
	pc: number;
	npc: number;
	icc: number;
	s: number;
	ps: number;
	et: number;
	pil: number;
	cwp: number;
	ef: number;
	ec: number;
	wim: number;
	tbr: number;
	y: number;
	fsr: number;
	fqAddr: number;
	fqInsn: number;
	fpState: number;
	annul: boolean;
	mae: boolean;
	irl: number;
	errorMode: boolean;
	errorTT: number;
	cycles: number;
	lastTrap: number;
	resetPending: boolean;
}

export interface SparcOptions {
	/** Register windows: 7 on the MB86901A (SPARCstation 1), 8 on the 7C601 (SPARCstation 2). */
	nwindows?: number;
	/** PSR impl and ver, bits 31..24. MAME's SPARCstation 1 reports 0. */
	implVer?: number;
	/** FSR ver, bits 19..17. */
	fpuVersion?: number;
}

export class Sparc {
	readonly nwindows: number;
	/** The registers: 8 globals, then 16 per window, then a slot that writes to %g0 land in. */
	readonly r: Int32Array;
	/** The current window's maps from register number to file index, for reads and for writes. */
	private rr: Int32Array = new Int32Array(32);
	private rw: Int32Array = new Int32Array(32);
	private readonly sink: number;

	pc = 0;
	npc = 4;
	/** N, Z, V, C as bits 3..0. */
	icc = 0;
	s = 1;
	ps = 1;
	et = 0;
	pil = 0;
	cwp = 0;
	ef = 0;
	ec = 0;
	wim = 0;
	tbr = 0;
	y = 0;
	readonly implVer: number;

	readonly f = new Int32Array(32);
	fsr = 0;
	/** The FP queue's one entry: the address and the instruction that raised the exception. */
	fqAddr = 0;
	fqInsn = 0;
	/** 0: executing; 1: an exception is pending, to trap at the next FP instruction; 2: in the exception, until the queue is stored. */
	fpState = 0;

	/** The instruction at pc is in an annulled delay slot. */
	annul = false;
	/** Memory access exception, set by the bus during an access. */
	mae = false;
	/** The highest interrupt request level the board asserts, 0 for none. */
	irl = 0;
	/** Set when the CPU enters error mode (a trap with traps disabled). */
	errorMode = false;
	errorTT = 0;
	cycles = 0;
	/** The trap type of the last trap taken, for tracing. */
	lastTrap = -1;
	/** Set by the board to reset the CPU at the next instruction boundary. */
	resetPending = false;
	/**
	 * The board's idle skip. A poll loop that only loads and branches may jump ahead by the
	 * returned number of cycles, which the board caps at the next interrupt or device event.
	 */
	onIdle: ((now: number) => number) | null = null;
	/** Set by the board's idle skip to stop the run where it is, in the idle loop. */
	holdIdle = false;
	/** Cycles the idle skip has jumped over, which no instruction ran in. */
	idleSkipped = 0;
	/**
	 * Sixteen instruction pages, direct-mapped by virtual page. The tag is the page with the
	 * supervisor bit in bit 20, or -1 when empty. The board clears them when a translation changes.
	 */
	readonly fetchTag = new Int32Array(16).fill(-1);
	readonly fetchBase = new Int32Array(16);
	fetchRam: Int32Array | null = null;
	/** RAM data pages, direct-mapped. A write bit is set only when the page is already modified. */
	readonly dataTag = new Int32Array(64).fill(-1);
	readonly dataBase = new Int32Array(64);
	readonly dataWrite = new Uint8Array(64);
	dataRam: Int32Array | null = null;
	/** Frame-buffer pages. The base is the byte index of the page in the card's video memory. */
	readonly fbTag = new Int32Array(32).fill(-1);
	readonly fbBase = new Int32Array(32);
	readonly fbWrite = new Uint8Array(32);
	fbVram: Uint8Array | null = null;
	fbDirty: Uint8Array | null = null;
	fbStride = 0;

	clearFetch(): void {
		this.fetchTag.fill(-1);
		this.dataTag.fill(-1);
		this.fbTag.fill(-1);
	}
	/**
	 * ASIs the board ignores, one byte per ASI. A store of one does nothing and a load reads
	 * zero. Sun4c sets the cache-flush ASIs. Null means every ASI reaches the bus.
	 */
	inertAsi: Uint8Array | null = null;
	/**
	 * Each window's maps, by CWP: reads, where `%g0` is a slot always 0, and writes, where it is
	 * the sink. Rows past `nwindows` are all 0, for a CWP no window has. A window change takes a row.
	 */
	readonly rrRows: Int32Array[];
	readonly rwRows: Int32Array[];
	/**
	 * Runs blocks compiled to JavaScript (compile.ts). Off, run() interprets every instruction. Off
	 * by default: the blocks agree with the interpreter but are slower (BENCHMARKS.md).
	 */
	compiled = false;
	/** Times a start is seen before it is compiled, so code that runs a few times is only interpreted. */
	blockHeatMin = 2000;
	/**
	 * Blocks compiled, blocks run, the cycles they took, and blocks dropped because their words
	 * changed.
	 */
	blocksCompiled = 0;
	blocksRun = 0;
	blockCycles = 0;
	blocksDropped = 0;
	/**
	 * The blocks, direct-mapped by a hash of the key: the start's physical word, the supervisor bit
	 * and the window. A null function is a start the compiler declined, for the word in blockWord;
	 * another word there clears it. A block pushed out compiles again when it is hot again.
	 */
	private readonly blockKey = new Int32Array(BLOCKS).fill(-1);
	private readonly blockFn: (BlockFn | null)[] = new Array<BlockFn | null>(BLOCKS).fill(null);
	private readonly blockSpan = new Int32Array(BLOCKS);
	private readonly blockWord = new Int32Array(BLOCKS);
	/** Starts not yet compiled, by the same hash: the start counted, and its count. */
	private readonly heatKey = new Int32Array(BLOCKS).fill(-1);
	private readonly blockHeat = new Uint32Array(BLOCKS);
	private readonly blockIo = new Int32Array(3);
	/** Where the run in hand ends. A device access that schedules something sooner brings it in (`stopBy`). */
	private runLimit = 0;
	private spinPc = 0;
	private spinN = 0;
	private readonly path = new Int32Array(32);
	private pathN = 0;
	private idleKey = 0;
	private idleYes = false;

	/** The registers and pins, for a snapshot. The register file and the FP registers are copied separately. */
	state(): SparcState {
		return {
			pc: this.pc, npc: this.npc, icc: this.icc, s: this.s, ps: this.ps, et: this.et, pil: this.pil,
			cwp: this.cwp, ef: this.ef, ec: this.ec, wim: this.wim, tbr: this.tbr, y: this.y,
			fsr: this.fsr, fqAddr: this.fqAddr, fqInsn: this.fqInsn, fpState: this.fpState,
			annul: this.annul, mae: this.mae, irl: this.irl, errorMode: this.errorMode, errorTT: this.errorTT,
			cycles: this.cycles, lastTrap: this.lastTrap, resetPending: this.resetPending,
		};
	}

	/** Puts back what `state` saved, and rebuilds the window maps. */
	setState(s: SparcState): void {
		this.pc = s.pc;
		this.npc = s.npc;
		this.icc = s.icc;
		this.s = s.s;
		this.ps = s.ps;
		this.et = s.et;
		this.pil = s.pil;
		this.cwp = s.cwp;
		this.ef = s.ef;
		this.ec = s.ec;
		this.wim = s.wim;
		this.tbr = s.tbr;
		this.y = s.y;
		this.fsr = s.fsr;
		this.fqAddr = s.fqAddr;
		this.fqInsn = s.fqInsn;
		this.fpState = s.fpState;
		this.annul = s.annul;
		this.mae = s.mae;
		this.irl = s.irl;
		this.errorMode = s.errorMode;
		this.errorTT = s.errorTT;
		this.cycles = s.cycles;
		this.lastTrap = s.lastTrap;
		this.resetPending = s.resetPending;
		this.windows();
	}

	constructor(
		public bus: SparcBus,
		opts: SparcOptions = {},
	) {
		this.nwindows = opts.nwindows ?? 7;
		this.implVer = (opts.implVer ?? 0) & 0xff;
		this.fsr = ((opts.fpuVersion ?? 0) & 7) << 17;
		this.r = new Int32Array(8 + 16 * this.nwindows + 1);
		this.sink = this.r.length - 1;
		const size = this.nwindows * 16;
		const reads = new Int32Array(32 * 32);
		const writes = new Int32Array(32 * 32);
		this.rrRows = [];
		this.rwRows = [];
		for (let w = 0; w < 32; w++) {
			const base = w * 16;
			const row = w * 32;
			for (let i = 0; w < this.nwindows && i < 8; i++) {
				reads[row + i] = i;
				reads[row + 8 + i] = 8 + ((base + i) % size);
				reads[row + 16 + i] = 8 + ((base + 8 + i) % size);
				reads[row + 24 + i] = 8 + ((base + 16 + i) % size);
			}
			writes.set(reads.subarray(row, row + 32), row);
			writes[row] = this.sink;
			this.rrRows.push(reads.subarray(row, row + 32));
			this.rwRows.push(writes.subarray(row, row + 32));
		}
		this.reset();
	}

	/** The reset trap: as MAME does it, a trap through execute_trap with PC 0 and TBR unchanged. */
	reset(): void {
		this.r.fill(0);
		this.f.fill(0);
		this.wim = 0;
		this.tbr = 0;
		this.y = 0;
		this.icc = 0;
		this.pil = 0;
		this.ef = 0;
		this.ec = 0;
		this.cwp = 0;
		this.s = 1;
		this.ps = 1;
		this.et = 0;
		this.annul = false;
		this.mae = false;
		this.clearFetch();
		this.errorMode = false;
		this.fpState = 0;
		this.fsr &= FSR_VER;
		this.cwp = this.nwindows - 1;
		this.windows();
		this.r[this.rw[17]!] = 0;
		this.r[this.rw[18]!] = 4;
		this.pc = 0;
		this.npc = 4;
	}

	get psr(): number {
		return (
			(this.implVer << 24) |
			(this.icc << 20) |
			(this.ec << 13) |
			(this.ef << 12) |
			(this.pil << 8) |
			(this.s << 7) |
			(this.ps << 6) |
			(this.et << 5) |
			this.cwp
		);
	}

	set psr(v: number) {
		this.icc = (v >>> 20) & 15;
		this.ec = (v >>> 13) & 1;
		this.ef = (v >>> 12) & 1;
		this.pil = (v >>> 8) & 15;
		this.s = (v >>> 7) & 1;
		this.ps = (v >>> 6) & 1;
		this.et = (v >>> 5) & 1;
		this.cwp = v & 31;
		this.windows();
	}

	/** Register n (0..31) of the current window. */
	reg(n: number): number {
		return this.r[this.rr[n]!]!;
	}

	setReg(n: number, v: number): void {
		this.r[this.rw[n]!] = v;
	}

	private windows(): void {
		this.rr = this.rrRows[this.cwp]!;
		this.rw = this.rwRows[this.cwp]!;
	}

	/** Takes a trap: the window moves down, %l1 and %l2 get the PC and nPC, and control goes to the TBR. */
	trap(tt: number): void {
		this.mae = false;
		this.spinPc = 0;
		this.spinN = 0;
		this.pathN = 0;
		this.idleKey = 0;
		this.lastTrap = tt;
		if (!this.et) {
			this.errorMode = true;
			this.errorTT = tt;
			return;
		}
		this.et = 0;
		this.ps = this.s;
		this.s = 1;
		this.cwp = (this.cwp + this.nwindows - 1) % this.nwindows;
		this.windows();
		if (this.annul) {
			this.r[this.rw[17]!] = this.npc;
			this.r[this.rw[18]!] = (this.npc + 4) | 0;
			this.annul = false;
		} else {
			this.r[this.rw[17]!] = this.pc;
			this.r[this.rw[18]!] = this.npc;
		}
		this.tbr = (this.tbr & 0xfffff000) | (tt << 4);
		this.pc = this.tbr;
		this.npc = (this.tbr + 4) | 0;
	}

	/** Ends the run in hand by cycle t: something is now due then that was not when it began. */
	stopBy(t: number): void {
		if (t < this.runLimit) this.runLimit = t;
	}

	/** Runs until the cycle count reaches limit, the CPU stops in error mode, or the board holds it idle. */
	run(limit: number): void {
		this.runLimit = limit;
		this.holdIdle = false;
		// The common instructions run here, with the registers in locals. A cache miss, a trap,
		// a privileged op, or the first lap of a loop the idle check is still recording goes
		// through step(), which is the same interpreter.
		let cycles = this.cycles;
		let pc = this.pc;
		let npc = this.npc;
		let icc = this.icc;
		let s = this.s;
		const R = this.r;
		let rr = this.rr;
		let rw = this.rw;
		const fetchTag = this.fetchTag;
		const fetchBase = this.fetchBase;
		const dataTag = this.dataTag;
		const dataBase = this.dataBase;
		const dataWrite = this.dataWrite;
		const fbTag = this.fbTag;
		const fbBase = this.fbBase;
		const fbWrite = this.fbWrite;
		let fetchRam = this.fetchRam;
		let dataRam = this.dataRam;
		let fbVram = this.fbVram;
		let fbDirty = this.fbDirty;
		let fbStride = this.fbStride;
		// Read every instruction. Held in locals, and written back where the fast path changes them.
		let errorMode = this.errorMode;
		let resetPending = this.resetPending;
		let irl = this.irl;
		let et = this.et;
		let pil = this.pil;
		let spinPc = this.spinPc;
		let idleKey = this.idleKey;
		let annul = this.annul;
		// The instruction page currently held. Avoids a tag lookup while pc stays in it.
		let heldTag = -1;
		let heldBase = 0;
		const compiled = this.compiled;
		const blockKey = this.blockKey;
		const blockFn = this.blockFn;
		const blockSpan = this.blockSpan;
		const blockWord = this.blockWord;
		const heatKey = this.heatKey;
		const blockHeat = this.blockHeat;
		const heatMin = this.blockHeatMin;
		const io = this.blockIo;
		while (cycles < limit && !errorMode) {
			if (resetPending || (irl && et && (irl === 15 || irl > pil)) || (spinPc !== 0 && idleKey !== spinPc)) {
				this.cycles = cycles; this.pc = pc; this.npc = npc; this.icc = icc;
				this.step();
				cycles = this.cycles; pc = this.pc; npc = this.npc; icc = this.icc; s = this.s;
				fetchRam = this.fetchRam; dataRam = this.dataRam; fbVram = this.fbVram; fbDirty = this.fbDirty; fbStride = this.fbStride;
				errorMode = this.errorMode; resetPending = this.resetPending; irl = this.irl; et = this.et; pil = this.pil;
				spinPc = this.spinPc; idleKey = this.idleKey; annul = this.annul; rr = this.rr; rw = this.rw;
				limit = this.runLimit;
				heldTag = -1;
				continue;
			}
			if (annul) {
				annul = this.annul = false;
				pc = npc;
				npc = (npc + 4) | 0;
				cycles++;
				continue;
			}
			const tag = (pc >>> 12) | (s << 20);
			let op: number;
			if (fetchRam && tag === heldTag) op = fetchRam[heldBase + ((pc >>> 2) & 0x3ff)]!;
			else {
				const slot = tag & 15;
				if (!fetchRam || fetchTag[slot] !== tag) {
					this.cycles = cycles; this.pc = pc; this.npc = npc; this.icc = icc;
					this.step();
					cycles = this.cycles; pc = this.pc; npc = this.npc; icc = this.icc; s = this.s;
					fetchRam = this.fetchRam; dataRam = this.dataRam; fbVram = this.fbVram; fbDirty = this.fbDirty; fbStride = this.fbStride;
					errorMode = this.errorMode; resetPending = this.resetPending; irl = this.irl; et = this.et; pil = this.pil;
					spinPc = this.spinPc; idleKey = this.idleKey; annul = this.annul; rr = this.rr; rw = this.rw;
					limit = this.runLimit;
					heldTag = -1;
					continue;
				}
				heldTag = tag;
				heldBase = fetchBase[slot]!;
				op = fetchRam[heldBase + ((pc >>> 2) & 0x3ff)]!;
			}
			if (compiled && npc === ((pc + 4) | 0)) {
				const p = heldBase + ((pc >>> 2) & 0x3ff);
				const key = (p << 6) | (s << 5) | this.cwp;
				const h = (key ^ (key >>> 16)) & (BLOCKS - 1);
				let fn: BlockFn | null = null;
				if (blockKey[h] === key) {
					fn = blockFn[h]!;
					if (fn === null && op !== blockWord[h]) blockKey[h] = -1;
				} else if (heatKey[h] !== key) {
					heatKey[h] = key;
					blockHeat[h] = 1;
				} else if (++blockHeat[h]! >= heatMin) fn = this.compileAt(key, h, p, s, op);
				if (fn !== null && cycles + blockSpan[h]! <= limit) {
					const left = fn(this as unknown as BlockCpu, R, fetchRam!, dataRam, dataTag, dataBase, dataWrite, io, cycles, pc, p, limit, icc);
					// Every instruction takes a cycle, so a block that ran one returns more than it was given.
					// Anything else leaves this instruction to the interpreter below.
					if (left > cycles) {
						this.blockCycles += left - cycles;
						cycles = left; pc = io[0]!; npc = io[1]!; icc = io[2]!;
						spinPc = this.spinPc; idleKey = this.idleKey; annul = this.annul; rr = this.rr; rw = this.rw;
						this.blocksRun++;
						continue;
					}
					if (left === -1) this.dropBlock(h);
				}
			}
			const top = op >>> 30;
			if (top === 1) {
				R[rw[15]!] = pc;
				const call = pc;
				pc = npc;
				npc = (call + (op << 2)) | 0;
				cycles++;
				continue;
			}
			if (top === 0) {
				const op2 = (op >>> 22) & 7;
				if (op2 === 4) {
					R[rw[(op >>> 25) & 31]!] = op << 10;
					pc = npc;
					npc = (npc + 4) | 0;
					cycles++;
					continue;
				}
				if (op2 === 2) {
					const c = (op >>> 25) & 15;
					let t: boolean;
					switch (c & 7) {
						case 0: t = false; break;
						case 1: t = (icc & Z) !== 0; break;
						case 2: t = (icc & Z) !== 0 || ((icc & N) !== 0) !== ((icc & V) !== 0); break;
						case 3: t = ((icc & N) !== 0) !== ((icc & V) !== 0); break;
						case 4: t = (icc & (C | Z)) !== 0; break;
						case 5: t = (icc & C) !== 0; break;
						case 6: t = (icc & N) !== 0; break;
						default: t = (icc & V) !== 0; break;
					}
					if (c & 8) t = !t;
					const branch = pc;
					pc = npc;
					if (t) {
						npc = (branch + (((op << 10) >> 10) << 2)) | 0;
						if (c === 8 && op & 0x20000000) annul = this.annul = true;
						cycles++;
						// Only a short backward branch can be the idle poll. A long one drops a recording.
						const back = ((branch >>> 0) - (npc >>> 0)) >>> 0;
						if (back !== 0 && back <= 96) {
							this.cycles = cycles; this.pc = pc; this.npc = npc; this.icc = icc;
							this.idleSpin(branch, npc);
							cycles = this.cycles;
							spinPc = this.spinPc;
							idleKey = this.idleKey;
							if (this.holdIdle) {
								this.holdIdle = false;
								limit = cycles;
							}
						} else if ((npc >>> 0) < (branch >>> 0)) spinPc = this.spinPc = 0;
					} else {
						npc = (npc + 4) | 0;
						if (op & 0x20000000) annul = this.annul = true;
						cycles++;
					}
					continue;
				}
			} else if (top === 2) {
				const op3 = (op >>> 19) & 63;
				const a = R[rr[(op >>> 14) & 31]!]!;
				const b = op & 0x2000 ? (op << 19) >> 19 : R[rr[op & 31]!]!;
				let res = 0;
				let known = true;
				switch (op3) {
					case 0x00: res = (a + b) | 0; break;
					case 0x01: res = a & b; break;
					case 0x02: res = a | b; break;
					case 0x03: res = a ^ b; break;
					case 0x04: res = (a - b) | 0; break;
					case 0x05: res = a & ~b; break;
					case 0x06: res = a | ~b; break;
					case 0x07: res = ~(a ^ b); break;
					case 0x08: res = (a + b + (icc & C)) | 0; break;
					case 0x0c: res = (a - b - (icc & C)) | 0; break;
					case 0x10:
					case 0x18:
						res = (a + b + (op3 === 0x18 ? icc & C : 0)) | 0;
						icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) |
							(((a & b & ~res) | (~a & ~b & res)) < 0 ? V : 0) |
							(((a & b) | (~res & (a | b))) < 0 ? C : 0);
						break;
					case 0x14:
					case 0x1c:
						res = (a - b - (op3 === 0x1c ? icc & C : 0)) | 0;
						icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) |
							(((a & ~b & ~res) | (~a & b & res)) < 0 ? V : 0) |
							(((~a & b) | (res & (~a | b))) < 0 ? C : 0);
						break;
					case 0x11: res = a & b; icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x12: res = a | b; icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x13: res = a ^ b; icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x15: res = a & ~b; icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x16: res = a | ~b; icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x17: res = ~(a ^ b); icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x24: { // mulscc
						const o1 = ((((icc >>> 3) ^ (icc >>> 1)) & 1) << 31) | (a >>> 1);
						const y = this.y;
						const o2 = y & 1 ? b : 0;
						res = (o1 + o2) | 0;
						this.y = ((a & 1) << 31) | (y >>> 1);
						icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) |
							(((o1 & o2 & ~res) | (~o1 & ~o2 & res)) < 0 ? V : 0) |
							(((o1 & o2) | (~res & (o1 | o2))) < 0 ? C : 0);
						break;
					}
					case 0x25: res = a << (b & 31); break;
					case 0x26: res = a >>> (b & 31) | 0; break;
					case 0x27: res = a >> (b & 31); break;
					case 0x28: res = this.y; break; // rd %y
					case 0x29: // rd %psr
						if (!s) { known = false; break; }
						res = (this.implVer << 24) | (icc << 20) | (this.ec << 13) | (this.ef << 12) |
							(this.pil << 8) | (s << 7) | (this.ps << 6) | (this.et << 5) | this.cwp;
						break;
					case 0x2a: // rd %wim
						if (!s) { known = false; break; }
						res = this.wim;
						break;
					case 0x30: // wr %y. The result is not written to a register.
						this.y = a ^ b;
						pc = npc;
						npc = (npc + 4) | 0;
						cycles++;
						continue;
					case 0x31: { // wr %psr
						if (!s) { known = false; break; }
						const v = a ^ b;
						if ((v & 31) >= this.nwindows) { known = false; break; }
						icc = (v >>> 20) & 15;
						this.ec = (v >>> 13) & 1;
						this.ef = (v >>> 12) & 1;
						pil = this.pil = (v >>> 8) & 15;
						s = (v >>> 7) & 1;
						this.s = s;
						this.ps = (v >>> 6) & 1;
						et = this.et = (v >>> 5) & 1;
						this.cwp = v & 31;
						this.windows();
						rr = this.rr;
						rw = this.rw;
						pc = npc;
						npc = (npc + 4) | 0;
						cycles++;
						continue;
					}
					case 0x32: // wr %wim
						if (!s) { known = false; break; }
						this.wim = (a ^ b) & ((1 << this.nwindows) - 1);
						pc = npc;
						npc = (npc + 4) | 0;
						cycles++;
						continue;
					case 0x38: {
						const target = (a + b) | 0;
						if (target & 3) { known = false; break; }
						R[rw[(op >>> 25) & 31]!] = pc;
						pc = npc;
						npc = target;
						cycles++;
						continue;
					}
					case 0x39: { // rett. The delay slot runs in the restored window.
						if (this.et || !s) { known = false; break; }
						const ncwp = (this.cwp + 1) % this.nwindows;
						const target = (a + b) | 0;
						if (this.wim & (1 << ncwp) || target & 3) { known = false; break; }
						et = this.et = 1;
						pc = npc;
						npc = target;
						this.cwp = ncwp;
						s = this.ps;
						this.s = s;
						this.windows();
						rr = this.rr;
						rw = this.rw;
						cycles++;
						continue;
					}
					case 0x3b: // iflush. The sun4c caches need no flush for a store into an instruction.
						pc = npc;
						npc = (npc + 4) | 0;
						cycles++;
						continue;
					case 0x3c: // save
					case 0x3d: { // restore. A masked window falls through and traps.
						const nwin = this.nwindows;
						const ncwp = op3 === 0x3c ? (this.cwp + nwin - 1) % nwin : (this.cwp + 1) % nwin;
						if (this.wim & (1 << ncwp)) { known = false; break; }
						res = (a + b) | 0;
						this.cwp = ncwp;
						this.windows();
						rr = this.rr;
						rw = this.rw;
						break;
					}
					default:
						known = false;
						break;
				}
				if (known) {
					R[rw[(op >>> 25) & 31]!] = res;
					pc = npc;
					npc = (npc + 4) | 0;
					cycles++;
					continue;
				}
			} else {
				const op3 = (op >>> 19) & 63;
				// A cache-flush ASI on this board. The address is still checked: an odd word traps.
				if ((op3 === 0x10 || op3 === 0x14) && s && (op & 0x2000) === 0) {
					const inert = this.inertAsi;
					const asi = (op >>> 5) & 0xff;
					if (inert && inert[asi]) {
						const addr = (R[rr[(op >>> 14) & 31]!]! + R[rr[op & 31]!]!) | 0;
						if ((addr & 3) === 0) {
							if (op3 === 0x10) R[rw[(op >>> 25) & 31]!] = 0;
							cycles += op3 === 0x10 ? 2 : 3;
							pc = npc;
							npc = (npc + 4) | 0;
							continue;
						}
					}
				}
				// ldd and std of a cached RAM page. An 8-byte-aligned pair stays inside one page.
				if ((op3 === 3 || op3 === 7) && dataRam) {
					const rd = (op >>> 25) & 31;
					if ((rd & 1) === 0) {
						const a = R[rr[(op >>> 14) & 31]!]!;
						const b = op & 0x2000 ? (op << 19) >> 19 : R[rr[op & 31]!]!;
						const addr = (a + b) | 0;
						if ((addr & 7) === 0) {
							const page = addr >>> 12;
							const dslot = page & 63;
							if (dataTag[dslot] === (page | (s << 20)) && (op3 === 3 || dataWrite[dslot])) {
								const idx = dataBase[dslot]! + ((addr >>> 2) & 0x3ff);
								if (op3 === 3) {
									R[rw[rd]!] = dataRam[idx]!;
									R[rw[rd | 1]!] = dataRam[idx + 1]!;
									cycles += 3;
								} else {
									dataRam[idx] = R[rr[rd]!]!;
									dataRam[idx + 1] = R[rr[rd | 1]!]!;
									cycles += 4;
								}
								pc = npc;
								npc = (npc + 4) | 0;
								continue;
							}
						}
					}
				}
				const store = op3 === 4 || op3 === 5 || op3 === 6;
				if ((op3 & 0x10) === 0 && (op3 <= 2 || store || op3 === 0x09 || op3 === 0x0a)) {
					const a = R[rr[(op >>> 14) & 31]!]!;
					const b = op & 0x2000 ? (op << 19) >> 19 : R[rr[op & 31]!]!;
					const addr = (a + b) | 0;
					const aligned = op3 === 0 || op3 === 4 ? (addr & 3) === 0 : op3 === 2 || op3 === 6 || op3 === 0x0a ? (addr & 1) === 0 : true;
					const page = addr >>> 12;
					const dslot = page & 63;
					if (aligned && dataRam && dataTag[dslot] === (page | (s << 20)) && (!store || dataWrite[dslot])) {
						const idx = dataBase[dslot]! + ((addr >>> 2) & 0x3ff);
						const rd = (op >>> 25) & 31;
						if (op3 === 0) R[rw[rd]!] = dataRam[idx]!;
						else if (op3 === 4) dataRam[idx] = R[rr[rd]!]!;
						else if (op3 === 1 || op3 === 9) {
							const sh = 24 - ((addr & 3) << 3);
							const v = dataRam[idx]!;
							R[rw[rd]!] = op3 === 9 ? ((v >>> sh) << 24) >> 24 : (v >>> sh) & 0xff;
						} else if (op3 === 2 || op3 === 0x0a) {
							const sh = addr & 2 ? 0 : 16;
							const v = dataRam[idx]!;
							R[rw[rd]!] = op3 === 0x0a ? ((v >>> sh) << 16) >> 16 : (v >>> sh) & 0xffff;
						} else if (op3 === 5) {
							const sh = 24 - ((addr & 3) << 3);
							const mask = MASK8[addr & 3]!;
							const data = (R[rr[rd]!]! & 0xff) << sh;
							dataRam[idx] = (dataRam[idx]! & ~mask) | (data & mask);
						} else {
							const mask = MASK16[addr & 2]!;
							const data = (R[rr[rd]!]! & 0xffff) << (addr & 2 ? 0 : 16);
							dataRam[idx] = (dataRam[idx]! & ~mask) | (data & mask);
						}
						cycles += store ? 3 : 2;
						pc = npc;
						npc = (npc + 4) | 0;
						continue;
					}
					const fslot = page & 31;
					if (aligned && fbVram && fbStride && fbTag[fslot] === (page | (s << 20)) && (!store || fbWrite[fslot])) {
						const byte = fbBase[fslot]! + (addr & 0xfff);
						const v = fbVram;
						const rd = (op >>> 25) & 31;
						const reg = R[rr[rd]!]!;
						if (op3 === 0) R[rw[rd]!] = (v[byte]! << 24) | (v[byte + 1]! << 16) | (v[byte + 2]! << 8) | v[byte + 3]!;
						else if (op3 === 4) {
							v[byte] = reg >>> 24;
							v[byte + 1] = (reg >>> 16) & 0xff;
							v[byte + 2] = (reg >>> 8) & 0xff;
							v[byte + 3] = reg & 0xff;
						} else if (op3 === 1 || op3 === 9) {
							const b = v[byte]!;
							R[rw[rd]!] = op3 === 9 ? (b << 24) >> 24 : b;
						} else if (op3 === 2 || op3 === 0x0a) {
							const h = (v[byte]! << 8) | v[byte + 1]!;
							R[rw[rd]!] = op3 === 0x0a ? (h << 16) >> 16 : h;
						} else if (op3 === 5) v[byte] = reg & 0xff;
						else {
							v[byte] = (reg >>> 8) & 0xff;
							v[byte + 1] = reg & 0xff;
						}
						if (store && fbDirty) {
							const row = (byte / fbStride) | 0;
							const last = byte + (op3 === 4 ? 3 : op3 === 6 ? 1 : 0);
							const row2 = (last / fbStride) | 0;
							if (row < fbDirty.length) fbDirty[row] = 1;
							if (row2 !== row && row2 < fbDirty.length) fbDirty[row2] = 1;
						}
						cycles += store ? 3 : 2;
						pc = npc;
						npc = (npc + 4) | 0;
						continue;
					}
				}
			}
			this.cycles = cycles; this.pc = pc; this.npc = npc; this.icc = icc;
			this.step();
			cycles = this.cycles; pc = this.pc; npc = this.npc; icc = this.icc; s = this.s;
			fetchRam = this.fetchRam; dataRam = this.dataRam; fbVram = this.fbVram; fbDirty = this.fbDirty; fbStride = this.fbStride;
			errorMode = this.errorMode; resetPending = this.resetPending; irl = this.irl; et = this.et; pil = this.pil;
			spinPc = this.spinPc; idleKey = this.idleKey; annul = this.annul; rr = this.rr; rw = this.rw;
			limit = this.runLimit;
			heldTag = -1;
		}
		this.cycles = cycles; this.pc = pc; this.npc = npc; this.icc = icc;
	}

	/**
	 * A backward branch. The instructions executed since the last time it was taken are the loop.
	 * Once that loop is only loads, sethi, tests into %g0 and branches, later trips jump to the
	 * next event the board names.
	 */
	/** Compiles the hot start `key`, whose first word is `op`, into the table; null if the compiler declines it. */
	private compileAt(key: number, h: number, p: number, s: number, op: number): BlockFn | null {
		this.heatKey[h] = -1;
		const b = compileBlock(this.fetchRam!, p, s, this.cwp, this as unknown as BlockContext);
		if (b) this.blocksCompiled++;
		this.blockKey[h] = key;
		this.blockFn[h] = b ? b.fn : null;
		this.blockSpan[h] = b ? b.span : 0;
		this.blockWord[h] = op;
		return b ? b.fn : null;
	}

	/** Forgets a block whose words changed. */
	private dropBlock(h: number): void {
		this.blocksDropped++;
		this.blockKey[h] = -1;
		this.blockFn[h] = null;
	}

	/** The cycles the idle loop's last lap took, and the count when it ended. */
	private lap = 0;
	private lapAt = 0;

	/**
	 * A backward branch taken. In an idle loop, jump ahead by whole laps, and only once two laps
	 * running took the same time, with no trap or cache miss in them: so the machine is, to the
	 * cycle, where running every lap would have it, however the caller divides up its runs. A
	 * recording played back depends on that (stream/tape.ts).
	 */
	private idleSpin(branch: number, target: number): void {
		if (this.annul) return;
		const back = ((branch >>> 0) - (target >>> 0)) >>> 0;
		// A forward branch leaves the count alone. A long backward branch is some other loop.
		if (back === 0 || back > 96) {
			if ((target >>> 0) < (branch >>> 0)) {
				this.spinPc = 0;
				this.pathN = 0;
			}
			return;
		}
		if (this.spinPc !== branch) {
			this.spinPc = branch;
			this.spinN = 1;
			this.pathN = 0;
			this.idleKey = 0;
			this.lap = 0;
			this.lapAt = this.cycles;
			return;
		}
		this.spinN++;
		if (this.idleKey !== branch && this.spinN >= 2) {
			this.idleKey = branch;
			this.idleYes = this.pathIdle(branch);
		}
		this.pathN = 0;
		const lap = this.cycles - this.lapAt;
		const steady = lap === this.lap;
		this.lap = lap;
		this.lapAt = this.cycles;
		if (steady && lap > 0 && this.idleYes && this.idleKey === branch && this.onIdle && this.et && !(this.irl && (this.irl === 15 || this.irl > this.pil))) {
			const skip = this.onIdle(this.cycles);
			const room = this.runLimit - this.cycles;
			const n = Math.floor((skip < room ? skip : room) / lap) * lap;
			if (n > 0) {
				this.cycles += n;
				this.lapAt = this.cycles;
				this.idleSkipped += n;
			}
		}
	}

	/** The recorded iteration is a memory poll, and the branch's delay slot does not load or store. */
	private pathIdle(branch: number): boolean {
		const delay = this.wordAt((branch + 4) | 0);
		if (delay === null || !this.idleOp(delay) || (delay >>> 30) === 3) return false;
		if (this.pathN === 0 || this.pathN >= this.path.length) return false;
		let hasLoad = false;
		// Registers, a bit each: written so far in the lap, and read before the lap wrote them.
		let written = 0;
		let carried = 0;
		for (let i = 0; i <= this.pathN; i++) {
			const op = i < this.pathN ? this.wordAt(this.path[i]!) : delay;
			if (op === null || !this.idleOp(op)) return false;
			const top = op >>> 30;
			if (top === 0) {
				if (((op >>> 22) & 7) === 4) written |= 1 << ((op >>> 25) & 31);
				continue;
			}
			let reads = 1 << ((op >>> 14) & 31);
			if (!(op & 0x2000)) reads |= 1 << (op & 31);
			carried |= reads & ~written;
			if (top === 3) {
				hasLoad = true;
				const rd = (op >>> 25) & 31;
				written |= ((op >>> 19) & 63) === 3 ? 3 << (rd & 30) : 1 << rd;
			}
		}
		// A register one lap leaves for the next is a loop getting somewhere, such as down a list.
		return hasLoad && (carried & written & ~1) === 0;
	}

	/** Something may have changed what the loop is polling, or where it goes: judge it again. */
	forgetIdle(): void {
		this.spinPc = 0;
		this.idleKey = 0;
		this.pathN = 0;
	}

	/** One instruction word, or null if the fetch faults. */
	private wordAt(addr: number): number | null {
		const cycles = this.cycles;
		const op = this.bus.read(this.s ? 9 : 8, addr >>> 0, -1);
		this.cycles = cycles;
		if (!this.mae) return op;
		this.mae = false;
		return null;
	}

	/** sethi, a branch, a load, or an arithmetic op that writes %g0. */
	private idleOp(op: number): boolean {
		switch (op >>> 30) {
			case 0: {
				const op2 = (op >>> 22) & 7;
				return op2 === 4 || op2 === 2;
			}
			case 2: {
				const op3 = (op >>> 19) & 63;
				return ((op >>> 25) & 31) === 0 && op3 !== 0x3c && op3 !== 0x3d;
			}
			case 3: {
				const op3 = (op >>> 19) & 63;
				return op3 <= 3 || op3 === 0x09 || op3 === 0x0a;
			}
			default:
				return false;
		}
	}

	private cond(c: number): boolean {
		const icc = this.icc;
		let t: boolean;
		switch (c & 7) {
			case 0: t = false; break;
			case 1: t = (icc & Z) !== 0; break;
			case 2: t = (icc & Z) !== 0 || ((icc & N) !== 0) !== ((icc & V) !== 0); break;
			case 3: t = ((icc & N) !== 0) !== ((icc & V) !== 0); break;
			case 4: t = (icc & (C | Z)) !== 0; break;
			case 5: t = (icc & C) !== 0; break;
			case 6: t = (icc & N) !== 0; break;
			default: t = (icc & V) !== 0; break;
		}
		return c & 8 ? !t : t;
	}

	private fcond(c: number): boolean {
		const bit = 1 << ((this.fsr >>> FSR_FCC_SHIFT) & 3);
		// fcc: 0 equal, 1 less, 2 greater, 3 unordered; bit masks E=1, L=2, G=4, U=8.
		const T = [0, 2 | 4 | 8, 2 | 4, 2 | 8, 2, 4 | 8, 4, 8, 15, 1, 1 | 8, 1 | 4, 1 | 4 | 8, 1 | 2, 1 | 2 | 8, 1 | 2 | 4];
		return (T[c]! & bit) !== 0;
	}

	/** Executes one instruction, or takes one trap. */
	step(): void {
		if (this.resetPending) {
			this.resetPending = false;
			this.reset();
			this.cycles++;
			return;
		}
		const irl = this.irl;
		if (irl && this.et && (irl === 15 || irl > this.pil)) {
			this.trap(TT.INTERRUPT | irl);
			this.cycles++;
			return;
		}
		this.cycles++;
		if (this.annul) {
			this.annul = false;
			this.pc = this.npc;
			this.npc = (this.npc + 4) | 0;
			return;
		}
		const pc = this.pc;
		const tag = (pc >>> 12) | (this.s << 20);
		const slot = tag & 15;
		let op: number;
		if (this.fetchTag[slot] === tag) op = this.fetchRam![this.fetchBase[slot]! + ((pc >>> 2) & 0x3ff)]!;
		else {
			op = this.bus.read(this.s ? 9 : 8, pc >>> 0, -1);
			if (this.mae) {
				this.trap(TT.INSTRUCTION_ACCESS);
				return;
			}
		}
		if (this.spinPc !== 0 && this.idleKey !== this.spinPc) {
			if (this.pathN < this.path.length) this.path[this.pathN++] = pc;
			else this.spinPc = 0;
		}
		const R = this.r;
		const rr = this.rr;
		const rd = (op >>> 25) & 31;

		switch (op >>> 30) {
			case 0: {
				switch ((op >>> 22) & 7) {
					case 4: // sethi
						R[this.rw[rd]!] = op << 10;
						break;
					case 2: { // Bicc
						const c = (op >>> 25) & 15;
						const taken = this.cond(c);
						this.pc = this.npc;
						if (taken) {
							this.npc = (pc + (((op << 10) >> 10) << 2)) | 0;
							if (c === 8 && op & 0x20000000) this.annul = true;
							this.idleSpin(pc, this.npc);
						} else {
							this.npc = (this.npc + 4) | 0;
							if (op & 0x20000000) this.annul = true;
						}
						return;
					}
					case 6: { // FBfcc
						if (!this.ef) return this.trap(TT.FP_DISABLED);
						if (this.fpBlocked()) return;
						const c = (op >>> 25) & 15;
						this.pc = this.npc;
						if (this.fcond(c)) {
							this.npc = (pc + (((op << 10) >> 10) << 2)) | 0;
							if (c === 8 && op & 0x20000000) this.annul = true;
						} else {
							this.npc = (this.npc + 4) | 0;
							if (op & 0x20000000) this.annul = true;
						}
						return;
					}
					case 7: // CBccc
						return this.trap(TT.CP_DISABLED);
					default: // unimp and the unassigned op2 values
						return this.trap(TT.ILLEGAL);
				}
				break;
			}
			case 1: // call
				R[this.rw[15]!] = pc;
				this.pc = this.npc;
				this.npc = (pc + (op << 2)) | 0;
				return;
			case 2: {
				const op3 = (op >>> 19) & 63;
				const a = R[rr[(op >>> 14) & 31]!]!;
				const b = op & 0x2000 ? (op << 19) >> 19 : R[rr[op & 31]!]!;
				let res = 0;
				switch (op3) {
					case 0x00: res = (a + b) | 0; break;
					case 0x01: res = a & b; break;
					case 0x02: res = a | b; break;
					case 0x03: res = a ^ b; break;
					case 0x04: res = (a - b) | 0; break;
					case 0x05: res = a & ~b; break;
					case 0x06: res = a | ~b; break;
					case 0x07: res = ~(a ^ b); break;
					case 0x08: res = (a + b + (this.icc & C)) | 0; break;
					case 0x0c: res = (a - b - (this.icc & C)) | 0; break;
					case 0x10:
					case 0x18:
						res = (a + b + (op3 === 0x18 ? this.icc & C : 0)) | 0;
						this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) |
							(((a & b & ~res) | (~a & ~b & res)) < 0 ? V : 0) |
							(((a & b) | (~res & (a | b))) < 0 ? C : 0);
						break;
					case 0x14:
					case 0x1c:
						res = (a - b - (op3 === 0x1c ? this.icc & C : 0)) | 0;
						this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) |
							(((a & ~b & ~res) | (~a & b & res)) < 0 ? V : 0) |
							(((~a & b) | (res & (~a | b))) < 0 ? C : 0);
						break;
					case 0x11: res = a & b; this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x12: res = a | b; this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x13: res = a ^ b; this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x15: res = a & ~b; this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x16: res = a | ~b; this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x17: res = ~(a ^ b); this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0); break;
					case 0x20:
					case 0x22: {
						res = (a + b) | 0;
						const v = ((a & b & ~res) | (~a & ~b & res)) < 0 || ((a | b) & 3) !== 0;
						if (op3 === 0x22 && v) return this.trap(TT.TAG_OVERFLOW);
						this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) | (v ? V : 0) |
							(((a & b) | (~res & (a | b))) < 0 ? C : 0);
						break;
					}
					case 0x21:
					case 0x23: {
						res = (a - b) | 0;
						const v = ((a & ~b & ~res) | (~a & b & res)) < 0 || ((a | b) & 3) !== 0;
						if (op3 === 0x23 && v) return this.trap(TT.TAG_OVERFLOW);
						this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) | (v ? V : 0) |
							(((~a & b) | (res & (~a | b))) < 0 ? C : 0);
						break;
					}
					case 0x24: { // mulscc
						const icc = this.icc;
						const o1 = ((((icc >>> 3) ^ (icc >>> 1)) & 1) << 31) | (a >>> 1);
						const o2 = this.y & 1 ? b : 0;
						res = (o1 + o2) | 0;
						this.y = ((a & 1) << 31) | (this.y >>> 1);
						this.icc = (res < 0 ? N : 0) | (res === 0 ? Z : 0) |
							(((o1 & o2 & ~res) | (~o1 & ~o2 & res)) < 0 ? V : 0) |
							(((o1 & o2) | (~res & (o1 | o2))) < 0 ? C : 0);
						break;
					}
					case 0x25: res = a << (b & 31); break;
					case 0x26: res = a >>> (b & 31) | 0; break;
					case 0x27: res = a >> (b & 31); break;
					case 0x28: // rd %y (V7 ignores rs1; rs1 15 with rd 0 is the V8 stbar)
						res = this.y;
						break;
					case 0x29:
						if (!this.s) return this.trap(TT.PRIVILEGED);
						res = this.psr;
						break;
					case 0x2a:
						if (!this.s) return this.trap(TT.PRIVILEGED);
						res = this.wim;
						break;
					case 0x2b:
						if (!this.s) return this.trap(TT.PRIVILEGED);
						res = this.tbr;
						break;
					case 0x30:
						this.y = a ^ b;
						this.next();
						return;
					case 0x31: {
						if (!this.s) return this.trap(TT.PRIVILEGED);
						const v = a ^ b;
						if ((v & 31) >= this.nwindows) return this.trap(TT.ILLEGAL);
						this.psr = v;
						this.next();
						return;
					}
					case 0x32:
						if (!this.s) return this.trap(TT.PRIVILEGED);
						this.wim = (a ^ b) & ((1 << this.nwindows) - 1);
						this.next();
						return;
					case 0x33:
						if (!this.s) return this.trap(TT.PRIVILEGED);
						this.tbr = (a ^ b) & 0xfffff000;
						this.next();
						return;
					case 0x34:
					case 0x35:
						if (!this.ef) return this.trap(TT.FP_DISABLED);
						if (this.fpBlocked()) return;
						this.fpop(op, pc);
						this.next();
						return;
					case 0x36:
					case 0x37:
						return this.trap(TT.CP_DISABLED);
					case 0x38: { // jmpl
						const t = (a + b) | 0;
						if (t & 3) return this.trap(TT.ALIGNMENT);
						R[this.rw[rd]!] = pc;
						this.pc = this.npc;
						this.npc = t;
						return;
					}
					case 0x39: { // rett
						const t = (a + b) | 0;
						const ncwp = (this.cwp + 1) % this.nwindows;
						if (this.et) return this.trap(this.s ? TT.ILLEGAL : TT.PRIVILEGED);
						if (!this.s) return this.trap(TT.PRIVILEGED);
						if (this.wim & (1 << ncwp)) return this.trap(TT.WINDOW_UNDERFLOW);
						if (t & 3) return this.trap(TT.ALIGNMENT);
						this.et = 1;
						this.pc = this.npc;
						this.npc = t;
						this.cwp = ncwp;
						this.s = this.ps;
						this.windows();
						return;
					}
					case 0x3a: // Ticc
						if (this.cond((op >>> 25) & 15)) return this.trap(TT.TRAP_INSTRUCTION | ((a + b) & 0x7f));
						this.next();
						return;
					case 0x3b: // iflush: the sun4c caches need no flush for instruction stores
						this.next();
						return;
					case 0x3c: { // save
						const ncwp = (this.cwp + this.nwindows - 1) % this.nwindows;
						if (this.wim & (1 << ncwp)) return this.trap(TT.WINDOW_OVERFLOW);
						res = (a + b) | 0;
						this.cwp = ncwp;
						this.windows();
						break;
					}
					case 0x3d: { // restore
						const ncwp = (this.cwp + 1) % this.nwindows;
						if (this.wim & (1 << ncwp)) return this.trap(TT.WINDOW_UNDERFLOW);
						res = (a + b) | 0;
						this.cwp = ncwp;
						this.windows();
						break;
					}
					default: // V8's multiply and divide, and the unassigned op3 values
						return this.trap(TT.ILLEGAL);
				}
				this.r[this.rw[rd]!] = res;
				break;
			}
			default:
				return this.memory(op, rd);
		}
		this.next();
	}

	/** The word index of a cached RAM access, or -1 when the bus has to do it. */
	private ramAt(addr: number, store: boolean): number {
		const page = addr >>> 12;
		const slot = page & 63;
		if (this.dataTag[slot] !== (page | (this.s << 20))) return -1;
		if (store && !this.dataWrite[slot]) return -1;
		return this.dataBase[slot]! + ((addr >>> 2) & 0x3ff);
	}

	private next(): void {
		this.pc = this.npc;
		this.npc = (this.npc + 4) | 0;
	}

	private memory(op: number, rd: number): void {
		const op3 = (op >>> 19) & 63;
		const R = this.r;
		const rr = this.rr;
		const imm = (op & 0x2000) !== 0;
		const a = R[rr[(op >>> 14) & 31]!]!;
		let addr: number;
		let asi: number;
		if (op3 & 0x10 && op3 < 0x20) {
			if (!this.s) return this.trap(TT.PRIVILEGED);
			if (imm) return this.trap(TT.ILLEGAL);
			addr = (a + R[rr[op & 31]!]!) | 0;
			asi = (op >>> 5) & 0xff;
		} else {
			addr = (a + (imm ? (op << 19) >> 19 : R[rr[op & 31]!]!)) | 0;
			asi = this.s ? 11 : 10;
		}
		const bus = this.bus;
		const u = addr >>> 0;
		const ram = (op3 & 0x10) === 0 ? this.ramAt(u, op3 >= 4 && op3 < 8) : -1;
		this.cycles += op3 < 32 ? LDST_CYCLES[op3]! : 0;
		switch (op3 & 0x2f) {
			case 0x00: { // ld
				if (addr & 3) return this.trap(TT.ALIGNMENT);
				const v = ram >= 0 ? this.dataRam![ram]! : bus.read(asi, u, -1);
				if (ram < 0 && this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd]!] = v;
				break;
			}
			case 0x01:
			case 0x09: { // ldub, ldsb
				const sh = 24 - ((addr & 3) << 3);
				const v = ram >= 0 ? this.dataRam![ram]! : bus.read(asi, u, MASK8[addr & 3]!);
				if (ram < 0 && this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd]!] = op3 & 8 ? ((v >>> sh) << 24) >> 24 : (v >>> sh) & 0xff;
				break;
			}
			case 0x02:
			case 0x0a: { // lduh, ldsh
				if (addr & 1) return this.trap(TT.ALIGNMENT);
				const sh = addr & 2 ? 0 : 16;
				const v = ram >= 0 ? this.dataRam![ram]! : bus.read(asi, u, MASK16[addr & 2]!);
				if (ram < 0 && this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd]!] = op3 & 8 ? ((v >>> sh) << 16) >> 16 : (v >>> sh) & 0xffff;
				break;
			}
			case 0x03: { // ldd
				if (rd & 1) return this.trap(TT.ILLEGAL);
				if (addr & 7) return this.trap(TT.ALIGNMENT);
				const v0 = bus.read(asi, u, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd]!] = v0;
				const v1 = bus.read(asi, (u + 4) >>> 0, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd | 1]!] = v1;
				break;
			}
			case 0x04: // st
				if (addr & 3) return this.trap(TT.ALIGNMENT);
				if (ram >= 0) this.dataRam![ram] = R[rr[rd]!]!;
				else {
					bus.write(asi, u, R[rr[rd]!]!, -1);
					if (this.mae) return this.trap(TT.DATA_ACCESS);
				}
				break;
			case 0x05: { // stb
				const sh = 24 - ((addr & 3) << 3);
				const data = (R[rr[rd]!]! & 0xff) << sh;
				const mask = MASK8[addr & 3]!;
				if (ram >= 0) this.dataRam![ram] = (this.dataRam![ram]! & ~mask) | (data & mask);
				else {
					bus.write(asi, u, data, mask);
					if (this.mae) return this.trap(TT.DATA_ACCESS);
				}
				break;
			}
			case 0x06: // sth
				if (addr & 1) return this.trap(TT.ALIGNMENT);
				{
					const data = (R[rr[rd]!]! & 0xffff) << (addr & 2 ? 0 : 16);
					const mask = MASK16[addr & 2]!;
					if (ram >= 0) this.dataRam![ram] = (this.dataRam![ram]! & ~mask) | (data & mask);
					else {
						bus.write(asi, u, data, mask);
						if (this.mae) return this.trap(TT.DATA_ACCESS);
					}
				}
				break;
			case 0x07: // std
				if (rd & 1) return this.trap(TT.ILLEGAL);
				if (addr & 7) return this.trap(TT.ALIGNMENT);
				bus.write(asi, u, R[rr[rd]!]!, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				bus.write(asi, (u + 4) >>> 0, R[rr[rd | 1]!]!, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				break;
			case 0x0d: { // ldstub
				const sh = 24 - ((addr & 3) << 3);
				const m = MASK8[addr & 3]!;
				const v = bus.read(asi, u, m);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				bus.write(asi, u, -1 & m, m);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd]!] = (v >>> sh) & 0xff;
				break;
			}
			case 0x20: // ldf
			case 0x21: // ldfsr
			case 0x23: // lddf
			case 0x24: // stf
			case 0x25: // stfsr
			case 0x26: // stdfq
			case 0x27: // stdf
				if (op3 & 0x10) return this.trap(TT.CP_DISABLED);
				return this.fpMemory(op3, rd, addr);
			default: // swap (V8) and the unassigned op3 values
				return this.trap(TT.ILLEGAL);
		}
		this.next();
	}

	// ---- Floating point ----

	/** Takes the deferred FP exception, or the sequence error of an FP instruction during one. */
	private fpBlocked(store = 0): boolean {
		if (this.fpState === 1) {
			this.fpState = 2;
			this.trap(TT.FP_EXCEPTION);
			return true;
		}
		if (this.fpState === 2 && !store) {
			this.fsr = (this.fsr & ~FSR_FTT) | (FTT_SEQUENCE << FSR_FTT_SHIFT);
			this.trap(TT.FP_EXCEPTION);
			return true;
		}
		return false;
	}

	/** Records an FP exception in the FSR and queue; the trap comes at the next FP instruction. */
	private fpException(ftt: number, op: number, pc: number): void {
		this.fsr = (this.fsr & ~FSR_FTT) | (ftt << FSR_FTT_SHIFT) | FSR_QNE;
		this.fqAddr = pc;
		this.fqInsn = op;
		this.fpState = 1;
	}

	private fpMemory(op3: number, rd: number, addr: number): void {
		if (op3 === 0x26 && !this.s) return this.trap(TT.PRIVILEGED);
		if (!this.ef) return this.trap(TT.FP_DISABLED);
		const dbl = op3 === 0x23 || op3 === 0x26 || op3 === 0x27;
		// A misaligned address traps before a deferred FP exception (priority 10 against 11).
		if (addr & (dbl ? 7 : 3)) return this.trap(TT.ALIGNMENT);
		if (this.fpBlocked(op3 === 0x25 || op3 === 0x26 ? 1 : 0)) return;
		const bus = this.bus;
		const asi = this.s ? 11 : 10;
		const u = addr >>> 0;
		switch (op3) {
			case 0x20: {
				const v = bus.read(asi, u, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				this.f[rd] = v;
				break;
			}
			case 0x21: {
				const v = bus.read(asi, u, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				const keep = FSR_VER | FSR_FTT | FSR_QNE;
				this.fsr = (this.fsr & keep) | (v & ~keep & ~(3 << 20) & ~(1 << 12));
				break;
			}
			case 0x23: {
				const v0 = bus.read(asi, u, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				const v1 = bus.read(asi, (u + 4) >>> 0, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				this.f[rd & 30] = v0;
				this.f[rd | 1] = v1;
				break;
			}
			case 0x24:
				bus.write(asi, u, this.f[rd]!, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				break;
			case 0x25:
				bus.write(asi, u, this.fsr, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				break;
			case 0x26:
				if (!(this.fsr & FSR_QNE)) {
					this.fsr = (this.fsr & ~FSR_FTT) | (FTT_SEQUENCE << FSR_FTT_SHIFT);
					return this.trap(TT.FP_EXCEPTION);
				}
				bus.write(asi, u, this.fqAddr, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				bus.write(asi, (u + 4) >>> 0, this.fqInsn, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				this.fsr &= ~FSR_QNE;
				this.fpState = 0;
				break;
			case 0x27:
				bus.write(asi, u, this.f[rd & 30]!, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				bus.write(asi, (u + 4) >>> 0, this.f[rd | 1]!, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				break;
		}
		this.next();
	}

	private getS(n: number): number {
		fbits[0] = this.f[n]!;
		return fsingle[0]!;
	}

	private getD(n: number): number {
		fbits[1] = this.f[n & 30]!;
		fbits[0] = this.f[n | 1]!;
		return fdouble[0]!;
	}

	private setS(n: number, x: number): void {
		if (x !== x) this.f[n] = 0x7fffffff;
		else {
			fsingle[0] = x;
			this.f[n] = fbits[0]!;
		}
	}

	private setD(n: number, x: number): void {
		if (x !== x) {
			this.f[n & 30] = 0x7fffffff;
			this.f[n | 1] = -1;
		} else {
			fdouble[0] = x;
			this.f[n & 30] = fbits[1]!;
			this.f[n | 1] = fbits[0]!;
		}
	}

	/**
	 * The exceptions of an arithmetic result: e computed in double precision, x rounded to the
	 * format. Inexact is only seen for single precision, where e is exact or nearly so.
	 */
	private static arith(e: number, x: number, nanIn: boolean, finiteIn: boolean, single: boolean): number {
		if (x !== x) return nanIn ? 0 : NV;
		let exc = 0;
		if (!isFinite(x) && finiteIn) exc |= OF | NX;
		else if (single && e !== x) exc |= NX;
		// Tiny before rounding, so a result that rounds to zero still underflows. fpFinish drops UF if it is exact and not trapped.
		const tiny = single ? 1.1754943508222875e-38 : 2.2250738585072014e-308;
		const v = single ? e : x;
		if (v !== 0 && Math.abs(v) < tiny) exc |= UF;
		return exc;
	}

	private fpop(op: number, pc: number): void {
		const opf = (op >>> 5) & 0x1ff;
		const rs1 = (op >>> 14) & 31;
		const rs2 = op & 31;
		const rd = (op >>> 25) & 31;
		const f = this.f;
		let exc = 0;
		let result = 0;
		let kind = 0; // 0: none, 1: single into rd, 2: double into rd
		const op3 = (op >>> 19) & 63;
		if (op3 === 0x35) {
			let x: number, y: number, snan: boolean;
			if (opf === 0x51 || opf === 0x55) {
				x = this.getS(rs1);
				y = this.getS(rs2);
				snan = SNAN32(f[rs1]!) || SNAN32(f[rs2]!);
			} else if (opf === 0x52 || opf === 0x56) {
				x = this.getD(rs1);
				y = this.getD(rs2);
				snan = SNAN64(f[rs1 & 30]!, f[rs1 | 1]!) || SNAN64(f[rs2 & 30]!, f[rs2 | 1]!);
			} else {
				return this.fpException(FTT_UNIMPLEMENTED, op, pc);
			}
			let fcc: number;
			if (x !== x || y !== y) {
				fcc = 3;
				if (snan || opf === 0x55 || opf === 0x56) exc = NV;
			} else fcc = x === y ? 0 : x < y ? 1 : 2;
			if (!this.fpFinish(exc, op, pc)) return;
			this.fsr = (this.fsr & ~(3 << FSR_FCC_SHIFT)) | (fcc << FSR_FCC_SHIFT);
			return;
		}
		switch (opf) {
			case 0x001: // fmovs
				this.fpFinish(0, op, pc);
				f[rd] = f[rs2]!;
				return;
			case 0x005: // fnegs
				this.fpFinish(0, op, pc);
				f[rd] = f[rs2]! ^ 0x80000000;
				return;
			case 0x009: // fabss
				this.fpFinish(0, op, pc);
				f[rd] = f[rs2]! & 0x7fffffff;
				return;
			case 0x029: { // fsqrts
				const x = this.getS(rs2);
				const e = Math.sqrt(x);
				result = Math.fround(e);
				exc = SNAN32(f[rs2]!) ? NV : Sparc.arith(e, result, x !== x, isFinite(x), true);
				kind = 1;
				break;
			}
			case 0x02a: { // fsqrtd
				const x = this.getD(rs2);
				result = Math.sqrt(x);
				exc = SNAN64(f[rs2 & 30]!, f[rs2 | 1]!) ? NV : Sparc.arith(result, result, x !== x, isFinite(x), false);
				if (!exc && isFinite(result) && inexactD(opf, x, x, result)) exc = NX;
				kind = 2;
				break;
			}
			case 0x041:
			case 0x045:
			case 0x049:
			case 0x04d: { // fadds, fsubs, fmuls, fdivs
				const x = this.getS(rs1);
				const y = this.getS(rs2);
				const e = opf === 0x41 ? x + y : opf === 0x45 ? x - y : opf === 0x49 ? x * y : x / y;
				result = Math.fround(e);
				if (SNAN32(f[rs1]!) || SNAN32(f[rs2]!)) exc = NV;
				else if (opf === 0x4d && y === 0 && x === x && x !== 0 && isFinite(x)) exc = DZ;
				else exc = Sparc.arith(e, result, x !== x || y !== y, isFinite(x) && isFinite(y), true);
				kind = 1;
				break;
			}
			case 0x042:
			case 0x046:
			case 0x04a:
			case 0x04e: { // faddd, fsubd, fmuld, fdivd
				const x = this.getD(rs1);
				const y = this.getD(rs2);
				result = opf === 0x42 ? x + y : opf === 0x46 ? x - y : opf === 0x4a ? x * y : x / y;
				if (SNAN64(f[rs1 & 30]!, f[rs1 | 1]!) || SNAN64(f[rs2 & 30]!, f[rs2 | 1]!)) exc = NV;
				else if (opf === 0x4e && y === 0 && x === x && x !== 0 && isFinite(x)) exc = DZ;
				else exc = Sparc.arith(result, result, x !== x || y !== y, isFinite(x) && isFinite(y), false);
				if (!(exc & (NV | DZ | OF)) && isFinite(result) && isFinite(x) && isFinite(y) && inexactD(opf, x, y, result)) exc |= NX;
				if (result === 0 && x !== 0 && isFinite(x) && (opf === 0x4a ? y !== 0 && isFinite(y) : opf === 0x4e && isFinite(y))) exc |= UF | NX;
				kind = 2;
				break;
			}
			case 0x0c4: { // fitos
				const e = f[rs2]!;
				result = Math.fround(e);
				exc = result !== e ? NX : 0;
				kind = 1;
				break;
			}
			case 0x0c8: // fitod
				result = f[rs2]!;
				kind = 2;
				break;
			case 0x0c9: { // fstod
				result = this.getS(rs2);
				exc = SNAN32(f[rs2]!) ? NV : 0;
				kind = 2;
				break;
			}
			case 0x0c6: { // fdtos
				const x = this.getD(rs2);
				result = Math.fround(x);
				exc = SNAN64(f[rs2 & 30]!, f[rs2 | 1]!) ? NV : Sparc.arith(x, result, x !== x, isFinite(x), true);
				kind = 1;
				break;
			}
			case 0x0d1:
			case 0x0d2: { // fstoi, fdtoi: round toward zero
				const x = opf === 0x0d1 ? this.getS(rs2) : this.getD(rs2);
				const t = Math.trunc(x);
				if (x !== x || t > 2147483647 || t < -2147483648) {
					exc = NV;
					result = x !== x || x > 0 ? 0x7fffffff : -0x80000000;
				} else {
					result = t;
					exc = t !== x ? NX : 0;
				}
				if (!this.fpFinish(exc, op, pc)) return;
				f[rd] = result | 0;
				return;
			}
			default:
				// Extended precision, and V8's fsmuld and fdmulx: the kernel emulates these.
				return this.fpException(FTT_UNIMPLEMENTED, op, pc);
		}
		if (!this.fpFinish(exc, op, pc)) return;
		if (kind === 1) this.setS(rd, result);
		else if (kind === 2) this.setD(rd, result);
	}

	/** Sets cexc and aexc; false if a trap-enabled exception stops the result being written. */
	private fpFinish(exc: number, op: number, pc: number): boolean {
		const tem = (this.fsr >>> FSR_TEM_SHIFT) & 0x1f;
		// IEEE 754: an untrapped underflow needs an inexact result, and a trapped one is not also inexact.
		if (exc & UF) exc = tem & UF ? exc & ~NX : exc & NX ? exc : exc & ~UF;
		if (exc & tem) {
			this.fsr = (this.fsr & ~FSR_CEXC) | exc;
			this.fpException(FTT_IEEE, op, pc);
			return false;
		}
		this.fsr = (this.fsr & ~FSR_CEXC) | exc | (exc << FSR_AEXC_SHIFT);
		this.fsr = (this.fsr & ~FSR_FTT);
		return true;
	}
}
