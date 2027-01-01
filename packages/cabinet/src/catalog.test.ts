import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { parseLaunch } from "@wwsff/catalog";
import { loadCatalog } from "@wwsff/catalog/node";
import { appEntries } from "./apple2/disk-catalog.js";

const cabinet = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(cabinet, "../..");
const disksDir = join(cabinet, "disks/apple2");
const read = (p: string) => parse(readFileSync(p, "utf8"));

function cabinetCatalog() {
	const catalog = loadCatalog([cabinet], { base: repo });
	const { apps, entries, problems } = appEntries(read(join(disksDir, "APPS.yml")), read(join(disksDir, "DISKS.yml")));
	catalog.add({ entries }, "packages/cabinet/disks/apple2/APPS.yml");
	return { catalog, apps, problems };
}

test("the cabinet's catalog loads with no problems", () => {
	const { catalog, problems } = cabinetCatalog();
	assert.deepEqual(catalog.problems, []);
	assert.deepEqual(problems, [], "every app's disks are listed");
});

test("every title starts with its machine's name (CARTRIDGES.md)", () => {
	const { catalog } = cabinetCatalog();
	const off = catalog.find({ all: true }).flatMap((e) => {
		const machine = e.tags.machine?.[0];
		if (!machine) return [];
		const name = catalog.tagName("machine", machine);
		return name !== machine && e.title.startsWith(`${name} `) ? [] : [`${e.id}: "${e.title}" (${name})`];
	});
	assert.deepEqual(off, []);
});

test("every PDP-7 program has an entry that runs it", () => {
	const source = readFileSync(join(repo, "apps/ties/src/lib/cabinet-programs.js"), "utf8");
	const ids = [...source.matchAll(/^\t{1,2}(?:forthProgram\(\{ )?id: '([a-z0-9-]+)'/gm)].map((m) => m[1]);
	assert.ok(ids.length >= 11, `found ${ids.length} programs`);
	const { catalog } = cabinetCatalog();
	const running = new Set(catalog.entries.filter((e) => e.runs?.machine === "pdp7").map((e) => e.runs?.program));
	assert.deepEqual(ids.filter((id) => !running.has(id)), []);
});

test("every Apple app has an entry, and every disk it names is there", () => {
	const { catalog, apps } = cabinetCatalog();
	assert.ok(apps.length >= 8);
	for (const app of apps) {
		assert.equal(catalog.entry(`apple2:${app.id}`)?.runs?.app, app.id);
		for (const d of Object.values(app.disks)) assert.ok(existsSync(join(disksDir, d.file)), `${d.file} is missing`);
	}
	const files = apps.flatMap((a) => Object.values(a.disks).map((d) => d.file));
	assert.equal(new Set(files).size, files.length, "no disk belongs to two apps");
});

test("the tree and the URLs work on the real catalog", () => {
	const { catalog } = cabinetCatalog();
	const root = catalog.tree()!;
	assert.deepEqual(root.children.map((n) => n.slug), ["hyperties", "simcity", "games", "languages", "applications", "craftspaces", "devices", "systems", "machines", "diagnostics", "window-systems", "people", "decades", "emacs", "cats"]);
	const sparc = catalog.tree("machines/sparcstation")!.children;
	assert.deepEqual(
		sparc.filter((n) => !n.entry).map((n) => n.title),
		["SunOS 4.1.4", "Solaris 2.1", "OpenBoot"],
		"a machine's folder holds its systems, those with something listed"
	);
	for (const machine of ["machines/sparcstation", "machines/pdp-10", "machines/pdp-7", "machines/apple-ii"])
		assert.deepEqual(catalog.tree(machine)!.children.filter((n) => n.entry).map((n) => n.entry!.id), [], `${machine} lists every entry in a system's folder, none beside them`);
	assert.ok(
		catalog.tree("machines/sparcstation/sunos-4-1-4")!.children.every((n) => n.entry?.tags.system?.includes("sunos-4-1-4")),
		"a system's folder holds what runs on it"
	);
	const news = catalog.tree("window-systems/news")!.children.map((n) => n.entry?.id ?? "");
	for (const id of ["news-workstation-snapshotted", "news-workstation-booted", "simcity-funtime", "solaris-2-1-booted"])
		assert.ok(news.includes(id), `NeWS lists ${id}`);
	assert.ok(!news.includes("simcitynet-x11"), "and not what draws only with X11");
	assert.equal(catalog.tagName("system", "its"), "ITS");
	assert.equal(catalog.tagName("by", "sun"), "Sun Microsystems");
	assert.ok(catalog.tree("decades/1990s")!.children.length >= 5, "the 1990s hold the SPARCstation's");
	const apps = catalog.tree("applications", { all: true })!.children.map((n) => n.entry?.id);
	for (const id of ["framemaker", "virtuoso", "netscape-1", "netscape-4-61", "mosaic", "hyperlook", "cam"]) assert.ok(apps.includes(id), `applications holds ${id}`);
	const infocom = catalog.tree("games")!.children.find((n) => n.slug === "infocom");
	assert.equal(infocom?.title, "Infocom", "games holds the Infocom folder");
	assert.equal(parseLaunch(catalog, "/machine/games/infocom/zork/")!.entry?.runs?.app, "zork");
	assert.equal(parseLaunch(catalog, "/machine/games/zork/")!.entry?.runs?.program, "zork");
	assert.ok(catalog.tree("languages")!.children.every((n) => n.entry), "languages is one flat list");
	assert.equal(
		catalog.tree("machines/pdp-7")!.children.reduce((n, system) => n + system.children.filter((c) => c.entry?.tags.machine?.includes("pdp7")).length, 0),
		catalog.find({ tags: { machine: "pdp7" } }).length,
		"every PDP-7 entry is in one of its systems' folders"
	);

	const duel = parseLaunch(catalog, "/machine/games/duel/", "size=768&with=anything")!;
	assert.equal(duel.entry?.runs?.program, "duel");
	assert.deepEqual(duel.values, { size: 768 });
	assert.equal(duel.ignored[0]?.reason, "not a mixin duel accepts");
	const forth = parseLaunch(catalog, "/machine/languages/don-hopkins-prodos-forth/")!;
	assert.deepEqual(forth.entry?.runs, { machine: "apple2", app: "hopkins-forth", profile: "apple2-plus-videx" });
});
