// Zork's rooms, exits and things out of its MDL source, as typed objects: reads LCF; DUNG the way
// MDL would and runs the few constructors it is written with (LCF; MAKSTR), so an exit kept in a
// variable or a door two rooms share comes out as the game has it.
//
//   node scripts/zork-rooms.mjs [--from ~/git/its/src/lcf/dung.356] [--core job.f64]
//
// Writes src/zork/dungeon.ts. --core also compares every room in a dump of Zork's memory (a
// Float64Array of 262144 words, NaN where a page is not in core) with what the source says.
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cab = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const text = readFileSync(arg("--from", `${homedir()}/GroundUp/git/its/src/lcf/dung.356`), "latin1");

// The reader: atoms are { atom }, forms { form, line }, lists and vectors arrays, `,X` { global: X }.
let at = 0, line = 1;
const next = () => (text[at] === "\n" && line++, text[at++]);
const DELIMITER = /[\s<>()[\]{}",;']/;
function space() {
	while (at < text.length && /[\s\0\x0c\x1b]/.test(text[at])) next();
}
function read() {
	space();
	if (at >= text.length) return undefined;
	const c = next();
	const start = line;
	const until = (close) => {
		const out = [];
		for (;;) {
			space();
			if (at >= text.length) throw new Error(`no ${close} for line ${start}`);
			if (text[at] === close) return next(), out;
			if (text[at] === "!" && text[at + 1] === close) return next(), next(), out;
			const x = read();
			if (x !== COMMENT) out.push(x);
		}
	};
	if (c === ";") return read(), COMMENT;
	if (c === "'" || c === "%") return read();
	if (c === "<") return { form: until(">"), line: start };
	if (c === "(") return until(")");
	if (c === "[") return until("]");
	if (c === "{") return until("}");
	if (c === '"') {
		let s = "";
		while (text[at] !== '"') s += text[at] === "\\" ? (next(), next()) : next();
		return next(), s;
	}
	if (c === "," || c === ".") {
		const x = read();
		return c === "," ? { global: x.atom } : { local: x.atom };
	}
	if (c === "#") {
		const type = read().atom;
		return { type, value: read() };
	}
	if (c === "!" && text[at] === "\\") return next(), { char: next() };
	if (c === "!" && /[[<]/.test(text[at])) return read();
	if (c === "\\" && /\s/.test(text[at])) return COMMENT; // a page mark
	let s = c === "\\" ? next() : c;
	while (at < text.length && !DELIMITER.test(text[at])) s += text[at] === "\\" ? (next(), next()) : next();
	if (/^[+-]?\d+\.?$/.test(s)) return Number(s);
	return { atom: s.replace(/!-.*/, "") };
}
const COMMENT = Symbol("comment");

// The evaluator: only what builds the dungeon.
const globals = new Map(), ways = new Map(), rooms = new Map(), things = new Map();
let region = "";
const room = (id) => rooms.get(id) ?? (rooms.set(id, { id }), rooms.get(id));
const thing = (id) => things.get(id) ?? (things.set(id, { id }), things.get(id));
const clean = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : undefined);
const atom = (x) => x?.atom && x.atom !== "T" ? x.atom : undefined;
const props = (list) => Object.fromEntries(Array.from({ length: (list?.length ?? 0) >> 1 }, (_, i) => [list[2 * i].atom, list[2 * i + 1]]));
const bits = (x) => (x?.sum ?? (x === undefined || typeof x === "number" ? [] : [x])).map((b) => b.unset).filter(Boolean);

const FORMS = {
	SETG: (name, v) => (globals.set(name.atom, v), v),
	"+": (...l) => ({ sum: l.flatMap((x) => x?.sum ?? [x]) }),
	"GET-OBJ": (id) => ({ thing: thing(id).id }),
	"GET-ROOM": (id) => ({ room: room(id).id }),
	"ADD-DIRECTIONS": (...l) => l.forEach((w) => ways.set(w, w)),
	DSYNONYM: (w, ...l) => l.forEach((x) => ways.set(x, w)),
	CEXIT: (flag, to, says, starts, code) => ({ flag: flag.atom ?? flag, to: room(to).id, starts: starts?.atom === "T", says: clean(says) || undefined, code: atom(code) }),
	DOOR(id, a, b, says, code) {
		// A door is made once: the second DOOR between the same two rooms is the first one again.
		for (const r of [a, b]) {
			const made = rooms.get(r)?.exits?.find((e) => e.door === id);
			if (made) return made.made;
		}
		return { door: thing(id).id, a: room(a).id, b: room(b).id, says: clean(says) || undefined, code: atom(code) };
	},
	EXIT(...pairs) {
		const out = [];
		for (let i = 0; i + 1 < pairs.length; i += 2) {
			const way = ways.get(pairs[i]);
			if (way && way !== "#!#!#") out.push([way, pairs[i + 1]]);
		}
		return out;
	},
	ROOM(id, _long, name, exits, objects, code, flags, more) {
		const p = props(more);
		Object.assign(room(id), {
			name: clean(name) ?? "", region, line: this.line,
			exits: exits.map(([way, x]) => {
				if (typeof x === "string") return { way, to: room(x).id };
				if (x.type === "NEXIT") return { way, says: clean(x.value.value ?? x.value) || undefined };
				if (x.door) return { way, to: x.a === id ? x.b : x.a, door: x.door, says: x.says, code: x.code, made: x };
				return { way, to: x.to, flag: x.flag, starts: x.starts, says: x.says, code: x.code };
			}),
			things: (objects ?? []).map((o) => o.thing),
			bits: bits(flags ?? { unset: "RLANDBIT" }).map((b) => b.replace(/^R|BIT$/g, "")),
			value: p.RVAL, code: atom(code),
		});
		return { room: id };
	},
	OBJECT(names, adjectives, name, flags, code, contents, more) {
		const p = props(more);
		Object.assign(thing(names[0]), {
			name: clean(name) ?? "", line: this.line, words: names.slice(1), adjectives, bits: bits(flags).map((b) => b.replace(/BIT$/, "")),
			contents: (contents ?? []).map((o) => o.thing), code: atom(code), find: p.OFVAL, trophy: p.OTVAL, size: p.OSIZE, capacity: typeof p.OCAPAC === "number" ? p.OCAPAC : undefined,
		});
		return { thing: names[0] };
	},
	/** A thing put in a room by hand, inside a room's own list or not. */
	PUT(what, slot, where) {
		if (what?.thing && slot?.unset === "OROOM" && where?.room) (room(where.room).puts ??= []).push(what.thing);
		return what;
	},
	GOBJECT(_bit, ...rest) {
		return FORMS.OBJECT.apply(this, rest);
	},
};
FORMS.PSETG = FORMS.SETG;

function evaluate(x) {
	if (Array.isArray(x)) return x.map(evaluate);
	if (x?.global) return globals.has(x.global) ? globals.get(x.global) : { unset: x.global };
	if (x?.type) return { type: x.type, value: evaluate(x.value) };
	if (!x?.form) return x;
	if (!x.form.length) return undefined; // <>, false
	const f = FORMS[x.form[0].atom];
	const args = x.form.slice(1).map(evaluate);
	return f ? f.apply(x, args) : undefined;
}

for (;;) {
	space();
	const mark = text.slice(at, at + 60).match(/^;\s*"SUBTITLE ([^"]+)"/);
	if (mark) region = mark[1];
	const x = read();
	if (x === undefined) break;
	if (x !== COMMENT) evaluate(x);
}

const all = { rooms: [...rooms.values()].map(({ exits, puts = [], ...r }) => ({ ...r, things: [...new Set([...(r.things ?? []), ...puts])], exits: exits?.map(({ made, ...e }) => e) })), things: [...things.values()] };
const undefinedRooms = all.rooms.filter((r) => !r.exits), undefinedThings = all.things.filter((t) => t.name === undefined);
if (undefinedRooms.length || undefinedThings.length) console.log("named but never defined:", ...[...undefinedRooms, ...undefinedThings].map((x) => x.id));
const dungeon = { rooms: all.rooms.filter((r) => r.exits).sort((a, b) => a.line - b.line), things: all.things.filter((t) => t.name !== undefined).sort((a, b) => a.line - b.line) };

const exits = dungeon.rooms.flatMap((r) => r.exits);
console.log(`${dungeon.rooms.length} rooms, ${dungeon.things.length} things, ${exits.length} exits: ${exits.filter((e) => e.flag).length} ask a flag, ${exits.filter((e) => e.door).length} are doors, ${exits.filter((e) => !e.to).length} only answer`);
console.log(`points: ${dungeon.rooms.filter((r) => !r.bits.includes("ENDGAME")).reduce((n, r) => n + (r.value ?? 0), 0)} for rooms, ${dungeon.things.reduce((n, t) => n + (t.find ?? 0) + (t.trophy ?? 0), 0)} for things`);

const lines = (l) => l.map((x) => `\t\t${JSON.stringify(x)},`).join("\n");
writeFileSync(join(cab, "src/zork/dungeon.ts"), `/** Generated by scripts/zork-rooms.mjs from LCF; DUNG 356. Do not edit: what people add goes in zork/map.yml. */
import type { Dungeon } from "./types.js";

export const DUNGEON: Dungeon = {
	rooms: [
${lines(dungeon.rooms)}
	],
	things: [
${lines(dungeon.things)}
	],
};
`);

if (arg("--core")) {
	const { Mdl, right } = await import(join(cab, "dist/ka10/mdl.js"));
	const { zorkRooms } = await import(join(cab, "dist/ka10/zork.js"));
	const b = readFileSync(arg("--core"));
	const inCore = zorkRooms(Mdl.find(new Float64Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))));
	let bad = 0, checked = 0;
	for (const r of inCore) {
		if (r.id === "!") continue; // where the null exit goes, the exit of a room with none
		const s = dungeon.rooms.find((x) => x.id === r.id);
		const have = r.exits.filter((e) => e.way !== "#!#!#");
		// A room's list of exits, or one of them, may be on a page not in core: null, or no way.
		if (r.away || have.some((e) => !e.way)) continue;
		checked += 1;
		const same = s && s.exits.length === have.length && have.every((e, i) => e.way === s.exits[i].way && (e.to === "" || e.to === s.exits[i].to) && e.flag === s.exits[i].flag);
		if (!same) (bad += 1), console.log(`${r.id}: source ${JSON.stringify(s?.exits)} | core ${JSON.stringify(have)}`);
	}
	console.log(`${checked} rooms wholly in core, ${bad} differ from the source`);
}
