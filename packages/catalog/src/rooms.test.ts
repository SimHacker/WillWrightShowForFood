import assert from "node:assert/strict";
import { test } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Catalog } from "./catalog.js";
import { loadCatalog } from "./node.js";
import { roomsFrom, roomsOf } from "./rooms.js";

const strip = (e: object) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== "source"));

/** Two catalogs say the same: every entry, every folder's title and settings, every tree. */
function same(a: Catalog, b: Catalog) {
	// Entries in either order: the outline sorts by order and title, not by where an entry was written.
	const byId = (c: Catalog) => [...c.entries].sort((x, y) => x.id.localeCompare(y.id)).map(strip);
	assert.deepEqual(byId(b), byId(a));
	const paths = new Set([...a.folders.map((f) => f.path), ...b.folders.map((f) => f.path)]);
	for (const p of paths) {
		const fa = a.resolve(p)?.folder;
		const fb = b.resolve(p)?.folder;
		assert.equal(fb?.title, fa?.title, `title of ${p}`);
		assert.equal(fb?.description, fa?.description, `description of ${p}`);
		assert.equal(fb?.order, fa?.order, `order of ${p}`);
		assert.deepEqual(fb?.query, fa?.query, `query of ${p}`);
		assert.deepEqual(fb?.featured, fa?.featured, `featured of ${p}`);
	}
	const walk = (n: ReturnType<Catalog["tree"]>): unknown => n && { path: n.path, title: n.title, entry: n.entry?.id, link: n.link, children: n.children.map(walk) };
	assert.deepEqual(walk(b.tree("", { all: true })), walk(a.tree("", { all: true })));
}

test("a small catalog goes to rooms and back unchanged", () => {
	const c = new Catalog().add({
		root: { title: "Machine Room", description: "Old machines", featured: ["lcp"] },
		folders: [{ path: "games", title: "Games", order: 1 }, { path: "people/david-crane", title: "David Crane", query: "by:david-crane" }],
		entries: [
			{ id: "lcp", title: "Little Computer People", name: "LCP", path: "games/simulations/lcp", also: ["people/david-crane"], was: ["apple2/lcp"], tags: { year: 1985, by: "david-crane" }, picture: "/p.png", guide: "g.md", runs: { disk: "lcp.dsk" }, inputs: { speed: { path: "machine.speed", type: "number", default: 1 } }, mixins: ["player/*"], angel: { file: "ANGEL.yml" } },
			{ id: "off", title: "Not yet", path: "games/off", enabled: false }
		]
	});
	const files = roomsOf(c);
	// Games has order 1, so its directory is 01-games: the order is in the name.
	assert.ok(files["01-games/simulations/lcp/ROOM.yml"]!.includes("name: Little Computer People"));
	assert.ok(!files["01-games/ROOM.yml"]!.includes("order:"));
	assert.ok(files["01-games/simulations/lcp/RUNS.yml"]!.includes("lcp.dsk"));
	assert.ok(files["01-games/simulations/lcp/ANGEL.yml"]!.includes("ANGEL.yml"));
	assert.ok(files["01-games/simulations/ROOM.yml"]!.includes("type: hub"), "an implied folder is a hub too");
	same(c, roomsFrom(files));
});

test("the Machine Room's whole catalog goes to rooms and back unchanged", () => {
	const here = dirname(fileURLToPath(import.meta.url));
	const c = loadCatalog([join(here, "../../cabinet")]);
	const files = roomsOf(c);
	same(c, roomsFrom(files));
});
