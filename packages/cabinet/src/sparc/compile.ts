// Compiled blocks for the SPARC (SPARCSTATION.md, "Compiling SPARC code"). A block is the run of
// instructions from one address up to and including the delay slot of the first control
// transfer, inside one page, as a JavaScript function. It does exactly what the run loop's fast
// path does for each of those instructions and nothing else: an instruction the fast path would
// hand to step(), or a load or store that misses the data cache, ends the block before it with
// the state the run loop would have, and the run loop goes on from there.
//
// A block is keyed by the physical word it starts at, the supervisor bit and the window, so its
// registers are constant indices into the file. Code shared between processes compiles once.
// Branch targets and the addresses `call` and `jmpl` save are made from the address the block is
// entered at, so a page mapped at two virtual addresses runs the same block. A block checks the
// words it was compiled from when it is entered, and returns -1 if one has changed, so a store or
// a DMA into code needs no other invalidation; a store inside the block into its own words ends it.
//
// The run loop enters a block only when the next instruction is sequential (nPC = PC + 4), no
// interrupt or reset is pending, the idle check is not recording a loop, and the block's cycles
// all start before the run's limit, so the interrupt line cannot change inside it. A short
// backward branch calls the idle check as the run loop does, and leaves the block if the check
// started recording, skipped ahead to the limit, or the delay slot is annulled.

/** The CPU as a block sees it. Fields the generated code reads and writes by name. */
export interface BlockCpu {
	cycles: number;
	pc: number;
	npc: number;
	icc: number;
	cwp: number;
	wim: number;
	y: number;
	annul: boolean;
}

/**
 * A compiled block: returns the cycle count after it, with PC, nPC and the condition codes in
 * `io`; -1 if its words changed; or -2, having changed nothing, when its first instruction is one
 * the run loop must interpret this time: a load or store that misses, or one that will trap.
 */
export type BlockFn = (
	cpu: BlockCpu,
	R: Int32Array,
	code: Int32Array,
	ram: Int32Array | null,
	dataTag: Int32Array,
	dataBase: Int32Array,
	dataWrite: Uint8Array,
	io: Int32Array,
	c: number,
	pc0: number,
	p0: number,
	limit: number,
	icc: number,
) => number;

export interface Block {
	fn: BlockFn;
	/** The most cycles it can take: the run loop enters it only if they all start before the limit. */
	span: number;
	/** Words compiled. */
	words: number;
}

export interface BlockContext {
	readonly rrRows: Int32Array[];
	readonly rwRows: Int32Array[];
	readonly nwindows: number;
	readonly inertAsi: Uint8Array | null;
}

/** The most instructions in a block, so a block's cycles stay well inside a run. */
const MAX = 64;

/** Condition codes in `icc`: N 8, Z 4, V 2, C 1, as in cpu.ts. */
const COND = [
	"false",
	"(icc & 4) !== 0",
	"((icc & 4) !== 0 || ((icc & 8) !== 0) !== ((icc & 2) !== 0))",
	"(((icc & 8) !== 0) !== ((icc & 2) !== 0))",
	"(icc & 5) !== 0",
	"(icc & 1) !== 0",
	"(icc & 8) !== 0",
	"(icc & 2) !== 0",
];
const CC_LOGIC = "icc = (res < 0 ? 8 : 0) | (res === 0 ? 4 : 0);";
const CC_ADD = "icc = (res < 0 ? 8 : 0) | (res === 0 ? 4 : 0) | (((a & b & ~res) | (~a & ~b & res)) < 0 ? 2 : 0) | (((a & b) | (~res & (a | b))) < 0 ? 1 : 0);";
const CC_SUB = "icc = (res < 0 ? 8 : 0) | (res === 0 ? 4 : 0) | (((a & ~b & ~res) | (~a & b & res)) < 0 ? 2 : 0) | (((~a & b) | (res & (~a | b))) < 0 ? 1 : 0);";

/** What the emitter knows at a point in the block: the window, and whether it has moved. */
interface At {
	cwp: number;
	moved: boolean;
}

/** One instruction that is not a control transfer, as code; null if the fast path does not run it. */
interface Simple {
	code: string;
	cost: number;
}

/**
 * Compiles the block at physical word `p0` of `code`, for supervisor bit `s` and window `cwp`.
 * Null if its first instruction is not one the fast path runs.
 */
export function compileBlock(code: Int32Array, p0: number, s: number, cwp: number, k: BlockContext): Block | null {
	const room = Math.min(MAX, 1024 - (p0 & 1023));
	const pcAt = (i: number) => (i ? `((pc0 + ${4 * i}) | 0)` : "pc0");
	const rd = (at: At, n: number) => (n === 0 ? "0" : `R[${k.rrRows[at.cwp]![n]!}]`);
	// A write to %g0 goes to the sink, as the run loop's does, so the register file ends the same.
	const wr = (at: At, n: number, v: string) => `R[${k.rwRows[at.cwp]![n]!}] = ${v};`;
	const exit = (at: At, pc: string, npc: string, cyc: string) =>
		`{ io[0] = ${pc}; io[1] = ${npc}; io[2] = icc;${at.moved ? ` cpu.cwp = ${at.cwp}; cpu.windows();` : ""} return ${cyc}; }`;
	const plus = (n: number) => (n ? `c + ${n}` : "c");

	/**
	 * Instruction `i`, `op`, run with nPC `npc`; `pend` cycles are not yet in `c`. `after` is where
	 * control goes once it has run (PC and nPC), for a store that ends the block.
	 */
	function simple(op: number, i: number, npc: string, after: [string, string], at: At, pend: number): Simple | null {
		const top = op >>> 30;
		const bail = i === 0 ? "return -2;" : exit(at, pcAt(i), npc, plus(pend));
		const rs1 = (op >>> 14) & 31;
		const dst = (op >>> 25) & 31;
		const imm = (op & 0x2000) !== 0;
		const A = rd(at, rs1);
		const B = imm ? String((op << 19) >> 19) : rd(at, op & 31);
		if (top === 0) {
			if (((op >>> 22) & 7) !== 4) return null;
			return { code: wr(at, dst, String(op << 10)), cost: 1 };
		}
		if (top === 2) {
			const op3 = (op >>> 19) & 63;
			let e: string;
			let cc = "";
			switch (op3) {
				case 0x00: e = "(a + b) | 0"; break;
				case 0x01: e = "a & b"; break;
				case 0x02: e = "a | b"; break;
				case 0x03: e = "a ^ b"; break;
				case 0x04: e = "(a - b) | 0"; break;
				case 0x05: e = "a & ~b"; break;
				case 0x06: e = "a | ~b"; break;
				case 0x07: e = "~(a ^ b)"; break;
				case 0x08: e = "(a + b + (icc & 1)) | 0"; break;
				case 0x0c: e = "(a - b - (icc & 1)) | 0"; break;
				case 0x10: e = "(a + b) | 0"; cc = CC_ADD; break;
				case 0x18: e = "(a + b + (icc & 1)) | 0"; cc = CC_ADD; break;
				case 0x14: e = "(a - b) | 0"; cc = CC_SUB; break;
				case 0x1c: e = "(a - b - (icc & 1)) | 0"; cc = CC_SUB; break;
				case 0x11: e = "a & b"; cc = CC_LOGIC; break;
				case 0x12: e = "a | b"; cc = CC_LOGIC; break;
				case 0x13: e = "a ^ b"; cc = CC_LOGIC; break;
				case 0x15: e = "a & ~b"; cc = CC_LOGIC; break;
				case 0x16: e = "a | ~b"; cc = CC_LOGIC; break;
				case 0x17: e = "~(a ^ b)"; cc = CC_LOGIC; break;
				case 0x25: e = "a << (b & 31)"; break;
				case 0x26: e = "(a >>> (b & 31)) | 0"; break;
				case 0x27: e = "a >> (b & 31)"; break;
				case 0x28: e = "cpu.y"; break;
				case 0x24:
					return {
						code: `{ const a = ${A}, b = ${B}; const o1 = ((((icc >>> 3) ^ (icc >>> 1)) & 1) << 31) | (a >>> 1); const y = cpu.y; const o2 = y & 1 ? b : 0; const res = (o1 + o2) | 0; cpu.y = ((a & 1) << 31) | (y >>> 1); icc = (res < 0 ? 8 : 0) | (res === 0 ? 4 : 0) | (((o1 & o2 & ~res) | (~o1 & ~o2 & res)) < 0 ? 2 : 0) | (((o1 & o2) | (~res & (o1 | o2))) < 0 ? 1 : 0); ${wr(at, dst, "res")} }`,
						cost: 1,
					};
				case 0x30:
					return { code: `cpu.y = ${A} ^ ${B};`, cost: 1 };
				case 0x3b:
					return { code: "", cost: 1 };
				case 0x3c:
				case 0x3d: {
					const n = k.nwindows;
					const ncwp = op3 === 0x3c ? (at.cwp + n - 1) % n : (at.cwp + 1) % n;
					const head = `if (cpu.wim & ${1 << ncwp}) ${bail} { const res = (${A} + ${B}) | 0;`;
					at.cwp = ncwp;
					at.moved = true;
					return { code: `${head} ${wr(at, dst, "res")} }`, cost: 1 };
				}
				default:
					return null;
			}
			return { code: `{ const a = ${A}, b = ${B}; const res = ${e}; ${cc} ${wr(at, dst, "res")} }`, cost: 1 };
		}
		if (top !== 3) return null;
		const op3 = (op >>> 19) & 63;
		// A cache-flush ASI, which does nothing on this board but check the address.
		if ((op3 === 0x10 || op3 === 0x14) && s && !imm && k.inertAsi && k.inertAsi[(op >>> 5) & 0xff]) {
			return {
				code: `{ const addr = (${A} + ${B}) | 0; if (addr & 3) ${bail} ${op3 === 0x10 ? wr(at, dst, "0") : ""} }`,
				cost: op3 === 0x10 ? 2 : 3,
			};
		}
		const sbit = s << 20;
		const own = `if ((idx - p0) >>> 0 < WORDS) ${exit(at, after[0], after[1], plus(pend + (op3 === 7 ? 4 : 3)))}`;
		if (op3 === 3 || op3 === 7) {
			if (dst & 1) return null;
			const look = `const addr = (${A} + ${B}) | 0; if (addr & 7) ${bail} const page = addr >>> 12, d = page & 63; if (dataTag[d] !== (page | ${sbit})${op3 === 7 ? " || !dataWrite[d]" : ""}) ${bail} const idx = dataBase[d] + ((addr >>> 2) & 0x3ff);`;
			if (op3 === 3) return { code: `{ ${look} ${wr(at, dst, "ram[idx]")} ${wr(at, dst | 1, "ram[idx + 1]")} }`, cost: 3 };
			return { code: `{ ${look} ram[idx] = ${rd(at, dst)}; ram[idx + 1] = ${rd(at, dst | 1)}; ${own} }`, cost: 4 };
		}
		const store = op3 === 4 || op3 === 5 || op3 === 6;
		if (!(op3 <= 2 || store || op3 === 0x09 || op3 === 0x0a)) return null;
		const align = op3 === 0 || op3 === 4 ? "addr & 3" : op3 === 2 || op3 === 6 || op3 === 0x0a ? "addr & 1" : "";
		const look = `const addr = (${A} + ${B}) | 0; ${align ? `if (${align}) ${bail} ` : ""}const page = addr >>> 12, d = page & 63; if (dataTag[d] !== (page | ${sbit})${store ? " || !dataWrite[d]" : ""}) ${bail} const idx = dataBase[d] + ((addr >>> 2) & 0x3ff);`;
		let body: string;
		switch (op3) {
			case 0: body = wr(at, dst, "ram[idx]"); break;
			case 1: body = wr(at, dst, "(ram[idx] >>> (24 - ((addr & 3) << 3))) & 0xff"); break;
			case 9: body = wr(at, dst, "((ram[idx] >>> (24 - ((addr & 3) << 3))) << 24) >> 24"); break;
			case 2: body = wr(at, dst, "(ram[idx] >>> (addr & 2 ? 0 : 16)) & 0xffff"); break;
			case 0x0a: body = wr(at, dst, "((ram[idx] >>> (addr & 2 ? 0 : 16)) << 16) >> 16"); break;
			case 4: body = `ram[idx] = ${rd(at, dst)}; ${own}`; break;
			case 5: body = `{ const sh = 24 - ((addr & 3) << 3); const mask = 0xff << sh; ram[idx] = (ram[idx] & ~mask) | (((${rd(at, dst)} & 0xff) << sh) & mask); } ${own}`; break;
			default: body = `{ const sh = addr & 2 ? 0 : 16; const mask = 0xffff << sh; ram[idx] = (ram[idx] & ~mask) | (((${rd(at, dst)} & 0xffff) << sh) & mask); } ${own}`; break;
		}
		return { code: `{ ${look} ${body} }`, cost: store ? 3 : 2 };
	}

	/** A control transfer the block can end with: call, a branch, or jmpl. */
	const transfer = (op: number) => {
		const top = op >>> 30;
		if (top === 1) return true;
		if (top === 0) return ((op >>> 22) & 7) === 2;
		return top === 2 && ((op >>> 19) & 63) === 0x38;
	};
	/** Anything else that changes control, which the block does not compile. */
	const otherTransfer = (op: number) => {
		const top = op >>> 30;
		if (top === 0) return ((op >>> 22) & 7) === 6 || ((op >>> 22) & 7) === 7;
		return top === 2 && ((op >>> 19) & 63) >= 0x38;
	};

	const out: string[] = [];
	const at: At = { cwp, moved: false };
	let pend = 0;
	let span = 0;
	let i = 0;
	let words = 0;
	for (;;) {
		if (i >= room) {
			out.push(exit(at, pcAt(i), pcAt(i + 1), plus(pend)));
			words = i;
			break;
		}
		const op = code[p0 + i]! | 0;
		if (transfer(op)) {
			const delay = i + 1 < room ? code[p0 + i + 1]! | 0 : 0;
			const fits = i + 1 < room && !transfer(delay) && !otherTransfer(delay) && simple(delay, i + 1, "T", ["T", "T"], { ...at }, 0) !== null;
			const tail = fits ? cti(op, delay, i) : null;
			if (tail === null) {
				out.push(exit(at, pcAt(i), pcAt(i + 1), plus(pend)));
				words = i;
				break;
			}
			out.push(tail);
			words = i + 2;
			break;
		}
		if (otherTransfer(op)) {
			out.push(exit(at, pcAt(i), pcAt(i + 1), plus(pend)));
			words = i;
			break;
		}
		const one = simple(op, i, pcAt(i + 1), [pcAt(i + 1), pcAt(i + 2)], at, pend);
		if (one === null) {
			out.push(exit(at, pcAt(i), pcAt(i + 1), plus(pend)));
			words = i;
			break;
		}
		out.push(one.code);
		pend += one.cost;
		span += one.cost;
		i++;
	}
	if (words === 0) return null;

	/** The transfer at `i`, its delay slot, and the block's ends after it. */
	function cti(op: number, delay: number, i: number): string | null {
		const top = op >>> 30;
		const B = pcAt(i);
		const D = pcAt(i + 1);
		const p = pend + 1;
		const delayCost = (a: At) => simple(delay, i + 1, "T", ["T", "T"], { ...a }, 0)!.cost;
		/** The delay slot run with nPC `npc`, then on to `to` and `to + 4`. */
		const slot = (a: At, npc: string, to: string, pendAt: number) => {
			const d = simple(delay, i + 1, npc, [to, `((${to} + 4) | 0)`], a, pendAt)!;
			return `${d.code} ${exit(a, to, `((${to} + 4) | 0)`, plus(pendAt + d.cost))}`;
		};
		if (top === 1) {
			span += 1 + delayCost(at);
			const a = { ...at };
			return `${wr(a, 15, B)} const T = (${B} + ${op << 2}) | 0; ${slot(a, "T", "T", p)}`;
		}
		if (top === 2) {
			const rs1 = (op >>> 14) & 31;
			const tgt = `(${rd(at, rs1)} + ${(op & 0x2000) !== 0 ? String((op << 19) >> 19) : rd(at, op & 31)}) | 0`;
			span += 1 + delayCost(at);
			const a = { ...at };
			return `const T = ${tgt}; if (T & 3) ${i === 0 ? "return -2;" : exit(a, B, D, plus(pend))} ${wr(a, (op >>> 25) & 31, B)} ${slot(a, "T", "T", p)}`;
		}
		// Bicc.
		const cond = (op >>> 25) & 15;
		const annul = (op & 0x20000000) !== 0;
		const disp = ((op << 10) >> 10) << 2;
		const back = -disp >>> 0;
		const short = back !== 0 && back <= 96;
		let test = COND[cond & 7]!;
		if (cond & 8) test = `!(${test})`;
		if (cond === 8) test = "true";
		if (cond === 0) test = "false";
		const taken = () => {
			const a = { ...at };
			let s = `const T = (${B} + ${disp}) | 0;`;
			const ba = cond === 8 && annul;
			let pendAt = p;
			if (short) {
				s += `${ba ? " cpu.annul = true;" : ""} cpu.cycles = ${plus(p)}; cpu.pc = ${D}; cpu.npc = T; cpu.icc = icc; cpu.idleSpin(${B}, T); c = cpu.cycles;`;
				s += ` if (cpu.annul || (cpu.spinPc !== 0 && cpu.idleKey !== cpu.spinPc) || c >= limit) ${exit(a, D, "T", "c")}`;
				pendAt = 0;
			} else s += ` if ((T >>> 0) < (${B} >>> 0)) cpu.spinPc = 0;`;
			if (ba) return `${s} ${exit(a, "T", "((T + 4) | 0)", plus(pendAt + 1))}`;
			return `${s} ${slot(a, "T", "T", pendAt)}`;
		};
		const notTaken = () => {
			const a = { ...at };
			const next = pcAt(i + 2);
			if (annul) return exit(a, next, pcAt(i + 3), plus(p + 1));
			return slot(a, next, next, p);
		};
		span += 1 + Math.max(1, delayCost(at));
		if (test === "true") return taken();
		if (test === "false") return notTaken();
		return `if (${test}) { ${taken()} } else { ${notTaken()} }`;
	}

	const check = [];
	for (let j = 0; j < words; j++) check.push(`code[p0${j ? ` + ${j}` : ""}] !== ${code[p0 + j]! | 0}`);
	const body = `if (${check.join(" || ")}) return -1;\n${out.join("\n").split("WORDS").join(String(words))}`;
	const fn = new Function("cpu", "R", "code", "ram", "dataTag", "dataBase", "dataWrite", "io", "c", "pc0", "p0", "limit", "icc", body) as BlockFn;
	return { fn, span, words };
}
