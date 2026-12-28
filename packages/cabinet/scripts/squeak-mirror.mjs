#!/usr/bin/env node
// Mirror the SqueakJS worlds (squeak/WORLDS.yml) into the packs: every image, changes, sources
// and zip file, and every file of their template folders (walked through each folder's
// sqindex.json, as SqueakJS reads them), from where they were published, or from the Wayback
// Machine's copy when the original no longer answers. Writes squeak/PACKS.yml: each file's
// path, size, sha1 and where it came from.
//
//   node scripts/squeak-mirror.mjs [ID...]      into $SQUEAK_WORK (~/GroundUp/git/squeak-packs)
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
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

for (const w of worlds) {
	if (want.length && !want.includes(w.id)) continue;
	try {
		for (const f of [...(w.files ?? []), ...(w.zip ?? [])]) await keep(w.id, f, `${w.from}/${f}`);
		for (const [, dir] of Object.entries(w.templates ?? {})) await template(w.id, dir, `${w.from}/${dir}`);
	} catch (e) {
		console.error(`${w.id}: ${e.message}`);
	}
	writeFileSync(join(ROOT, "../../apps/ties/static/squeakjs/worlds.json"), JSON.stringify(worlds, null, 1) + "\n");
	writeFileSync(packsFile, "# The SqueakJS packs: each file's size, sha1 and where it came from (scripts/squeak-mirror.mjs).\n" + stringify(packs));
}
