import assert from "node:assert/strict";
import { test } from "node:test";
import { browseObjects } from "../objects.js";
import { Mdl } from "./mdl.js";
import { zorkState } from "./zork.js";

const H = 0o1000000;
const NAMES = ["LOSE", "FIX", "FLOAT", "CHARACTER", "LIST", "DEFER", "UVECTOR", "VECTOR", "STRING", "ATOM", "FALSE", "PSTRING", "ROOM", "OBJECT", "ADV", "EXIT", "CEXIT"];
const SATS: Record<string, number> = { LIST: 2, DEFER: 3, UVECTOR: 4, VECTOR: 5, ATOM: 0o13, STRING: 0o16, FALSE: 2, ROOM: 5, OBJECT: 5, ADV: 5, EXIT: 5, CEXIT: 5 };

/** A small MDL memory, built the way MUDSYS; MUDDLE lays objects out. */
class Heap {
	words = new Float64Array(262144).fill(NaN);
	top = 0o1000;
	private atoms = new Map<string, number>();
	type(n: string) {
		return NAMES.indexOf(n);
	}
	put(...w: number[]) {
		const at = this.top;
		w.forEach((x, i) => (this.words[at + i] = x));
		this.top += w.length + 1;
		return at;
	}
	ptr(at: number, n: number) {
		return (H - n) * H + at;
	}
	chars(s: string) {
		const out: number[] = [];
		for (let i = 0; i < s.length; i += 5) out.push([0, 1, 2, 3, 4].reduce((w, k) => w + (s.charCodeAt(i + k) || 0) * 2 ** (29 - 7 * k), 0));
		return out;
	}
	atom(name: string) {
		let p = this.atoms.get(name);
		if (p === undefined) {
			const w = [0, 0, 0o4000, ...this.chars(name)];
			p = this.ptr(this.put(...w), w.length);
			this.atoms.set(name, p);
		}
		return p;
	}
	v(type: string, word: number, n = 0): [number, number] {
		return [this.type(type) * H + n, word];
	}
	str(s: string) {
		return this.v("STRING", 0o010700 * H + this.put(...this.chars(s)) - 1, s.length);
	}
	vec(type: string, ...items: [number, number][]) {
		return this.v(type, this.ptr(this.put(...items.flat()), items.length * 2));
	}
	list(...items: [number, number][]) {
		let next = 0;
		for (const [t, w] of [...items].reverse()) {
			// A string takes both words, so the pair holds a pointer to it.
			const [type, word] = t % H ? [this.type("DEFER"), this.put(t, w)] : [t / H, w];
			next = this.put(type * H + next, word);
		}
		return this.v("LIST", next);
	}
	global(name: string, [t, w]: [number, number]) {
		const atom = this.atom(name);
		const at = this.put(0o114 * H, atom, t, w);
		this.words[(atom % H) + 1] = (H - 4) * H + at + 2;
		return at + 2;
	}
}

function world(over: { flag: boolean; troll: boolean; lamp?: boolean; glows?: boolean }) {
	const h = new Heap();
	// The type table has to be longer than anything that could pass for one.
	const names = [...NAMES, ...Array.from({ length: 40 }, (_, i) => `SPARE-${i}`)];
	h.put(...names.flatMap((n) => [h.type("ATOM") * H + (SATS[n] ?? 1), h.atom(n)]));
	const no = h.v("FALSE", 0);
	const id = (s: string) => h.v("PSTRING", h.chars(s)[0]!);
	const words = (...w: string[]) => {
		const at = h.put(...w.map((x) => h.chars(x)[0]!), h.type("PSTRING") * H);
		return h.v("UVECTOR", h.ptr(at, w.length));
	};
	const bits = { VILLAIN: 2 ** 25, FIGHTBIT: 2 ** 24, OPENBIT: 2 ** 29, ONBIT: 2 ** 31, RSEENBIT: 1, RLIGHTBIT: 2 };
	for (const [n, b] of Object.entries(bits)) h.global(n, h.v("FIX", b));
	h.global("TROLL-FLAG", over.flag ? h.v("ATOM", h.atom("T")) : no);

	const passage = h.vec("ROOM", id("PASS1"), h.str("Long."), h.str("East-West Passage"), h.vec("EXIT"), h.list(), no, h.v("FIX", 0), h.list());
	const cexit = h.vec("CEXIT", h.v("ATOM", h.atom("TROLL-FLAG")), passage, h.str("The troll fends you off with a menacing gesture."), no);
	const room = h.vec("ROOM", id("MTROL"), h.str("Long."), h.str("The Troll Room"), h.vec("EXIT", id("NORTH"), cexit), h.list(), no, h.v("FIX", over.glows ? 3 : 1), h.list());
	const thing = (name: string, word: string, flags: number, contents: [number, number], at: [number, number], ...props: [number, number][]) =>
		h.vec("OBJECT", words(word), words(), h.str(name), h.v("FIX", flags), no, contents, no, at, h.list(...props));
	const axe = thing("bloody axe", "AXE", 0, h.list(), no);
	const troll = thing("troll", "TROLL", bits.VILLAIN, h.list(axe), over.troll ? room : no, h.v("ATOM", h.atom("OSTRENGTH")), h.v("FIX", 2));
	const lamp = thing("lamp", "LAMP", over.lamp ? bits.ONBIT : 0, h.list(), no);
	const self = thing("cretin", "ME", 0, h.list(), no);
	h.words[(room[1] % H) + 9] = over.troll ? h.list(troll)[1] : 0;
	h.global("VILLAINS", h.list(troll));
	const me = h.vec("ADV", room, h.list(lamp), h.v("FIX", 35), no, self, no, h.v("FIX", 0), h.v("FIX", 0));
	h.global("WINNER", me);
	h.global("PLAYER", me);
	h.global("ACTORS", h.list(me));
	h.global("HERE", room);
	h.global("MOVES", h.v("FIX", 12));
	h.global("OWED", h.v("FIX", 2 ** 36 - 5));
	h.global("GREETING", h.list(h.str("Hello, sailor!"), h.v("FIX", 7)));
	return h.words;
}

test("MDL's values are read by its own type table", () => {
	const mdl = Mdl.find(world({ flag: false, troll: true }))!;
	assert.equal(mdl.types[mdl.types.indexOf("ROOM")], "ROOM");
	const print = (n: string, depth = 1) => mdl.print(mdl.global(n)!, depth);
	assert.equal(print("MOVES"), "12");
	assert.equal(print("OWED"), "-5");
	assert.equal(print("TROLL-FLAG"), "<>");
	assert.equal(print("GREETING"), '("Hello, sailor!" 7)');
	assert.match(print("HERE"), /^#ROOM \[#PSTRING "MTROL" "Long\." "The Troll Room"/);
	// The troll, by path: the first of VILLAINS, then his name.
	const villains = JSON.stringify(["globals", mdl.globals().find((g) => g.label === "VILLAINS")!.key, "0"]);
	const view = browseObjects(mdl, [], { globals: false, open: [villains, villains.replace("]", ',"3"]')] });
	assert.equal(view.opened[villains]?.[2]?.text, '"troll"');
	assert.equal(view.opened[villains.replace("]", ',"3"]')], null);
});

test("a room is lit as LIT? has it: by itself, or by the lamp in your hands", () => {
	const light = (over: { lamp?: boolean; glows?: boolean }) =>
		Object.fromEntries(zorkState(Mdl.find(world({ flag: false, troll: true, ...over }))!)!.rooms.map((r) => [r.id, [r.lit, r.litBy]]));
	assert.deepEqual(light({}), { MTROL: [false, null], PASS1: [false, null] });
	assert.deepEqual(light({ lamp: true }), { MTROL: [true, "lamp"], PASS1: [false, null] });
	assert.deepEqual(light({ lamp: true, glows: true }), { MTROL: [true, null], PASS1: [false, null] });
});

test("no MDL in memory is null, not a guess", () => {
	assert.equal(Mdl.find(new Float64Array(262144).fill(NaN)), null);
	assert.equal(Mdl.find(new Float64Array(262144)), null);
});

test("Zork's state, and the troll beside his flag", () => {
	const read = (flag: boolean, troll: boolean) => zorkState(Mdl.find(world({ flag, troll }))!)!;
	const z = read(false, true);
	assert.equal(z.here?.name, "The Troll Room");
	assert.deepEqual(z.here?.objects, ["troll"]);
	assert.deepEqual(z.here?.exits, [{ direction: "NORTH", to: "PASS1", flag: "TROLL-FLAG", door: null, open: false, refusal: "The troll fends you off with a menacing gesture." }]);
	assert.deepEqual(z.actors[0]?.carrying, ["lamp"]);
	assert.deepEqual(z.villains[0]?.carrying, ["bloody axe"]);
	assert.equal(z.guards[0]?.agree, true);
	assert.equal(read(true, false).guards[0]?.agree, true);
	// He is gone, and the exits still believe in him.
	const bug = read(false, false);
	assert.deepEqual([bug.guards[0]?.flagClear, bug.guards[0]?.villainClear, bug.guards[0]?.agree], [false, true, false]);
});
