// A SPARC V7/V8 disassembler in the syntax of Sun's assembler and adb, with the synthetic
// instructions (nop, mov, cmp, tst, clr, ret, retl, set) that SunOS listings use.

const REG = [
	"%g0", "%g1", "%g2", "%g3", "%g4", "%g5", "%g6", "%g7",
	"%o0", "%o1", "%o2", "%o3", "%o4", "%o5", "%sp", "%o7",
	"%l0", "%l1", "%l2", "%l3", "%l4", "%l5", "%l6", "%l7",
	"%i0", "%i1", "%i2", "%i3", "%i4", "%i5", "%fp", "%i7",
];

const ICOND = ["n", "e", "le", "l", "leu", "cs", "neg", "vs", "a", "ne", "g", "ge", "gu", "cc", "pos", "vc"];
const FCOND = ["n", "ne", "lg", "ul", "l", "ug", "g", "u", "a", "e", "ue", "ge", "uge", "le", "ule", "o"];

const ALU: Record<number, string> = {
	0x00: "add", 0x01: "and", 0x02: "or", 0x03: "xor", 0x04: "sub", 0x05: "andn", 0x06: "orn", 0x07: "xnor",
	0x08: "addx", 0x0a: "umul", 0x0b: "smul", 0x0c: "subx", 0x0e: "udiv", 0x0f: "sdiv",
	0x10: "addcc", 0x11: "andcc", 0x12: "orcc", 0x13: "xorcc", 0x14: "subcc", 0x15: "andncc", 0x16: "orncc",
	0x17: "xnorcc", 0x18: "addxcc", 0x1a: "umulcc", 0x1b: "smulcc", 0x1c: "subxcc", 0x1e: "udivcc", 0x1f: "sdivcc",
	0x20: "taddcc", 0x21: "tsubcc", 0x22: "taddcctv", 0x23: "tsubcctv", 0x24: "mulscc",
	0x25: "sll", 0x26: "srl", 0x27: "sra", 0x3c: "save", 0x3d: "restore",
};

// Loads and stores: name, and whether the register is a destination (load) or source (store).
const MEM: Record<number, [string, boolean]> = {
	0x00: ["ld", true], 0x01: ["ldub", true], 0x02: ["lduh", true], 0x03: ["ldd", true],
	0x04: ["st", false], 0x05: ["stb", false], 0x06: ["sth", false], 0x07: ["std", false],
	0x09: ["ldsb", true], 0x0a: ["ldsh", true], 0x0d: ["ldstub", true], 0x0f: ["swap", true],
	0x10: ["lda", true], 0x11: ["lduba", true], 0x12: ["lduha", true], 0x13: ["ldda", true],
	0x14: ["sta", false], 0x15: ["stba", false], 0x16: ["stha", false], 0x17: ["stda", false],
	0x19: ["ldsba", true], 0x1a: ["ldsha", true], 0x1d: ["ldstuba", true], 0x1f: ["swapa", true],
	0x20: ["ld", true], 0x21: ["ld", true], 0x23: ["ldd", true],
	0x24: ["st", false], 0x25: ["st", false], 0x26: ["std", false], 0x27: ["std", false],
	0x30: ["ld", true], 0x31: ["ld", true], 0x33: ["ldd", true],
	0x34: ["st", false], 0x35: ["st", false], 0x36: ["std", false], 0x37: ["std", false],
};

const FPOP: Record<number, string> = {
	0x001: "fmovs", 0x005: "fnegs", 0x009: "fabss", 0x029: "fsqrts", 0x02a: "fsqrtd", 0x02b: "fsqrtx",
	0x041: "fadds", 0x042: "faddd", 0x043: "faddx", 0x045: "fsubs", 0x046: "fsubd", 0x047: "fsubx",
	0x049: "fmuls", 0x04a: "fmuld", 0x04b: "fmulx", 0x04d: "fdivs", 0x04e: "fdivd", 0x04f: "fdivx",
	0x069: "fsmuld", 0x06e: "fdmulx",
	0x0c4: "fitos", 0x0c6: "fdtos", 0x0c7: "fxtos", 0x0c8: "fitod", 0x0c9: "fstod", 0x0cb: "fxtod",
	0x0cc: "fitox", 0x0cd: "fstox", 0x0ce: "fdtox", 0x0d1: "fstoi", 0x0d2: "fdtoi", 0x0d3: "fxtoi",
	0x051: "fcmps", 0x052: "fcmpd", 0x053: "fcmpx", 0x055: "fcmpes", 0x056: "fcmped", 0x057: "fcmpex",
};

const hex = (n: number): string => (n < 0 ? "-0x" + (-n).toString(16) : "0x" + n.toString(16));
const addr = (n: number): string => (n >>> 0).toString(16).padStart(8, "0");

/** The effective address [rs1 + rs2] or [rs1 + simm13] of a format-3 instruction. */
function ea(op: number): string {
	const rs1 = (op >>> 14) & 31;
	if (op & 0x2000) {
		const imm = (op << 19) >> 19;
		if (rs1 === 0) return `[${hex(imm)}]`;
		if (imm === 0) return `[${REG[rs1]}]`;
		return imm < 0 ? `[${REG[rs1]} - ${hex(-imm)}]` : `[${REG[rs1]} + ${hex(imm)}]`;
	}
	const rs2 = op & 31;
	if (rs2 === 0) return `[${REG[rs1]}]`;
	return `[${REG[rs1]} + ${REG[rs2]}]`;
}

/** The second operand, rs2 or simm13. */
function op2(op: number): string {
	return op & 0x2000 ? hex((op << 19) >> 19) : REG[op & 31]!;
}

/** Disassembles one instruction word at pc. */
export function disasm(op: number, pc: number): string {
	op |= 0;
	const rd = (op >>> 25) & 31;
	const rs1 = (op >>> 14) & 31;
	const rs2 = op & 31;
	const i = (op & 0x2000) !== 0;
	switch (op >>> 30) {
		case 0: {
			const op2f = (op >>> 22) & 7;
			const disp = (((op << 10) >> 10) << 2) + pc;
			const a = op & 0x20000000 ? ",a" : "";
			const cond = (op >>> 25) & 15;
			if (op2f === 4) {
				if (rd === 0 && (op & 0x3fffff) === 0) return "nop";
				return `sethi %hi(${hex((op << 10) >>> 0)}), ${REG[rd]}`;
			}
			if (op2f === 2) return `b${ICOND[cond]}${a} ${addr(disp)}`;
			if (op2f === 6) return `fb${FCOND[cond]}${a} ${addr(disp)}`;
			if (op2f === 7) return `cb${cond}${a} ${addr(disp)}`;
			if (op2f === 0) return `unimp ${hex(op & 0x3fffff)}`;
			return `.word ${hex(op >>> 0)}`;
		}
		case 1:
			return `call ${addr(pc + (op << 2))}`;
		case 2: {
			const op3 = (op >>> 19) & 63;
			const name = ALU[op3]!;
			if (name) {
				if (op3 === 0x02 && rs1 === 0) return rd === 0 && !i && rs2 === 0 ? "nop" : `mov ${op2(op)}, ${REG[rd]}`;
				if (op3 === 0x02 && !i && rs2 === 0) return `mov ${REG[rs1]}, ${REG[rd]}`;
				if (op3 === 0x14 && rd === 0) return `cmp ${REG[rs1]}, ${op2(op)}`;
				if (op3 === 0x12 && rd === 0 && rs1 === 0) return `tst ${op2(op)}`;
				if (op3 === 0x12 && rd === 0 && !i && rs2 === 0) return `tst ${REG[rs1]}`;
				if ((op3 === 0x3c || op3 === 0x3d) && rd === 0 && rs1 === 0 && !i && rs2 === 0) return name;
				return `${name} ${REG[rs1]}, ${op2(op)}, ${REG[rd]}`;
			}
			switch (op3) {
				case 0x28: return rs1 === 0 ? `rd %y, ${REG[rd]}` : rs1 === 15 && rd === 0 ? "stbar" : `rd %asr${rs1}, ${REG[rd]}`;
				case 0x29: return `rd %psr, ${REG[rd]}`;
				case 0x2a: return `rd %wim, ${REG[rd]}`;
				case 0x2b: return `rd %tbr, ${REG[rd]}`;
				case 0x30: return `wr ${REG[rs1]}, ${op2(op)}, ${rd === 0 ? "%y" : "%asr" + rd}`;
				case 0x31: return `wr ${REG[rs1]}, ${op2(op)}, %psr`;
				case 0x32: return `wr ${REG[rs1]}, ${op2(op)}, %wim`;
				case 0x33: return `wr ${REG[rs1]}, ${op2(op)}, %tbr`;
				case 0x34:
				case 0x35: {
					const opf = (op >>> 5) & 0x1ff;
					const n = FPOP[opf]!;
					if (!n) return `fpop${op3 - 0x33} ${hex(opf)}`;
					if (op3 === 0x35) return `${n} %f${rs1}, %f${rs2}`;
					if (opf <= 0x2b || opf >= 0xc4) return `${n} %f${rs2}, %f${rd}`;
					return `${n} %f${rs1}, %f${rs2}, %f${rd}`;
				}
				case 0x36:
				case 0x37: return `cpop${op3 - 0x35} ${hex((op >>> 5) & 0x1ff)}`;
				case 0x38: {
					const e = ea(op).slice(1, -1);
					if (rd === 0 && rs1 === 31 && i && (op & 0x1fff) === 8) return "ret";
					if (rd === 0 && rs1 === 15 && i && (op & 0x1fff) === 8) return "retl";
					if (rd === 0) return `jmp ${e}`;
					if (rd === 15) return `call ${e}`;
					return `jmpl ${e}, ${REG[rd]}`;
				}
				case 0x39: return `rett ${ea(op).slice(1, -1)}`;
				case 0x3a: return `t${ICOND[(op >>> 25) & 15]} ${ea(op).slice(1, -1)}`;
				case 0x3b: return `iflush ${ea(op).slice(1, -1)}`;
			}
			return `.word ${hex(op >>> 0)}`;
		}
		default: {
			const op3 = (op >>> 19) & 63;
			const m = MEM[op3]!;
			if (!m) return `.word ${hex(op >>> 0)}`;
			const [name, load] = m;
			let reg = REG[rd]!;
			if (op3 >= 0x20 && op3 < 0x30) reg = op3 === 0x21 || op3 === 0x25 ? "%fsr" : op3 === 0x26 ? "%fq" : `%f${rd}`;
			else if (op3 >= 0x30) reg = op3 === 0x31 || op3 === 0x35 ? "%csr" : op3 === 0x36 ? "%cq" : `%c${rd}`;
			let e = ea(op);
			if (op3 & 0x10 && op3 < 0x20) e += ` ${hex((op >>> 5) & 0xff)}`;
			if (!load && rd === 0 && op3 < 0x20) {
				if (op3 === 0x04) return `clr ${e}`;
				if (op3 === 0x05) return `clrb ${e}`;
				if (op3 === 0x06) return `clrh ${e}`;
			}
			return load ? `${name} ${e}, ${reg}` : `${name} ${reg}, ${e}`;
		}
	}
}
