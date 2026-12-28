#!/usr/bin/env node
// SPARCstation snapshots from the page, for making cabinets of them (the catalog's SPARCstation rooms, machine-room/).
//
//   node scripts/sparc-snap.mjs latest                     the newest snapshot zips in ~/Downloads
//   node scripts/sparc-snap.mjs show ZIP [--out DIR] [--seconds S] [--hd PATH] [--hd1 PATH]
//   node scripts/sparc-snap.mjs install ZIP ID [--force]
//   node scripts/sparc-snap.mjs publish ZIP|latest ID [--title T --description D] [--from ENTRY] [--path P]
//                                  [--no-check] [--no-upload] [--deploy]
//   node scripts/sparc-snap.mjs rebuild ID... | --all [--probes] [--dry-run] [--no-upload] [--deploy]
//
// ZIP is a download from the page's Snapshots panel (Save + Download, or Download), or a snapshot
// sparc-prom.mjs --save wrote: the same files either way, the page's SNAPSHOT.yml with the name,
// cartridge and time it was saved with as well.
//
// show resumes it in sparc-prom.mjs on the disk images it was made on, found in the work
// directory's disks/ by the sha1 in their .sha1 sidecars (--hd and --hd1 name others), and
// writes a PNG of each screen as it was saved and another S emulated seconds later (default 5),
// to DIR (default /tmp/sparc-snap/<name>/). It prints what the snapshot says it needs.
//
// install puts the machine snapshot in snaps/<system disk>/<ID>.zip, with its .sha1 sidecar,
// the place a catalog entry's runs.snapshot names, and the PICTURE.png in it, if it has one,
// beside it as <ID>.png, which the catalog shows. It does not edit the catalog.
//
// publish puts a snapshot in the library and the cloud, a new one or a new version of one:
// it checks the zip runs on the disks in the work directory (show, unless --no-check),
// installs it, points catalog entry ID at it, and uploads it to the live site's packs
// (sparc-packs-upload.sh), unless --no-upload. ZIP latest is the newest snapshot zip in
// ~/Downloads, as the page's Snapshots node saves them (Save + Download, or Download). An entry
// already in the catalog keeps everything but its snapshot (its RUNS.yml); the page fetches the
// new zip by its sha1, with no deploy. A new entry needs --title and --description, and takes
// its runs, tags and guide from --from ENTRY, or from the entry the page saved the snapshot
// on; its path is --path, or that entry's folder and ID. A new entry is in the catalog, which
// the site is built from: --deploy commits the catalog's rooms, pushes, and deploys hyperties.
//
// rebuild plays the recipes (sparcstation/RECIPES.md) that save the snapshots named, and every
// recipe that starts from one of them and saves a snapshot too, base first, then publishes what
// they saved, each under its catalog entry. --all rebuilds every recipe that saves one. Probes,
// which save nothing, run only when named, or all of them with --probes. --dry-run prints the
// order and stops. A recipe's save writes each screen beside its zip; rebuild puts the entry's
// main screen in the zip as PICTURE.png (the first of runs.desktop, else the first of runs.show,
// else the console), so the catalog entry's picture is the screen it opens on, unless a recipe
// starting from it has `picture: ID`: then that main screen is the entry's picture, the action
// under way, while the snapshot resumes before it starts.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parse, parseDocument } from "yaml";
import { catalogText, editRoomFile, readRoomFile, roomDirs, roomsCatalog, ROOMS } from "./rooms.mjs";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const HERE = dirname(fileURLToPath(import.meta.url));
const PROM = join(HERE, "sparc-prom.mjs");
const CABINET = dirname(HERE);
const REPO = resolve(CABINET, "../..");
// The catalog is a tree of rooms (machine-room/, scripts/rooms.mjs); an entry's room is ROOM.yml,
// what it boots is RUNS.yml beside it.
const CATALOG = ROOMS;
const RECIPES = join(CABINET, "sparcstation/recipes");
// sparc-prom.mjs counts emulated seconds in SPARCstation 1 cycles, 20 MHz, on either model.
const HARNESS_HZ = 20_000_000;

const [cmd, ...rest] = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = rest.indexOf(name);
	return i >= 0 ? rest[i + 1] : dflt;
};
const VALUED = new Set(["--out", "--seconds", "--hd", "--hd1", "--title", "--description", "--from", "--path"]);
const positional = [];
for (let i = 0; i < rest.length; i++) {
	if (VALUED.has(rest[i])) i++;
	else if (!rest[i].startsWith("--")) positional.push(rest[i]);
}

const zipNames = (file) =>
	execFileSync("unzip", ["-Z1", file], { encoding: "utf8", maxBuffer: 1 << 24 })
		.split("\n")
		.filter(Boolean);

const isSnapshot = (file) => zipNames(file).includes("cpus/sparc/state.yml");

function readSnap(file) {
	if (!isSnapshot(file)) throw new Error(`${file} is not a SPARCstation snapshot (no cpus/sparc/state.yml)`);
	return parse(execFileSync("unzip", ["-p", file, "SNAPSHOT.yml"], { encoding: "utf8" }));
}

/** The work directory's disk images by the sha1 in their sidecars. */
/** The disk images in the work directory's disks/, and in a system's own, such as solaris21/disks/, by sha1. */
function imagesBySha() {
	const dirs = [join(W, "disks"), ...readdirSync(W).map((d) => join(W, d, "disks")).filter((d) => existsSync(d) && statSync(d).isDirectory())];
	const out = new Map();
	for (const dir of dirs)
		for (const f of readdirSync(dir))
			if (f.endsWith(".hd.sha1")) out.set(readFileSync(join(dir, f), "utf8").trim().split(/\s/)[0], join(dir, f.slice(0, -5)));
	return out;
}

function disksFor(snap) {
	const bySha = imagesBySha();
	const want = { 3: opt("--hd", null), 1: opt("--hd1", null) };
	for (const d of snap.requires?.disks ?? []) {
		if (want[d.id]) continue;
		const found = d.sha1 && bySha.get(d.sha1);
		if (!found) throw new Error(`no image in ${join(W, "disks")} has sha1 ${d.sha1 ?? "(none recorded)"} for SCSI target ${d.id}; name one with ${d.id === 3 ? "--hd" : "--hd1"}`);
		want[d.id] = found;
	}
	return want;
}

function describe(snap, disks) {
	const r = snap.requires ?? {};
	const lines = [
		`name: ${snap.name ?? snap.id}${snap.cartridge ? `, cartridge ${snap.cartridge}` : ""}${snap.time ? `, saved ${new Date(snap.time).toISOString()}` : ""}`,
		`machine: ${r.model}, ${((r.ramWords ?? 0) * 4) / (1 << 20)} MB, slots ${JSON.stringify(r.slots)}`,
		`at: ${(snap.cycles / HARNESS_HZ).toFixed(1)} emulated s (${snap.cycles} cycles)`,
		...Object.entries(disks)
			.filter(([, p]) => p)
			.map(([id, p]) => `disk ${id}: ${p}`),
	];
	return lines.filter(Boolean).join("\n");
}

function show(path) {
	const snap = readSnap(path);
	const r = snap.requires ?? {};
	const disks = disksFor(snap);
	console.log(describe(snap, disks));
	const name = (snap.slug || snap.id || basename(path, ".zip")).replace(/[^\w.-]+/g, "-");
	const out = opt("--out", join("/tmp/sparc-snap", name));
	mkdirSync(out, { recursive: true });
	const t0 = snap.cycles / HARNESS_HZ;
	const later = Number(opt("--seconds", "5"));
	const model = r.model === "SPARCstation 2" ? "ss2" : "ss1";
	const fb = (r.slots ?? []).filter(Boolean).join(",");
	const args = [PROM, "--model", model, "--ram", String(((r.ramWords ?? 0) * 4) / (1 << 20)), "--nvram", join(W, model === "ss2" ? "nvram/sun4_75/timekpr" : "nvram/sun4_60/timekpr")];
	args.push("--hd", disks[3] ?? "none");
	if (disks[1]) args.push("--hd1", disks[1]);
	if (fb) args.push("--fb", fb);
	args.push("--kbd", "--load", path, "--seconds", String(Math.ceil(t0 + later + 1)));
	args.push("--png-at", (t0 + 0.05).toFixed(2), join(out, "saved"), "--png-at", (t0 + later).toFixed(2), join(out, `plus${later}s`));
	execFileSync("perl", ["-e", `alarm ${Math.ceil(later * 4 + 120)}; exec @ARGV`, "node", ...args], { stdio: ["ignore", "ignore", "inherit"] });
	const pngs = readdirSync(out)
		.filter((f) => f.endsWith(".png"))
		.map((f) => join(out, f));
	console.log(pngs.join("\n"));
}

/** @returns {{ dest: string, rel: string, sha: string }} */
function install(path, id, force = rest.includes("--force")) {
	if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error("install needs an ID, the catalog entry's id (lower case, digits, dashes)");
	const snap = readSnap(path);
	const disks = disksFor(snap);
	const system = basename(disks[3], ".hd");
	const rel = `snaps/${system}/${id}.zip`;
	const dest = join(W, rel);
	if (existsSync(dest) && !force) throw new Error(`${dest} is there; --force replaces it`);
	mkdirSync(dirname(dest), { recursive: true });
	copyFileSync(path, dest);
	const sha = createHash("sha1").update(readFileSync(dest)).digest("hex");
	writeFileSync(`${dest}.sha1`, `${sha}\n`);
	console.log(`${dest}\n${sha}\nruns.snapshot: ${rel}`);
	let picture = null;
	if (zipNames(dest).includes("PICTURE.png")) {
		const png = execFileSync("unzip", ["-p", dest, "PICTURE.png"], { maxBuffer: 1 << 26 });
		picture = rel.replace(/\.zip$/, ".png");
		writeFileSync(join(W, picture), png);
		picture += `?${createHash("sha1").update(png).digest("hex").slice(0, 8)}`;
	}
	return { dest, rel, sha, picture };
}

/** The screen an entry opens on, from 0: the first of runs.desktop, else the first of runs.show, else the console. */
function mainScreen(runs) {
	const kinds = screensOf(runs);
	const slot = (n) => (typeof n === "number" ? (n >= 1 && n <= kinds.length ? n - 1 : -1) : kinds.indexOf(n));
	const desk = Array.isArray(runs.desktop) ? runs.desktop[0] : runs.desktop;
	const show = Array.isArray(runs.show) ? runs.show.map(slot).filter((n) => n >= 0) : [];
	const d = desk === undefined ? -1 : slot(desk);
	return d >= 0 ? d : (show[0] ?? 0);
}

/** Puts the main screen of catalog entry `id`, as the recipe saved it beside `zip`, in the zip as PICTURE.png. */
function addPicture(zip, id) {
	const entry = roomsCatalog().entry(id);
	const png = zip.replace(/\.zip$/, `.s${mainScreen(entry?.runs ?? {}) + 1}.png`);
	if (!existsSync(png)) return console.log(`no picture for ${id}: no ${png}`);
	const dir = mkdtempSync(join(tmpdir(), "sparc-picture-"));
	copyFileSync(png, join(dir, "PICTURE.png"));
	execFileSync("zip", ["-q", "-j", zip, join(dir, "PICTURE.png")]);
	rmSync(dir, { recursive: true });
}

/** A recipe's `picture: id`, the entry's main screen, as snaps/<disk>/<id>.png with ?<sha1 prefix>. */
function installPicture(out, id, disk) {
	const entry = roomsCatalog().entry(id);
	if (!entry) return console.log(`picture: ${id} is not in the catalog`), null;
	const many = join(out, `${id}.picture.s${mainScreen(entry.runs ?? {}) + 1}.png`);
	const png = existsSync(many) ? many : join(out, `${id}.picture.png`);
	if (!existsSync(png)) return console.log(`picture: no ${png}`), null;
	const rel = `snaps/${disk}/${id}.png`;
	const bytes = readFileSync(png);
	writeFileSync(join(W, rel), bytes);
	return `${rel}?${createHash("sha1").update(bytes).digest("hex").slice(0, 8)}`;
}

/** Points catalog entry `id`'s picture at `picture`. @returns {boolean} whether the catalog changed */
function setPicture(id, picture) {
	const dir = roomDirs().get(id);
	const url = `/packs/sparc/${picture}`;
	if (!dir) return false;
	const changed = editRoomFile(dir, "ROOM.yml", (doc) => {
		if (doc.get("picture") === url) return false;
		doc.set("picture", url);
		return true;
	});
	if (changed) console.log(`catalog: ${id} pictured ${url}`);
	return changed;
}

/** The snapshot zips in ~/Downloads, newest first. */
function downloads() {
	const dir = join(homedir(), "Downloads");
	return readdirSync(dir)
		.filter((f) => f.endsWith(".zip"))
		.map((f) => ({ f: join(dir, f), t: statSync(join(dir, f)).mtimeMs }))
		.sort((a, b) => b.t - a.t)
		.slice(0, 40)
		.filter(({ f }) => {
			try {
				return isSnapshot(f);
			} catch {
				return false;
			}
		});
}

function latest() {
	for (const { f, t } of downloads()) console.log(`${new Date(t).toISOString()}  ${f}`);
}

/** The frame buffers an entry runs with, as a snapshot's slots list them. */
const screensOf = (runs) => (Array.isArray(runs.screens) ? runs.screens : [runs.fb ?? "cgthree"]);

/**
 * Points catalog entry `id` at `rel`, making the entry if it is new; with `write` false, only
 * throws if it could not.
 * @returns {boolean} whether the catalog changed
 */
function catalogEntry(id, rel, snap, write = true, picture = null) {
	const catalog = roomsCatalog();
	const dirs = roomDirs();
	const slots = (snap.requires?.slots ?? []).filter(Boolean);
	const fits = (runs, who) => {
		if (screensOf(runs).join(",") !== slots.join(","))
			throw new Error(`${who} runs on ${screensOf(runs).join(", ")}, and the snapshot was saved with ${slots.join(", ")}`);
	};
	const url = picture && `/packs/sparc/${picture}`;
	const entry = catalog.entry(id);
	if (entry && dirs.has(id)) {
		fits(entry.runs ?? {}, `entry ${id}`);
		if (entry.runs?.snapshot === rel && (!url || entry.picture === url)) return false;
		if (!write) return true;
		const dir = dirs.get(id);
		editRoomFile(dir, "RUNS.yml", (doc) => {
			if (!doc.has("runs")) doc.set("runs", doc.createNode({}, { flow: true }));
			doc.get("runs").set("snapshot", rel);
			return true;
		});
		if (url) editRoomFile(dir, "ROOM.yml", (doc) => (doc.set("picture", url), true));
		console.log(`catalog: ${id} now resumes ${rel}${url ? `, pictured ${url}` : ""}`);
		return true;
	}
	const fromId = opt("--from", snap.entry);
	const title = opt("--title", null);
	const description = opt("--description", null);
	const from = fromId ? catalog.entry(fromId) : null;
	if (!from || !dirs.has(fromId)) throw new Error(`${id} is not in the catalog; a new entry takes its machine from --from ENTRY${fromId ? ` (there is no entry ${fromId})` : ""}`);
	const path = opt("--path", `${from.path.split("/")[0]}/${id}`);
	if (!title || !description) throw new Error(`${id} is not in the catalog; a new entry needs --title and --description (its path would be ${path}, its machine ${fromId}'s)`);
	fits(from.runs ?? {}, `entry ${fromId}`);
	if (!write) return true;
	// The new room goes in the directory of its path's folder, beside its siblings, taking its
	// tags and what it inherits from the entry it was made from.
	const fromRoom = readRoomFile(dirs.get(fromId), "ROOM.yml") ?? {};
	const fromRuns = readRoomFile(dirs.get(fromId), "RUNS.yml")?.runs ?? {};
	const dir = join(dirOfPath(path.split("/").slice(0, -1).join("/")), path.split("/").pop());
	editRoomFile(dir, "ROOM.yml", (doc) => {
		const room = { type: "room", id, name: title, description, ...(from.guide ? { guide: from.guide } : {}), ...(url ? { picture: url } : {}), tags: fromRoom.tags ?? {}, ...(fromRoom.inherits ? { inherits: fromRoom.inherits } : {}) };
		doc.contents = doc.createNode(room);
		for (const key of ["tags", "inherits"]) if (doc.get(key)) doc.get(key).flow = true;
		return true;
	}, `${title}: a room of the Machine Room's catalog, made by sparc-snap.mjs.`);
	editRoomFile(dir, "RUNS.yml", (doc) => {
		doc.contents = doc.createNode({ runs: { ...fromRuns, snapshot: rel } });
		doc.get("runs").flow = true;
		return true;
	}, `${title}: what the Machine Room boots, its own interface.`);
	console.log(`catalog: new entry ${id} at ${path}, from ${fromId}, resuming ${rel}`);
	return true;
}

/** The directory of an outline path in the tree of rooms, its order numbers included. */
function dirOfPath(path) {
	let dir = ROOMS;
	for (const seg of path.split("/").filter(Boolean)) {
		const names = existsSync(dir) ? readdirSync(dir) : [];
		const name = names.find((n) => n === seg || n.replace(/^\d+-/, "") === seg) ?? seg;
		dir = join(dir, name);
	}
	return dir;
}

function upload(rels) {
	if (!rels.length) return;
	execFileSync("bash", [join(HERE, "sparc-packs-upload.sh"), ...rels], { stdio: "inherit" });
}

function deploy(ids) {
	const git = (...a) => execFileSync("git", ["-C", REPO, ...a], { stdio: "inherit" });
	git("add", CATALOG);
	git("commit", "-m", `catalog: SPARCstation snapshot entries ${ids.join(", ")}`);
	git("push");
	execFileSync("bash", [join(REPO, "scripts/deploy-remote.sh"), "hyperties"], { stdio: "inherit" });
}

/** After the snapshots are in the work directory: the cloud, and the site if the catalog changed. */
function finishPublishing(rels, ids, changed) {
	if (rest.includes("--no-upload")) console.log(`not uploaded: ${rels.join(" ")}`);
	else upload(rels);
	if (!changed) return console.log("The catalog is as it was: the live site fetches the new zips by their sha1, no deploy needed.");
	if (rest.includes("--deploy")) deploy(ids);
	else console.log(`the catalog changed (machine-room/): commit it and deploy (bash scripts/deploy-remote.sh hyperties), or publish again with --deploy.`);
}

function publish(zipArg, id) {
	const zip = zipArg === "latest" ? downloads()[0]?.f : zipArg;
	if (!zip) throw new Error("no snapshot zip in ~/Downloads");
	const snap = readSnap(zip);
	catalogEntry(id, `snaps/${basename(disksFor(snap)[3], ".hd")}/${id}.zip`, snap, false);
	console.log(`publishing ${zip} as ${id}`);
	if (!rest.includes("--no-check")) show(zip);
	const { rel, picture } = install(zip, id, true);
	const changed = catalogEntry(id, rel, snap, true, picture);
	finishPublishing([rel, ...(picture ? [picture.split("?")[0]] : [])], [id], changed);
}

/** Every recipe: its file, the snapshots it saves, and the one it starts from. */
function recipes() {
	const { expandRecipe, parseRecipe } = RECIPE_LIB;
	const out = [];
	for (const dir of readdirSync(RECIPES)) {
		const at = join(RECIPES, dir);
		if (!statSync(at).isDirectory()) continue;
		for (const f of readdirSync(at).filter((n) => n.endsWith(".yml"))) {
			const file = join(at, f);
			const raw = parse(readFileSync(file, "utf8"));
			if (!raw?.recipe) continue;
			const spec = parseRecipe(readFileSync(file, "utf8"));
			const libs = (spec.include ?? []).map((i) => ({ recipe: i, steps: [], ...parse(readFileSync(resolve(at, i), "utf8")) }));
			const ops = expandRecipe(spec, libs);
			const saves = ops.filter((o) => o.op === "save").map((o) => o.name);
			const pictures = ops.filter((o) => o.op === "picture").map((o) => o.name);
			out.push({ file, name: spec.recipe, disk: dir, saves, pictures, base: typeof spec.from === "object" ? spec.from.snapshot : null });
		}
	}
	return out;
}

async function rebuild(ids) {
	RECIPE_LIB = await import("../dist/sparc/recipe.js");
	const all = recipes();
	const makes = (r) => r.saves.map((s) => `snaps/${r.disk}/${s}.zip`);
	const probes = rest.includes("--probes");
	const kept = (r) => probes || r.saves.length > 0 || r.pictures.length > 0;
	const want = new Set(rest.includes("--all") ? all.filter(kept) : []);
	for (const id of ids) {
		const r = all.find((x) => x.saves.includes(id) || x.name === id);
		if (!r) throw new Error(`no recipe saves ${id}`);
		want.add(r);
	}
	for (let grew = true; grew; ) {
		grew = false;
		for (const r of all) {
			if (want.has(r) || !r.base || !kept(r)) continue;
			if ([...want].some((w) => makes(w).includes(r.base))) {
				want.add(r);
				grew = true;
			}
		}
	}
	const order = [];
	const visit = (r) => {
		if (order.includes(r)) return;
		const base = all.find((x) => want.has(x) && makes(x).includes(r.base));
		if (base) visit(base);
		order.push(r);
	};
	for (const r of want) visit(r);
	console.log(`rebuilding ${order.map((r) => r.name).join(", ")}`);
	if (rest.includes("--dry-run")) return;
	const rels = [];
	const changed = [];
	const pictured = new Set(order.flatMap((r) => r.pictures));
	for (const r of order) {
		const out = join("/tmp/sparc-recipe", r.name);
		console.log(`\n== ${r.name}`);
		execFileSync("node", [join(HERE, "sparc-recipe.mjs"), r.file, "--out", out, "--quiet"], { stdio: ["ignore", "inherit", "inherit"] });
		for (const s of r.saves) {
			const zip = join(out, `${s}.zip`);
			addPicture(zip, s);
			const { rel, picture } = install(zip, s, true);
			rels.push(rel, ...(picture ? [picture.split("?")[0]] : []));
			try {
				if (catalogEntry(s, rel, readSnap(zip), true, pictured.has(s) ? null : picture)) changed.push(s);
			} catch (e) {
				console.log(`catalog: ${e.message}`);
			}
		}
		for (const id of r.pictures) {
			const picture = installPicture(out, id, r.disk);
			if (!picture) continue;
			rels.push(picture.split("?")[0]);
			if (setPicture(id, picture)) changed.push(id);
		}
	}
	finishPublishing(rels, changed, changed.length > 0);
}
let RECIPE_LIB = null;

try {
	if (cmd === "latest") latest();
	else if (cmd === "show" && positional[0]) show(positional[0]);
	else if (cmd === "install" && positional[0]) install(positional[0], positional[1]);
	else if (cmd === "publish" && positional[1]) publish(positional[0], positional[1]);
	else if (cmd === "rebuild" && (positional.length || rest.includes("--all"))) await rebuild(positional);
	else {
		process.stderr.write(
			"usage: sparc-snap.mjs latest | show ZIP [--out DIR] [--seconds S] [--hd PATH] [--hd1 PATH] | install ZIP ID [--force]\n" +
				"       | publish ZIP|latest ID [--title T --description D] [--from ENTRY] [--path P] [--no-check] [--no-upload] [--deploy]\n" +
				"       | rebuild ID... | --all [--probes] [--dry-run] [--no-upload] [--deploy]\n",
		);
		process.exit(2);
	}
} catch (e) {
	process.stderr.write(`sparc-snap: ${e.message}\n`);
	process.exit(1);
}
