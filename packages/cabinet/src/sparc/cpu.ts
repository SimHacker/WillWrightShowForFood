// The SPARC V7 integer unit and floating-point unit of the sun4c machines (the Fujitsu
// MB86901A of the SPARCstation 1 and the Cypress 7C601 of the SPARCstation 2), following
// the ISP descriptions of the SPARC Architecture Manual and MAME's sparc.cpp, which this
// emulator is compared against.
//
// Memory goes through a SparcBus in MAME's terms: a 32-bit word at a word-aligned address in
// one of the address spaces named by an ASI, with a mask of the byte lanes used. A bus that
// fails an access sets the CPU's mae flag (memory access exception), and the instruction
// then traps.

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
	private readonly rr = new Int32Array(32);
	private readonly rw = new Int32Array(32);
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
		const size = this.nwindows * 16;
		const base = this.cwp * 16;
		for (let i = 0; i < 8; i++) {
			this.rr[i] = i;
			this.rw[i] = i;
			this.rr[8 + i] = this.rw[8 + i] = 8 + ((base + i) % size);
			this.rr[16 + i] = this.rw[16 + i] = 8 + ((base + 8 + i) % size);
			this.rr[24 + i] = this.rw[24 + i] = 8 + ((base + 16 + i) % size);
		}
		this.rw[0] = this.sink;
	}

	/** Takes a trap: the window moves down, %l1 and %l2 get the PC and nPC, and control goes to the TBR. */
	trap(tt: number): void {
		this.mae = false;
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

	/** Runs until the cycle count reaches limit, or the CPU stops in error mode. */
	run(limit: number): void {
		while (this.cycles < limit && !this.errorMode) this.step();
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
		const op = this.bus.read(this.s ? 9 : 8, pc >>> 0, -1);
		if (this.mae) {
			this.trap(TT.INSTRUCTION_ACCESS);
			return;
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
						this.pc = this.npc;
						if (this.cond(c)) {
							this.npc = (pc + (((op << 10) >> 10) << 2)) | 0;
							if (c === 8 && op & 0x20000000) this.annul = true;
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
		this.cycles += op3 < 32 ? LDST_CYCLES[op3]! : 0;
		switch (op3 & 0x2f) {
			case 0x00: { // ld
				if (addr & 3) return this.trap(TT.ALIGNMENT);
				const v = bus.read(asi, u, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd]!] = v;
				break;
			}
			case 0x01:
			case 0x09: { // ldub, ldsb
				const sh = 24 - ((addr & 3) << 3);
				const v = bus.read(asi, u, MASK8[addr & 3]!);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				R[this.rw[rd]!] = op3 & 8 ? ((v >>> sh) << 24) >> 24 : (v >>> sh) & 0xff;
				break;
			}
			case 0x02:
			case 0x0a: { // lduh, ldsh
				if (addr & 1) return this.trap(TT.ALIGNMENT);
				const sh = addr & 2 ? 0 : 16;
				const v = bus.read(asi, u, MASK16[addr & 2]!);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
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
				bus.write(asi, u, R[rr[rd]!]!, -1);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				break;
			case 0x05: { // stb
				const sh = 24 - ((addr & 3) << 3);
				bus.write(asi, u, (R[rr[rd]!]! & 0xff) << sh, MASK8[addr & 3]!);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
				break;
			}
			case 0x06: // sth
				if (addr & 1) return this.trap(TT.ALIGNMENT);
				bus.write(asi, u, (R[rr[rd]!]! & 0xffff) << (addr & 2 ? 0 : 16), MASK16[addr & 2]!);
				if (this.mae) return this.trap(TT.DATA_ACCESS);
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
		if (this.fpBlocked(op3 === 0x25 || op3 === 0x26 ? 1 : 0)) return;
		const bus = this.bus;
		const asi = this.s ? 11 : 10;
		const u = addr >>> 0;
		const dbl = op3 === 0x23 || op3 === 0x26 || op3 === 0x27;
		if (addr & (dbl ? 7 : 3)) return this.trap(TT.ALIGNMENT);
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
		const tiny = single ? 1.1754943508222875e-38 : 2.2250738585072014e-308;
		if (x !== 0 && Math.abs(x) < tiny && exc & NX) exc |= UF;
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
