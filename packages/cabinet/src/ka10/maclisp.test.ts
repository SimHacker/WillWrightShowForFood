import assert from "node:assert/strict";
import { test } from "node:test";
import { browseObjects } from "../objects.js";
import { squoze } from "./its-symbols.js";
import { MacLisp } from "./maclisp.js";

const H = 0o1000000;
const [ST, BLOCKS, SYMBOLS, LISTS, FIXNUMS, FLONUMS, ARRAYS] = [0o20000, 0o30000, 0o40000, 0o41000, 0o42000, 0o43000, 0o44000];
const [UNBOUND, NILPROPS, DEDSAR, GCMKL, C2, STACK] = [0o7000, 0o6040, ARRAYS, 0o6100, 0o6120, 0o50000];

/** A small MacLisp memory, laid out the way L; STRUCT does: loader's table, segment table, obarray. */
class Heap {
	words = new Float64Array(262144).fill(NaN);
	private free: Record<number, number> = {};
	private symbols = new Map<string, number>();
	put(space: number, ...w: number[]) {
		const at = this.free[space] ?? space + 0o20;
		w.forEach((x, i) => (this.words[at + i] = x));
		this.free[space] = at + w.length;
		return at;
	}
	fix = (n: number) => this.put(FIXNUMS, n < 0 ? n + H * H : n);
	cons = (a: number, d: number) => this.put(LISTS, a * H + d);
	list = (...l: number[]) => l.reduceRight((d, a) => this.cons(a, d), 0);
	symbol(name: string): number {
		let s = this.symbols.get(name);
		if (s === undefined) {
			const chars: number[] = [];
			for (let i = 0; i < name.length; i += 5) chars.push(this.put(BLOCKS, [0, 1, 2, 3, 4].reduce((w, k) => w + (name.charCodeAt(i + k) || 0) * 2 ** (29 - 7 * k), 0)));
			const cell = this.put(BLOCKS, UNBOUND);
			if (this.free[BLOCKS]! & 1) this.put(BLOCKS, 0);
			s = this.put(SYMBOLS, this.put(BLOCKS, cell, this.list(...chars)) * H);
			this.symbols.set(name, s);
		}
		return s;
	}
	cell = (name: string) => this.words[Math.floor(this.words[this.symbol(name)]! / H)]! % H;
	set(name: string, v: number) {
		this.words[this.cell(name)] = v;
	}
	props(name: string, ...l: number[]) {
		const s = this.symbol(name);
		this.words[s] = Math.floor(this.words[s]! / H) * H + this.list(...l);
	}
	/** The tables, written last, when every symbol is there. */
	done() {
		const spaces: [number, string][] = [[SYMBOLS, "SYMBOL"], [LISTS, "LIST"], [FIXNUMS, "FIXNUM"], [FLONUMS, "FLONUM"], [ARRAYS, "ARRAY"]];
		for (let i = 0; i < 512; i++) this.words[ST + i] = 0;
		const random = this.symbol("RANDOM");
		for (let i = 0; i < 512; i++) this.words[ST + i] = random;
		for (const [at, name] of spaces) this.words[ST + at / 512] = this.symbol(name);
		// The names in SQUOZE order, a filler to make eight, the permutation; the values as assembled.
		const known: [string, number][] = [["SEGLOG", 9], ["ST", ST], ["GCST", ST + 512], ["DEDSAR", DEDSAR], ["NILPROPS", NILPROPS], ["QUNBOUND", UNBOUND], ["GCMKL", GCMKL]];
		known.forEach(([, v], i) => (this.words[0o4000 + i] = v));
		const sorted = known.map(([n], i) => ({ s: squoze(n), i })).sort((a, b) => a.s - b.s);
		[...sorted.map((x) => x.s), 0o377777777777].forEach((w, i) => (this.words[0o4100 + i] = w));
		for (let i = 0; i < 2; i++) this.words[0o4110 + i] = [0, 1, 2, 3].reduce((w, k) => w * 512 + (sorted[4 * i + k]?.i ?? 0), 0);
		// The first obarray: one bucket.
		const all = this.list(...this.symbols.values());
		this.words[0o7100] = (H - 1) * H + 0o7110;
		this.words[0o7101] = 0;
		this.words[0o7110] = all * H;
		this.words[DEDSAR + 4] = 0o10000 * H + 0o7101;
		return MacLisp.find(this.words);
	}
}

test("MacLisp's globals are found through the loader's table, and print as it would print them", () => {
	const h = new Heap();
	h.set("BASE", h.fix(8));
	h.set("IBASE", h.fix(10));
	h.set("SPELL", h.list(h.symbol("ABRA"), h.cons(h.symbol("CADABRA"), h.fix(-3)), h.list(h.symbol("QUOTE"), h.symbol("lower case"))));
	h.props("CAR", h.symbol("SUBR"), h.fix(1));
	const lisp = h.done()!;
	assert.ok(lisp);
	assert.deepEqual(lisp.facts().slice(0, 2), [{ label: "IBASE", text: "10." }, { label: "BASE", text: "8." }]);
	assert.equal(lisp.print(lisp.value("SPELL")!), "(ABRA (CADABRA . -3.) '|lower case|)");
	assert.equal(lisp.value("ABRA"), null);
	const names = lisp.globals().map((g) => g.label);
	assert.ok(names.includes("CAR") && names.includes("SPELL"));
	assert.ok(!names.includes("ABRA"), "neither a value nor a property");
	assert.equal(MacLisp.find(new Float64Array(262144).fill(NaN)), null);
});

test("its stack tells objects from return addresses, and a path opens the same place again", () => {
	const h = new Heap();
	h.set("SPELL", h.list(h.fix(1), h.list(h.fix(2), h.fix(3))));
	const spell = h.words[h.cell("SPELL")]!;
	[0, 1, 2, 3].forEach((i) => (h.words[C2 + i] = 0o777000 * H + STACK + i * 0o1000));
	h.words[C2 + 4] = STACK + 3 * 0o1000;
	[spell, 0o310000 * H + 0o11056, (H - 1) * H + 0o777777].forEach((w, i) => (h.words[STACK + 1 + i] = w));
	const lisp = h.done()!;
	const acs = Array.from({ length: 16 }, () => 0);
	acs[0o14] = STACK + 3;
	const stack = lisp.roots(acs).find((r) => r.id === "pdl")!.items;
	assert.deepEqual(stack.map((i) => i.text ?? lisp.print(i.value!)), ["a word, 777777,,777777", "return to 11056", "(1. (2. 3.))"]);

	const look = (open: string[]) => browseObjects(lisp, acs, { globals: true, open }).opened;
	const key = `SPELL ${h.symbol("SPELL")}`;
	const path = JSON.stringify(["globals", key, "0", "1"]);
	assert.match(JSON.stringify(look([path])), /"text":"3\."/);
});
