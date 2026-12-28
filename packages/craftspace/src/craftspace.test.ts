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
