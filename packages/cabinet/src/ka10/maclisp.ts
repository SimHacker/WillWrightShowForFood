/**
 * MacLisp's objects, read out of a job's memory (L; *LISP and its parts have the layouts). An
 * object is an address, and what it is depends on where it is: memory is in segments of 512 words,
 * each of one type, and the segment table ST names the type with a symbol, LIST or FIXNUM or HUNK4.
 *
 * Nothing here is a fixed address. MacLisp keeps a table of its own internal addresses in memory,
 * by name in SQUOZE, for compiled code to be loaded against (ULAP's LAPFIV, LAP5P and LSYMS). The
 * reader finds that table and looks up ST, the obarray, the garbage collector's lists and the
 * cells it protects; what is not named there is at a known distance from something that is.
 *
 * - A symbol is one word: its block, then its property list. The block has the address of the
 *   value cell, and the name as a list of words of ASCII.
 * - A list cell is one word: car, then cdr. NIL is 0.
 * - An obarray is an array of buckets, two to a word, each a list of symbols.
 *
 * Its collector marks and sweeps and moves no object, so a symbol's address is good to keep.
 */
import type { ObjectItem, ObjectRoot, ObjectWorld } from "../objects.js";
import { hasBit, left, pdp10Float, right, signed } from "./mdl.js";
import { squoze } from "./its-symbols.js";

const SEG = 512;
const PURE = 0o40;
/** An array's kind, by the bits in its first word's left half. */
const ARRAYS: [number, string][] = [[0o200000, "SFA"], [0o100000, "JOB"], [0o40000, "FILE"], [0o20000, "READTABLE"], [0o10000, "OBARRAY"]];
const NUMBERS: [number, string][] = [[0o200, "FIXNUM"], [0o100, "FLONUM"]];
/** The cells from BPROTECT on, by the names L; STRUCT gives them. NILPROPS is one, and is in the table. */
const PROTECTED = ["bignum temporary", "top level form", "break level form", "vector subrs", "B during QF1", "PROG body", "GCPROTECT hash array", "READLIST characters", "default directory", "FASLOAD file name", "FASLOAD evaluated forms", "NIL's properties", "end of file function", "end of page function", "user hunk check", "user SEND", "user CALL", "FEATURES"];

export type MacSymbol = { name: string; at: number; /** null when unbound */ value: number | null; props: string[] };
/** A labelled address; with `text`, a row with nothing in it to follow, such as a return address. */
type MacItem = { label: string; at: number; text?: string; key?: string };

export class MacLisp implements ObjectWorld<number> {
	readonly language = "MacLisp";
	private readonly kinds = new Map<number, string>();
	private cells: Map<number, string> | null = null;
	private all: MacSymbol[] | null = null;

	private constructor(readonly words: Float64Array, private readonly known: (name: string) => number) {}

	/** MacLisp in this memory, or null if its table of addresses is not there. */
	static find(words: Float64Array): MacLisp | null {
		const gcmkl = squoze("GCMKL");
		const gcst = squoze("GCST");
		for (let a = 128; a + 200 < words.length; a++) {
			if (words[a] !== gcmkl || words[a + 1] !== gcst) continue;
			// Sorted for a binary search, and filled out with the largest number to a power of two.
			let end = a;
			while (words[end] !== 0o377777777777 && end < a + 256) end++;
			let start = a;
			while (words[start - 1]! <= words[start]! && words[start - 1]! > 0 && a - start < 256) start--;
			let perm = end;
			while (words[perm] === 0o377777777777) perm++;
			for (const from of [start, ...Array.from({ length: a - start }, (_, i) => start + i + 1)]) {
				if (((perm - from) & (perm - from - 1)) !== 0) continue;
				const lisp = MacLisp.at(words, from, end, perm);
				if (lisp) return lisp;
			}
		}
		return null;
	}

	private static at(words: Float64Array, from: number, end: number, perm: number): MacLisp | null {
		const index = (name: string) => {
			const s = squoze(name);
			for (let i = 0; from + i < end; i++) if (words[from + i] === s) return Math.floor(words[perm + (i >> 2)]! / 2 ** (27 - 9 * (i & 3))) % 512;
			return -1;
		};
		const [seglog, st, gcst] = [index("SEGLOG"), index("ST"), index("GCST")];
		if (seglog < 0 || st < 0 || gcst < 0) return null;
		// The values are a little before the names, in the order they were assembled.
		for (let v = from - 1; v > from - 1024 && v > 0; v--) {
			if (words[v + seglog] !== 9 || right(words[v + gcst]! || 0) !== right(words[v + st]! || 0) + SEG) continue;
			return new MacLisp(words, (name) => {
				const i = index(name);
				return i < 0 ? 0 : right(words[v + i]! || 0);
			});
		}
		return null;
	}

	at(a: number): number {
		const w = this.words[a & 0o777777]!;
		return w === w ? w : 0;
	}

	inCore(a: number): boolean {
		return !Number.isNaN(this.words[a & 0o777777]!);
	}

	private segment(a: number): number {
		return this.at(this.known("ST") + Math.floor(a / SEG));
	}

	/** What an address is: NIL, SYMBOL, LIST, FIXNUM, FLONUM, BIGNUM, HUNKn, an array's kind, or RANDOM. */
	typeOf(a: number): string {
		if (!a) return "NIL";
		const seg = Math.floor(a / SEG);
		let kind = this.kinds.get(seg);
		if (kind === undefined) this.kinds.set(seg, (kind = this.name(right(this.segment(a))) || "RANDOM"));
		if (kind !== "ARRAY") return kind;
		const bits = left(this.at(a));
		return [...ARRAYS, ...NUMBERS].find(([b]) => bits & b)?.[1].replace(/NUM$/, "NUM ARRAY") ?? "ARRAY";
	}

	private block(symbol: number): number {
		// The low bit is the garbage collector's mark.
		return left(this.at(symbol)) & 0o777776;
	}

	/** A symbol's name; "" if this is not one, or it is not in core. */
	name(symbol: number): string {
		if (!symbol) return "NIL";
		let s = "";
		for (let cell = right(this.at(this.block(symbol) + 1)), n = 0; cell && n < 40; cell = right(this.at(cell)), n++) {
			const w = this.at(left(this.at(cell)));
			for (let i = 0; i < 5; i++) {
				const c = Math.floor(w / 2 ** (29 - 7 * i)) % 128;
				if (c) s += String.fromCharCode(c);
			}
		}
		return s;
	}

	/** A symbol's value; null when it has none. */
	valueOf(symbol: number): number | null {
		if (!symbol) return 0;
		const cell = right(this.at(this.block(symbol)));
		const v = right(this.at(cell));
		return !cell || !this.inCore(cell) || v === this.known("QUNBOUND") ? null : v;
	}

	/** Car and cdr down a list: the items, and what the last cdr is when it is not NIL. */
	private list(a: number, most = 2000): { items: number[]; tail: number } {
		const items: number[] = [];
		while (a && this.typeOf(a) === "LIST" && this.inCore(a) && items.length < most) {
			items.push(left(this.at(a)));
			a = right(this.at(a));
		}
		return { items, tail: a };
	}

	/** A property list, as pairs of a name and a value. */
	private plist(symbol: number): [string, number][] {
		const { items } = this.list(symbol ? right(this.at(symbol)) : right(this.at(this.known("NILPROPS"))), 200);
		const out: [string, number][] = [];
		for (let i = 0; i + 1 < items.length; i += 2) out.push([this.typeOf(items[i]!) === "SYMBOL" ? this.name(items[i]!) : "?", items[i + 1]!]);
		return out;
	}

	private hunk(a: number): number[] {
		const n = Number(/^HUNK(\d+)$/.exec(this.typeOf(a))?.[1] ?? 0);
		const out: number[] = [];
		// Element 0 is the first word's cdr, so it prints last; an element never set is all ones.
		for (let i = 0; i < n; i++) {
			const w = this.at(a + (i >> 1));
			const v = i & 1 ? left(w) : right(w);
			if (v !== 0o777777) out.push(v);
		}
		return out;
	}

	/** An array of objects: two to a word, as many as the word before its header says to mark. */
	private array(a: number): number[] {
		const header = right(this.at(a));
		const mark = this.at(header - 1);
		const n = (0o1000000 - left(mark)) % 0o1000000;
		if (!header || !this.inCore(header) || n > 0o10000) return [];
		return Array.from({ length: 2 * n }, (_, i) => (i & 1 ? right : left)(this.at(right(mark) + (i >> 1))));
	}

	/** What is inside, each with a label; null when there is nothing to open. */
	inside(a: number, most = 500): ObjectItem<number>[] | null {
		const type = this.typeOf(a);
		const numbered = (list: number[]) => list.slice(0, most).map((at, i) => ({ label: String(i), at }));
		let items: MacItem[] = [];
		if (type === "LIST") {
			const { items: list, tail } = this.list(a, most);
			items = numbered(list);
			if (tail) items.push({ label: list.length >= most ? "the rest" : ".", at: tail });
		} else if (type === "SYMBOL" || type === "NIL") {
			const v = this.valueOf(a);
			if (a && v !== null) items.push({ label: "value", at: v });
			for (const [label, at] of this.plist(a)) items.push({ label, at });
		} else if (type.startsWith("HUNK")) items = numbered(this.hunk(a));
		else if (type === "OBARRAY" || type === "ARRAY") {
			items = this.array(a)
				.map((at, i) => ({ label: String(i), at }))
				.filter((i) => i.at)
				.slice(0, most);
		}
		return items.length ? items.map(({ label, at }) => ({ label, value: at })) : null;
	}

	/** Every symbol that has a value or a property, for a browser: a function is a property. */
	globals(): ObjectItem<number>[] {
		return this.symbols()
			.filter((s) => s.value !== null || s.props.length)
			.map((s) => ({
				label: s.name,
				key: `${s.name} ${s.at}`,
				value: s.at,
				type: s.value === null ? "" : this.typeOf(s.value),
				text: [s.value === null ? "" : this.print(s.value), s.props.length ? `[${s.props.join(" ")}]` : ""].filter(Boolean).join("  ")
			}));
	}

	/** The bases numbers are read and printed in, and the memory each type has. */
	facts(): { label: string; text: string }[] {
		const say = (name: string) => {
			const v = this.value(name);
			return v === null ? "unbound" : this.print(v);
		};
		return [
			{ label: "IBASE", text: say("IBASE") },
			{ label: "BASE", text: say("BASE") },
			...this.memory().map((m) => ({ label: m.type, text: `${m.words} words${m.pure ? `, ${m.pure} of them pure` : ""}` }))
		];
	}

	/** Every symbol on the current obarray, by name. */
	symbols(): MacSymbol[] {
		if (this.all) return this.all;
		const first = this.known("DEDSAR") + 4;
		const seen = new Map<number, MacSymbol>();
		const take = (obarray: number) => {
			for (const bucket of this.array(obarray)) {
				for (const at of this.list(bucket).items) {
					if (this.typeOf(at) !== "SYMBOL" || seen.has(at)) continue;
					seen.set(at, { name: this.name(at), at, value: this.valueOf(at), props: this.plist(at).map(([k]) => k) });
				}
			}
		};
		take(first);
		// A program can bind OBARRAY to one of its own, which has the names it is typed.
		const now = [...seen.values()].find((s) => s.name === "OBARRAY")?.value;
		if (now && now !== first && this.typeOf(now) === "OBARRAY") take(now);
		return (this.all = [...seen.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.at - b.at)));
	}

	/** A symbol's value by name; null when it is unbound or there is no such symbol. */
	value(name: string): number | null {
		return this.symbols().find((s) => s.name === name)?.value ?? null;
	}

	/** A fixnum's value; null for anything else. */
	fixnum(a: number | null): number | null {
		return a && this.typeOf(a) === "FIXNUM" ? signed(this.at(a)) : null;
	}

	/** Value cells back to the symbols they belong to. */
	private cellNames(): Map<number, string> {
		if (this.cells) return this.cells;
		this.cells = new Map();
		for (const s of this.symbols()) this.cells.set(right(this.at(this.block(s.at))), s.name);
		return this.cells;
	}

	/**
	 * What the garbage collector marks from, in the order GCP6 does it (L; GCBIB), with the job's
	 * registers for the ends of its stacks. Whatever cannot be reached from these is swept.
	 */
	roots(acs: number[]): ObjectRoot<number>[] {
		const out: ObjectRoot<number>[] = [];
		const add = (id: string, title: string, about: string, items: MacItem[]) => {
			if (items.length) out.push({ id, title, about, items: items.map(({ label, at, text, key }) => ({ label, ...(text === undefined ? { value: at } : { text }), ...(key ? { key } : {}) })) });
		};
		const gcmkl = this.known("GCMKL");
		// Four stack pointers together in low core, then the last again with no count.
		let c2 = 0;
		for (let a = gcmkl; a < gcmkl + 1000 && !c2; a++) {
			const at = [0, 1, 2, 3].map((i) => this.at(a + i));
			if (at.every((w) => left(w) > 0o770000 && right(w) > 0o1000) && this.at(a + 4) === right(at[3]!)) c2 = a;
		}
		add("acs", "Registers", "The five accumulators that hold objects: a subr's arguments, and its value in the first", ["A", "B", "C", "AR1", "AR2A"].map((label, i) => ({ label, at: right(acs[i + 1] ?? 0) })));
		const stack = (cell: number, ac: number, from: number, row: (w: number, i: number) => MacItem) => {
			const start = right(this.at(c2 + cell)) + from;
			const n = right(acs[ac] ?? 0) - start + 1;
			return c2 && n > 0 && n < 0o20000 ? Array.from({ length: n }, (_, i) => row(this.at(start + i), i)).reverse() : [];
		};
		add("pdl", "The stack", "The regular pushdown list, the newest first: what is being evaluated, arguments and return addresses", stack(0, 0o14, 1, (w, i) => {
			const at = right(w);
			if (this.typeOf(at) !== "RANDOM") return { label: String(i), key: String(i), at };
			// PUSHJ saves the PC's flags, user mode among them, and nothing in the five bits below.
			const pc = (left(w) & 0o10037) === 0o10000 && at < 0o770000;
			return { label: String(i), key: String(i), at: 0, text: pc ? `return to ${at.toString(8)}` : `a word, ${left(w).toString(8)},,${at.toString(8)}` };
		}));
		add("spec", "Bindings", "The special pushdown list, the newest first: each variable bound by a LAMBDA, PROG or DO now running, and the value it goes back to", stack(3, 0o17, 0, (w, i) => {
			const name = this.cellNames().get(left(w));
			const unbound = right(w) === this.known("QUNBOUND");
			return name === undefined ? { label: String(i), key: String(i), at: 0, text: "a block of bindings" } : { label: name, key: String(i), at: unbound ? 0 : right(w), ...(unbound ? { text: "unbound" } : {}) };
		}));
		const guard = this.known("NILPROPS") - PROTECTED.indexOf("NIL's properties");
		add("protected", "Protected cells", "Cells of the interpreter's own that the collector always marks from (BPROTECT)", PROTECTED.flatMap((label, i) => {
			const at = right(this.at(guard + i));
			return i === 0 || !at || this.typeOf(at) === "RANDOM" ? [] : [{ label, at }];
		}));
		// The interrupt queue follows the stack pointers: their limits, three instructions, its length.
		const queue = c2 ? c2 + 12 : 0;
		const waiting = right(this.at(queue));
		add("queue", "Interrupts waiting", "Arguments for interrupt functions that have not run yet", waiting < 0o100 ? Array.from({ length: waiting }, (_, i) => ({ label: String(i + 1), at: right(this.at(queue + i + 1)) })) : []);
		const handlers = ([["ALARMCLOCK", 5], ["AUTOLOAD", 6], ["UNDF-FNCTN", 8], ["MACHINE-ERROR", 1]] as const).flatMap(([name, n]) => {
			const s = this.symbols().find((x) => x.name === name);
			const cell = s ? right(this.at(this.block(s.at))) : 0;
			return cell ? Array.from({ length: n }, (_, i) => ({ label: this.cellNames().get(cell + i) ?? `${name}+${i}`, at: right(this.at(cell + i)) })) : [];
		});
		add("handlers", "Interrupt functions", "What runs on an alarm, an autoload, an undefined function, an unbound variable, a wrong type of argument", handlers.filter((h) => h.at && h.at !== this.known("QUNBOUND")));
		const first = this.known("DEDSAR") + 4;
		const obarray = this.value("OBARRAY");
		add("obarrays", "Obarrays", "Every interned symbol, and so every value and property of one", [...new Set([obarray ?? first, first])].map((at, i) => ({ label: i ? "the first" : "OBARRAY", at })));
		const arrays = this.list(right(this.at(gcmkl))).items;
		add("arrays", "Arrays", "Every array in binary program space with its length in words (GCMKL). The collector marks from the ones that hold objects", arrays.flatMap((at, i) => (i % 2 || !this.typeOf(at).length || at === this.known("DEDSAR") ? [] : [{ label: `${this.fixnum(arrays[i + 1] ?? 0) ?? "?"} words`, at }])));
		add("macros", "Read macros", "Functions the reader calls for a character, with the readtable each is in (PROLIS)", this.list(right(this.at(gcmkl + 1))).items.map((at, i) => ({ label: String(i), at })));
		return out;
	}

	/** How much memory each type of object has, in words, the most first; a pure segment is shared by every Lisp. */
	memory(): { type: string; words: number; pure: number }[] {
		const by = new Map<string, { type: string; words: number; pure: number }>();
		for (let seg = 0; seg < SEG; seg++) {
			const type = seg ? this.typeOf(seg * SEG).replace(/^(FILE|READTABLE|OBARRAY|JOB|SFA|.* ARRAY)$/, "ARRAY") : "RANDOM";
			if (type === "RANDOM") continue;
			const row = by.get(type) ?? { type, words: 0, pure: 0 };
			row.words += SEG;
			if (left(this.segment(seg * SEG)) & PURE) row.pure += SEG;
			by.set(type, row);
		}
		return [...by.values()].sort((a, b) => b.words - a.words);
	}

	/** An object as MacLisp would print it, cut short; numbers in decimal with a point, as it writes decimal. */
	print(a: number, depth = 2, most = 8): string {
		const type = this.typeOf(a);
		if (!a) return "NIL";
		if (!this.inCore(a)) return "(not in core)";
		if (type === "SYMBOL") {
			const s = this.name(a);
			if (!s) return "(name not in core)";
			return /^[^\s()'";|]+$/.test(s) ? s : `|${s}|`;
		}
		if (type === "FIXNUM") return `${signed(this.at(a))}.`;
		if (type === "FLONUM") {
			const s = String(Number(pdp10Float(this.at(a)).toPrecision(8)));
			return /[.e]/.test(s) ? s : `${s}.0`;
		}
		if (type === "BIGNUM") {
			const w = this.at(a);
			const digits = this.list(right(w)).items;
			const n = digits.reduceRight((v, d) => v * (1n << 35n) + BigInt(this.at(d)), 0n);
			return `${hasBit(w, 2 ** 35) ? "-" : ""}${n}.`;
		}
		if (type === "LIST") {
			const { items, tail } = this.list(a, most + 1);
			if (depth <= 0) return "(…)";
			if (items.length === 2 && !tail && this.typeOf(items[0]!) === "SYMBOL" && this.name(items[0]!) === "QUOTE") return `'${this.print(items[1]!, depth, most)}`;
			const body = items.slice(0, most).map((i) => this.print(i, depth - 1, most)).join(" ");
			return `(${body}${items.length > most ? " …" : tail ? ` . ${this.print(tail, depth - 1, most)}` : ""})`;
		}
		if (type.startsWith("HUNK")) {
			if (depth <= 0) return "(…)";
			const [last, ...rest] = this.hunk(a);
			return `(${[...rest, ...(last === undefined ? [] : [last])].slice(0, most).map((i) => this.print(i, depth - 1, most)).join(" . ")} .)`;
		}
		return `#${type}-${a.toString(8)}`;
	}
}
