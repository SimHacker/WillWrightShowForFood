// Make a CraftSpace pack from a collection of photos, videos and memes described in YAML, the way
// spacecraft-export.mjs makes one from SpaceCraft's books: CatSpace first (catalogs/catspace).
// The pack is a directory the page loads from /packs/craftspace/<id>/:
//
//   things.json       the collection, as CraftSpace things, pictures at their pack URLs
//   media/<file>      each item's picture: a photo, a meme, or a video's still
//
// The YAML (catalogs/catspace/CATSPACE.yml is the example) names the collection, the facets each
// item may have, and the items. An item is a picture file in the media directory given on the
// command line, a title, facets (for CatSpace: cat, kind, tags, year), a caption, and for a video
// opens (the page it opens, YouTube's) and video (what plays in the space when you zoom in on
// it). A facet can hold several values: a photo of two cats is near both their magnets. The files
// stay out of git; the YAML is the manifest that says what each one is. With no arrangement.json the page starts from the room's runs.facet: a magnet for
// each value, one for each cat.
//
// The pack goes to $CRAFTSPACE_WORK (~/GroundUp/git/craftspace-packs), out of git; upload it with
// scripts/craftspace-packs-upload.sh.
//
//   node packages/craftspace/scripts/media-pack.mjs COLLECTION.yml MEDIA_DIR [FULL_DIR] [--check]
//
// MEDIA_DIR holds the pictures the space draws, small (CatSpace's are 480 pixels on the long
// side). FULL_DIR, if given, holds the same files large: each goes to full/ in the pack, and the
// thing opens it, so a click shows the picture full size in a window on the page.
//
// --check reads the YAML and the files and says what is missing, writing nothing.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { parse } from "yaml";

const args = process.argv.slice(2);
const flag = args.find((a) => a.startsWith("--"));
const [yml, mediaDir, fullDir] = args.filter((a) => !a.startsWith("--"));
if (!yml || !mediaDir) {
	console.error("usage: node media-pack.mjs COLLECTION.yml MEDIA_DIR [FULL_DIR] [--check]");
	process.exit(2);
}
const check = flag === "--check";
const spec = parse(readFileSync(yml, "utf8"));
const id = spec.id;
if (!/^[a-z0-9-]+$/.test(id ?? "")) throw new Error(`${yml}: id must be lower case letters, digits and dashes`);
const out = join(process.env.CRAFTSPACE_WORK ?? join(homedir(), "GroundUp/git/craftspace-packs"), id);
const facetNames = Object.keys(spec.facets ?? {});
const missing = [];
const things = [];
const seen = new Set();
// An item with dup_of is a near repeat of another picture: described, kept in the YAML, left out.
let repeats = 0;
for (const item of spec.items ?? []) {
	if (item.dup_of) {
		repeats++;
		continue;
	}
	if (!item.id || seen.has(item.id)) throw new Error(`${yml}: every item needs its own id (${item.id ?? "?"})`);
	seen.add(item.id);
	const src = item.file ? join(mediaDir, item.file) : null;
	if (!src || !existsSync(src)) missing.push(`${item.id}: ${item.file ?? "no file"}`);
	const facets = {};
	for (const f of facetNames) {
		const v = item[f];
		if (v !== undefined && v !== null && v !== "") facets[f] = (Array.isArray(v) ? v : [v]).map(String);
	}
	for (const f of Object.keys(facets)) {
		const allowed = spec.facets[f]?.values;
		for (const v of facets[f]) if (allowed && !allowed.includes(v)) missing.push(`${item.id}: ${f} ${v} is not one of ${allowed.join(", ")}`);
	}
	const name = src && existsSync(src) ? `${item.id}${item.file.slice(item.file.lastIndexOf("."))}` : "";
	things.push({
		id: item.id,
		title: item.title ?? item.id,
		...(item.label ? { label: item.label } : {}),
		pictures: name ? [{ url: `/packs/craftspace/${id}/media/${name}`, role: item.kind === "video" ? "still" : "picture" }] : [],
		facets,
		links: [],
		// What a search magnet reads: the caption and story, then the item's keywords and its facet
		// values in words, so a search for "box" finds a cat in a box the caption never mentions.
		text: [item.caption, item.story, [...(item.keywords ?? []), ...Object.values(facets).flat()].join(" ")].filter(Boolean),
		...(item.year || item.date ? { date: String(item.date ?? item.year) } : {}),
		...(item.opens ? { opens: item.opens } : fullDir && name ? { opens: `/packs/craftspace/${id}/full/${name}` } : {}),
		// A video plays in the space itself when you zoom in on it: its embed URL (YouTube's
		// /embed/ form, or a video file's URL).
		...(item.video ? { video: item.video } : {}),
	});
	if (!check && src && existsSync(src)) {
		mkdirSync(join(out, "media"), { recursive: true });
		copyFileSync(src, join(out, "media", name));
		if (fullDir && existsSync(join(fullDir, item.file))) {
			mkdirSync(join(out, "full"), { recursive: true });
			copyFileSync(join(fullDir, item.file), join(out, "full", name));
		}
	}
}
for (const m of missing) console.error(`missing: ${m}`);
if (check) {
	console.log(`${things.length} items, ${missing.length} problems`);
	process.exit(missing.length ? 1 : 0);
}
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "things.json"), JSON.stringify({ id, title: spec.title, things }, null, 1));
console.log(`${out}: ${things.length} things, ${things.filter((t) => t.pictures.length).length} with pictures, ${repeats} repeats left out (${basename(yml)})`);
