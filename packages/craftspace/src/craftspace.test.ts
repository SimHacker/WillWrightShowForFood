import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Catalog } from "@wwsff/catalog";
import { loadCatalog } from "@wwsff/catalog/node";
import { Magnet, score, catalogCollection, spacecraftCollection, facetCounts, type Thing } from "./index.js";
import { readSpaceCraft } from "./node.js";

const thing = (over: Partial<Thing> = {}): Thing => ({ id: "t", title: "", pictures: [], facets: {}, text: [], links: [], ...over });
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test("a search scores each of its words by its best match, averaged", () => {
	const pies = thing({ title: "Pie Menus for NeWS" });
	assert.equal(score("pie menus", pies), 1);
	assert.equal(score("pie zork", pies), 0.5);
	assert.equal(score("", pies), 0);
	// A word inside a longer word matches: "menu" is in "menus".
	assert.equal(score("menu", pies), 1);
	// Same length, five letters or more, one letter different: 0.85.
	near(score("menas", pies), 0.85);
	// Shorter than five letters, a one-letter difference doesn't count.
	assert.equal(score("pia", pies), 0);
});

test("facet values are words a search can match", () => {
	const zork = thing({ title: "Zork", facets: { machine: ["pdp10"], system: ["its"], year: ["1977"] } });
	assert.equal(score("pdp10", zork), 1);
	assert.equal(score("its 1977", zork), 1);
});

test("a magnet pulls a matching thing in its ring by its strength", () => {
	const m = new Magnet("m", "pie menus", {}, { x: 0, y: 0 });
	const f = m.force(thing({ title: "pie menus" }), { x: 100, y: 0 });
	near(f.x, -15);
	near(f.y, 0);
	// Past its radius, nothing.
	assert.deepEqual(m.force(thing({ title: "pie menus" }), { x: 600, y: 0 }), { x: 0, y: 0 });
});

test("a magnet pushes a thing that doesn't match away, only close by", () => {
	const m = new Magnet("m", "pie menus");
	const f = m.force(thing({ title: "zork" }), { x: 5, y: 0 });
	near(f.x, 10);
	assert.deepEqual(m.force(thing({ title: "zork" }), { x: 50, y: 0 }), { x: 0, y: 0 });
	// Pulled by another magnet, it is deflected more gently, closer in.
	near(m.force(thing({ title: "zork" }), { x: 5, y: 0 }, true).x, 2);
	assert.deepEqual(m.force(thing({ title: "zork" }), { x: 8, y: 0 }, true), { x: 0, y: 0 });
});

test("a hole's negative strength pushes out, and an orbit pushes sideways", () => {
	const m = new Magnet("m", "pie", { holeRadius: 50, orbitForce: 5, orbitWidth: 10 });
	const pie = thing({ title: "pie" });
	near(m.force(pie, { x: 20, y: 0 }).x, 15); // inside the hole: holeStrength -15, so away
	// Just past the hole's edge, in the orbit band (45 to 55): the ring pulls in, the orbit
	// pushes sideways, by sin of how far across the band it is.
	const f = m.force(pie, { x: 52, y: 0 });
	near(f.x, -15);
	near(Math.abs(f.y), 5 * Math.sin(0.7 * Math.PI));
	// Exactly on the edge the ring's force is 0, as in SpaceCraft.
	near(m.force(pie, { x: 50, y: 0 }).x, 0);
});

test("a magnet's scores are kept until its search changes", () => {
	const m = new Magnet("m", "forth");
	const t = thing({ title: "Forth" });
	assert.equal(m.score(t), 1);
	assert.ok(m.pulls(t));
	m.search = "lisp";
	assert.equal(m.score(t), 0);
	assert.ok(!m.pulls(t));
});

test("catalog entries become things: their tags, their folders' titles, what they open", () => {
	const c = new Catalog().add({
		folders: [{ path: "games", title: "Games" }, { path: "people/david-crane", title: "David Crane" }],
		entries: [
			{ id: "lcp", title: "Little Computer People", path: "games/simulations/lcp", also: ["people/david-crane"], picture: "/pictures/lcp.png", tags: { year: 1985, machine: "apple2" }, runs: { disk: "lcp.dsk" }, description: "A person in a house" },
			{ id: "off", title: "Not yet", path: "games/off", enabled: false }
		]
	});
	const col = catalogCollection(c, { origin: "https://hyperties.org" });
	assert.equal(col.things.length, 1);
	const [lcp] = col.things;
	assert.equal(lcp!.opens, "https://hyperties.org/machine/games/simulations/lcp/");
	assert.equal(lcp!.pictures[0]!.url, "https://hyperties.org/pictures/lcp.png");
	assert.deepEqual(lcp!.facets.folder, ["Games", "Simulations", "People", "David Crane"]);
	assert.deepEqual(lcp!.facets.machine, ["apple2"]);
	assert.equal(lcp!.date, "1985");
	assert.equal(score("david crane", lcp!), 1);
	assert.equal(catalogCollection(c, { all: true }).things.length, 2);
});

test("the Machine Room's own catalog is a collection, and magnets find things in it", () => {
	const here = dirname(fileURLToPath(import.meta.url));
	const catalog = loadCatalog([join(here, "../../cabinet")]);
	const col = catalogCollection(catalog);
	// The catalog files alone; the page adds an entry per Apple app (APPS.yml) on top.
	assert.ok(col.things.length > 60, `only ${col.things.length} things`);
	const ids = new Set(col.things.map((t) => t.id));
	assert.equal(ids.size, col.things.length, "ids are unique");
	assert.ok(col.things.filter((t) => t.pictures.length).length > 50, "most have pictures");
	const facets = facetCounts(col.things);
	assert.ok(facets.machine && Object.keys(facets.machine).length >= 3);
	const pies = new Magnet("pies", "pie menus");
	assert.ok(col.things.some((t) => pies.pulls(t)), "something has pie menus");
	const sparc = new Magnet("sparc", "sparc");
	assert.ok(col.things.filter((t) => sparc.pulls(t)).length > 20);
});

test("SpaceCraft's item folders read as a collection", () => {
	const dir = mkdtempSync(join(tmpdir(), "craftspace-"));
	writeFileSync(join(dir, "collection.json"), JSON.stringify({ id: "scifi", title: "Science Fiction" }));
	mkdirSync(join(dir, "items/galaxy-1951"), { recursive: true });
	writeFileSync(join(dir, "items/galaxy-1951/item.json"), JSON.stringify({ id: "galaxy-1951", title: "Galaxy, February 1951", creator: "H. L. Gold", date: "1951-02-01T00:00:00Z", subject: ["science fiction", "magazines"], downloads: 1234, mediatype: "texts" }));
	writeFileSync(join(dir, "items/galaxy-1951/cover.jpg"), "");
	const col = readSpaceCraft(dir);
	assert.equal(col.title, "Science Fiction");
	const [g] = col.things;
	assert.equal(g!.pictures[0]!.url, "items/galaxy-1951/cover.jpg");
	assert.deepEqual(g!.facets.year, ["1951"]);
	assert.equal(g!.popularity, 1234);
	assert.equal(g!.opens, "https://archive.org/details/galaxy-1951");
	assert.equal(score("science fiction", g!), 1);
	// The Archive's fields can be lists or numbers.
	const odd = spacecraftCollection({ id: "x" }, [{ item: { id: "n", title: ["Nineteen", "Eighty-Four"], creator: 1984, description: ["a", "b"], downloads: "12" } }]).things[0]!;
	assert.equal(odd.title, "Nineteen; Eighty-Four");
	assert.deepEqual(odd.facets.creator, ["1984"]);
	assert.equal(odd.popularity, 12);
});

test("a space settles its things around magnets for a facet, the same way every time", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 30 }, (_, i) => thing({ id: `t${i}`, title: `thing ${i}`, facets: { machine: [i % 3 === 0 ? "pdp7" : i % 3 === 1 ? "sparc" : "apple2"] } }));
	const run = () => {
		const s = new Space(things);
		s.magnetsFor("machine");
		const steps = s.settle(3000);
		return { s, steps };
	};
	const { s, steps } = run();
	assert.equal(s.magnets.length, 3);
	assert.ok(steps < 3000, "it settles");
	// Each thing ends nearer its own machine's magnet than the others'.
	for (const b of s.bodies) {
		const own = s.magnets.find((m) => m.search === b.thing.facets.machine![0])!;
		const dOwn = Math.hypot(b.x - own.position.x, b.y - own.position.y);
		for (const m of s.magnets) if (m !== own) assert.ok(dOwn < Math.hypot(b.x - m.position.x, b.y - m.position.y), `${b.thing.id} is nearest its own magnet`);
	}
	// Deterministic: the same inputs, the same arrangement.
	assert.deepEqual(run().s.arrangement(), s.arrangement());
	// An arrangement restores.
	const t = new Space(things);
	t.restore(s.arrangement());
	assert.deepEqual(t.arrangement(), s.arrangement());
	// Nothing overlaps once settled: every pair is apart on at least one axis.
	for (let i = 0; i < s.bodies.length; i++)
		for (let j = i + 1; j < s.bodies.length; j++) {
			const a = s.bodies[i]!, b = s.bodies[j]!;
			const min = (a.size + b.size) / 2 - 0.5;
			assert.ok(Math.abs(a.x - b.x) >= min || Math.abs(a.y - b.y) >= min, `${a.thing.id} and ${b.thing.id} overlap`);
		}
});

test("the world: gravity drops things to the floor, where walls stop them", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 12 }, (_, i) => thing({ id: `g${i}` }));
	const s = new Space(things, { world: { gravity: { x: 0, y: 0.5 }, walls: { on: true, x0: -500, y0: -500, x1: 500, y1: 500, bounce: 0.3 } } });
	for (let i = 0; i < 1500; i++) s.step();
	for (const b of s.bodies) assert.ok(b.y > 200, `${b.thing.id} fell (y ${b.y.toFixed(0)})`);
	for (const b of s.bodies) assert.ok(b.y + b.size / 2 <= 500 + 0.001 && b.x - b.size / 2 >= -500 - 0.001, `${b.thing.id} is inside the walls`);
});

test("the world: wrapping walls send a thing round to the other side", async () => {
	const { Space } = await import("./space.js");
	const s = new Space([thing({ id: "w" })], { world: { walls: { on: true, wrap: true, x0: -100, y0: -100, x1: 100, y1: 100 } } });
	s.poke(s.bodies[0]!, 30, 0);
	for (let i = 0; i < 6; i++) s.step();
	assert.ok(s.bodies[0]!.x < 100 && s.bodies[0]!.x >= -100);
});

test("the world: fizz and a spring home bring a shaken space back, the same way for the same seed", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 16 }, (_, i) => thing({ id: `h${i}` }));
	const run = (seed: number) => {
		const s = new Space(things, { world: { fizz: 0.2, home: 0.02, seed } });
		const homes = s.bodies.map((b) => ({ ...b.home }));
		s.shake(60);
		s.explode({ x: 0, y: 0 }, 80, 2000);
		for (let i = 0; i < 1500; i++) s.step();
		return { s, homes };
	};
	const { s, homes } = run(7);
	s.bodies.forEach((b, i) => assert.ok(Math.hypot(b.x - homes[i]!.x, b.y - homes[i]!.y) < 40, `${b.thing.id} came home`));
	assert.deepEqual(run(7).s.arrangement(), s.arrangement());
	assert.notDeepEqual(run(8).s.arrangement(), s.arrangement());
});

test("diffusion-limited aggregation: wandering things stick to a pinned seed and the crystal grows", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 40 }, (_, i) => thing({ id: `d${i}` }));
	const s = new Space(things, { baseSize: 20, world: { fizz: 3, walls: { on: true, x0: -300, y0: -300, x1: 300, y1: 300, bounce: 1 }, seed: 3 } });
	s.scatter();
	const seed = s.bodies[0]!;
	seed.x = seed.y = 0;
	seed.pinned = true;
	s.aggregate = { on: true, stickiness: 1, magnetSeeds: false };
	for (let i = 0; i < 6000; i++) s.step();
	const stuck = s.bodies.filter((b) => b.stuck).length;
	assert.ok(stuck > 10, `only ${stuck} stuck`);
	// Every stuck thing touches another stuck thing: one connected crystal.
	for (const b of s.bodies.filter((b) => b.stuck && !b.pinned))
		assert.ok(s.bodies.some((o) => o !== b && o.stuck && Math.abs(o.x - b.x) < (o.size + b.size) / 2 + 5 && Math.abs(o.y - b.y) < (o.size + b.size) / 2 + 5), `${b.thing.id} touches the crystal`);
});

test("phones tilted together set gravity", async () => {
	const { tiltGravity } = await import("./world.js");
	const g = tiltGravity([{ tiltX: 90, tiltZ: 0 }, { tiltX: 0, tiltZ: 0 }], 2);
	assert.ok(Math.abs(g.x - 1) < 1e-9 && Math.abs(g.y) < 1e-9);
	assert.deepEqual(tiltGravity([]), { x: 0, y: 0 });
});

test("a facet magnet matches its value exactly, not as words", async () => {
	const { Magnet } = await import("./magnet.js");
	const m = new Magnet("s", "sunos-4-1-3", {}, { x: 0, y: 0 }, "system");
	assert.equal(m.score(thing({ id: "a", facets: { system: ["sunos-4-1-3"] } })), 1);
	assert.equal(m.score(thing({ id: "b", facets: { system: ["sunos-4-1-4"] } })), 0);
	assert.equal(new Magnet("i", "its", {}, { x: 0, y: 0 }, "system").score(thing({ text: ["its own"], facets: { system: ["squeakjs"] } })), 0);
});

test("focus: pointing raises the nearest most, weights fade, selection pins", async () => {
	const { Focus, labelFor } = await import("./focus.js");
	const f = new Focus();
	f.pointAt([{ id: "near", x: 10, y: 0 }, { id: "far", x: 80, y: 0 }, { id: "out", x: 500, y: 0 }], { x: 0, y: 0 }, 100);
	const [a, b] = f.list();
	assert.equal(a!.id, "near");
	assert.equal(b!.id, "far");
	assert.ok(a!.weight > b!.weight && f.weight("out") === 0);
	f.toggle("out");
	for (let i = 0; i < 100; i++) f.step();
	assert.deepEqual(f.list().map((x) => [x.id, x.weight]), [["out", 1]]);
	// Labels: none out of focus, short when barely in it, whole when in focus.
	assert.equal(labelFor("A very long title for an entry in the catalog", 0.05), null);
	assert.ok(labelFor("A very long title for an entry in the catalog", 0.2)!.text.endsWith("…"));
	assert.equal(labelFor("A very long title for an entry in the catalog", 0.9)!.text, "A very long title for an entry in the catalog");
});

test("a view shows some things; the rest shrink to dots outside the magnets' reach", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 20 }, (_, i) => thing({ id: `v${i}`, facets: { machine: [i < 10 ? "sparc" : "pdp7"] } }));
	const s = new Space(things);
	s.setVisible((t) => t.facets.machine![0] === "sparc");
	s.magnetsFor("machine");
	assert.equal(s.magnets.length, 1, "magnets only for what is shown");
	s.settle(3000);
	assert.equal(s.shown().length, 10);
	for (const b of s.bodies.filter((b) => b.hidden)) assert.ok(b.size < 10);
	s.setVisible(null);
	assert.equal(s.shown().length, 20);
});

test("a catalog thing knows every place it is listed in: its folder, its also folders, its saved searches", () => {
	const c = new Catalog().add({
		folders: [{ path: "games", title: "Games" }, { path: "people/david-crane", title: "David Crane", query: { tags: { by: "david-crane" } } }, { path: "machines/apple-ii", title: "Apple ][", query: { tags: { machine: "apple2" } } }],
		entries: [{ id: "lcp", title: "Little Computer People", path: "games/simulations/lcp", also: ["applications"], tags: { by: "david-crane", machine: "apple2" }, runs: { disk: "x" } }]
	});
	const [lcp] = catalogCollection(c).things;
	const places = lcp!.links.filter((l) => l.rel === "in").map((l) => l.url);
	assert.deepEqual(places, ["/machine/games/simulations/", "/machine/applications/", "/machine/people/david-crane/", "/machine/machines/apple-ii/"]);
});

test("presences: an avatar stands on a thing, steers it, hops to another and lands there", async () => {
	const { Space } = await import("./space.js");
	const { Presences } = await import("./presence.js");
	const things = Array.from({ length: 9 }, (_, i) => thing({ id: `p${i}` }));
	const s = new Space(things);
	const ps = new Presences(s);
	const me = ps.add({ id: "me" });
	ps.land(me, "p4");
	const b = s.bodies[4]!;
	const x0 = b.x;
	// Pushing right, as a puck, moves the thing right, with the avatar aboard.
	for (let i = 0; i < 20; i++) {
		ps.pushPuck(me, 1, 0);
		ps.step();
		s.step();
	}
	assert.ok(b.x > x0 + 20, `the thing moved (${(b.x - x0).toFixed(1)})`);
	assert.equal(me.on, "p4");
	// Two avatars pushing the same way move it faster than one; against each other, not at all.
	const t = new Space(things);
	const two = new Presences(t);
	const a1 = two.add({ id: "a1" }), a2 = two.add({ id: "a2" });
	two.land(a1, "p4"), two.land(a2, "p4");
	assert.deepEqual(two.aboard("p4").map((a) => a.id), ["a1", "a2"]);
	two.pushPuck(a1, 1, 0), two.pushPuck(a2, -1, 0), two.step();
	assert.equal(t.bodies[4]!.vx, 0);
	// Hopping to the thing to the right lands there.
	for (let i = 0; i < 200; i++) s.step();
	const target = ps.nextInDirection(me, 1, 0)!;
	assert.ok(target, "something to the right");
	ps.hopTo(me, target);
	assert.equal(me.on, null);
	for (let i = 0; i < 300 && !me.on; i++) {
		ps.step();
		s.step();
	}
	assert.equal(me.on, target.thing.id, "landed where it aimed");
	// Hovering stops it in mid-air.
	ps.jump(me, 1);
	ps.step();
	ps.hover(me, true);
	const at = ps.where(me);
	ps.step();
	assert.deepEqual(ps.where(me), at);
});

test("orbitals: a magnet's things roll in troughs a radius step apart, the inner full before the next, settle in dips and hold still with no spin", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 30 }, (_, i) => thing({ id: `o${i}`, title: "orbit" }));
	const s = new Space(things);
	const m = s.addMagnet("orbit", { x: 0, y: 0 }, { orbitals: 2, spin: 0, snap: true });
	for (let i = 0; i < 1500; i++) s.step();
	const size = s.bodies[0]!.size;
	const r = s.bodies.map((b) => Math.hypot(b.x - m.position.x, b.y - m.position.y));
	// Every thing sits in a trough, at 2, 4 or 6 sizes out: 8 dips in the first, 16 in the second.
	for (const d of r) assert.ok(Math.abs(d / (size * 2) - Math.round(d / (size * 2))) < 0.05, `off its trough at ${d.toFixed(0)}`);
	const count = (k: number) => r.filter((d) => Math.round(d / (size * 2)) === k).length;
	assert.deepEqual([count(1), count(2), count(3)], [8, 16, 6]);
	// No spin: still.
	const before = s.bodies.map((b) => [b.x, b.y]);
	s.step();
	s.bodies.forEach((b, i) => assert.ok(Math.hypot(b.x - before[i]![0]!, b.y - before[i]![1]!) < 0.5));
	// Spin turns them.
	m.params.spin = 0.02;
	for (let i = 0; i < 100; i++) s.step();
	assert.ok(s.bodies.some((b, i) => Math.hypot(b.x - before[i]![0]!, b.y - before[i]![1]!) > 10));
	// Pulled out, the troughs spread.
	m.params.spin = 0;
	m.params.orbitals = 3;
	for (let i = 0; i < 1500; i++) s.step();
	assert.ok(Math.min(...s.bodies.map((b) => Math.hypot(b.x, b.y))) > size * 2.8);
});

test("orbitals without snap: marbles in a smooth trough, one held and moved pushes the others along", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 6 }, (_, i) => thing({ id: `m${i}`, title: "marble" }));
	const s = new Space(things);
	const m = s.addMagnet("marble", { x: 0, y: 0 }, { orbitals: 3, spin: 0, snap: false });
	for (let i = 0; i < 1500; i++) s.step();
	const angle = (b: any) => Math.atan2(b.y, b.x);
	const [held, ...rest] = s.bodies as any[];
	const before = rest.map(angle);
	// Hold one and sweep it around the trough: it shoves the rest.
	held.pinned = true;
	const r = Math.hypot(held.x, held.y);
	for (let i = 0; i < 400; i++) {
		const a = angle(held) + 0.01;
		(held.x = Math.cos(a) * r), (held.y = Math.sin(a) * r);
		s.step();
	}
	assert.ok(rest.some((b, i) => Math.abs(angle(b) - before[i]!) > 0.3), "the others moved");
	for (const a of rest) for (const b of s.bodies) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.size * 0.95, "no two overlap");
	void m;
});

test("magnets are solid: things gather around them, none sits on one", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 24 }, (_, i) => thing({ id: `c${i}`, facets: { machine: [i % 2 ? "a" : "b"] } }));
	const s = new Space(things);
	s.magnetsFor("machine");
	s.settle(3000);
	const mr = s.o.baseSize * s.o.magnetBody;
	for (const b of s.bodies)
		for (const m of s.magnets) assert.ok(Math.hypot(b.x - m.position.x, b.y - m.position.y) >= mr + b.size / 2 - 0.5, `${b.thing.id} is on magnet ${m.search}`);
	// And they still cluster near their own.
	for (const b of s.bodies) {
		const own = s.magnets.find((m) => m.search === b.thing.facets.machine![0])!;
		assert.ok(Math.hypot(b.x - own.position.x, b.y - own.position.y) < b.size * 5, `${b.thing.id} is near its magnet`);
	}
});

test("magnets are solid against open cards too: none sits on a thing's description", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 12 }, (_, i) => thing({ id: `o${i}`, facets: { machine: [i % 2 ? "a" : "b"] } }));
	const s = new Space(things);
	s.magnetsFor("machine");
	for (const b of s.bodies) b.openH = 120;
	for (let i = 0; i < 3000; i++) s.step();
	const mr = s.o.baseSize * s.o.magnetBody;
	for (const b of s.bodies)
		for (const m of s.magnets) {
			// The nearest point of the card, the box below the picture, to the magnet's center.
			const px = Math.max(b.x - b.size / 2, Math.min(b.x + b.size / 2, m.position.x));
			const py = Math.max(b.y + b.size / 2, Math.min(b.y + b.size / 2 + b.extraH, m.position.y));
			assert.ok(Math.hypot(px - m.position.x, py - m.position.y) >= mr - 0.5, `magnet ${m.search} sits on ${b.thing.id}'s card`);
		}
});

test("a card inflates its thing's shape smoothly, pushing the one below away, and deflates again", async () => {
	const { Space } = await import("./space.js");
	const s = new Space([thing({ id: "top" }), thing({ id: "below" })]);
	const [top, below] = s.bodies as [any, any];
	top.x = 0, top.y = 0, below.x = 0, below.y = 80;
	top.pinned = false;
	for (let i = 0; i < 50; i++) s.step();
	const y0 = below.y;
	top.openH = 150;
	const seen: number[] = [];
	for (let i = 0; i < 200; i++) (s.step(), seen.push(top.extraH));
	assert.ok(Math.abs(top.extraH - 150) < 2, `inflated to ${top.extraH}`);
	assert.ok(seen[2]! < 150 && seen[2]! > 0, "grows smoothly, not at once");
	assert.ok(below.y - top.y >= top.size / 2 + 150 + below.size / 2 - 1 || Math.abs(below.x - top.x) >= (top.size + below.size) / 2 - 1, "the one below was pushed out of the card's way");
	assert.ok(below.y !== y0 || below.x !== 0);
	top.openH = 0;
	for (let i = 0; i < 200; i++) s.step();
	assert.ok(top.extraH < 1, "deflated");
});

test("a word magnet can search the title, the description, or both", async () => {
	const { Magnet } = await import("./magnet.js");
	const t = thing({ id: "w", title: "Robots of Dawn", text: ["A detective story on Aurora"] });
	const m = new Magnet("m", "aurora");
	assert.equal(m.score(t), 1);
	const title = new Magnet("t", "aurora");
	title.field = "title";
	assert.equal(title.score(t), 0);
	const text = new Magnet("x", "robots");
	text.field = "text";
	assert.equal(text.score(t), 0);
});

test("a thing in a crowd, its card open and an avatar standing on it, rests: no quiver", async () => {
	const { Space, Presences } = await import("./index.js");
	const things = Array.from({ length: 40 }, (_, i) => thing({ id: `q${i}`, facets: { k: [i % 3 ? "a" : "b"] } }));
	for (const at of [0, 5, 13, 27]) {
		const s = new Space(things);
		s.grid();
		s.magnetsFor("k");
		const b = s.bodies[at]!;
		const ps = new Presences(s);
		ps.land(ps.add({ id: "me" }), b.thing.id);
		for (let i = 0; i < 800; i++) (b.openH = 60), s.step(), ps.step();
		let moved = 0;
		for (let i = 0; i < 60; i++) {
			const x = b.x, y = b.y;
			(b.openH = 60), s.step(), ps.step();
			moved += Math.hypot(b.x - x, b.y - y);
		}
		assert.ok(moved < 0.5, `${b.thing.id} moved ${moved.toFixed(2)} in 60 steps at rest`);
	}
});

test("an avatar standing still changes nothing: the same space with and without it moves the same", async () => {
	const { Space, Presences } = await import("./index.js");
	const things = Array.from({ length: 30 }, (_, i) => thing({ id: `s${i}`, facets: { k: [i % 3 ? "a" : "b"] } }));
	const run = (aboard: boolean) => {
		const s = new Space(things);
		s.grid();
		s.magnetsFor("k");
		const ps = new Presences(s);
		if (aboard) ps.land(ps.add({ id: "me" }), s.bodies[7]!.thing.id);
		for (let i = 0; i < 600; i++) s.step(), ps.step();
		return s.arrangement();
	};
	assert.deepEqual(run(true), run(false));
});

test("a push held down grows stronger and moves a thing out of a crowd its magnet holds; the brake stops it", async () => {
	const { Space, Presences } = await import("./index.js");
	const things = Array.from({ length: 30 }, (_, i) => thing({ id: `p${i}`, title: "crowd" }));
	const s = new Space(things);
	s.addMagnet("crowd", { x: 0, y: 0 });
	s.settle(3000);
	const ps = new Presences(s);
	const me = ps.add({ id: "me" });
	const b = s.bodies[0]!;
	ps.land(me, b.thing.id);
	const x0 = b.x;
	assert.equal(ps.power(me), 1);
	for (let i = 0; i < 300; i++) ps.pushPuck(me, 1, 0), ps.step(), s.step();
	assert.ok(ps.power(me) > 5.9, `full power ${ps.power(me).toFixed(1)}`);
	assert.ok(b.x - x0 > b.size * 3, `pushed ${(b.x - x0).toFixed(0)}`);
	for (let i = 0; i < 30; i++) ps.brake(me), ps.step(), s.step();
	assert.ok(Math.hypot(b.vx, b.vy) < 1, `braked to ${Math.hypot(b.vx, b.vy).toFixed(2)}`);
});

test("a hop goes to the nearest neighbor in that direction and lands on it", async () => {
	const { Space, Presences } = await import("./index.js");
	const things = Array.from({ length: 25 }, (_, i) => thing({ id: `g${i}` }));
	const s = new Space(things);
	s.grid();
	const ps = new Presences(s);
	const me = ps.add({ id: "me" });
	const mid = s.bodies.reduce((a, b) => (Math.hypot(b.x, b.y) < Math.hypot(a.x, a.y) ? b : a));
	ps.land(me, mid.thing.id);
	for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
		const from = ps.platform(me)!;
		const to = ps.nextInDirection(me, dx, dy)!;
		// One step over: the next one along, not further.
		const gap = Math.hypot(to.x - from.x, to.y - from.y);
		assert.ok(gap < from.size * 2, `hopped ${gap.toFixed(0)}`);
		ps.hopOnto(me, to);
		for (let i = 0; i < 200 && !me.on; i++) ps.step(), s.step();
		assert.equal(me.on, to.thing.id);
	}
});

test("magnets around a circle, from a list of searches: one in the middle, the rest in order around it", async () => {
	const { Space } = await import("./space.js");
	const things = Array.from({ length: 24 }, (_, i) => thing({ id: `r${i}`, title: i % 2 ? "pie menus" : "cellular automata", facets: { people: [i % 3 ? "alan-kay" : "don-hopkins"] } }));
	const s = new Space(things);
	const ms = s.magnetsAround(["pie", "cellular", "people:don-hopkins"], "people:alan-kay");
	assert.equal(ms.length, 4);
	assert.deepEqual(ms[0]!.position, { x: 0, y: 0 }, "the center is in the middle");
	assert.equal(ms[0]!.facet, "people");
	assert.equal(ms[0]!.search, "alan-kay");
	const r = s.ringRadius();
	for (const m of ms.slice(1)) assert.ok(Math.abs(Math.hypot(m.position.x, m.position.y) - r) < 1e-6, `${m.search} is on the circle`);
	assert.ok(ms[1]!.position.y < 0 && Math.abs(ms[1]!.position.x) < 1e-6, "the first goes at the top");
	assert.equal(ms[1]!.facet, undefined, "words are a search");
	// What the middle magnet pulls gathers nearer the middle than what a magnet on the circle pulls.
	const t2 = Array.from({ length: 24 }, (_, i) => thing({ id: `q${i}`, facets: { people: [i % 2 ? "alan-kay" : "don-hopkins"] } }));
	const s2 = new Space(t2);
	s2.magnetsAround(["people:don-hopkins"], "people:alan-kay");
	s2.settle(3000);
	const mean = (who: string) => {
		const bs = s2.bodies.filter((b) => b.thing.facets.people![0] === who);
		return bs.reduce((n, b) => n + Math.hypot(b.x, b.y), 0) / bs.length;
	};
	// One search alone goes in the middle.
	const one = s.magnetsAround(["people:alan-kay"]);
	assert.equal(one.length, 1);
	assert.deepEqual(one[0]!.position, { x: 0, y: 0 });
	assert.ok(mean("alan-kay") < mean("don-hopkins"), "what the middle magnet pulls gathers in the middle");
});

test("a magnet for a value with spaces can be quoted, as in a Show expression", async () => {
	const { Space } = await import("./space.js");
	const s = new Space([thing({ id: "q1", facets: { collection: ["Pie Menus"] } })]);
	const [m] = s.magnetsAround([], 'collection:"Pie Menus"');
	assert.equal(m!.facet, "collection");
	assert.equal(m!.search, "Pie Menus");
});

test("presences: an avatar lands where it came down, an open card included, and hopOnto lands on the middle", async () => {
	const { Space } = await import("./space.js");
	const { Presences } = await import("./presence.js");
	const s = new Space([thing({ id: "a" }), thing({ id: "b" })]);
	const ps = new Presences(s);
	const me = ps.add({ id: "me" });
	const b = s.bodies[1]!;
	b.x = 0, b.y = 0, b.extraH = 100;
	// Coming down on the card, below the picture, it stays there rather than jumping up to the middle.
	ps.land(me, "b", { x: 3, y: b.size / 2 + 40 });
	assert.equal(me.on, "b");
	assert.equal(me.x, 3);
	assert.equal(me.y, b.size / 2 + 40);
	// Past the card's end, it is held at the edge.
	ps.land(me, "b", { x: 0, y: 10_000 });
	assert.ok(me.y <= b.size * 0.4 + 100);
	// Without a place, the middle.
	ps.land(me, "b");
	assert.equal(me.x, 0);
	assert.equal(me.y, 0);
	// hopOnto flies to the middle and lands there.
	const a = s.bodies[0]!;
	a.x = 300, a.y = 0;
	ps.land(me, "a");
	ps.hopOnto(me, b);
	for (let i = 0; i < 400 && me.on !== "b"; i++) ps.step();
	assert.equal(me.on, "b");
	assert.equal(me.x, 0);
	assert.equal(me.y, 0);
});

test("things a magnet pulls get out of the crowd no magnet pulls, at the center, even starting inside it", async () => {
	const { Space } = await import("./space.js");
	// Things no machine magnet pulls, which the center holds in a crowd, with the pulled ones
	// among them: every one should end nearer its own magnet than any other.
	const machines = ["sparc", "pdp10", "pdp7", "apple2", "ibm-pc", "c64", "nes"];
	const things = Array.from({ length: 120 }, (_, i) => thing({ id: `t${i}`, facets: i % 4 ? { machine: [machines[i % 7]!] } : { topic: ["crowd"] } }));
	const s = new Space(things);
	s.magnetsFor("machine");
	s.settle(3000);
	const lost = s.bodies.filter((b) => {
		const own = s.magnets.find((m) => m.search === b.thing.facets.machine?.[0]);
		if (!own) return false;
		const d = Math.hypot(b.x - own.position.x, b.y - own.position.y);
		return s.magnets.some((m) => m !== own && Math.hypot(b.x - m.position.x, b.y - m.position.y) < d);
	});
	// Crowded clusters can still nudge a few past the line halfway to a neighbor; caught in the
	// center's crowd, most of them were (65 of 90 before they could pass through it).
	const pulled = s.bodies.filter((b) => b.thing.facets.machine).length;
	assert.ok(lost.length <= pulled / 8, `${lost.length} of ${pulled} pulled things are nearer another magnet than their own`);
});
