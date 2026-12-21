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
import type { ObjectItem, ObjectRoot, ObjectWorld } from "../objects.js";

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

/** The transfer vector's first slots, in the order SPECS makes them, without HASHTB, which our ITS's MDL is too old to have; after them, the atoms MDL's code names. */
const SLOTS = [
	"TYPVEC", "TYPBOT", "TTICHN", "TTOCHN", "ROOT", "INITIAL", "INTERRUPTS", "ERRORS", "MUDDLE", "GRAPHS", "INTNUM", "INTVEC", "ASOVEC", "SPSTOR", "PVSTOR",
	...Array.from({ length: 16 }, (_, i) => `CHNL${i}`), ...Array.from({ length: 15 }, (_, i) => `IPCS${i + 1}`),
	"NODES", "DUMNOD", "EVATYP", "APLTYP", "PRNTYP", "TD.GET", "TD.PUT", "TD.AGC", "TD.LNT", "TD.PTY", "RCYCHN", "GLOBASE", "GLOBSP", "PURVEC", "STOLST", "GLOTOP"
];
/** The process vector: its number, sixteen registers, then these (SPECS, ADDPV). */
const PROCESS = ["TBINIT", "TPBASE", "SPBASE", "PBASE", "RESFUN", ".BLOCK", "MESS", "FACTI", "LSTRES"];
const FRAME = 7;
const BINDING = 6;
/** Where MDL's own code starts: a function called from below it is an RSUBR, a vector with its name second. */
const HIBOT = 0o700000;

export class Mdl implements ObjectWorld<MdlValue> {
	readonly language = "MDL";
	/** Type names by number, and the storage type of each. */
	readonly types: string[] = [];
	private readonly sats: number[] = [];
	private readonly prims = new Map<number, Prim>();
	private readonly deferred: number;
	private readonly atomType: number;
	private table: Map<string, MdlGlobal[]> | null = null;

	private constructor(readonly words: Float64Array, private readonly start: number, n: number) {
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

	/** Every global with a value, for a browser. */
	globals(): ObjectItem<MdlValue>[] {
		return this.globalList().map((g) => ({ label: g.name, key: `${g.name} ${g.oblist}`, value: g.value }));
	}

	facts(): { label: string; text: string }[] {
		return [{ label: "Types", text: `${this.types.filter((t) => t !== "INTERNAL").length}, ${this.types.length} with MDL's own` }];
	}

	typeOf(v: MdlValue): string {
		return v.type;
	}

	/** The transfer vector, through which MDL's code reaches every object it names: its first slot points at the type table. */
	private transfer(): number {
		const vector = this.types.indexOf("VECTOR");
		for (let a = 0o1000; a < 0o10000; a++) {
			if (left(this.at(a)) === vector && right(this.at(a + 1)) === this.start && left(this.at(a + 2)) === vector) return a;
		}
		return 0;
	}

	/** The name of the function a frame is for (CFUNCT in MAIN). */
	private functionName(f: number): string {
		return this.atomName(f >= HIBOT ? this.at(right(this.at(f - 1))) : this.at(f + 3)) || `code at ${f.toString(8)}`;
	}

	/** The stack's frames and the bindings made in them, the oldest first (TPMK in AGC walks it so). */
	private stack(from: number, to: number): { frames: { name: string; at: number; items: ObjectItem<MdlValue>[] }[]; bindings: ObjectItem<MdlValue>[] } {
		const at = (after: string) => this.types.indexOf(after) + 1;
		const entry = at("CHARACTER");
		const binds = [at("UNBOUND"), at("READA") + 1];
		const frames = [{ name: "before the first call", at: from, items: [] as ObjectItem<MdlValue>[] }];
		const bindings: ObjectItem<MdlValue>[] = [];
		for (let a = from; a < to && this.inCore(a); ) {
			const code = left(this.at(a)) & TYPE;
			const items = frames.at(-1)!.items;
			if (code === entry) {
				frames.push({ name: this.functionName(right(this.at(a))), at: a, items: [] });
				a += FRAME;
			} else if (binds.includes(code)) {
				const item = { label: this.atomName(this.at(a + 1)) || "(name not in core)", key: String(a), value: this.value(a + 2) };
				bindings.push(item);
				items.push({ ...item, label: `${item.label} =` });
				a += BINDING;
			} else {
				if (this.at(a) || this.at(a + 1)) items.push({ label: String(items.length + 1), value: this.value(a) });
				a += 2;
			}
		}
		return { frames, bindings };
	}

	/**
	 * What MDL's collector starts from (AGC, MARK PHASE): the running process, whose vector holds its
	 * stacks, and the transfer vector, and through that the oblists, channels and types.
	 */
	roots(acs: number[]): ObjectRoot<MdlValue>[] {
		const out: ObjectRoot<MdlValue>[] = [];
		const add = (id: string, title: string, about: string, items: ObjectItem<MdlValue>[]) => {
			if (items.length) out.push({ id, title, about, items });
		};
		const tv = this.transfer();
		if (!tv) return out;
		const slot = (name: string) => this.value(tv + 2 * SLOTS.indexOf(name));
		const some = (names: string[], label = (n: string) => n) => names.map((n) => ({ label: label(n), value: slot(n) })).filter((i) => i.value.word);
		const process = right(slot("PVSTOR").word);
		const own = (name: string) => this.value(process + 2 * (17 + PROCESS.indexOf(name)));
		const { frames, bindings } = this.stack(right(own("TPBASE").word) + 1, right(acs[11] ?? 0));
		add("stack", "The stack", "The functions now running, the newest first, each with its bindings and what it has put on the stack since it was called: the last of those are the next function's arguments",
			frames.filter((f, i) => i || f.items.length).map((f) => ({ label: f.name, key: String(f.at), type: "FRAME", text: f.items.map((i) => (i.value ? this.print(i.value, 0) : "")).join(" "), items: f.items })).reverse());
		add("bindings", "Bindings", "Every variable bound by a function now running, the newest first: its local value", bindings.slice().reverse());
		add("process", "The process", "What else the process vector points at", [".BLOCK", "MESS", "FACTI", "LSTRES"].map((label) => ({ label, value: own(label) })).filter((i) => i.value.word));
		add("oblists", "Oblists", "Where atoms are looked up by name, and what a name read in finds", some(["ROOT", "INITIAL", "INTERRUPTS", "ERRORS", "MUDDLE"]));
		add("channels", "Channels", "Files and terminals open now", some(["TTICHN", "TTOCHN", ...SLOTS.filter((s) => /^(CHNL|IPCS)/.test(s))]));
		add("associations", "Associations", "Properties, put on any object by any other with PUTPROP", this.associations(slot("ASOVEC")));
		add("tables", "Tables", "The types, and how each is evaluated, applied and printed; interrupts; storage that does not move", some(["TYPVEC", "EVATYP", "APLTYP", "PRNTYP", "INTVEC", "PURVEC", "STOLST"]));
		const atoms: ObjectItem<MdlValue>[] = [];
		for (let a = tv + 2 * SLOTS.length; this.at(a) && !hasBit(this.at(a), 2 ** 35); a += 2) atoms.push({ label: String(atoms.length + 1), value: this.value(a) });
		add("transfer", "The transfer vector", "Every atom and constant MDL's own code names", atoms);
		return out;
	}

	/** A vector of chains, each link eight words: the object, its value, the indicator, the next (PUTGET). */
	private associations(table: MdlValue): ObjectItem<MdlValue>[] {
		const out: ObjectItem<MdlValue>[] = [];
		for (let i = 0; i < count(table.word); i++) {
			for (let a = right(this.at(right(table.word) + i)), n = 0; a && this.inCore(a) && n < 200; a = right(this.at(a + 7)), n++) {
				const [item, value, name] = [this.value(a), this.value(a + 2), this.value(a + 4)];
				out.push({ label: this.print(name, 0), key: String(a), type: value.type, text: `${this.print(value)}  of ${this.print(item, 0)}`, items: [{ label: "of", value: item }, { label: "value", value }] });
			}
		}
		return out;
	}

	/** Every global with a value, sorted by name. */
	globalList(): MdlGlobal[] {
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

	/** What a browser opens a value to; null if there is nothing inside, or it is not in core. */
	inside(v: MdlValue, most = 400): ObjectItem<MdlValue>[] | null {
		if (v.type === "CODE") return null;
		if (v.prim === "ATOM") {
			const value = this.valueOf(v);
			return value && value.type !== "UNBOUND" ? [{ label: "value", value }] : null;
		}
		const items = this.items(v, most);
		return items?.length ? items.map((value, i) => ({ label: String(i + 1), value })) : null;
	}

	/** A value as MDL would print it, cut short: depth says how far in to go. */
	print(v: MdlValue, depth = 1, most = 8): string {
		if (v.type === "UNBOUND") return "unbound";
		const as = (prim: string, s: string) => (v.type === prim ? s : `#${v.type} ${s}`);
		switch (v.prim) {
			case "FIX": {
				if (v.type === "FIX") return String(signed(v.word));
				const s = ascii(v.word);
				// One word of ASCII under a name of its own, as Zork keeps its room IDs and vocabulary.
				return as("FIX", v.word % 2 === 0 && /^[!-~]{1,5}$/.test(s) ? JSON.stringify(s) : v.word.toString(8).padStart(12, "0"));
			}
			case "FLOAT":
				return String(Number(pdp10Float(v.word).toPrecision(8)));
			case "CHARACTER":
				return `!\\${ascii(v.word)}`;
			case "ATOM":
				return as("ATOM", this.atomName(v.word) || (this.inCore(right(v.word)) ? "?" : "(not in core)"));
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
export function pdp10Float(w: number): number {
	const s = signed(w);
	const m = Math.abs(s);
	return Math.sign(s) * ((m % 2 ** 27) / 2 ** 27) * 2 ** (Math.floor(m / 2 ** 27) - 128);
}
