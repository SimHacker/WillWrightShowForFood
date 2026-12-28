#!/usr/bin/env node
// Mirror the SqueakJS worlds (squeak/WORLDS.yml) into the packs: every image, changes, sources
// and zip file, and every file of their template folders (walked through each folder's
// sqindex.json, as SqueakJS reads them), from where they were published, or from the Wayback
// Machine's copy when the original no longer answers. A world whose files can't be had that way
// names `fallback` sources: archives (zip, tar.gz, or one gzipped file) with the same files
// inside, such as Squeak's own releases on files.squeak.org. `take` maps a path inside the
// archive to the world's file name ("-" for a gzipped file's one file), and `tree` maps a
// folder inside it to a template folder, which gets an sqindex.json in every directory, as
// SqueakJS reads them. Writes squeak/PACKS.yml: each file's path, size, sha1 and where it came
// from.
//
//   node scripts/squeak-mirror.mjs [ID...]      into $SQUEAK_WORK (~/GroundUp/git/squeak-packs)
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { parse, stringify } from "yaml";

const HERE = dirname(new URL(import.meta.url).pathname);
const ROOT = join(HERE, "..");
const OUT = process.env.SQUEAK_WORK ?? join(process.env.HOME, "GroundUp/git/squeak-packs");
const { worlds } = parse(readFileSync(join(ROOT, "squeak/WORLDS.yml"), "utf8"));
const packsFile = join(ROOT, "squeak/PACKS.yml");
const packs = existsSync(packsFile) ? parse(readFileSync(packsFile, "utf8")) ?? {} : {};
const want = process.argv.slice(2);

async function get(url) {
	try {
		const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
		if (r.ok) return { bytes: Buffer.from(await r.arrayBuffer()), from: url };
	} catch {}
	// Gone from where it was: the Wayback Machine's closest copy, as it was saved (id_).
	const a = await fetch(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(60000) })
		.then((r) => r.json()).catch(() => null);
	const ts = a?.archived_snapshots?.closest?.timestamp;
	if (ts) {
		// The Wayback Machine limits how often it is asked (429): a pause before each file, and
		// longer ones when it says no.
		const wb = `https://web.archive.org/web/${ts}id_/${url}`;
		for (const wait of [5, 30, 60, 120, 240]) {
			await new Promise((ok) => setTimeout(ok, wait * 1000));
			const r = await fetch(wb, { signal: AbortSignal.timeout(300000) }).catch(() => null);
			if (r?.ok) return { bytes: Buffer.from(await r.arrayBuffer()), from: wb };
			if (r && r.status !== 429 && r.status < 500) break;
		}
	}
	throw new Error(`not found: ${url}`);
}

async function keep(id, rel, url) {
	const path = join(OUT, id, rel);
	const key = `${id}/${rel}`;
	if (existsSync(path) && packs[key]) return;
	const { bytes, from } = await get(url);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, bytes);
	packs[key] = { size: bytes.length, sha1: createHash("sha1").update(bytes).digest("hex"), from };
	console.log(`${key} ${bytes.length} ${from === url ? "" : "(Wayback)"}`);
}

async function template(id, rel, url) {
	const { bytes } = await get(`${url}/sqindex.json`);
	await keep(id, `${rel}/sqindex.json`, `${url}/sqindex.json`);
	for (const [name, , , isDir] of JSON.parse(bytes.toString("utf8"))) {
		if (isDir) await template(id, `${rel}/${name}`, `${url}/${name}`);
		else await keep(id, `${rel}/${name}`, `${url}/${name}`);
	}
}

// A file's record in PACKS.yml, from bytes on disk.
function record(id, rel, path, from) {
	const bytes = readFileSync(path);
	packs[`${id}/${rel}`] = { size: bytes.length, sha1: createHash("sha1").update(bytes).digest("hex"), from };
}

// SqueakJS's index of a template directory: [name, ctime, mtime, isDir, size] for each entry,
// times in Squeak's seconds (from 1901). Written into every directory under `dir`.
const SQUEAK_EPOCH = Date.UTC(1901, 0, 1) / 1000;
function indexTree(id, root, rel) {
	const dir = join(root, rel);
	const entries = [];
	for (const name of readdirSync(dir).sort()) {
		if (name === "sqindex.json" || name.startsWith(".")) continue;
		const st = statSync(join(dir, name));
		const t = Math.floor(st.mtimeMs / 1000 - SQUEAK_EPOCH);
		entries.push([name, t, t, st.isDirectory(), st.isDirectory() ? 0 : st.size]);
		if (st.isDirectory()) indexTree(id, root, `${rel}/${name}`);
	}
	writeFileSync(join(dir, "sqindex.json"), JSON.stringify(entries));
	record(id, `${rel}/sqindex.json`, join(dir, "sqindex.json"), "made by squeak-mirror.mjs");
}

// Download an archive once, into the work directory's .downloads.
async function download(url) {
	const cache = join(OUT, ".downloads", createHash("sha1").update(url).digest("hex").slice(0, 12) + "-" + url.split("/").pop());
	if (!existsSync(cache)) {
		const { bytes } = await get(url);
		mkdirSync(dirname(cache), { recursive: true });
		writeFileSync(cache, bytes);
	}
	return cache;
}

// Copy a directory tree.
function copyTree(from, to) {
	mkdirSync(to, { recursive: true });
	for (const name of readdirSync(from)) {
		const st = statSync(join(from, name));
		if (st.isDirectory()) copyTree(join(from, name), join(to, name));
		else copyFileSync(join(from, name), join(to, name));
	}
}

async function fallback(w) {
	for (const src of w.fallback ?? []) {
		const file = await download(src.url);
		const tmp = mkdtempSync(join(tmpdir(), "squeak-"));
		try {
			if (/\.zip$/i.test(src.url)) execFileSync("unzip", ["-q", "-o", file, "-d", tmp]);
			else if (/\.(tar\.gz|tgz)$/i.test(src.url)) execFileSync("tar", ["-xzf", file, "-C", tmp]);
			else if (/\.gz$/i.test(src.url)) writeFileSync(join(tmp, "-"), execFileSync("gunzip", ["-c", file], { maxBuffer: 1 << 30 }));
			for (const [inside, name] of Object.entries(src.take ?? {})) {
				const to = join(OUT, w.id, name);
				mkdirSync(dirname(to), { recursive: true });
				copyFileSync(join(tmp, inside), to);
				record(w.id, name, to, inside === "-" ? src.url : `${src.url}#${inside}`);
				console.log(`${w.id}/${name} (from ${src.url.split("/").pop()})`);
			}
			for (const [inside, dir] of Object.entries(src.tree ?? {})) {
				copyTree(join(tmp, inside), join(OUT, w.id, dir));
				const walk = (rel) => {
					for (const name of readdirSync(join(OUT, w.id, rel))) {
						const st = statSync(join(OUT, w.id, rel, name));
						if (st.isDirectory()) walk(`${rel}/${name}`);
						else if (name !== "sqindex.json") record(w.id, `${rel}/${name}`, join(OUT, w.id, rel, name), `${src.url}#${inside}`);
					}
				};
				walk(dir);
				indexTree(w.id, join(OUT, w.id), dir);
				console.log(`${w.id}/${dir}/ (from ${src.url.split("/").pop()})`);
			}
		} finally {
			rmSync(tmp, { recursive: true, force: true });
		}
	}
}

for (const w of worlds) {
	if (want.length && !want.includes(w.id)) continue;
	try {
		for (const f of [...(w.files ?? []), ...(w.zip ?? [])]) await keep(w.id, f, `${w.from}/${f}`);
		for (const [, dir] of Object.entries(w.templates ?? {})) await template(w.id, dir, `${w.from}/${dir}`);
	} catch (e) {
		if (w.fallback) {
			console.error(`${w.id}: ${e.message}; from the fallback sources`);
			try {
				await fallback(w);
			} catch (e2) {
				console.error(`${w.id}: fallback: ${e2.message}`);
			}
		} else console.error(`${w.id}: ${e.message}`);
	}
	writeFileSync(join(ROOT, "../../apps/ties/static/squeakjs/worlds.json"), JSON.stringify(worlds, null, 1) + "\n");
	writeFileSync(packsFile, "# The SqueakJS packs: each file's size, sha1 and where it came from (scripts/squeak-mirror.mjs).\n" + stringify(packs));
}
