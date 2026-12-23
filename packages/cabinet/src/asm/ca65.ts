import { parse } from "yaml";
import { OPS65, OPS65C02, type Mode65, type Op65 } from "../m6502/disasm65.js";
import type { AsmLine, AsmResult, AsmTape, Machine } from "./core.js";

/**
 * A 6502 assembler for the syntax of cc65's `ca65` (https://cc65.github.io/doc/ca65.html), the part
 * of it one source with fixed addresses needs: scopes and procs, `@cheap` and `:` labels, macros,
 * `.repeat`, `.if`, segments with their own addresses, and data. What it leaves out is `ld65`'s
 * work: `.import`, `.export` and object files.
 *
 * Two passes. As in ca65, an operand whose symbols aren't defined yet is 16 bits, so a zero page
 * symbol goes before its use; `z:` and `a:` decide it by hand.
 *
 * Ours, in comments, so that ca65 still takes the file:
 *
 *     ;; Move a page of memory.          a doc comment, for the next label, .proc or .macro
 *     ;; ---                             YAML from here on
 *     ;; takes: { a: source page, y: 0 }
 *     ;; spoils: [a, y]
 *     .proc move
 *
 * The result has every line's bytes, the macro calls each came through, the doc comments, and a
 * list of the places that hold an address (`refs`).
 */

export const M65: Machine = { name: "6502", wordBits: 8, addrBits: 16, radix: 16 };

export type Doc65 = { name: string; kind: "label" | "proc" | "macro" | "constant"; addr: number | null; end: number | null; text: string; meta: Record<string, unknown> | null; tape: string; line: number };
/** A place in the output that holds a symbol's address: all of it, or its low or high byte. */
export type Ref65 = { addr: number; part: "word" | "lo" | "hi" | "rel" | "zp"; symbol: string };
export type Asm65Result = AsmResult & { docs: Doc65[]; refs: Ref65[]; labels: Map<number, string>; segments: Map<string, { start: number; end: number }> };
export type Asm65Opts = {
	cpu?: "6502" | "6502X" | "65C02";
	/** Where each segment starts. One not named here needs an `.org`. */
	segments?: Record<string, number>;
	defines?: Record<string, number>;
	/** Read an `.include` or `.incbin`. */
	read?: (name: string) => string | Uint8Array;
};

type Tok = { t: "id" | "num" | "str" | "dir" | "cheap" | "op"; s: string; n: number; sp: boolean };
type Src = { toks: Tok[]; tape: string; line: number; raw: string; doc: string | null; via: { macro: string; tape: string; line: number }[] };
type Value = { v: number; known: boolean; syms: string[]; part: "" | "lo" | "hi" };
type Sym = { v: number; label: boolean; pass: number };
type Macro = { name: string; params: string[]; body: Src[]; locals: Set<string> };

const TOKEN = /\s+|;.*|"[^"]*"|'.'|\$[0-9a-fA-F]+|%[01]+|[0-9]+|\.[A-Za-z_][\w]*|@[A-Za-z_]\w*|[A-Za-z_][\w]*|::|:=|<<|>>|<>|<=|>=|&&|\|\||:[+-]+|./gy;

function lex(raw: string): { toks: Tok[]; doc: string | null } {
	const toks: Tok[] = [];
	let doc: string | null = null;
	let sp = false;
	TOKEN.lastIndex = 0;
	for (let m = TOKEN.exec(raw); m && m[0]; m = TOKEN.exec(raw)) {
		const s = m[0];
		const c = s[0]!;
		if (/\s/.test(c)) {
			sp = true;
			continue;
		}
		if (c === ";") {
			if (s.startsWith(";;") && !toks.length) doc = s.slice(2).replace(/^ /, "");
			break;
		}
		let t: Tok["t"] = "op";
		let n = 0;
		let text = s;
		if (c === '"' && s.length > 1) (t = "str"), (text = s.slice(1, -1));
		else if (c === "'" && s.length === 3) (t = "num"), (n = s.charCodeAt(1));
		else if (c === "$" && s.length > 1) (t = "num"), (n = parseInt(s.slice(1), 16));
		else if (c === "%" && s.length > 1) (t = "num"), (n = parseInt(s.slice(1), 2));
		else if (/[0-9]/.test(c)) (t = "num"), (n = parseInt(s, 10));
		else if (c === "." && s.length > 1) (t = "dir"), (text = s.toLowerCase());
		else if (c === "@" && s.length > 1) t = "cheap";
		else if (/[A-Za-z_]/.test(c)) t = "id";
		toks.push({ t, s: text, n, sp });
		sp = false;
	}
	return { toks, doc };
}

class Stop extends Error {}

/** Mnemonic to mode to opcode. A mode with several opcodes gets the documented one. */
function table(ops: readonly Op65[], undocumented: boolean): Map<string, Map<Mode65, number>> {
	const out = new Map<string, Map<Mode65, number>>();
	for (const pass of undocumented ? [false, true] : [false])
		ops.forEach((o, code) => {
			if ((o.undocumented || (o.mnemonic === "NOP" && code !== 0xea)) !== pass) return;
			const modes = out.get(o.mnemonic) ?? new Map<Mode65, number>();
			if (!modes.has(o.mode)) modes.set(o.mode, code);
			out.set(o.mnemonic, modes);
		});
	return out;
}
const TABLES = { "6502": table(OPS65, false), "6502X": table(OPS65, true), "65C02": table(OPS65C02, false) };
/** The opcode the assembler gives this instruction, for the disassembler to know what comes back the same. */
export const opcodeOf = (cpu: keyof typeof TABLES, mnemonic: string, mode: Mode65): number | undefined => TABLES[cpu].get(mnemonic)?.get(mode);

const BINARY: Record<string, [prec: number, f: (a: number, b: number) => number]> = {
	"*": [5, (a, b) => a * b], "/": [5, (a, b) => Math.trunc(a / b)], ".mod": [5, (a, b) => a % b], "&": [5, (a, b) => a & b], ".bitand": [5, (a, b) => a & b],
	"^": [5, (a, b) => a ^ b], ".bitxor": [5, (a, b) => a ^ b], "<<": [5, (a, b) => a << b], ".shl": [5, (a, b) => a << b], ">>": [5, (a, b) => a >> b], ".shr": [5, (a, b) => a >> b],
	"+": [4, (a, b) => a + b], "-": [4, (a, b) => a - b], "|": [4, (a, b) => a | b], ".bitor": [4, (a, b) => a | b],
	"=": [3, (a, b) => +(a === b)], "<>": [3, (a, b) => +(a !== b)], "<": [3, (a, b) => +(a < b)], ">": [3, (a, b) => +(a > b)], "<=": [3, (a, b) => +(a <= b)], ">=": [3, (a, b) => +(a >= b)],
	"&&": [2, (a, b) => +(!!a && !!b)], ".and": [2, (a, b) => +(!!a && !!b)], ".xor": [2, (a, b) => +(!!a !== !!b)], "||": [1, (a, b) => +(!!a || !!b)], ".or": [1, (a, b) => +(!!a || !!b)],
};

class Assembler {
	private readonly syms = new Map<string, Sym>();
	private readonly macros = new Map<string, Macro>();
	private pass = 1;
	private scope: string[] = [];
	private procs: (Doc65 | null)[] = [];
	private cheap = "";
	private anon = 0;
	private anons: number[] = [];
	private anonymous = 0;
	private expansions = 0;
	private segment = "CODE";
	private pcs = new Map<string, number>();
	private bounds = new Map<string, { start: number; end: number }>();
	private at: Src = { toks: [], tape: "", line: 0, raw: "", doc: null, via: [] };
	private bytes: number[] = [];
	private lineAt = 0;
	private doc: string[] = [];
	private words: Array<[number, number]> = [];
	private listing: AsmLine[] = [];
	private errors: string[] = [];
	private docs: Doc65[] = [];
	private refs: Ref65[] = [];
	private cpu: keyof typeof TABLES;

	constructor(private readonly tapes: readonly AsmTape[], private readonly opts: Asm65Opts) {
		this.cpu = opts.cpu ?? "6502";
	}

	run(): Asm65Result {
		for (this.pass = 1; this.pass <= 2; this.pass++) {
			this.scope = [];
			this.procs = [];
			this.cheap = "";
			this.anon = this.anonymous = this.expansions = 0;
			this.segment = "CODE";
			this.cpu = this.opts.cpu ?? "6502";
			this.pcs = new Map(Object.entries(this.opts.segments ?? {}));
			this.bounds = new Map();
			this.macros.clear();
			this.doc = [];
			for (const [k, v] of Object.entries(this.opts.defines ?? {})) this.syms.set(k, { v, label: false, pass: this.pass });
			for (const t of this.tapes) this.block(this.split(t.name, t.text));
			if (this.scope.length) this.fail(`.scope or .proc ${this.scope.join("::")} is not closed`);
			if (this.errors.length) break;
		}
		const symbols = new Map([...this.syms].map(([k, s]) => [k, s.v]));
		const labels = new Map<number, string>();
		for (const [k, s] of this.syms) if (s.label && !k.includes("@") && !labels.has(s.v)) labels.set(s.v, k);
		return { machine: M65, words: this.words, symbols, literals: [], variables: [], listing: this.listing, errors: this.errors, start: this.words[0]?.[0] ?? null, docs: this.docs, refs: this.refs, labels, segments: this.bounds };
	}

	private split(tape: string, text: string): Src[] {
		return text.split(/\r?\n/).map((raw, i) => ({ ...lex(raw), tape, line: i + 1, raw, via: [] }));
	}

	private fail(message: string): void {
		const { tape, line, via } = this.at;
		this.errors.push(`${tape}:${line}: ${message}${via.map((v) => `\n  in ${v.macro}, called at ${v.tape}:${v.line}`).join("")}`);
	}

	private get pc(): number {
		const pc = this.pcs.get(this.segment);
		if (pc === undefined) throw new Error(`segment ${this.segment} has no address: give it one, or an .org`);
		return pc;
	}

	/** Lines, with the blocks that `.macro`, `.repeat` and `.if` take whole. True when `.exitmacro` stopped it. */
	private block(lines: Src[]): void {
		for (let i = 0; i < lines.length; i++) {
			const l = (this.at = lines[i]!);
			if (l.doc !== null) this.doc.push(l.doc);
			else if (!l.toks.length && l.raw.trim() === "") this.doc = [];
			const d = l.toks[0]?.t === "dir" ? l.toks[0].s : "";
			try {
				if (d === ".macro" || d === ".mac") i = this.define(lines, i);
				else if (d === ".repeat") {
					const [end] = this.find(lines, i, [".repeat"], [".endrepeat", ".endrep"], []);
					const comma = this.commas(l.toks.slice(1));
					const n = this.constant(comma[0]!);
					const name = comma[1]?.[0]?.s;
					for (let k = 0; k < n; k++) this.block(lines.slice(i + 1, end).map((b) => (name ? { ...b, toks: b.toks.map((t) => (t.t === "id" && t.s === name ? { ...t, t: "num", s: String(k), n: k } : t)) } : b)));
					i = end!;
				} else if (d.startsWith(".if")) i = this.conditional(lines, i);
				else this.statement(l);
			} catch (e) {
				if (e instanceof Stop) throw e;
				this.at = l;
				this.fail(e instanceof Error ? e.message : String(e));
				if (this.errors.length > 40) return;
			}
		}
	}

	/** The line that closes the block at `i`, after any `also` at its own level. */
	private find(lines: Src[], i: number, opens: string[], closes: string[], also: string[]): number[] {
		const marks: number[] = [];
		for (let j = i + 1, depth = 0; j < lines.length; j++) {
			const s = lines[j]!.toks[0]?.t === "dir" ? lines[j]!.toks[0]!.s : "";
			if (opens.some((o) => (o === ".if" ? s.startsWith(".if") : s === o))) depth += 1;
			else if (closes.includes(s)) {
				if (!depth) return [...marks, j];
				depth -= 1;
			} else if (!depth && also.includes(s)) marks.push(j);
		}
		throw new Error(`${lines[i]!.toks[0]!.s} has no ${closes[0]}`);
	}

	private conditional(lines: Src[], i: number): number {
		const marks = this.find(lines, i, [".if"], [".endif"], [".else", ".elseif"]);
		let from = i;
		for (const to of marks) {
			const [head, ...rest] = lines[from]!.toks;
			this.at = lines[from]!;
			if (head!.s === ".else" || this.test(head!.s.replace(".else", "."), rest)) {
				this.block(lines.slice(from + 1, to));
				break;
			}
			from = to;
		}
		return marks.at(-1)!;
	}

	private test(kind: string, toks: Tok[]): boolean {
		if (kind === ".ifblank") return !toks.length;
		if (kind === ".ifnblank") return toks.length > 0;
		if (kind === ".ifdef" || kind === ".ifndef") return this.defined(toks) === (kind === ".ifdef");
		if (kind === ".ifp02" || kind === ".ifpc02") return (this.cpu === "65C02") === (kind === ".ifpc02");
		if (kind === ".if") return this.constant(toks) !== 0;
		throw new Error(`${kind} is not one of ours`);
	}

	private defined(toks: Tok[]): boolean {
		const name = toks.map((t) => t.s).join("");
		return this.macros.has(name) || this.lookup(name)?.pass === this.pass;
	}

	private define(lines: Src[], i: number): number {
		const [end] = this.find(lines, i, [".macro", ".mac"], [".endmacro", ".endmac"], []);
		const [, name, ...rest] = lines[i]!.toks;
		if (name?.t !== "id") throw new Error(".macro needs a name");
		const params = rest.filter((t) => t.t === "id").map((t) => t.s);
		const body: Src[] = [];
		const locals = new Set<string>();
		for (const b of lines.slice(i + 1, end)) {
			if (b.toks[0]?.s === ".local") for (const t of b.toks.slice(1)) if (t.t === "id") locals.add(t.s);
			if (b.toks[0]?.s !== ".local") body.push(b);
		}
		this.macros.set(name.s, { name: name.s, params, body, locals });
		this.document(name.s, "macro", null);
		return end!;
	}

	private expand(m: Macro, args: Tok[][]): void {
		if (args.length > m.params.length) throw new Error(`${m.name} takes ${m.params.length} arguments, not ${args.length}`);
		const caller = this.at;
		if (caller.via.length > 200) throw new Error(`${m.name} calls itself without end`);
		const n = ++this.expansions;
		const via = [...caller.via, { macro: m.name, tape: caller.tape, line: caller.line }];
		const swap = (toks: Tok[]): Tok[] =>
			toks.flatMap((t): Tok[] => {
				if (t.t === "dir" && t.s === ".paramcount") return [{ ...t, t: "num", n: args.length }];
				if (t.t !== "id") return [t];
				const p = m.params.indexOf(t.s);
				if (p >= 0) return (args[p] ?? []).map((a, k) => (k ? a : { ...a, sp: t.sp }));
				return [m.locals.has(t.s) ? { ...t, s: `${t.s}__${n}` } : t];
			});
		const cheap = this.cheap;
		try {
			this.block(m.body.map((b) => ({ ...b, toks: swap(b.toks), via })));
		} catch (e) {
			if (!(e instanceof Stop)) throw e;
		}
		this.cheap = cheap;
		this.at = caller;
	}

	/** Split at the commas outside parentheses and braces. Braces hold one argument together and go. */
	private commas(toks: Tok[]): Tok[][] {
		if (!toks.length) return [];
		const out: Tok[][] = [[]];
		let depth = 0;
		for (const t of toks) {
			if (t.t === "op" && t.s === "," && !depth) {
				out.push([]);
				continue;
			}
			if (t.t === "op" && "({".includes(t.s)) depth += 1;
			if (t.t === "op" && ")}".includes(t.s)) depth -= 1;
			if (t.t === "op" && "{}".includes(t.s)) continue;
			out.at(-1)!.push(t);
		}
		return out;
	}

	/** `.concat`, `.ident`, `.string` and `.strlen`, worked out before a line is read. */
	private functions(toks: Tok[]): Tok[] {
		const at = toks.reduce((last, t, i) => (t.t === "dir" && [".concat", ".ident", ".string", ".strlen"].includes(t.s) ? i : last), -1);
		if (at < 0) return toks;
		let end = at + 1;
		for (let depth = 0; end < toks.length; end++) {
			if (toks[end]!.s === "(" && toks[end]!.t === "op") depth += 1;
			if (toks[end]!.s === ")" && toks[end]!.t === "op" && !--depth) break;
		}
		const args = this.commas(toks.slice(at + 2, end)).map((a) => a.map((t) => (t.t === "num" && !t.s ? String(t.n) : t.s)).join(""));
		const s = args.join("");
		const f = toks[at]!.s;
		const t: Tok = f === ".strlen" ? { t: "num", s: "", n: s.length, sp: true } : { t: f === ".ident" ? "id" : "str", s, n: 0, sp: true };
		return this.functions([...toks.slice(0, at), t, ...toks.slice(end + 1)]);
	}

	private statement(l: Src): void {
		let toks = this.functions(l.toks);
		this.bytes = [];
		this.lineAt = this.pcs.get(this.segment) ?? 0;
		const [a, b] = toks;
		const assigns = b?.t === "op" && (b.s === "=" || b.s === ":=");
		if (a && (a.t === "id" || a.t === "cheap") && assigns) {
			const v = this.expr(toks.slice(2));
			this.setSym(a, v.v, b.s === ":=" || v.syms.some((s) => this.lookup(s)?.label));
			if (this.doc.length && a.t === "id") this.document(a.s, "constant", v.v);
			toks = [];
		} else if (a && (a.t === "id" || a.t === "cheap") && b?.t === "op" && b.s === ":" ) {
			this.setSym(a, this.pc, true);
			if (a.t === "id") this.document(a.s, "label", this.pc);
			toks = toks.slice(2);
		} else if (a?.t === "op" && a.s === ":") {
			this.anons[this.anon++] = this.pc;
			toks = toks.slice(1);
		}
		const [head, ...rest] = toks;
		const macro = head?.t === "id" ? this.macros.get(head.s) : undefined;
		if (macro) {
			this.list(l);
			this.expand(macro, this.commas(rest));
			return;
		}
		if (head?.t === "dir") this.directive(head.s, rest);
		else if (head?.t === "id") this.instruction(head.s.toUpperCase(), rest);
		else if (head) throw new Error(`can't read ${head.s}`);
		this.list(l);
	}

	private list(l: Src): void {
		if (this.pass === 1) return;
		const { bytes, lineAt } = this;
		bytes.forEach((v, i) => this.words.push([(lineAt + i) & 0xffff, v]));
		if (l.via.length && !bytes.length) return;
		this.listing.push({ tape: l.tape, line: l.line, addr: bytes.length ? lineAt : null, word: bytes[0] ?? null, words: [...bytes], source: l.raw, ...(l.via.length && { via: l.via }) });
	}

	private emit(...bytes: number[]): void {
		const pc = this.pc;
		for (const b of bytes) this.bytes.push(b & 0xff);
		this.pcs.set(this.segment, pc + bytes.length);
		const s = this.bounds.get(this.segment);
		if (!s) this.bounds.set(this.segment, { start: pc, end: pc + bytes.length });
		else (s.start = Math.min(s.start, pc)), (s.end = Math.max(s.end, pc + bytes.length));
	}

	private document(name: string, kind: Doc65["kind"], addr: number | null): Doc65 | null {
		const lines = this.doc;
		this.doc = [];
		if (this.pass === 1 || (!lines.length && kind !== "proc")) return null;
		const cut = lines.indexOf("---");
		const text = (cut < 0 ? lines : lines.slice(0, cut)).join("\n").trim();
		const meta = cut < 0 ? null : (parse(lines.slice(cut + 1).join("\n")) as Record<string, unknown>);
		const doc: Doc65 = { name: [...this.scope, name].join("::"), kind, addr, end: null, text, meta, tape: this.at.tape, line: this.at.line };
		if (lines.length) this.docs.push(doc);
		return doc;
	}

	private name(t: Tok): string {
		return t.t === "cheap" ? `${this.scope.join("::")}/${this.cheap}${t.s}` : [...this.scope, t.s].join("::");
	}

	private setSym(t: Tok, v: number, label: boolean): void {
		const name = this.name(t);
		const old = this.syms.get(name);
		if (old && old.pass === this.pass) throw new Error(`${t.s} is already defined`);
		if (old && label && this.pass === 2 && old.v !== v) throw new Error(`${t.s} moved from $${old.v.toString(16)} to $${v.toString(16)} between passes`);
		this.syms.set(name, { v, label, pass: this.pass });
		if (t.t === "id" && label) this.cheap = t.s;
	}

	private lookup(name: string): (Sym & { name: string }) | undefined {
		if (name.startsWith("::")) name = name.slice(2);
		else if (name.startsWith("@")) {
			const full = `${this.scope.join("::")}/${this.cheap}${name}`;
			const s = this.syms.get(full);
			return s && { ...s, name: full };
		} else
			for (let n = this.scope.length; n > 0; n--) {
				const full = [...this.scope.slice(0, n), name].join("::");
				const s = this.syms.get(full);
				if (s) return { ...s, name: full };
			}
		const s = this.syms.get(name);
		return s && { ...s, name };
	}

	private constant(toks: Tok[]): number {
		const v = this.expr(toks);
		if (!v.known) throw new Error("this has to be known already");
		return v.v;
	}

	private expr(toks: Tok[]): Value {
		let i = 0;
		const peek = (): Tok | undefined => toks[i];
		const is = (s: string): boolean => toks[i]?.t === "op" && toks[i]!.s === s;
		const num = (v: number): Value => ({ v, known: true, syms: [], part: "" });
		const un = (a: Value, f: (n: number) => number, part: Value["part"] = ""): Value => ({ ...a, v: f(a.v), part });
		const primary = (): Value => {
			const t = peek();
			if (!t) throw new Error("something is missing from this expression");
			i += 1;
			if (t.t === "num") return num(t.n);
			if (t.t === "str" && t.s.length === 1) return num(t.s.charCodeAt(0));
			if (t.t === "dir") {
				if (t.s === ".not") return un(binary(3), (n) => +!n);
				if (t.s === ".bitnot") return un(primary(), (n) => ~n);
				const f = [".lobyte", ".hibyte", ".loword", ".defined", ".def", ".blank"].includes(t.s) && is("(");
				if (!f) throw new Error(`${t.s} is not a value`);
				let end = ++i;
				for (let depth = 1; depth && end < toks.length; end++) depth += toks[end]!.t !== "op" ? 0 : toks[end]!.s === "(" ? 1 : toks[end]!.s === ")" ? -1 : 0;
				const inside = toks.slice(i, end - 1);
				i = end;
				if (t.s === ".blank") return num(+!inside.length);
				if (t.s.startsWith(".def")) return num(+this.defined(inside));
				if (t.s === ".loword") return un(this.expr(inside), (n) => n & 0xffff);
				return t.s === ".lobyte" ? un(this.expr(inside), (n) => n & 0xff, "lo") : un(this.expr(inside), (n) => (n >> 8) & 0xff, "hi");
			}
			if (t.t === "op") {
				if (t.s === "(") {
					const v = binary(1);
					if (!is(")")) throw new Error("a ) is missing");
					i += 1;
					return v;
				}
				if (t.s === "*") return { v: this.pc, known: true, syms: [], part: "" };
				if (t.s === "-") return un(primary(), (n) => -n);
				if (t.s === "+") return primary();
				if (t.s === "~") return un(primary(), (n) => ~n);
				if (t.s === "!") return un(binary(3), (n) => +!n);
				if (t.s === "<") return un(primary(), (n) => n & 0xff, "lo");
				if (t.s === ">") return un(primary(), (n) => (n >> 8) & 0xff, "hi");
				if (t.s === "^") return un(primary(), (n) => (n >> 16) & 0xff);
				if (/^:[+-]+$/.test(t.s)) {
					const k = t.s[1] === "+" ? this.anon + t.s.length - 2 : this.anon - (t.s.length - 1);
					const v = this.anons[k];
					if (v === undefined && this.pass === 2) throw new Error(`no unnamed label at ${t.s}`);
					return { v: v ?? 0, known: t.s[1] === "-", syms: [], part: "" };
				}
			}
			if (t.t === "id" || t.t === "cheap" || (t.t === "op" && t.s === "::")) {
				let name = t.s;
				if (name === "::") name += toks[i++]?.s ?? "";
				while (is("::")) name += `::${toks[++i]?.s ?? ""}`, (i += 1);
				const s = this.lookup(name);
				if (!s && this.pass === 2) throw new Error(`${name} is not defined`);
				return { v: s?.v ?? 0, known: s?.pass === this.pass, syms: s?.label ? [s.name] : [], part: "" };
			}
			throw new Error(`${t.s} is not a value`);
		};
		const binary = (least: number): Value => {
			let a = primary();
			for (;;) {
				const t = peek();
				const o = t && (t.t === "op" || t.t === "dir") ? BINARY[t.s] : undefined;
				if (!o || o[0] < least) return a;
				i += 1;
				const b = binary(o[0] + 1);
				a = { v: o[1](a.v, b.v), known: a.known && b.known, syms: t!.s === "+" ? [...a.syms, ...b.syms] : t!.s === "-" && !b.syms.length ? a.syms : [], part: "" };
			}
		};
		const v = binary(1);
		if (i < toks.length) throw new Error(`${toks[i]!.s} is left over`);
		return v;
	}

	private ref(v: Value, part: Ref65["part"], offset = 0): void {
		if (this.pass === 2 && v.syms.length === 1) this.refs.push({ addr: this.lineAt + this.bytes.length + offset, part, symbol: v.syms[0]! });
	}

	private byte(v: Value): number {
		if (this.pass === 2 && (v.v < 0 || v.v > 255)) throw new Error(`${v.v} doesn't fit in a byte: use .lobyte()`);
		return v.v & 0xff;
	}

	private word(v: Value): [number, number] {
		if (this.pass === 2 && (v.v < 0 || v.v > 0xffff)) throw new Error(`${v.v} doesn't fit in 16 bits: use .loword()`);
		return [v.v & 0xff, (v.v >> 8) & 0xff];
	}

	private instruction(mnemonic: string, toks: Tok[]): void {
		const modes = TABLES[this.cpu].get(mnemonic);
		if (!modes) throw new Error(`${mnemonic} is not an instruction or a macro`);
		const put = (mode: Mode65, ...rest: number[]): void => {
			const code = modes.get(mode);
			if (code === undefined) throw new Error(`${mnemonic} has no such addressing mode`);
			this.emit(code, ...rest);
		};
		if (!toks.length) return put(modes.has("imp") ? "imp" : "acc");
		if (toks.length === 1 && toks[0]!.t === "id" && toks[0]!.s.toUpperCase() === "A" && modes.has("acc")) return put("acc");
		if (toks[0]!.t === "op" && toks[0]!.s === "#") {
			const v = this.expr(toks.slice(1));
			if (v.part) this.ref(v, v.part, 1);
			return put("imm", this.byte(v));
		}
		const reg = (t: Tok[] | undefined): string => (t?.length === 1 && t[0]!.t === "id" ? t[0]!.s.toUpperCase() : "");
		let parts = this.commas(toks);
		if (modes.has("zpr")) {
			const [z, to] = parts.map((p) => this.expr(p));
			if (!to) throw new Error(`${mnemonic} takes an address and a branch`);
			return put("zpr", this.byte(z!), this.branch(to, 3));
		}
		if (modes.has("rel")) {
			const to = this.expr(toks);
			this.ref(to, "rel", 1);
			return put("rel", this.branch(to, 2));
		}
		let force = 0;
		const [f, colon] = parts[0]!;
		if (f?.t === "id" && /^[az]$/i.test(f.s) && colon?.t === "op" && colon.s === ":") {
			force = f.s.toLowerCase() === "a" ? 2 : 1;
			parts = [parts[0]!.slice(2), ...parts.slice(1)];
		}
		const wrapped = parts[0]![0]?.t === "op" && parts[0]![0]!.s === "(";
		if (wrapped && !this.closes(parts[0]!)) throw new Error("a ( at the start means indirect: put something before it, like 0+(");
		let zp: Mode65 | "" = "";
		let abs: Mode65 | "" = "";
		let at = parts[0]!;
		if (wrapped) {
			const inside = this.commas(at.slice(1, -1));
			at = inside[0]!;
			if (reg(inside[1]) === "X") (zp = "izx"), (abs = "iax");
			else if (reg(parts[1]) === "Y") zp = "izy";
			else (zp = "izp"), (abs = "ind");
		} else {
			const r = reg(parts[1]);
			[zp, abs] = r === "X" ? ["zpx", "abx"] : r === "Y" ? ["zpy", "aby"] : ["zp", "abs"];
			if (parts.length > 1 && !r) throw new Error(`${mnemonic} can't be indexed by that`);
		}
		const v = this.expr(at);
		const small = zp && modes.has(zp) && (force === 1 || !abs || !modes.has(abs) || (!force && v.known && v.v >= 0 && v.v < 256 && !v.part));
		if (small) {
			this.ref(v, v.part || "zp", 1);
			return put(zp as Mode65, this.byte(v));
		}
		if (!abs) throw new Error(`${mnemonic} has no such addressing mode`);
		this.ref(v, v.part || "word", 1);
		put(abs, ...this.word(v));
	}

	/** Whether the first parenthesis closes at the end, so that it means indirect and not grouping. */
	private closes(toks: Tok[]): boolean {
		for (let i = 0, depth = 0; i < toks.length; i++) {
			if (toks[i]!.t !== "op") continue;
			if (toks[i]!.s === "(") depth += 1;
			if (toks[i]!.s === ")" && !--depth) return i === toks.length - 1;
		}
		return false;
	}

	private branch(to: Value, length: number): number {
		const d = to.v - (this.pc + length);
		if (this.pass === 2 && (d < -128 || d > 127)) throw new Error(`the branch is ${d} bytes, too far`);
		return d & 0xff;
	}

	private directive(d: string, toks: Tok[]): void {
		const args = (): Tok[][] => this.commas(toks);
		switch (d) {
			case ".byte": case ".byt": case ".asciiz":
				for (const a of args()) {
					if (a.length === 1 && a[0]!.t === "str") this.emit(...[...a[0]!.s].map((c) => c.charCodeAt(0)));
					else {
						const v = this.expr(a);
						if (v.part) this.ref(v, v.part);
						this.emit(this.byte(v));
					}
				}
				if (d === ".asciiz") this.emit(0);
				return;
			case ".word": case ".addr": case ".dbyt":
				for (const a of args()) {
					const v = this.expr(a);
					if (d !== ".dbyt") this.ref(v, "word");
					const w = this.word(v);
					this.emit(...(d === ".dbyt" ? w.reverse() : w));
				}
				return;
			case ".res": {
				const [n, fill] = args().map((a) => this.constant(a));
				if (!(n! >= 0)) throw new Error(`.res of ${n}`);
				return this.emit(...new Array<number>(n!).fill(fill ?? 0));
			}
			case ".align": {
				const [n, fill] = args().map((a) => this.constant(a));
				return this.emit(...new Array<number>((n! - (this.pc % n!)) % n!).fill(fill ?? 0));
			}
			case ".org":
				this.pcs.set(this.segment, this.constant(toks));
				this.lineAt = this.pc;
				return;
			case ".segment": case ".code": case ".data": case ".bss": case ".rodata": case ".zeropage":
				this.segment = d === ".segment" ? toks[0]!.s : d.slice(1).toUpperCase();
				return;
			case ".proc": case ".scope": {
				const name = toks[0]?.s ?? `_anonymous_${this.anonymous++}`;
				if (d === ".proc") {
					this.setSym({ t: "id", s: name, n: 0, sp: false }, this.pc, true);
					this.procs.push(this.document(name, "proc", this.pc));
				} else this.procs.push(null);
				this.scope.push(name);
				return;
			}
			case ".endproc": case ".endscope": {
				if (!this.scope.length) throw new Error(`${d} closes nothing`);
				this.scope.pop();
				const doc = this.procs.pop();
				if (doc) doc.end = this.pc;
				return;
			}
			case ".include":
				if (!this.opts.read) throw new Error("nothing here can read an include");
				return this.block(this.split(toks[0]!.s, String(this.opts.read(toks[0]!.s))));
			case ".incbin": {
				if (!this.opts.read) throw new Error("nothing here can read a file");
				const [name, from, size] = args();
				const all = this.opts.read(name![0]!.s) as Uint8Array;
				const start = from ? this.constant(from) : 0;
				return this.emit(...all.subarray(start, size ? start + this.constant(size) : undefined));
			}
			case ".assert": {
				const [test, , message] = args();
				if (this.pass === 2 && !this.expr(test!).v) throw new Error(`not so: ${message?.[0]?.s ?? test!.map((t) => t.s).join(" ")}`);
				return;
			}
			case ".error":
				throw new Error(toks[0]?.s ?? ".error");
			case ".exitmacro": case ".exitmac":
				throw new Stop();
			case ".setcpu": {
				const cpu = toks[0]?.s.toUpperCase().replace(/^(65SC02|W65C02)$/, "65C02") as keyof typeof TABLES;
				if (!TABLES[cpu]) throw new Error(`no ${toks[0]?.s} here`);
				this.cpu = cpu;
				return;
			}
			case ".p02": this.cpu = "6502"; return;
			case ".pc02": this.cpu = "65C02"; return;
			case ".feature": case ".debuginfo": case ".listbytes": case ".macpack": return;
			default:
				throw new Error(`${d} is not one of ours`);
		}
	}
}

/** Assemble sources in order, as if they were one file. */
export function assemble65(tapes: readonly AsmTape[] | string, opts: Asm65Opts = {}): Asm65Result {
	return new Assembler(typeof tapes === "string" ? [{ name: "source.s", text: tapes }] : tapes, opts).run();
}

/** The bytes from the lowest address to the highest, with `fill` in the gaps. */
export function image65(r: AsmResult, fill = 0): { org: number; bytes: Uint8Array } {
	let lo = Infinity;
	let hi = -1;
	for (const [a] of r.words) (lo = Math.min(lo, a)), (hi = Math.max(hi, a));
	if (hi < 0) return { org: 0, bytes: new Uint8Array(0) };
	const bytes = new Uint8Array(hi - lo + 1).fill(fill);
	for (const [a, b] of r.words) bytes[a - lo] = b;
	return { org: lo, bytes };
}
