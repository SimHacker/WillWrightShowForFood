/**
 * MDL's objects, read out of a job's memory (MUDSYS; MUDDLE has the layouts). A value is two
 * words: its type's number in the left half of the first, and the value itself. What the numbers
 * mean is read too: MDL keeps a table of its types, each with its name and the primitive type it
 * is stored as, so a program's own types (Zork's ROOM and ADV) are found by name.
 *
 * - An atom is a block: where its global value is, its oblist, then its name in ASCII.
 * - The global stack holds four words for each global: a marker, the atom, the value.
 * - A list is a chain of pairs, the next pair's address in the right half of the first word.
 * - A VECTOR points at pairs of words and a UVECTOR at single words of one type, both with
 *   minus their length in the left half. A UVECTOR's type is in the word after its last.
 *
 * MDL's garbage collector moves objects, so an address is good only within one copy of memory.
 */
const H = 0o1000000;
const TYPE = 0o17777;
const SAT = 0o777;

export type MdlValue = {
	/** The type's name: FIX, STRING, ROOM. */
	type: string;
	/** The primitive type it is stored as; "" for one that is not followed here. */
	prim: Prim | "";
	/** The first word's right half: a string's length. */
	n: number;
	word: number;
};

const PRIMS = ["FIX", "FLOAT", "CHARACTER", "LIST", "UVECTOR", "VECTOR", "STRING", "ATOM"] as const;
type Prim = (typeof PRIMS)[number];

export type MdlGlobal = {
	name: string;
	/** The oblist's address: atoms with one name on two oblists are two atoms. */
	oblist: number;
	value: MdlValue;
};

export const left = (w: number) => Math.floor(w / H);
export const right = (w: number) => w % H;
export const signed = (w: number) => (w >= 2 ** 35 ? w - 2 ** 36 : w);
/** Is a bit of a 36-bit word set? The bit is given as a word with only it set. */
export const hasBit = (w: number, bit: number) => bit > 0 && Math.floor(w / bit) % 2 === 1;
const unnamed = (code: number) => `TYPE-${code.toString(8)}`;
const count = (w: number) => (H - left(w)) % H;

const char = (w: number, i: number) => Math.floor(w / 2 ** (29 - 7 * i)) % 128;

function ascii(w: number): string {
	let s = "";
	for (let i = 0; i < 5; i++) {
		const c = char(w, i);
		if (c) s += String.fromCharCode(c);
	}
	return s;
}

export class Mdl {
	/** Type names by number, and the storage type of each. */
	readonly types: string[] = [];
	private readonly sats: number[] = [];
	private readonly prims = new Map<number, Prim>();
	private readonly deferred: number;
	private readonly atomType: number;
	private table: Map<string, MdlGlobal[]> | null = null;

	private constructor(readonly words: Float64Array, start: number, n: number) {
		this.atomType = left(this.at(start));
		for (let i = 0; i < n; i++) {
			// A type whose name is on a page not in core still has its number and its storage type.
			this.types.push(this.atomName(this.at(start + 2 * i + 1)) || unnamed(i));
			this.sats.push(right(this.at(start + 2 * i)) & SAT);
		}
		for (const p of PRIMS) {
			const sat = this.sats[this.types.indexOf(p)];
			// FIX, FLOAT and CHARACTER are all stored as one word; the type's name tells them apart.
			if (sat !== undefined && !this.prims.has(sat)) this.prims.set(sat, p);
		}
		// S2DEFR follows S2WORD, a list's: a pair whose value is elsewhere because it takes two words.
		this.deferred = this.sats.indexOf((this.sats[this.types.indexOf("LIST")] ?? -2) + 1);
	}

	/** MDL in this memory, or null if its type table is not there. */
	static find(words: Float64Array): Mdl | null {
		const probe = Object.create(Mdl.prototype) as { words: Float64Array } & Mdl;
		probe.words = words;
		let best: [number, number] | null = null;
		for (let a = 0; a + 4 < words.length; a++) {
			if (probe.atomName(probe.at(a + 1)) !== "LOSE" || probe.atomName(probe.at(a + 3)) !== "FIX") continue;
			const type = left(probe.at(a));
			let n = 0;
			while (left(probe.at(a + 2 * n)) === type && right(probe.at(a + 2 * n)) && probe.isAtom(probe.at(a + 2 * n + 1))) n++;
			if (n > (best?.[1] ?? 40)) best = [a, n];
		}
		return best && new Mdl(words, best[0], best[1]);
	}

	/** A word; 0 where the page is not in core. */
	at(a: number): number {
		const w = this.words[a & 0o777777]!;
		return w === w ? w : 0;
	}

	inCore(a: number): boolean {
		return !Number.isNaN(this.words[a & 0o777777]!);
	}

	value(a: number): MdlValue {
		const t = this.at(a);
		return this.typed(left(t) & TYPE, right(t), this.at(a + 1));
	}

	private typed(code: number, n: number, word: number): MdlValue {
		const type = this.types[code] ?? unnamed(code);
		const prim = this.prims.get(this.sats[code] ?? -1) ?? "";
		return { type, prim: prim === "FIX" && (type === "FLOAT" || type === "CHARACTER") ? type : prim, n, word };
	}

	/** An atom's name, from a pointer to it; "" if it is not one, or not in core. */
	atomName(pointer: number): string {
		const n = count(pointer);
		if (n < 4 || n > 20) return "";
		let s = "";
		for (let i = 3; i < n; i++) s += ascii(this.at(right(pointer) + i));
		return /^[!-~]+$/.test(s) ? s : "";
	}

	/** An atom, or a pointer the size of one to a page not in core. */
	private isAtom(pointer: number): boolean {
		const n = count(pointer);
		return n >= 4 && n <= 20 && (!this.inCore(right(pointer)) || this.atomName(pointer) !== "");
	}

	string(v: MdlValue): string | null {
		if (v.prim !== "STRING" || v.n > 20_000) return null;
		// A byte pointer to the byte before the first: position 44 is before the first in the word.
		const first = (36 - (left(v.word) >> 12)) / 7;
		let s = "";
		for (let i = 0; i < v.n; i++) {
			const k = Math.floor(first) + i;
			const a = right(v.word) + Math.floor(k / 5);
			if (!this.inCore(a)) return null;
			s += String.fromCharCode(char(this.at(a), k % 5));
		}
		return s;
	}

	/** What is in a list, vector or uvector; null for anything else, or if it is not in core. */
	items(v: MdlValue, most = 2000): MdlValue[] | null {
		const out: MdlValue[] = [];
		let a = right(v.word);
		if (v.prim === "LIST") {
			for (; a && out.length < most; a = right(this.at(a))) {
				if (!this.inCore(a)) return out.length ? out : null;
				const code = left(this.at(a)) & TYPE;
				out.push(code === this.deferred ? this.value(right(this.at(a + 1))) : this.typed(code, 0, this.at(a + 1)));
			}
			return out;
		}
		const n = count(v.word);
		if (v.prim === "VECTOR") {
			if (n && !this.inCore(a)) return null;
			for (let i = 0; i + 1 < n && out.length < most; i += 2) out.push(this.value(a + i));
			return out;
		}
		if (v.prim === "UVECTOR") {
			if (n && !this.inCore(a)) return null;
			const code = left(this.at(a + n)) & TYPE;
			for (let i = 0; i < n && out.length < most; i++) out.push(this.typed(code, 0, this.at(a + i)));
			return out;
		}
		return null;
	}

	/** Every global with a value, sorted by name. */
	globals(): MdlGlobal[] {
		return [...this.byName().values()].flat().sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.oblist - b.oblist));
	}

	/** A global's value by name; the first, where two oblists have the name. */
	global(name: string): MdlValue | null {
		return this.byName().get(name)?.[0]?.value ?? null;
	}

	private byName(): Map<string, MdlGlobal[]> {
		if (this.table) return this.table;
		this.table = new Map();
		for (let a = 0; a + 3 < this.words.length; a++) {
			const atom = this.words[a + 1]!;
			// The atom has to point back here, which nothing but its own slot satisfies.
			if (!(atom >= 0o777700 * H) || right(this.at(right(atom) + 1)) !== a + 2) continue;
			const name = this.atomName(atom);
			if (!name) continue;
			const g = { name, oblist: right(this.at(right(atom) + 2)), value: this.value(a + 2) };
			if (g.value.type === "UNBOUND") continue;
			this.table.set(name, [...(this.table.get(name) ?? []), g]);
		}
		return this.table;
	}

	/** An atom's global value; null if it has none. */
	valueOf(atom: MdlValue): MdlValue | null {
		if (atom.prim !== "ATOM") return null;
		const slot = right(this.at(right(atom.word) + 1));
		if (!slot || right(this.at(slot - 1)) !== right(atom.word)) return null;
		return this.value(slot);
	}

	/**
	 * The value a path leads to: a global, then which item of it, and of that. A path stays good
	 * when the garbage collector has moved everything it goes through. An atom's one item is its
	 * global value.
	 */
	follow(name: string, oblist: number | null, path: number[]): MdlValue | null {
		const all = this.byName().get(name) ?? [];
		let v: MdlValue | null = (oblist === null ? all[0] : all.find((g) => g.oblist === oblist))?.value ?? null;
		for (const i of path) v = v && (this.inside(v)?.[i] ?? null);
		return v;
	}

	/** What a browser opens a value to; null if there is nothing inside, or it is not in core. */
	inside(v: MdlValue, most = 400): MdlValue[] | null {
		if (v.type === "CODE") return null;
		if (v.prim === "ATOM") {
			const value = this.valueOf(v);
			return value && value.type !== "UNBOUND" ? [value] : null;
		}
		const items = this.items(v, most);
		return items?.length ? items : null;
	}

	/** A value as MDL would print it, cut short: depth says how far in to go. */
	print(v: MdlValue, depth = 1, most = 8): string {
		const as = (prim: string, s: string) => (v.type === prim ? s : `#${v.type} ${s}`);
		switch (v.prim) {
			case "FIX": {
				if (v.type === "FIX") return String(signed(v.word));
				const s = ascii(v.word);
				// One word of ASCII under a name of its own, as Zork keeps its room IDs and vocabulary.
				return as("FIX", v.word % 2 === 0 && /^[!-~]{1,5}$/.test(s) ? JSON.stringify(s) : v.word.toString(8).padStart(12, "0"));
			}
			case "FLOAT":
				return String(Number(float(v.word).toPrecision(8)));
			case "CHARACTER":
				return `!\\${ascii(v.word)}`;
			case "ATOM":
				return as("ATOM", this.atomName(v.word) || "?");
			case "STRING":
				return as("STRING", JSON.stringify(this.string(v) ?? "(not in core)").replace(/\\r\\n/g, " "));
			case "LIST":
			case "VECTOR":
			case "UVECTOR": {
				if (v.type === "FALSE" && !right(v.word)) return "<>";
				if (v.type === "CODE") return `#CODE (${count(v.word)} words)`;
				const [open, close] = v.type === "FORM" ? ["<", ">"] : v.prim === "LIST" ? ["(", ")"] : v.prim === "VECTOR" ? ["[", "]"] : ["![", "!]"];
				const items = this.items(v, most + 1);
				const body = !items ? "not in core" : depth <= 0 && items.length ? "…" : items.slice(0, most).map((i) => this.print(i, depth - 1, most)).join(" ") + (items.length > most ? " …" : "");
				return v.type === "FORM" ? open + body + close : as(v.prim, open + body + close);
			}
		}
		return `#${v.type}`;
	}
}

/** A PDP-10 float: sign, exponent in excess 128, a 27-bit fraction; a negative is the whole word's negative. */
function float(w: number): number {
	const s = signed(w);
	const m = Math.abs(s);
	return Math.sign(s) * ((m % 2 ** 27) / 2 ** 27) * 2 ** (Math.floor(m / 2 ** 27) - 128);
}
