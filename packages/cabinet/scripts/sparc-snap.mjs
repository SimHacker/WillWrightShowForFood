#!/usr/bin/env node
// SPARCstation snapshots from the page, for making cabinets of them (sparcstation/catalog.yml).
//
//   node scripts/sparc-snap.mjs latest                     the newest snapshot zips in ~/Downloads
//   node scripts/sparc-snap.mjs show ZIP [--out DIR] [--seconds S] [--hd PATH] [--hd1 PATH]
//   node scripts/sparc-snap.mjs install ZIP ID [--force]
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
// the place a catalog entry's runs.snapshot names. It does not edit the catalog.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const PROM = join(dirname(fileURLToPath(import.meta.url)), "sparc-prom.mjs");
// sparc-prom.mjs counts emulated seconds in SPARCstation 1 cycles, 20 MHz, on either model.
const HARNESS_HZ = 20_000_000;

const [cmd, ...rest] = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = rest.indexOf(name);
	return i >= 0 ? rest[i + 1] : dflt;
};
const VALUED = new Set(["--out", "--seconds", "--hd", "--hd1"]);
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
function imagesBySha() {
	const dir = join(W, "disks");
	const out = new Map();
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

function install(path, id) {
	if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error("install needs an ID, the catalog entry's id (lower case, digits, dashes)");
	const snap = readSnap(path);
	const disks = disksFor(snap);
	const system = basename(disks[3], ".hd");
	const dest = join(W, "snaps", system, `${id}.zip`);
	if (existsSync(dest) && !rest.includes("--force")) throw new Error(`${dest} is there; --force replaces it`);
	mkdirSync(dirname(dest), { recursive: true });
	copyFileSync(path, dest);
	const sha = createHash("sha1").update(readFileSync(dest)).digest("hex");
	writeFileSync(`${dest}.sha1`, `${sha}\n`);
	console.log(`${dest}\n${sha}\nruns.snapshot: snaps/${system}/${id}.zip`);
}

function latest() {
	const dir = join(homedir(), "Downloads");
	const zips = readdirSync(dir)
		.filter((f) => f.endsWith(".zip"))
		.map((f) => ({ f: join(dir, f), t: statSync(join(dir, f)).mtimeMs }))
		.sort((a, b) => b.t - a.t)
		.slice(0, 40);
	for (const { f, t } of zips) {
		let ok = false;
		try {
			ok = isSnapshot(f);
		} catch {
			// not a zip unzip can read
		}
		if (ok) console.log(`${new Date(t).toISOString()}  ${f}`);
	}
}

try {
	if (cmd === "latest") latest();
	else if (cmd === "show" && positional[0]) show(positional[0]);
	else if (cmd === "install" && positional[0]) install(positional[0], positional[1]);
	else {
		process.stderr.write("usage: sparc-snap.mjs latest | show ZIP [--out DIR] [--seconds S] [--hd PATH] [--hd1 PATH] | install ZIP ID [--force]\n");
		process.exit(2);
	}
} catch (e) {
	process.stderr.write(`sparc-snap: ${e.message}\n`);
	process.exit(1);
}
