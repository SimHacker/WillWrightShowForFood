import assert from "node:assert/strict";
import { test } from "node:test";
import { Catalog, slug, slugPath, normalizeTags } from "./catalog.js";
import { parseLaunch, launchUrl, effectiveValues, nest, showAll, SHOW_ALL } from "./launch.js";

const sample = () =>
	new Catalog().add(
		{
			folders: [
				{ path: "games", title: "Games", order: 1 },
				{ path: "languages", title: "Languages", order: 2 },
				{ path: "forths", title: "Every Forth", query: { tags: { language: "forth" } } }
			],
			defaults: { tags: { machine: "apple2" }, runs: { machine: "apple2" }, inputs: { speed: { path: "machine.speed", type: "number", default: 1, min: 0.5, max: 16 } } },
			entries: [
				{
					id: "lcp",
					title: "Little Computer People",
					path: "Games/Simulations/Little Computer People",
					also: ["people/david-crane"],
					was: ["apple2/lcp"],
					tags: { year: 1985, by: ["david-crane"] },
					runs: { disk: "lcp.dsk" }
				},
				{
					id: "apple-forth",
					title: "ProDOS Forth",
					path: "languages/forth/apple-ii",
					tags: ["language:forth", "by:don-hopkins"],
					runs: { disk: "forth.po", profile: "apple2-plus-videx" },
					mixins: ["forth-ok", "player/*"],
					inputs: { baud: { path: "serial.baud", type: "integer", default: 9600, values: ["300", "1200", "9600", "19200"] }, term: true }
				},
				{ id: "notes", title: "Notes on Forth", path: "languages/forth/notes", tags: { language: "forth" } }
			]
		},
		"sample.yml"
	);

test("slugs", () => {
	assert.equal(slug("Little Computer People"), "little-computer-people");
	assert.equal(slug("Apple ][ Forth"), "apple-forth");
	assert.equal(slug("Don Hopkins's ProDOS Forth"), "don-hopkinss-prodos-forth");
	assert.equal(slug("Électronique"), "electronique");
	assert.equal(slugPath("/Games/ Simulations //Little Computer People/"), "games/simulations/little-computer-people");
});

test("tags from a map or from facet:value strings", () => {
	assert.deepEqual(normalizeTags({ Machine: "apple2", by: ["a", "b", "a"], year: 1985 }), { machine: ["apple2"], by: ["a", "b"], year: ["1985"] });
	assert.deepEqual(normalizeTags(["language:forth", "role::game", "fun"]), { language: ["forth"], role: ["game"], tag: ["fun"] });
});

test("entries are normalized, with the file's defaults under them", () => {
	const c = sample();
	assert.deepEqual(c.problems, []);
	const lcp = c.entry("lcp")!;
	assert.equal(lcp.path, "games/simulations/little-computer-people");
	assert.deepEqual(lcp.tags, { machine: ["apple2"], year: ["1985"], by: ["david-crane"] });
	assert.deepEqual(lcp.runs, { machine: "apple2", disk: "lcp.dsk" });
	assert.equal(lcp.inputs.speed?.default, 1);
	assert.equal(c.entry("notes")!.runs, undefined, "default runs never make a container runnable");
	assert.equal(c.entry("apple-forth")!.inputs.term?.type, "string");
});

test("the root resolves, declared or not, and features entries from anywhere", () => {
	const bare = sample();
	assert.equal(bare.resolve("")?.path, "");
	assert.equal(bare.resolve("")?.entry, undefined);
	const c = sample().add({ root: { title: "Cabinet", description: "Welcome.", featured: ["apple-forth", "games/simulations/little-computer-people", "nope"] } }, "root.yml");
	const root = c.tree()!;
	assert.equal(root.title, "Cabinet");
	assert.equal(root.folder?.description, "Welcome.");
	assert.deepEqual(
		c.featured(root.folder).map((e) => e.id),
		["apple-forth", "lcp"]
	);
	assert.equal(c.problems.length, 1, "a featured name that names nothing is a problem");
	assert.ok(!root.children.some((n) => n.path === ""), "the root is not its own child");
	assert.ok(parseLaunch(c, "/machine/")?.folder, "the bare address is the root folder");
});

test("a name labels the entry in its own folder; listings elsewhere and the entry keep the title", () => {
	const c = sample().add({ entries: [{ id: "ws-console", title: "SPARCstation NeWS Workstation Console", name: "Console", path: "systems/news-workstation/console", also: ["games"] }] }, "ws.yml");
	assert.equal(c.entry("ws-console")!.title, "SPARCstation NeWS Workstation Console");
	assert.equal(c.tree("systems/news-workstation")!.children[0]?.title, "Console");
	assert.equal(c.tree("games")!.children.find((n) => n.entry?.id === "ws-console")?.title, "SPARCstation NeWS Workstation Console");
});

test("the tree comes from the paths; folders are implied or declared", () => {
	const c = sample();
	const root = c.tree()!;
	assert.deepEqual(
		root.children.map((n) => n.slug),
		["games", "languages", "forths", "people"],
		"declared order first, then by title"
	);
	const games = c.tree("games")!;
	assert.equal(games.title, "Games");
	const sims = games.children[0]!;
	assert.equal(sims.title, "Simulations", "an implied folder is titled from its slug");
	assert.equal(sims.children[0]?.entry?.id, "lcp");
	const crane = c.tree("people/david-crane")!;
	assert.equal(crane.children.length, 1);
	assert.equal(crane.children[0]?.link, true);
	assert.equal(crane.children[0]?.entry?.path, "games/simulations/little-computer-people");
});

test("a query folder lists what matches, as links", () => {
	const forths = sample().tree("forths")!;
	assert.deepEqual(forths.children.map((n) => n.entry?.id).sort(), ["apple-forth", "notes"]);
	assert.ok(forths.children.every((n) => n.link));
});

test("resolve: own paths, folders, old paths and also listings", () => {
	const c = sample();
	assert.equal(c.resolve("games/simulations/little-computer-people")?.entry?.id, "lcp");
	assert.equal(c.resolve("Games")?.folder?.title, "Games");
	assert.equal(c.resolve("apple2/lcp")?.redirect, "games/simulations/little-computer-people");
	assert.equal(c.resolve("people/david-crane/little-computer-people")?.redirect, "games/simulations/little-computer-people");
	assert.equal(c.resolve("nowhere"), undefined);
});

test("find: every facet must match, any value within a facet", () => {
	const c = sample();
	assert.deepEqual(c.find({ tags: { language: "forth" } }).map((e) => e.id), ["apple-forth", "notes"]);
	assert.deepEqual(c.find({ tags: { language: "forth", by: ["don-hopkins", "nobody"] } }).map((e) => e.id), ["apple-forth"]);
	assert.deepEqual(c.find({ text: "little people" }).map((e) => e.id), ["lcp"]);
	assert.deepEqual(c.find({ tags: { language: "forth" }, runnable: true }).map((e) => e.id), ["apple-forth"]);
});

test("an entry that is not enabled stays at its address and out of the lists, unless asked with all", () => {
	const c = sample().add(
		{
			root: { featured: ["broken", "lcp"] },
			entries: [{ id: "broken", title: "Broken Game", path: "games/broken-game", tags: { language: "forth", year: 1985 }, runs: { machine: "apple2" }, enabled: false }]
		},
		"more.yml"
	);
	assert.deepEqual(c.problems, []);
	assert.equal(c.entry("broken")?.enabled, false);
	assert.equal(c.entry("lcp")?.enabled, undefined);
	assert.equal(c.resolve("games/broken-game")?.entry?.id, "broken", "its own address still opens it");
	const ids = (n: { children: { entry?: { id: string }; slug: string }[] } | undefined) => n?.children.map((k) => k.entry?.id ?? k.slug);
	assert.deepEqual(ids(c.tree("games")), ["simulations"]);
	assert.deepEqual(ids(c.tree("games", { all: true })), ["broken", "simulations"]);
	assert.deepEqual(ids(c.tree("forths"))!.sort(), ["apple-forth", "notes"], "a query folder leaves it out");
	assert.ok(ids(c.tree("forths", { all: true }))!.includes("broken"));
	assert.deepEqual(c.find({ text: "broken" }), []);
	assert.equal(c.find({ text: "broken", all: true }).length, 1);
	assert.deepEqual(c.facets().year, { "1985": 1 });
	assert.deepEqual(c.featured(c.tree()?.folder).map((e) => e.id), ["lcp"]);
	assert.deepEqual(c.featured(c.tree()?.folder, { all: true }).map((e) => e.id), ["broken", "lcp"]);
	const alone = new Catalog().add({ entries: [{ path: "games/odd/one", runs: {}, enabled: false }] });
	assert.deepEqual(ids(alone.tree()), [], "an undeclared folder holding only that entry goes too");
});

test("?all", () => {
	assert.equal(showAll(""), SHOW_ALL);
	assert.equal(showAll("?all"), true);
	assert.equal(showAll("?solo&all=1"), true);
	assert.equal(showAll("?all=0"), false);
	assert.equal(showAll("?all=no", true), false);
	assert.equal(showAll("", true), true);
	assert.deepEqual(parseLaunch(sample(), "/machine/games/simulations/little-computer-people/", "?all")?.ignored, [], "a page parameter, not the entry's");
});

test("facets and the tree by one facet", () => {
	const c = sample();
	assert.deepEqual(c.facets().machine, { apple2: 3 });
	const byYear = c.byFacet("year");
	assert.deepEqual(byYear.children.map((n) => n.title), ["1985"]);
	assert.equal(byYear.children[0]?.children[0]?.entry?.id, "lcp");
});

test("problems are reported, not thrown", () => {
	const c = new Catalog()
		.add({ entries: [{ id: "a", path: "x/a" }, { id: "a", path: "x/b" }, { id: "c", path: "x/a" }, { title: "no path" }] }, "bad.yml")
		.add("not a map", "worse.yml");
	assert.equal(c.entries.length, 1);
	assert.equal(c.problems.length, 4);
	assert.match(c.problems[0]?.message ?? "", /duplicate id a/);
	assert.match(c.problems[1]?.message ?? "", /duplicate path x\/a/);
});

test("a URL: path, mixins the entry allows, inputs by name or path, the rest ignored", () => {
	const c = sample();
	const l = parseLaunch(c, "/machine/languages/forth/apple-ii/", "with=forth-ok,player/don,rootkit&baud=19200&serial.baud=1200&speed=99&term=on&evil=1")!;
	assert.equal(l.entry?.id, "apple-forth");
	assert.deepEqual(l.with, ["forth-ok", "player/don"]);
	assert.deepEqual(l.values, { "serial.baud": 1200, term: "on" });
	assert.deepEqual(
		l.ignored.map((i) => `${i.param}=${i.value}: ${i.reason}`),
		["with=rootkit: not a mixin apple-forth accepts", "speed=99: above 16", "evil=1: not an input of apple-forth"]
	);
	assert.deepEqual(nest(effectiveValues(l.entry!, l.values)), { machine: { speed: 1 }, serial: { baud: 1200 }, term: "on" });
});

test("a URL through an old path says where the entry is now", () => {
	const l = parseLaunch(sample(), "/machine/apple2/lcp", "speed=2")!;
	assert.equal(l.redirect, "games/simulations/little-computer-people");
	assert.deepEqual(l.values, { "machine.speed": 2 });
	assert.equal(parseLaunch(sample(), "/machine/games", "speed=2")!.ignored[0]?.reason, "a folder takes no parameters");
	assert.equal(parseLaunch(sample(), "/machine/no/such/thing"), undefined);
});

test("the canonical URL round-trips, and leaves out defaults", () => {
	const c = sample();
	const forth = c.entry("apple-forth")!;
	const url = launchUrl(forth, { with: ["player/don", "nope"], values: { "serial.baud": 19200, "machine.speed": 1 } });
	assert.equal(url, "/machine/languages/forth/apple-ii/?with=player/don&baud=19200");
	const u = new URL(url, "http://x");
	const back = parseLaunch(c, u.pathname, u.search)!;
	assert.deepEqual(back.with, ["player/don"]);
	assert.deepEqual(back.values, { "serial.baud": 19200 });
	assert.equal(launchUrl(forth, {}, { base: "/", slash: false }), "/languages/forth/apple-ii");
});

test("an entry's order puts it among its siblings before the ones ordered by title", () => {
	const c = new Catalog().add({
		folders: [
			{ path: "devices", title: "Devices", order: 2 },
			{ path: "languages", title: "Languages", order: 1 },
			{ path: "pdp-7", title: "PDP-7", query: { tags: { machine: "pdp7" } } }
		],
		entries: [
			{ id: "apple", title: "Apple Forth", path: "languages/apple-forth", tags: { machine: "apple2" } },
			{ id: "turing", title: "Turing Machine", path: "devices/turing-machine", order: 3, tags: { machine: "pdp7" } },
			{ id: "hand", title: "DataHand", path: "devices/datahand", order: 2, tags: { machine: "pdp7" } },
			{ id: "zork", title: "A Zork Box", path: "devices/zork-box", tags: { machine: "pdp7" } },
			{ id: "ultimate", title: "Ultimate Machine", path: "devices/ultimate-machine", order: 1, tags: { machine: "pdp7" } },
			{ id: "forth", title: "Forth + Turtle", path: "languages/forth-turtle", order: 1, tags: { machine: "pdp7" } }
		]
	});
	assert.deepEqual(c.tree("devices")!.children.map((n) => n.entry?.id), ["ultimate", "hand", "turing", "zork"]);
	assert.deepEqual(
		c.tree("languages")!.children.map((n) => n.entry?.id),
		["apple", "forth"],
		"an order ranks an entry only among its own machine's; machines go by title"
	);
	assert.equal(c.tagName("machine", "pdp7"), "PDP-7", "a tag value reads as its saved filter's title");
	assert.equal(c.tagName("machine", "apple2"), "apple2", "or as itself");
	assert.deepEqual(c.find({ text: "pdp-7 turing" }).map((e) => e.id), [], "search reads the entries' own words, not their tags' names");
	assert.deepEqual(c.find({ text: "turing", tags: { machine: "pdp7" } }).map((e) => e.id), ["turing"], "a tag is picked as a chip beside the text");
	assert.deepEqual(
		c.tree("pdp-7")!.children.map((n) => n.entry?.id),
		["forth", "ultimate", "hand", "turing", "zork"],
		"a saved filter keeps the folders' order, and each folder's own order inside it"
	);
});

test("tag expressions: tags, words, and, or, not, parentheses", async () => {
	const { matcher } = await import("./expression.js");
	const x = { tags: { topic: ["education", "Morphic"], system: ["squeakjs"], year: ["2006"] }, text: "Squeak as most people met it" };
	const t = (e: string) => matcher(e)(x);
	assert.ok(t(""));
	assert.ok(t("topic:education"));
	assert.ok(t("topic:morphic"), "case ignored");
	assert.ok(!t("topic:education and not system:squeakjs"));
	assert.ok(t("topic:education -system:browser"));
	assert.ok(t("(system:browser or system:squeakjs) year:2006"));
	assert.ok(t("machine:pdp7 or people"), "a word in the text");
	assert.ok(t("system:*") && !t("machine:*"));
	assert.ok(t('"most people"'));
});

test("a folder's query can be a tag expression, and find takes one", () => {
	const c = new Catalog().add({
		folders: [{ path: "teach", title: "Teaching", query: "topic:education and not system:squeakjs" }],
		entries: [
			{ id: "etoys", title: "Etoys", path: "a/etoys", tags: { topic: "education", system: "squeakjs" } },
			{ id: "snap", title: "Snap!", path: "a/snap", tags: { topic: "education", system: "browser" } }
		]
	});
	assert.deepEqual(c.find({ expr: "topic:education and not system:squeakjs" }).map((e) => e.id), ["snap"]);
	assert.deepEqual(c.tree("teach")!.children.map((n) => n.entry?.id), ["snap"]);
});

test("keys no field takes are kept as sections, asked for by name", () => {
	const c = new Catalog().add({ entries: [{ id: "lcp", title: "LCP", path: "g/lcp", runs: { disk: "x" }, angel: { file: "ANGEL.yml" }, bridge: "lcp" }] });
	assert.deepEqual(c.section("lcp", "angel"), { file: "ANGEL.yml" });
	assert.equal(c.section("lcp", "bridge"), "lcp");
	assert.deepEqual(c.section("lcp", "runs"), { disk: "x" });
	assert.equal(c.section("lcp", "nothing"), undefined);
});
