import { OPS65, OPS65C02 } from "../m6502/disasm65.js";
import { cpuInterrupt, cpuPerform, type M6502 } from "../m6502/m6502.js";

/**
 * The 6502 compiler. A block is the straight-line run from one opcode until a branch, a jump,
 * a store, or an opcode this file does not inline. The generated function writes each bus cycle
 * out as a read or a write, so the scanner and the disk still see it, and V8 sees one function
 * rather than a call per operand. The opcode bytes are only peeked, to choose the block; the
 * guard reads them again and throws the block away when one has changed. A bus that counts the
 * changes to compiled code (`epoch`) spares the guard until the count moves.
 *
 * What is inlined is the common straight-line set: loads, stores, the logic ops, compare,
 * transfers, increment and decrement, the flag ops, NOP, branches, and absolute JMP. Everything
 * else is a call to the switch, and the block goes on after it unless it went somewhere else. After
 * an access that moved the bus's count, by a write onto compiled code or a bank switch, the block
 * stops there, so what runs next is what is there now. On a bus that does not count, a store ends
 * the block, and so does an opcode that is not inlined. A branch back to the block's own address repeats there, up
 * to a bound, and then the call returns. The poll runs between instructions. A pin that wins
 * is taken there, and the instruction it beat is left for later.
 */

type Tmpl = { len: number; body: string; stop: boolean };

const NZ = (reg: string): string => `m.p=(m.p&0x7d)|(${reg}&0x80)|(${reg}===0?2:0);`;

/** One fetch: the byte at PC, then PC advances. `name` holds the byte. */
const nextInto = (name: string): string =>
	`const pc_${name}=m.pc;m.pc=(pc_${name}+1)&65535;m.lastByte=pc_${name};let ${name}=0;do{m.cycles++;${name}=m.bus.read(pc_${name})&255;}while(!m.ready);`;

/** A read that leaves PC alone. The second cycle of an implied opcode. */
const readAt = (name: string, addr: string): string =>
	`let ${name}=0;do{m.cycles++;${name}=m.bus.read(${addr})&255;}while(!m.ready);`;

const TEMPLATES: (Tmpl | undefined)[] = [];
/** The inlined stores. */
const STORES = new Set<number>();
/** What the switch runs that does not go on to the next instruction. */
const LEAVES = new Set(["BRK", "JSR", "RTS", "RTI", "JMP", "JAM", "BRA", "BBR", "BBS", "WAI", "STP"]);
/** Modes that touch nothing but the instruction itself. The implied ones can push. */
const QUIET = new Set(["acc", "imm"]);

function op(code: number, len: number, body: string, stop = false): void {
	TEMPLATES[code] = { len, body, stop };
}

function implied(code: number, rest: string): void {
	op(code, 1, `${nextInto("op")}${readAt("pad", "m.pc")}${rest}`);
}

function load(code: number, len: number, reg: string, fetch: string): void {
	op(code, len, `${fetch}m.${reg}=v;${NZ("v")}`);
}

function store(code: number, len: number, reg: string, fetch: string): void {
	STORES.add(code);
	op(code, len, `${fetch}m.cycles++;m.bus.write(a,m.${reg}&255);`, true);
}

function alu(code: number, len: number, expr: string, fetch: string): void {
	op(code, len, `${fetch}m.a=${expr};${NZ("m.a")}`);
}

function cmp(code: number, len: number, reg: string, fetch: string): void {
	op(code, len, `${fetch}const d=(m.${reg}-v)&0xffff;m.p=(m.p&0x7c)|(d&0x80)|((d&0xff)===0?2:0)|((d&0xff00)===0?1:0);`);
}

function branch(code: number, cond: string): void {
	op(code, 2,
		`${nextInto("op")}${nextInto("rel")}if(${cond}){const target=(m.pc+(rel<128?rel:rel-256))&65535;${readAt("pad", "m.pc")}if((target&65280)!==(m.pc&65280)){${readAt("fix", "(m.pc&65280)|(target&255)")}}else m.irqDelay=true;m.pc=target;}`,
		true);
}

const IMM = `${nextInto("op")}${nextInto("v")}`;
const ZP = `${nextInto("op")}${nextInto("z")}${readAt("v", "z")}`;
const ABS = `${nextInto("op")}${nextInto("lo")}${nextInto("hi")}${readAt("v", "(hi<<8)|lo")}`;
const ZP_A = `${nextInto("op")}${nextInto("a")}`;
const ABS_A = `${nextInto("op")}${nextInto("lo")}${nextInto("hi")}const a=(hi<<8)|lo;`;

load(0xa9, 2, "a", IMM);
load(0xa2, 2, "x", IMM);
load(0xa0, 2, "y", IMM);
load(0xa5, 2, "a", ZP);
load(0xa6, 2, "x", ZP);
load(0xa4, 2, "y", ZP);
load(0xad, 3, "a", ABS);
load(0xae, 3, "x", ABS);
load(0xac, 3, "y", ABS);

store(0x85, 2, "a", ZP_A);
store(0x86, 2, "x", ZP_A);
store(0x84, 2, "y", ZP_A);
store(0x8d, 3, "a", ABS_A);
store(0x8e, 3, "x", ABS_A);
store(0x8c, 3, "y", ABS_A);

alu(0x29, 2, "m.a&v", IMM);
alu(0x09, 2, "(m.a|v)&0xff", IMM);
alu(0x49, 2, "m.a^v", IMM);
alu(0x25, 2, "m.a&v", ZP);
alu(0x05, 2, "(m.a|v)&0xff", ZP);
alu(0x45, 2, "m.a^v", ZP);
alu(0x2d, 3, "m.a&v", ABS);
alu(0x0d, 3, "(m.a|v)&0xff", ABS);
alu(0x4d, 3, "m.a^v", ABS);

cmp(0xc9, 2, "a", IMM);
cmp(0xe0, 2, "x", IMM);
cmp(0xc0, 2, "y", IMM);
cmp(0xc5, 2, "a", ZP);
cmp(0xe4, 2, "x", ZP);
cmp(0xc4, 2, "y", ZP);
cmp(0xcd, 3, "a", ABS);
cmp(0xec, 3, "x", ABS);
cmp(0xcc, 3, "y", ABS);

implied(0xea, "");
implied(0xe8, `m.x=(m.x+1)&0xff;${NZ("m.x")}`);
implied(0xca, `m.x=(m.x-1)&0xff;${NZ("m.x")}`);
implied(0xc8, `m.y=(m.y+1)&0xff;${NZ("m.y")}`);
implied(0x88, `m.y=(m.y-1)&0xff;${NZ("m.y")}`);
implied(0xaa, `m.x=m.a;${NZ("m.x")}`);
implied(0xa8, `m.y=m.a;${NZ("m.y")}`);
implied(0x8a, `m.a=m.x;${NZ("m.a")}`);
implied(0x98, `m.a=m.y;${NZ("m.a")}`);
implied(0xba, `m.x=m.s;${NZ("m.x")}`);
implied(0x9a, "m.s=m.x;");
implied(0x18, "m.p&=~1;");
implied(0x38, "m.p|=1;");
implied(0x58, "if(m.p&4)m.irqDelay=true;m.p&=~4;");
implied(0x78, "if((m.p&4)===0)m.irqLate=true;m.p|=4;");
implied(0xd8, "m.p&=~8;");
implied(0xf8, "m.p|=8;");
implied(0xb8, "m.p&=~64;");

branch(0x10, "(m.p&128)===0");
branch(0x30, "(m.p&128)!==0");
branch(0x50, "(m.p&64)===0");
branch(0x70, "(m.p&64)!==0");
branch(0x90, "(m.p&1)===0");
branch(0xb0, "(m.p&1)!==0");
branch(0xd0, "(m.p&2)===0");
branch(0xf0, "(m.p&2)!==0");

op(0x4c, 3, `${nextInto("op")}${nextInto("lo")}${nextInto("hi")}m.pc=(hi<<8)|lo;`, true);

const MAX_INSNS = 24;
/** No pass through a block takes longer, in cycles: 24 of the longest instruction, and an interrupt. */
export const PASS_CYCLES = MAX_INSNS * 8 + 8;
/** A branch back to the same address stays in this call, so the caller is not paid per iteration. */
const STAY = 64;

type Gen = (m: M6502, perform: typeof cpuPerform, interrupt: typeof cpuInterrupt, until: number) => number;

/** A machine the compiler can fall back into: one sea step. */
export type Compilable = M6502 & { one(): void; lastRun: number };

/** The poll, in the block, so a pin is seen between instructions without a call. */
function pollAt(at: number): string {
	return `if(m.nmi&&!m.nmiPrev)m.nmiPending=true;m.nmiPrev=m.nmi;{const delayed=m.irqDelay,late=m.irqLate;m.irqDelay=false;m.irqLate=false;if(m.nmiPending){m.nmiPending=false;m.pc=${at};interrupt(m,0xfffa);return n+1;}if(!delayed&&m.irq&&(late||(m.p&4)===0)){m.pc=${at};interrupt(m,0xfffe);return n+1;}}`;
}

/** One opcode a block was compiled from. `inlined` is false for a call to the switch. */
export type BlockOp65 = { readonly at: number; readonly op: number; readonly inlined: boolean };

/** A block as a browser sees it: where it starts, its opcodes, its source, and how much it has run. */
export type Block65 = {
	readonly entry: number;
	readonly size: number;
	readonly source: string;
	readonly ops: readonly BlockOp65[];
	/** Calls into the block, and the instructions those calls retired, a loop's repeats included. */
	runs: number;
	retired: number;
	/** The machine's cycle count when it was built. */
	readonly builtAt: number;
};

/** A block with its function, kept by entry address. */
type Built = { readonly fn: Gen; readonly info: Block65; readonly bank: number };

/** Blocks kept before all are dropped and built again as they are run. */
const MOST = 8192;

/** A block thrown away because an opcode under it changed. */
export type Dropped65 = { readonly entry: number; readonly size: number; readonly runs: number; readonly at: number; readonly was: number; readonly now: number; readonly cycles: number };

const DROP_LOG = 32;

export class Compiler65 {
	/** Blocks built and blocks dropped because an opcode under them changed, since the machine was made. */
	built = 0;
	invalidated = 0;
	/** The last few drops, newest last. */
	readonly dropped: Dropped65[] = [];
	private blocks: (Built | undefined)[] = new Array<Built | undefined>(0x10000).fill(undefined);
	/** Blocks for the other banks an address has held, by bank × 0x10000 + address. */
	private readonly banked = new Map<number, Built>();
	/** Blocks fetched back from another bank instead of being built again. */
	reused = 0;
	private held = 0;

	/** How often each address has been come to and not compiled. */
	private readonly seen = new Uint8Array(0x10000);

	/** `after`: an address runs one instruction at a time this many times before it is compiled, up to 255. */
	constructor(private readonly cpu: Compilable, private readonly after = 0) {}

	/** The blocks in use, by entry address. */
	list(): Block65[] {
		return this.blocks.flatMap((b) => (b ? [b.info] : []));
	}

	flush(): void {
		this.blocks.fill(undefined);
		this.banked.clear();
		this.held = 0;
	}

	/**
	 * One block. A branch back to its own address repeats inside the block, up to a bound,
	 * so the caller is not paid per iteration. The count is switch steps. A changed opcode
	 * drops the block and one sea step runs in its place. A loop stops repeating at cycle `until`; a
	 * pass already begun goes to its end, at most `PASS_CYCLES`.
	 */
	step(until = Infinity): number {
		const pc = this.cpu.pc & 0xffff;
		let block = this.blocks[pc];
		const bankAt = this.cpu.bus.bankAt;
		if (bankAt) {
			// The block here was compiled from another bank: set it aside, and bring back this bank's.
			const bank = bankAt.call(this.cpu.bus, pc);
			if (block && block.bank !== bank) {
				this.banked.set(block.bank * 0x10000 + pc, block);
				block = this.banked.get(bank * 0x10000 + pc);
				if (block) this.reused += 1;
				this.blocks[pc] = block;
			}
		}
		if (!block && (this.seen[pc]! < this.after || (this.cpu.bus.single && pc >> 8 === this.cpu.bus.single))) {
			if (this.seen[pc]! < this.after) this.seen[pc]! += 1;
			this.cpu.one();
			return this.cpu.lastRun;
		}
		block ??= this.build(pc) ?? undefined;
		if (!block) {
			this.cpu.one();
			return this.cpu.lastRun;
		}
		const n = block.fn(this.cpu, cpuPerform, cpuInterrupt, until);
		if (n < 0) {
			this.logDrop(block.info);
			this.blocks[pc] = undefined;
			this.held -= 1;
			this.invalidated += 1;
			this.cpu.one();
			return this.cpu.lastRun;
		}
		block.info.runs += 1;
		block.info.retired += n;
		return n;
	}

	private logDrop(b: Block65): void {
		const peek = this.cpu.bus.peek?.bind(this.cpu.bus);
		const changed = b.ops.find((o) => peek && peek(o.at) !== o.op) ?? b.ops[0]!;
		this.dropped.push({ entry: b.entry, size: b.size, runs: b.runs, at: changed.at, was: changed.op, now: peek ? peek(changed.at) : -1, cycles: this.cpu.cycles });
		if (this.dropped.length > DROP_LOG) this.dropped.shift();
	}

	private build(pc: number): Built | null {
		const peek = this.cpu.bus.peek?.bind(this.cpu.bus);
		if (!peek) return null;
		if (this.held >= MOST) this.flush();
		this.held += 1;
		return (this.blocks[pc] = this.compile(pc, peek));
	}

	private compile(entry: number, peek: (addr: number) => number): Built {
		const guards: string[] = [];
		const parts: string[] = [];
		const ops: BlockOp65[] = [];
		let at = entry & 0xffff;
		const bus = this.cpu.bus;
		const [outFrom, outTo] = bus.unpromised ?? [0xc000, 0xd000];
		const counted = (a: number): boolean => bus.compiled !== undefined && (a < outFrom || a >= outTo);
		const promised = counted(at);
		const table = this.cpu.flavor === "wdc65c02" ? OPS65C02 : OPS65;
		for (let i = 0; i < MAX_INSNS; i++) {
			if (counted(at) !== promised) break;
			const opcode = peek(at) ?? 0;
			const tmpl = TEMPLATES[opcode];
			if (!tmpl && !promised && i > 0) break;
			const info = table[opcode]!;
			const stop = tmpl ? tmpl.stop && (!promised || !STORES.has(opcode)) : !promised || info.undocumented || LEAVES.has(info.mnemonic.slice(0, 3));
			const moved = promised && !stop && !QUIET.has(info.mode) ? "if(m.bus.epoch!==seen)return n;" : "";
			guards.push(`m.bus.peek(${at})!==${opcode}`);
			parts.push(`{${pollAt(at)}${tmpl ? tmpl.body : `${nextInto("op")}perform(m,op);`}n++;${moved}}`);
			ops.push({ at, op: opcode, inlined: tmpl !== undefined });
			at = (at + info.bytes) & 0xffff;
			if (stop) break;
		}
		if (promised) for (const o of ops) bus.compiled![o.at] = 1;
		const same = `if(${guards.join("||")})return -1;`;
		const check = promised ? `if(m.bus.epoch!==seen){${same}seen=m.bus.epoch;}` : same;
		const hex = entry.toString(16).padStart(4, "0");
		const source = `"use strict";let seen=${bus.epoch ?? 0};return function(m,perform,interrupt,until){let n=0;${check}const entry=m.pc;for(let spins=0;spins<${STAY};spins++){\n${parts.join("\n")}\nif(m.pc!==entry||m.cycles>=until)return n;}\nreturn n;\n};\n//# sourceURL=korz65/blk-${hex}.js`;
		const fn = (new Function(source) as () => Gen)();
		const bank = bus.bankAt ? bus.bankAt(entry) : 0;
		const info: Block65 = { entry, size: parts.length, source, ops, runs: 0, retired: 0, builtAt: this.cpu.cycles };
		this.built += 1;
		return { fn, info, bank };
	}
}
