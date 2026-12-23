/**
 * Don's ProDOS Forth, read out of memory as Forth source: every word, in the order it lies, in a
 * form the metacompiler (meta.ts) builds the same bytes from. Colon definitions come back with
 * their IFs and LOOPs, code words in the Forth's own RPN assembler, and anything else as data.
 *
 * What the language adds to ordinary Forth is listed in FORTH65.md.
 */
import { figWords, type FigWord } from "../asm/fig65.js";
import { recover65, type Data65, type Piece65 } from "../asm/recover65.js";
import { opcodeOf } from "../asm/ca65.js";
import { OPS65, hex2, hex4 } from "../m6502/disasm65.js";
import { search, type Named } from "./search.js";
import { structure, type Step } from "./structure.js";

export type ForthFacts = { entries?: number[]; labels?: Map<number, string>; /** Tables of addresses: where, and how many cells. */ tables?: [number, number][]; comments?: Map<number, string>; /** Immediate operands that are half of an address: where the operand is, and the address. */ halves?: Map<number, { half: "lo" | "hi"; of: number }> };
export type Voc = { name: string; word: FigWord; latest: number };

/** Words a definition can't name plainly, because the metacompiler acts on them. */
export const SPECIAL = new Set(["IF", "ELSE", "THEN", "BEGIN", "UNTIL", "AGAIN", "WHILE", "REPEAT", "DO", "LOOP", "+LOOP", "CASE", "OF", "ENDOF", "ENDCASE", ";", "[;]", ";CODE", '."', '"', 'ABORT"', "[COMPILE]", "[']", "C[", "BRANCH>", "0BRANCH>", "LABEL", "\\", "("]);
export const STRINGS: Record<string, string> = { '(.")': '."', '(")': '"', '(ABORT")': 'ABORT"' };
/** The branch opcode each condition compiles: the one that skips. NOT is the opposite. */
export const CONDITIONS: Record<string, number> = { CS: 0x90, "0=": 0xd0, "0<": 0x10, VS: 0x50 };
export const NULL_NAME = "{null}";

type Item = Step & { word?: FigWord; label?: number; lit?: number; clit?: number; text?: string; raw?: number[]; plain?: boolean };
type Thread = { items: Item[]; end: number; /** Where `(;CODE)`'s machine code or DOES>'s thread starts. */ semi?: number; does?: number; exit: boolean };

export class Forth65 {
	readonly mem = new Int16Array(0x10002).fill(-1);
	readonly words: FigWord[];
	readonly vocs: Voc[] = [];
	readonly byCfa = new Map<number, number>();
	readonly byNfa = new Map<number, number>();
	private readonly threads = new Map<number, Thread>();
	private readonly parents = new Map<number, number>();
	private readonly doDoes: number;
	readonly docol: number;
	readonly end: number;
	readonly labels: Map<number, string>;
	private readonly kind: Uint8Array;
	private readonly zp = new Map<number, string>();
	private readonly tables = new Set<number>();
	/** Places one definition branches to in the middle of another, to share its ending. */
	private readonly jumps = new Set<number>();

	constructor(readonly pieces: readonly Piece65[], readonly facts: ForthFacts = {}) {
		for (const p of pieces) p.bytes.forEach((b, i) => (this.mem[p.addr + i] = b));
		const all = figWords(pieces);
		const nfas = new Map(all.map((w) => [w.nfa, w]));
		const code = (n: string): FigWord => {
			const w = all.find((x) => x.name === n);
			if (!w) throw new Error(`no ${n}: not this Forth`);
			return w;
		};
		this.docol = this.word(code("QUERY").cfa);
		const forth = code("FORTH");
		this.doDoes = this.word(forth.cfa);
		// The words that are really in the dictionary are the ones a vocabulary's chain reaches.
		const live = new Set<FigWord>();
		for (const w of all.filter((x) => this.word(x.cfa) === this.doDoes && this.word(x.cfa + 2) === this.word(forth.cfa + 2))) {
			this.vocs.push({ name: w.name, word: w, latest: this.word(w.cfa + 6) });
			for (let a = this.word(w.cfa + 6); nfas.has(a); a = nfas.get(a)!.link) live.add(nfas.get(a)!);
		}
		// A link through a spoiled header stops the walk: go on from the words before it.
		for (const w of [...live]) if (w.link && !nfas.has(w.link)) for (let a = all.filter((x) => x.nfa < w.link).at(-1)?.nfa ?? 0; nfas.has(a) && !live.has(nfas.get(a)!); a = nfas.get(a)!.link) live.add(nfas.get(a)!);
		this.words = all.filter((w) => live.has(w)).map((w) => ({ ...w }));
		this.words.forEach((w, i) => {
			const p = pieces.find((q) => w.nfa >= q.addr && w.nfa < q.addr + q.bytes.length)!;
			w.end = Math.min(this.words[i + 1]?.nfa ?? 0x10000, p.addr + p.bytes.length);
			this.byCfa.set(w.cfa, i);
			this.byNfa.set(w.nfa, i);
		});
		const last = pieces.at(-1)!;
		this.end = last.addr + last.bytes.length;
		for (const [a, n] of facts.tables ?? []) for (let i = 0; i < n; i++) this.tables.add(a + 2 * i);

		const data: Data65[] = [];
		const entries = [...(facts.entries ?? [])];
		const thread = (cfa: number, end: number, owner?: number): void => {
			const t = this.thread(cfa + 2, end);
			this.threads.set(cfa, t);
			data.push({ addr: cfa, size: t.end - cfa, as: "bytes" });
			if (t.semi !== undefined) entries.push(t.semi);
			if (owner !== undefined) for (const a of [t.semi, t.does]) if (a !== undefined) this.parents.set(a, owner);
		};
		this.words.forEach((w, i) => {
			data.push({ addr: w.nfa, size: w.cfa - w.nfa, as: "bytes" });
			if (this.word(w.cfa) === this.docol) thread(w.cfa, w.end, i);
			else {
				data.push({ addr: w.cfa, size: 2, as: "bytes" });
				if (this.word(w.cfa) === w.cfa + 2) entries.push(w.cfa + 2);
				else if (this.has(this.word(w.cfa))) entries.push(this.word(w.cfa));
			}
		});
		// Definitions with no header of their own, known because a thread calls them.
		for (const t of [...this.threads.values()])
			for (const it of t.items) if (it.label !== undefined && !this.threads.has(it.label) && this.word(it.label) === this.docol) thread(it.label, this.words.find((w) => w.nfa > it.label!)?.nfa ?? this.end);
		for (const [cfa, t] of this.threads) for (const x of t.items) if (x.to !== undefined && (x.to <= cfa || x.to > t.end)) this.jumps.add(x.to);
		const r = recover65(pieces, { entries, data, labels: new Map(facts.labels) });
		this.kind = r.kind;
		this.labels = new Map();
		for (const [a, n] of r.labels) if (this.has(a)) this.labels.set(a, n);
		for (const t of this.threads.values()) for (const it of t.items) if (it.label !== undefined && !this.labels.has(it.label)) this.labels.set(it.label, `noname_${hex4(it.label)}`);
		// The assembler's constants name the kernel's addresses and page zero.
		for (const w of this.vocWords("ASSEMBLER")) {
			if (this.parent(w)?.name !== "CONSTANT") continue;
			const v = this.word(w.cfa + 2);
			if (v > 1 && v < 256 && !(w.name in CONDITIONS) && !this.zp.has(v) && !/^(NOT|>=|INDEX|MODE)$/.test(w.name)) this.zp.set(v, w.name);
			else if (this.labels.has(v)) this.labels.set(v, `=${w.name}`);
		}
	}

	has(a: number): boolean {
		return this.mem[a]! >= 0;
	}
	word(a: number): number {
		return this.has(a) && this.has(a + 1) ? this.mem[a]! | (this.mem[a + 1]! << 8) : -1;
	}
	find(name: string): FigWord | undefined {
		return this.words.filter((w) => w.name === (name === NULL_NAME ? "" : name)).at(-1);
	}
	vocWords(voc: string): FigWord[] {
		const v = this.vocs.find((x) => x.name === voc);
		const out: FigWord[] = [];
		for (let a = v?.latest ?? 0; this.byNfa.has(a); a = this.words[this.byNfa.get(a)!]!.link) out.push(this.words[this.byNfa.get(a)!]!);
		return out.reverse();
	}
	/** The defining word that made this one, when it wasn't `:` or CODE. */
	parent(w: FigWord): FigWord | undefined {
		const c = this.word(w.cfa);
		const i = this.parents.get(c === this.doDoes ? this.word(w.cfa + 2) : c);
		return i === undefined ? undefined : this.words[i];
	}

	private thread(from: number, end: number): Thread {
		const items: Item[] = [];
		const out: Thread = { items, end: from, exit: false };
		let far = 0;
		let at = from;
		let compiling = false;
		const put = (size: number, more: Partial<Item>): void => {
			items.push({ at, next: at + size, ...more });
			at += size;
		};
		while (at + 1 < end) {
			const c = this.word(at);
			const i = this.byCfa.get(c);
			if (i === undefined) {
				const was = items.at(-1);
				if (c < 0x100 || !this.has(c) || was?.word?.name === "EXIT" || !(this.word(c) === c + 2 || this.word(c) === this.docol)) break;
				put(2, { label: c });
				continue;
			}
			const word: FigWord = this.words[i]!;
			const n: string = word.name;
			const plain: boolean = compiling;
			compiling = !plain && n === "COMPILE";
			if (plain) put(2, { word, plain });
			else if (n === "LIT") put(4, { lit: this.word(at + 2) });
			else if (n === "CLIT") put(3, { clit: this.mem[at + 2]! });
			else if (/^(0?BRANCH|\(\+?LOOP\))$/.test(n)) {
				const to = (at + 2 + this.word(at + 2)) & 0xffff;
				far = Math.max(far, to);
				put(4, { word, to, kind: n === "0BRANCH" ? "if" : n === "BRANCH" ? "jump" : "loop" });
			} else if (n === "(DO)") put(2, { word, kind: "do" });
			else if (n in STRINGS) {
				const len = this.mem[at + 2]!;
				const s = [...this.mem.slice(at + 3, at + 3 + len)];
				put(3 + len, s.every((b) => b >= 32 && b < 127 && b !== 34) ? { word, text: String.fromCharCode(...s) } : { word, raw: [len, ...s] });
			} else {
				put(2, { word });
				if (n === "DOES>") out.does = at;
				if (n === "(;CODE)") {
					out.semi = at;
					break;
				}
				if (n === "EXIT" && far < at) break;
			}
		}
		out.end = at;
		out.exit = items.at(-1)?.word?.name === "EXIT";
		return out;
	}

	/** A word's name as the metacompiler finds it from the word at `from`: the last one before it, else the first after. */
	name(i: number, from: number): string {
		const n = this.words[i]!.name;
		const all = this.named();
		const shown = n || NULL_NAME;
		const same = this.same.get(n)!;
		return search(all, n, from, all[from]?.voc ?? "FORTH", same) === i ? shown : `${shown}::${same.indexOf(i) + 1}`;
	}
	private namedWords?: Named[];
	private readonly same = new Map<string, number[]>();
	/** Every word with the vocabulary whose chain it is on. */
	private named(): Named[] {
		if (this.namedWords) return this.namedWords;
		const vocOf = new Map<number, string>();
		for (const v of this.vocs)
			for (let a = v.latest; ; a = this.words[this.byNfa.get(a)!]!.link) {
				if (!this.byNfa.has(a)) {
					// Past a spoiled header, on from the word before it.
					const near = this.words.filter((w) => w.nfa < a).at(-1);
					if (a < 0x100 || !near || this.vocs.some((x) => a > x.word.cfa && a < x.word.cfa + 10)) break;
					a = near.nfa;
				}
				if (vocOf.has(a)) break;
				vocOf.set(a, v.name);
			}
		let voc = "FORTH";
		this.namedWords = this.words.map((w) => ({ name: w.name, voc: (voc = vocOf.get(w.nfa) ?? voc) }));
		this.words.forEach((w, i) => (this.same.get(w.name) ?? this.same.set(w.name, []).get(w.name)!).push(i));
		return this.namedWords;
	}

	/** An address in the image, as a label or a word's body. */
	private place(v: number, from: number): string {
		const body = this.byCfa.get(v - 2);
		return body !== undefined ? `pfa:${this.name(body, from)}` : this.labels.has(v) ? this.own(v) : hex4(v);
	}
	/** A literal: `'` in this Forth gives a word's body, so that's what `[']` is. */
	private literal(v: number, from: number): string {
		const body = this.byCfa.get(v - 2);
		if (body !== undefined) return `['] ${this.name(body, from)}`;
		const field = this.byCfa.get(v);
		return field !== undefined ? `LIT:cfa:${this.name(field, from)}` : this.facts.labels?.has(v) ? `LIT:${this.own(v)}` : hex4(v);
	}

	/** An address as source: a word, a label, or digits. */
	ref(v: number, from: number, all = false): string {
		const i = this.byCfa.get(v);
		if (i !== undefined) return this.name(i, from);
		if (this.labels.has(v)) return this.own(v);
		if (all) {
			if (v === this.end) return "END:";
			if (this.byNfa.has(v)) return `nfa:${this.name(this.byNfa.get(v)!, from)}`;
			for (const x of this.vocs) if (v > x.word.cfa && v < x.word.cfa + 10) return `pfa:${this.name(this.byCfa.get(x.word.cfa)!, from)}+${v - x.word.cfa - 2}`;
		}
		return hex4(v);
	}
	private label(a: number): string {
		const n = this.labels.get(a)!;
		return n.startsWith("=") ? n.slice(1) : `&${n}`;
	}
	/** A label's own name, even where an assembler constant says it too. */
	private own(a: number): string {
		const n = this.labels.get(a)!;
		return `&${n.startsWith("=") ? `L${hex4(a)}` : n}`;
	}
	private marks(a: number, inside = 0): string[] {
		const n = this.labels.get(a);
		if (!n) return [];
		const l = n.startsWith("=") ? `L${hex4(a)}` : n;
		return inside ? [`${hex2(inside)} LABEL+ ${l}`] : [`LABEL ${l}`];
	}

	/** A colon definition's body, from after its code field. */
	private body(cfa: number, from: number): string[] {
		const t = this.threads.get(cfa)!;
		const items = t.exit || t.semi !== undefined ? t.items.slice(0, -1) : t.items;
		const s = structure(t.items);
		const goes = new Set([...this.jumps, ...items.filter((x) => x.to !== undefined && !s.role.has(x.at)).map((x) => x.to!)]);
		const out: string[] = [];
		const local = (a: number): string => `t${hex4(a)}`;
		// OF is OVER = IF DROP, and ENDOF its ELSE; ENDCASE drops the value and lands them all.
		const ofs = new Map<number, number>();
		const closed = new Map<number, number>();
		items.forEach((x, k) => {
			if (s.role.get(x.at) !== "IF" || items[k + 1]?.word?.name !== "DROP" || items[k - 1]?.word?.name !== "=" || items[k - 2]?.word?.name !== "OVER") return;
			const e = items.find((y) => y.next === x.to && s.role.get(y.at) === "ELSE");
			if (e) ofs.set(x.at, e.to!);
		});
		for (const to of new Set(ofs.values())) {
			const n = [...ofs.values()].filter((v) => v === to).length;
			const last = t.items.find((y) => y.next === to);
			if (last?.word?.name === "DROP" && !last.plain && s.thens.get(to) === n) closed.set(last.at, to);
		}
		// The value tested has to be one plain word, or there's nowhere certain to put CASE.
		items.forEach((x, k) => {
			const v = items[k - 3];
			if (ofs.has(x.at) && (!v || s.role.has(v.at) || s.thens.get(items[k - 2]!.at) || s.begins.get(items[k - 2]!.at))) for (const [d, to] of closed) if (to === ofs.get(x.at)) closed.delete(d);
		});
		const isOf = (at: number): boolean => ofs.has(at) && [...closed.values()].includes(ofs.get(at)!);
		const elseOf = new Set(items.filter((x) => isOf(x.at)).map((x) => items.find((y) => y.next === x.to)!.at));
		const hide = new Set<number>();
		items.forEach((x, k) => {
			if (isOf(x.at)) for (const y of [items[k - 2]!, items[k - 1]!, items[k + 1]!]) hide.add(y.at);
		});
		const opened = new Set<number>();
		items.forEach((x, k) => {
			const ends = [...closed.values()].includes(x.at);
			for (let n = ends && !x.plain ? 0 : (s.thens.get(x.at) ?? 0); n > 0; n--) out.push("THEN");
			for (let n = s.begins.get(x.at) ?? 0; n > 0; n--) out.push("BEGIN");
			if (goes.has(x.at)) out.push(`LABEL ${local(x.at)}`);
			const m = items.findIndex((y, j) => j >= k && j < k + 4 && isOf(y.at));
			const of = items[m];
			// CASE compiles nothing: it goes just before the first value tested.
			if (of && !opened.has(ofs.get(of.at)!) && k === m - 3 && !s.role.has(x.at)) {
				opened.add(ofs.get(of.at)!);
				out.push("CASE");
			}
			const role = s.role.get(x.at);
			if (hide.has(x.at)) return;
			if (closed.has(x.at)) out.push("ENDCASE");
			else if (isOf(x.at)) out.push("OF");
			else if (elseOf.has(x.at)) out.push("ENDOF");
			else if (x.lit !== undefined) out.push(this.literal(x.lit, from));
			else if (x.clit !== undefined) out.push(hex2(x.clit));
			else if (role === "LOOP") out.push(x.word!.name === "(+LOOP)" ? "+LOOP" : "LOOP");
			else if (role) out.push(role);
			else if (x.to !== undefined) out.push(`${x.word!.name}> ${local(x.to)}`);
			else if (x.label !== undefined) out.push(this.own(x.label));
			else if (x.text !== undefined) out.push(`${STRINGS[x.word!.name]} ${x.text}"`);
			else {
				const n = this.name(this.byCfa.get(x.word!.cfa)!, from);
				out.push(SPECIAL.has(n) || /^[0-9A-F]{2,4}$/.test(n) ? `[COMPILE] ${n}` : n);
				if (x.raw) out.push(`C[ ${x.raw.map(hex2).join(" ")} ]`);
			}
		});
		const tail = t.exit ? t.items.at(-1)!.at : t.end;
		if (![...closed.values()].includes(tail)) for (let n = s.thens.get(tail) ?? 0; n > 0; n--) out.push("THEN");
		if (goes.has(tail)) out.push(`LABEL ${local(tail)}`);
		out.push(t.semi !== undefined ? ";CODE" : t.exit ? ";" : "[;]");
		return out;
	}

	/** Machine code from `at` to where it stops being code, in the Forth's assembler. Each entry is a line. */
	private code(at: number, stop: number, from: number): { lines: string[][]; end: number } {
		const steps: (Step & { op: (typeof OPS65)[number]; arg: number })[] = [];
		let end = at;
		while (end < stop && this.kind[end] === 1) {
			const op = OPS65[this.mem[end]!]!;
			const lo = this.mem[end + 1]!;
			const arg = op.bytes === 3 ? this.word(end + 1) : op.mode === "rel" ? (end + 2 + ((lo << 24) >> 24)) & 0xffff : lo;
			steps.push({ at: end, next: end + op.bytes, op, arg, ...(op.mode === "rel" ? { kind: "if" as const, to: arg } : op.mnemonic === "JMP" && op.mode === "abs" ? { kind: "jump" as const, to: arg } : {}) });
			end += op.bytes;
		}
		const s = structure(steps, false);
		const lines: string[][] = [[]];
		const line = (): void => {
			if (lines.at(-1)!.length) lines.push([]);
		};
		const needed = this.needed();
		for (const x of steps) {
			for (let n = s.thens.get(x.at) ?? 0; n > 0; n--) lines.at(-1)!.push("ENDIF,");
			for (let i = x.at; i < x.next; i++)
				if (needed.has(i)) {
					if (i === x.at) line();
					lines.at(-1)!.push(...this.marks(i, i - x.at));
				}
			for (let n = s.begins.get(x.at) ?? 0; n > 0; n--) lines.at(-1)!.push("BEGIN,");
			const m = `${x.op.mnemonic},`;
			const role = s.role.get(x.at);
			const l = lines.at(-1)!;
			if (role === "ELSE" || role === "REPEAT") l.push(`${role},`);
			else if (role) {
				const code = this.mem[x.at]!;
				const c = Object.keys(CONDITIONS).find((k) => CONDITIONS[k] === (code & ~0x20))!;
				l.push(`${c}${code & 0x20 ? " NOT" : ""} ${role},`);
			} else l.push(this.operand(x.op.mode, x.op.mnemonic, x.arg, from, x.at) + m);
			if (/^(JMP|RTS|RTI|BRK)$/.test(x.op.mnemonic) && !role) line();
		}
		for (let n = s.thens.get(end) ?? 0; n > 0; n--) lines.at(-1)!.push("ENDIF,");
		return { lines: lines.filter((l) => l.length), end };
	}
	private operand(mode: string, mnemonic: string, v: number, from: number, at: number): string {
		if (mode === "imp") return "";
		if (mode === "acc") return ".A ";
		const h = this.facts.halves?.get(at + 1);
		if (h && mode === "imm") return `# ${h.half}:${this.place(h.of, from)} `;
		if (mode === "imm") return `# ${hex2(v)} `;
		const short = mode.startsWith("zp") || mode === "izx" || mode === "izy";
		let n: string;
		if (short) {
			if (mode === "zpx" && v < 4) return `${v < 2 ? "BOT" : "SEC"} ${v & 1 ? "1+ " : ""}`;
			n = mode === "zpx" || mode === "zpy" ? hex2(v) : this.zp.get(v) ?? (this.zp.has(v - 1) ? `${this.zp.get(v - 1)} 1+` : hex2(v));
		} else {
			if (mode === "abx" && (v === 0x101 || v === 0x102)) return `RP) ${v === 0x102 ? "1+ " : ""}`;
			const pfa = this.byCfa.get(v - 2);
			const high = this.byCfa.get(v - 3);
			n = high !== undefined && !this.byCfa.has(v) && this.parent(this.words[high]!)?.name === "VARIABLE" ? `${this.name(high, from)} 1+` : pfa !== undefined && this.parent(this.words[pfa]!)?.name === "VARIABLE" ? this.name(pfa, from) : pfa !== undefined ? `pfa:${this.name(pfa, from)}` : this.byCfa.has(v) ? `cfa:${this.name(this.byCfa.get(v)!, from)}` : this.labels.has(v) ? this.label(v) : hex4(v);
			const zp = ({ abs: "zp", abx: "zpx", aby: "zpy" } as Record<string, "zp" | "zpx" | "zpy">)[mode];
			if (v < 256 && zp && opcodeOf("6502", mnemonic, zp) !== undefined) n = `WIDE ${n}`;
		}
		const tail = ({ zpx: ",X ", abx: ",X ", zpy: ",Y ", aby: ",Y ", izx: "X) ", izy: ")Y ", ind: ") " } as Record<string, string>)[mode] ?? "";
		return `${n} ${tail}`;
	}

	/** Labels the source has to have: what a structure or a word's name doesn't already say. */
	private need?: Set<number>;
	private needed(): Set<number> {
		if (this.need) return this.need;
		this.need = new Set();
		const out = new Set<number>([...(this.facts.labels ?? new Map()).keys()].filter((a) => this.has(a)));
		for (const [a, n] of this.labels) if (n.startsWith("=") || n.startsWith("noname")) out.add(a);
		const text = this.decompile();
		const by = new Map([...this.labels].map(([a, n]) => [n, a]));
		for (const m of text.matchAll(/&(\S+)/g)) if (by.has(m[1]!)) out.add(by.get(m[1]!)!);
		return (this.need = out);
	}

	private data(at: number, stop: number, from: number, lone = false): string[] {
		const out: string[] = [];
		const cell = (a: number): boolean => a + 1 < stop && (this.byCfa.has(this.word(a)) || (this.labels.get(this.word(a)) ?? "").startsWith("noname"));
		const first = at;
		let some: number[] = [];
		const flush = (): void => {
			if (some.length) out.push(`C[ ${some.map(hex2).join(" ")} ]`);
			some = [];
		};
		const needed = this.needed();
		while (at < stop) {
			if (needed.has(at)) {
				flush();
				out.push(...this.marks(at));
			}
			// ProDOS's caller puts a call number and the address of its parameters after the JSR.
			if (at === first && at + 3 <= stop && this.mem[at - 3] === 0x20 && this.word(at - 2) === 0xbf00) {
				out.push(`C[ ${hex2(this.mem[at]!)} ]`, `W[ ${this.place(this.word(at + 1), from)} ]`);
				at += 3;
				continue;
			}
			let lim = at + 1;
			while (lim < stop && !needed.has(lim) && !this.tables.has(lim)) lim++;
			if (this.tables.has(at)) {
				flush();
				const cells: string[] = [];
				for (; this.tables.has(at) && at + 1 < stop; at += 2) cells.push(this.ref(this.word(at), from, true));
				out.push(`W[ ${cells.join(" ")} ]`);
				continue;
			}
			let n = 0;
			while (at + 2 * n + 1 < lim && cell(at + 2 * n)) n++;
			if (n >= 4 || (n >= 1 && (lone || n >= 2) && first === at && at + 2 * n === stop) || (n === 1 && lone && at + 2 === stop)) {
				flush();
				out.push(`W[ ${Array.from({ length: n }, (_, i) => this.ref(this.word(at + 2 * i), from)).join(" ")} ]`);
				at += 2 * n;
				continue;
			}
			let same = at + 1;
			while (same < lim && this.mem[same] === this.mem[at]) same++;
			let run = at;
			while (run < lim && run - at < 60 && this.mem[run]! >= 32 && this.mem[run]! < 127 && this.mem[run] !== 34) run++;
			if (same - at >= 12) {
				flush();
				out.push(`${hex4(same - at)} ${hex2(this.mem[at]!)} FILL,`);
				at = same;
			} else if (run - at >= 6) {
				flush();
				out.push(`T" ${String.fromCharCode(...this.mem.slice(at, run))}"`);
				at = run;
			} else {
				some.push(this.mem[at++]!);
				if (some.length === 16) flush();
			}
		}
		flush();
		return out;
	}

	/** Whatever lies between one word and the next: code, headerless definitions, data. */
	private rest(at: number, stop: number, from: number): string[][] {
		const lines: string[][] = [];
		while (at < stop) {
			if (this.kind[at] === 1) {
				const c = this.code(at, stop, from);
				lines.push(...c.lines);
				at = c.end;
			} else if (this.threads.has(at) && !this.byCfa.has(at)) {
				lines.push([`:HEADLESS ${this.labels.get(at)}`, ...this.body(at, from)]);
				at = this.threads.get(at)!.end;
			} else {
				let end = at + 1;
				while (end < stop && this.kind[end] !== 1 && !(this.threads.has(end) && !this.byCfa.has(end))) end++;
				lines.push(...this.data(at, end, from).map((d) => [d]));
				at = end;
			}
		}
		return lines;
	}

	/** One word as source. */
	source(i: number): string {
		const w = this.words[i]!;
		const name = w.name || NULL_NAME;
		const c = this.word(w.cfa);
		const imm = w.immediate ? ["IMMEDIATE"] : [];
		let first: string[];
		let at = w.cfa + 2;
		const p = this.parent(w);
		if (c === this.docol) {
			first = [`: ${name}`, ...this.body(w.cfa, i), ...imm];
			at = this.threads.get(w.cfa)!.end;
		} else if (c === at) first = [`CODE ${name}`, ...imm];
		else if (p) {
			if (c === this.doDoes) at += 2;
			const pn = this.name(this.words.indexOf(p), i);
			if (/^(CONSTANT|VARIABLE)$/.test(p.name) && w.end === at + 2 && !this.needed().has(at + 1)) {
				const v = this.word(at);
				first = [...(this.needed().has(at) ? [`02 LABEL+ ${this.labels.get(at)}`] : []), `${this.byCfa.has(v) ? `cfa:${this.name(this.byCfa.get(v)!, i)}` : this.labels.has(v) ? this.own(v) : hex4(v)} ${p.name} ${name}`, ...imm];
				at += 2;
			} else first = [`${pn}: ${name}`, ...imm];
		} else {
			const o = this.byCfa.get(c - 2);
			first = [`${o !== undefined ? `pfa:${this.name(o, i)}` : this.labels.has(c) ? this.own(c) : hex4(c)} CFA: ${name}`, ...imm];
		}
		const voc = this.vocs.find((v) => v.word === w || v.word.cfa === w.cfa);
		const more: string[][] = [];
		if (voc) {
			const link = this.word(w.cfa + 8);
			more.push([`W[ A081 latest:${name} ${link ? this.ref(link, i, true) : "0000"} ]`]);
			at = w.cfa + 10;
		}
		const tail = at < w.end ? (w.end - at <= 2 && p ? this.data(at, w.end, i, true).map((d) => [d]) : this.rest(at, w.end, i)) : [];
		return wrap(first, [...more, ...tail]);
	}

	/** The whole Forth. */
	decompile(title = ""): string {
		const out: string[] = title ? [...title.split("\n").map((l) => `\\ ${l}`.trimEnd()), ""] : [];
		let voc = "FORTH";
		const latest = new Map<string, number>([["FORTH", 0]]);
		for (const p of this.pieces) {
			out.push(`${hex4(p.addr)} ORG`, "");
			const inside = this.words.map((w, i) => ({ w, i })).filter(({ w }) => w.nfa >= p.addr && w.nfa < p.addr + p.bytes.length);
			const start = inside[0]?.w.nfa ?? p.addr + p.bytes.length;
			if (start > p.addr) out.push(wrap([], this.rest(p.addr, start, inside[0]?.i ?? this.words.length)), "");
			for (const { w, i } of inside) {
				const v = this.named()[i]!.voc;
				if (v !== voc) out.push(`${v} DEFINITIONS`, "");
				voc = v;
				const was = latest.get(v) ?? this.find("FORTH")!.cfa + 4;
				if (w.link !== was) out.push(`${this.byNfa.has(w.link) ? `nfa:${this.name(this.byNfa.get(w.link)!, i)}` : this.labels.has(w.link) ? this.own(w.link) : hex4(w.link)} LINK`);
				latest.set(v, w.nfa);
				const c = this.facts.comments?.get(w.cfa);
				if (c) out.push(...c.split("\n").map((l) => `\\ ${l}`));
				out.push(this.source(i), "");
			}
		}
		return `${out.join("\n").trimEnd()}\n`;
	}
}

function wrap(first: string[], rest: string[][]): string {
	const out: string[] = [];
	const fill = (parts: string[], lead: string): void => {
		let line = lead;
		let empty = true;
		for (const p of parts) {
			if (!empty && line.length + 1 + p.length > 78) {
				out.push(line);
				line = "   ";
				empty = true;
			}
			line += empty ? p : ` ${p}`;
			empty = false;
		}
		if (!empty) out.push(line);
	};
	fill(first, "");
	for (const l of rest) fill(l, "   ");
	return out.join("\n");
}
