// List the files in a media directory that a collection's YAML doesn't describe yet, as item
// stubs to fill in: id from the file name, file, kind from its extension, year from its date, and
// empty cat, title, activity, place, mood, tags, keywords and caption. For a video it also pulls a
// still with ffmpeg, if there is one, since the space shows the still until you zoom in.
//
//   node packages/craftspace/scripts/media-stubs.mjs catalogs/catspace/CATSPACE.yml MEDIA_DIR
//
// Writes NEW-ITEMS.yml beside the collection's YAML. Fill it in (or have Claude look at each
// picture and describe it), then move the items into the collection's items list.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { parse, stringify } from "yaml";

const [yml, mediaDir] = process.argv.slice(2);
if (!yml || !mediaDir) { console.error("usage: node media-stubs.mjs COLLECTION.yml MEDIA_DIR"); process.exit(2); }
const spec = parse(readFileSync(yml, "utf8"));
const known = new Set((spec.items ?? []).map(i => i.file));
const PHOTO = [".jpg", ".jpeg", ".png", ".heic", ".webp", ".gif"], VIDEO = [".mp4", ".mov", ".m4v", ".webm"];
const slug = s => s.toLowerCase().replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ffmpeg = (() => { try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); return true; } catch { return false; } })();
const stubs = [];
for (const f of readdirSync(mediaDir).sort()) {
	const ext = extname(f).toLowerCase();
	if (f.endsWith(".still.jpg") || known.has(f)) continue;
	const kind = PHOTO.includes(ext) ? "photo" : VIDEO.includes(ext) ? "video" : null;
	if (!kind) continue;
	let file = f;
	if (kind === "video") {
		const still = f.replace(/\.[^.]+$/, ".still.jpg");
		if (known.has(still)) continue;
		if (ffmpeg && !existsSync(join(mediaDir, still))) {
			try { execFileSync("ffmpeg", ["-y", "-ss", "1", "-i", join(mediaDir, f), "-frames:v", "1", "-q:v", "3", join(mediaDir, still)], { stdio: "ignore" }); } catch {}
		}
		file = existsSync(join(mediaDir, still)) ? still : f;
	}
	stubs.push({
		id: slug(f), file, title: "", cat: [], kind,
		...(kind === "video" ? { source: f, video: "" } : {}),
		activity: "", place: "", mood: "", tags: [], keywords: [],
		year: statSync(join(mediaDir, f)).mtime.getFullYear(), caption: "",
	});
}
const out = join(dirname(yml), "NEW-ITEMS.yml");
writeFileSync(out, "# New items to describe, then move into " + yml.split("/").pop() + "'s items.\n" + stringify({ items: stubs }));
console.log(`${stubs.length} new items in ${out}${ffmpeg ? "" : " (no ffmpeg: videos have no stills yet)"}`);
