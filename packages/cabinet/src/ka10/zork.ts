/**
 * Zork, read out of its own memory: where everyone is, what they carry, and what each way out of
 * the room asks before it lets you through. The slots are in the order LCF; DEFS gives them, and
 * the names of flags are the game's own globals. Nothing is written.
 *
 * TROLL-FLAG is true when the troll is out of the way. The room's exits ask the flag, not the
 * troll, so the two can disagree; `guards` reports both.
 */
import { hasBit, left, type Mdl, type MdlValue, right, signed } from "./mdl.js";

export type ZorkThing = { id: string; roomId: string; name: string; words: string[]; room: string | null; inside: string | null; contents: string[] };

export type ZorkActor = { id: string; name: string; room: string | null; roomId: string; carrying: string[]; score: number; strength: number; winner: boolean };

export type ZorkExit = {
	direction: string;
	/** The room's ID; null where there is only an answer. */
	to: string | null;
	/** The flag a conditional exit asks, and whether it lets you through now. */
	flag: string | null;
	/** The thing that is a door here. */
	door: string | null;
	open: boolean | null;
	refusal: string | null;
};

export type ZorkVillain = { name: string; room: string | null; roomId: string; here: boolean; /** Out of sight: the thief on his rounds, whose room is in his demon's record. */ unseen: boolean; strength: number | null; out: boolean; fighting: boolean; carrying: string[]; loot: string[] };

export type ZorkGuard = {
	flag: string;
	villain: string;
	/** What the exits believe: the way is clear. */
	flagClear: boolean;
	/** What is so: the villain is gone from the room, or out cold. */
	villainClear: boolean;
	agree: boolean;
};

export type ZorkState = {
	here: { id: string; name: string; objects: string[]; exits: ZorkExit[] } | null;
	moves: number;
	deaths: number;
	score: number;
	scoreMax: number;
	actors: ZorkActor[];
	/** Actors in the game whose pages are not in core, so not listed. */
	actorsAway: number;
	villains: ZorkVillain[];
	guards: ZorkGuard[];
	/** The rooms and things whose pages are in core. The rest are in the game, but not touched yet. */
	rooms: {
		id: string;
		name: string;
		seen: boolean;
		/** You could see in it now: by its own light, or by something burning in it or carried there. */
		lit: boolean;
		/** What lights a room that has no light of its own; null when it has, or is dark. */
		litBy: string | null;
	}[];
	things: ZorkThing[];
	/** Every flag an exit asks, and every door: true when it lets you by. */
	flags: Record<string, boolean>;
	doors: Record<string, boolean>;
};

const ROOM = { id: 0, name: 2, exits: 3, objects: 4, bits: 6 };
const ACTOR = { room: 0, objects: 1, score: 2, self: 4, strength: 6 };
const AWAY = "a room not in core yet";
const HACK = { loot: 1, room: 3, self: 4 };
const THING = { names: 0, name: 2, flags: 3, contents: 5, inside: 6, room: 7, props: 8 };
/** The flag each villain's death sets, and the room whose exits ask it (LCF; DUNG). */
const GUARDS = [{ flag: "TROLL-FLAG", villain: "TROLL", room: "MTROL" }];

export function zorkState(mdl: Mdl): ZorkState | null {
	const winner = mdl.global("WINNER");
	const here = mdl.global("HERE");
	if (!winner || here?.type !== "ROOM" || winner.prim !== "VECTOR") return null;

	const slot = (v: MdlValue, i: number) => mdl.value(right(v.word) + 2 * i);
	// The names of ADV and OBJECT may be on a page not in core; the values' own types always serve.
	const thing = slot(winner, ACTOR.self).type;
	const same = (a: MdlValue | null, b: MdlValue | null) => !!a && !!b && right(a.word) === right(b.word);
	const text = (v: MdlValue) => (mdl.string(v) ?? "").replace(/\s+/g, " ").trim();
	const word = (v: MdlValue) => wordOf(v.word);
	const fix = (name: string) => signed(mdl.global(name)?.word ?? 0);
	const bit = (name: string) => mdl.global(name)?.word ?? 0;
	const roomId = (v: MdlValue) => (v.type === "ROOM" ? word(slot(v, ROOM.id)) : "");
	const roomName = (v: MdlValue) => (v.type === "ROOM" ? (mdl.inCore(right(v.word)) ? text(slot(v, ROOM.name)) || "a room with no name" : AWAY) : null);
	const thingName = (v: MdlValue) => text(slot(v, THING.name));
	const names = (v: MdlValue) => (mdl.items(v) ?? []).filter((o) => o.type === thing).map(thingName).filter(Boolean);
	const prop = (v: MdlValue, name: string) => {
		const list = mdl.items(slot(v, THING.props)) ?? [];
		for (let i = 0; i + 1 < list.length; i += 2) if (mdl.atomName(list[i]!.word) === name) return list[i + 1]!;
		return null;
	};

	const all = references(mdl, thing);
	const cast = (mdl.items(mdl.global("ACTORS") ?? winner) ?? []).filter((a) => a.type === winner.type);
	for (const a of [mdl.global("PLAYER"), winner]) if (a?.type === winner.type && !cast.some((b) => same(a, b))) cast.unshift(a);
	const actors = cast.filter((a) => mdl.inCore(right(a.word)));
	const robber = mdl.global("ROBBER-DEMON");

	const exits = waysOut(mdl, here);

	const villains = all.things
		.filter((t) => hasBit(slot(t, THING.flags).word, bit("VILLAIN")) && prop(t, "OSTRENGTH"))
		.map((t): ZorkVillain & { word: string } => {
			const strength = signed(prop(t, "OSTRENGTH")!.word);
			const seen = slot(t, THING.room);
			const rounds = robber?.type === "HACK" && same(slot(robber, HACK.self), t) ? robber : null;
			const unseen = seen.type !== "ROOM" && !!rounds;
			const at = unseen ? slot(rounds!, HACK.room) : seen;
			return {
				unseen,
				loot: rounds ? names(slot(rounds, HACK.loot)) : [],
				word: word(mdl.items(slot(t, THING.names))?.[0] ?? t),
				name: thingName(t),
				room: roomName(at),
				roomId: roomId(at),
				here: same(at, here),
				strength,
				out: strength < 0,
				fighting: hasBit(slot(t, THING.flags).word, bit("FIGHTBIT")),
				carrying: names(slot(t, THING.contents)),
			};
		});

	// LIT? and LFCN (LCF; UTIL): what is on, here or in what is open or can be seen through, or in an actor's hands.
	const is = (o: MdlValue, name: string) => hasBit(slot(o, THING.flags).word, bit(name));
	const burning = (list: MdlValue, deep = 0): string | null => {
		for (const o of mdl.items(list) ?? []) {
			if (o.type !== thing || !mdl.inCore(right(o.word))) continue;
			if (is(o, "ONBIT")) return thingName(o) || "something";
			if (is(o, "OVISON") && (is(o, "OPENBIT") || is(o, "TRANSBIT"))) for (const c of mdl.items(slot(o, THING.contents)) ?? []) if (c.type === thing && is(c, "ONBIT")) return thingName(c) || "something";
			const actor = is(o, "ACTORBIT") && deep < 4 ? prop(o, "OACTOR") : null;
			const his = actor?.type === winner.type ? burning(slot(actor, ACTOR.objects), deep + 1) : null;
			if (his) return his;
		}
		return null;
	};
	const player = mdl.global("PLAYER");
	const always = mdl.global("ALWAYS-LIT");
	const light = (r: MdlValue): { lit: boolean; litBy: string | null } => {
		if (hasBit(slot(r, ROOM.bits).word, bit("RLIGHTBIT"))) return { lit: true, litBy: null };
		let by = burning(slot(r, ROOM.objects));
		if (!by && same(r, here)) {
			by = burning(slot(winner, ACTOR.objects));
			if (!by && player && !same(player, winner) && same(slot(player, ACTOR.room), here)) by = burning(slot(player, ACTOR.objects));
		}
		return { lit: !!by || (!!always && always.type !== "FALSE"), litBy: by };
	};

	const guards: ZorkGuard[] = [];
	for (const g of GUARDS) {
		const v = villains.find((x) => x.word === g.villain);
		const flag = mdl.global(g.flag);
		if (!v || !flag) continue;
		const flagClear = flag.type !== "FALSE";
		const villainClear = v.roomId !== g.room || v.out;
		// He is in some room, but which is not in core: no verdict.
		if (v.room === AWAY) continue;
		guards.push({ flag: g.flag, villain: v.name, flagClear, villainClear, agree: flagClear === villainClear });
	}

	const flags: Record<string, boolean> = {}, doors: Record<string, boolean> = {};
	for (const e of all.rooms.flatMap((r) => waysOut(mdl, r))) {
		if (e.flag) flags[e.flag] = !!e.open;
		else if (e.door) doors[e.door] = !!e.open;
	}

	return {
		flags,
		doors,
		here: { id: roomId(here), name: roomName(here) ?? "", objects: names(slot(here, ROOM.objects)), exits },
		moves: fix("MOVES"),
		deaths: fix("DEATHS"),
		score: fix("RAW-SCORE"),
		scoreMax: fix("SCORE-MAX"),
		actorsAway: cast.length - actors.length,
		actors: actors.map((a) => {
			const self = slot(a, ACTOR.self);
			const at = slot(a, ACTOR.room);
			return {
				id: word(mdl.items(slot(self, THING.names))?.[0] ?? self),
				name: thingName(self),
				room: roomName(at),
				roomId: roomId(at),
				carrying: names(slot(a, ACTOR.objects)),
				score: signed(slot(a, ACTOR.score).word),
				strength: signed(slot(a, ACTOR.strength).word),
				winner: same(a, winner),
			};
		}),
		villains: villains.map(({ word: _, ...v }) => v),
		guards,
		rooms: all.rooms
			.map((r) => ({ id: roomId(r), name: roomName(r) ?? "", seen: hasBit(slot(r, ROOM.bits).word, bit("RSEENBIT")), ...light(r) }))
			.filter((r) => r.id)
			.sort((a, b) => (a.id < b.id ? -1 : 1)),
		things: all.things
			.map((t) => {
				const can = slot(t, THING.inside);
				return {
					id: word(mdl.items(slot(t, THING.names))?.[0] ?? t),
					name: thingName(t),
					roomId: roomId(slot(t, THING.room)),
					words: (mdl.items(slot(t, THING.names)) ?? []).map(word),
					room: roomName(slot(t, THING.room)),
					inside: can.type === thing ? thingName(can) || null : null,
					contents: names(slot(t, THING.contents)),
				};
			})
			.filter((t) => t.name)
			.sort((a, b) => (a.name < b.name ? -1 : 1)),
	};
}

/** The ways out of a room, each with what it asks and whether it lets you by now. */
function waysOut(mdl: Mdl, room: MdlValue): ZorkExit[] {
	const slot = (v: MdlValue, i: number) => mdl.value(right(v.word) + 2 * i);
	const text = (v: MdlValue) => (mdl.string(v) ?? "").replace(/\s+/g, " ").trim();
	const roomId = (v: MdlValue) => (v.type === "ROOM" ? wordOf(slot(v, ROOM.id).word) : "");
	const exits: ZorkExit[] = [];
	const ways = mdl.items(slot(room, ROOM.exits)) ?? [];
	for (let i = 0; i + 1 < ways.length; i += 2) {
		const way = ways[i + 1]!;
		// A list can run onto a page that is not in core.
		if (!way.word) break;
		const e: ZorkExit = { direction: wordOf(ways[i]!.word), to: null, flag: null, door: null, open: null, refusal: null };
		if (way.type === "ROOM") Object.assign(e, { to: roomId(way), open: true });
		else if (way.type === "CEXIT") {
			const atom = slot(way, 0);
			const v = mdl.valueOf(atom);
			Object.assign(e, { to: roomId(slot(way, 1)), flag: mdl.atomName(atom.word), open: !!v && v.type !== "FALSE", refusal: text(slot(way, 2)) || null });
		} else if (way.type === "DOOR") {
			const a = slot(way, 1);
			e.to = roomId(right(a.word) === right(room.word) ? slot(way, 2) : a);
			e.door = wordOf(mdl.items(slot(slot(way, 0), THING.names))?.[0]?.word ?? 0) || null;
			e.open = hasBit(slot(slot(way, 0), THING.flags).word, mdl.global("OPENBIT")?.word ?? 0);
			e.refusal = text(slot(way, 3)) || null;
		} else Object.assign(e, { open: false, refusal: text(way) || null });
		exits.push(e);
	}
	return exits;
}

/** Every room in core with its exits, to compare with the source's (scripts/zork-rooms.mjs); `away` when some of them are not. */
export function zorkRooms(mdl: Mdl): { id: string; away: boolean; exits: { way: string; to: string | undefined; flag: string | undefined }[] }[] {
	return references(mdl, "OBJECT")
		.rooms.map((r) => {
			const list = mdl.value(right(r.word) + 2 * ROOM.exits);
			const exits = waysOut(mdl, r).map((e) => ({ way: e.direction, to: e.to ?? undefined, flag: e.flag ?? undefined }));
			return { id: wordOf(mdl.value(right(r.word)).word), away: exits.length * 2 !== (0o1000000 - left(list.word)) / 2, exits };
		})
		.filter((r) => r.id);
}

/** Up to five characters in one word: room IDs, and the words the parser knows. */
function wordOf(w: number): string {
	let s = "";
	for (let i = 0; i < 5; i++) {
		const c = Math.floor(w / 2 ** (29 - 7 * i)) % 128;
		if (c > 32) s += String.fromCharCode(c);
	}
	return s;
}

/** Every room and object something in core points to. The game's own lists stop at a page not in core. */
function references(mdl: Mdl, thing: string): { rooms: MdlValue[]; things: MdlValue[] } {
	const codes = { rooms: mdl.types.indexOf("ROOM"), things: mdl.types.indexOf(thing) };
	const found = { rooms: new Map<number, MdlValue>(), things: new Map<number, MdlValue>() };
	const w = mdl.words;
	for (let a = 0; a + 1 < w.length; a++) {
		const code = Math.floor(w[a]! / 0o1000000);
		const kind = code === codes.rooms ? "rooms" : code === codes.things ? "things" : null;
		if (!kind) continue;
		const v = mdl.value(a);
		const size = kind === "rooms" ? 0o777760 : 0o777756;
		if (Math.floor(v.word / 0o1000000) === size && mdl.inCore(right(v.word))) found[kind].set(right(v.word), v);
	}
	return { rooms: [...found.rooms.values()], things: [...found.things.values()] };
}
