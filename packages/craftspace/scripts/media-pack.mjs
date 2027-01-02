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
// With FULL_DIR, each thing also gets a page, pages/<id>.html, which is what a click opens: its
// title, large, the picture fitted to the width, its caption, and its facets and keywords as
// magnet links. In a window on the space's page a magnet link puts that magnet in beside the
// thing; on its own it opens the space (the YAML's `room`) with that magnet in the middle.
//
// --check reads the YAML and the files and says what is missing, writing nothing.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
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
/** The mark controls every page carries (../page-marks.js), inlined. */
const PAGE_MARKS = readFileSync(new URL("../page-marks.js", import.meta.url), "utf8").replace(/<\/script/gi, "<\\/script");

// `include` names more item files, beside this one, whose items join the collection (CatSpace
// includes GWERN-CATS.yml, made by gwern-import.py).
for (const inc of spec.include ?? []) {
	const more = parse(readFileSync(join(dirname(yml), inc), "utf8"));
	spec.items = [...(spec.items ?? []), ...(more.items ?? [])];
}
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
	// Facets worked out from what the item already says (the YAML's `derive`): a rule gives its
	// facet its value when any of its words is among the item's values or keywords. CatSpace's
	// topics come this way, so a cat asleep and gwern.net's sleep research meet at one magnet.
	for (const [f, rules] of Object.entries(spec.derive ?? {})) {
		const have = new Set([...Object.values(facets).flat(), ...(item.keywords ?? [])].map((x) => String(x).toLowerCase()));
		// A fallback rule only gives its value when no other rule gave one: a broad topic
		// (CatSpace's minds) for what has no narrower one, so it doesn't pull everything.
		for (const r of [...rules.filter((r) => !r.fallback), ...rules.filter((r) => r.fallback)]) {
			if (r.fallback && facets[f]?.length) continue;
			if (!r.when.some((w) => have.has(String(w).toLowerCase()))) continue;
			const list = (facets[f] ??= []);
			if (!list.includes(r.value)) list.push(r.value);
		}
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
		// What it's related to in the collection, drawn as lines between them: `related` is a list of
		// ids, or of { id, why }, the why shown when you point at the line's end.
		links: (item.related ?? []).map((/** @type {any} */ r) => (typeof r === "string" ? { rel: "related", url: `#${r}` } : { rel: "related", url: `#${r.id}`, ...(r.why ? { title: r.why } : {}) })),
		// What a search magnet reads: the caption and story, then the item's keywords and its facet
		// values in words, so a search for "box" finds a cat in a box the caption never mentions.
		text: [item.caption, item.story, ...(item.said ?? []).map((q) => q.words), [...(item.keywords ?? []), ...Object.values(facets).flat()].join(" ")].filter(Boolean),
		...(item.year || item.date ? { date: String(item.date ?? item.year) } : {}),
		...(item.opens ? { opens: item.opens } : fullDir ? { opens: `/packs/craftspace/${id}/pages/${item.id}.html` } : {}),
		// A video plays in the space itself when you zoom in on it: its embed URL (YouTube's
		// /embed/ form, or a video file's URL).
		...(item.video ? { video: item.video } : {}),
		// A sound bite: a short clip that plays when the thing is pressed (SOUNDBOARD.md). Its file
		// sits beside the pictures and goes into the pack's media; rate and spread are its defaults.
		...(item.bite ? { bite: { url: `/packs/craftspace/${id}/media/${item.bite.file}`, ...(item.bite.rate ? { rate: item.bite.rate } : {}), ...(item.bite.spread !== undefined ? { spread: item.bite.spread } : {}) } } : {}),
	});
	if (!check) {
		if (src && existsSync(src)) {
			mkdirSync(join(out, "media"), { recursive: true });
			copyFileSync(src, join(out, "media", name));
		}
		if (item.bite?.file) {
			const clip = join(mediaDir, item.bite.file);
			if (existsSync(clip)) {
				mkdirSync(join(out, "media"), { recursive: true });
				copyFileSync(clip, join(out, "media", item.bite.file));
			} else missing.push(`${item.id}: its bite ${item.bite.file}`);
		}
		if (fullDir) {
			// Every thing has a page, a picture or not: its player, caption, facets and credits.
			const full = name && existsSync(join(fullDir, item.file));
			if (full) {
				mkdirSync(join(out, "full"), { recursive: true });
				copyFileSync(join(fullDir, item.file), join(out, "full", name));
			}
			mkdirSync(join(out, "pages"), { recursive: true });
			writeFileSync(join(out, "pages", `${item.id}.html`), page(item, facets, full ? name : ""));
		}
	}
}
/** Text made safe for HTML. @param {unknown} t */
function esc(t) {
	return String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/**
 * What a thing's page shows at the top. A thing can be any kind of media, and says what it has:
 *   embed       a player's page to put in an iframe (YouTube's /embed/ form, Stanford's embed)
 *   media_url   the file itself: a video (mp4, webm), audio (mp3, m4a, ogg) or a picture
 * and otherwise its picture, full size. @param {any} item @param {string} name
 */
function player(item, name) {
	if (item.embed)
		return `<div class="player"><iframe src="${esc(item.embed)}" title="${esc(item.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
	const url = item.media_url;
	if (url && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url))
		return `<video controls preload="metadata" src="${esc(url)}"${name ? ` poster="../full/${esc(name)}"` : ""}></video>`;
	if (url && /\.(mp3|m4a|ogg|oga|wav|flac)(\?|$)/i.test(url))
		return `${name ? `<img src="../full/${esc(name)}" alt="${esc(item.title)}">` : ""}<audio controls preload="metadata" src="${esc(url)}"></audio>`;
	return name ? `<a href="../full/${esc(name)}" target="_blank" rel="noopener" title="The picture full size"><img src="../full/${esc(name)}" alt="${esc(item.title)}"></a>` : "";
}

/** Where it came from, whose it is, and the links out. @param {any} item @param {string} name */
function credits(item, name) {
	const links = [
		...(item.source ? [[item.source, item.source_label ?? "Source"]] : []),
		...(item.transcript ? [[item.transcript, "Read the transcript"]] : []),
		...(item.links ?? []).map((/** @type {any} */ l) => (typeof l === "string" ? [l, l] : [l.url, l.label ?? l.url])),
		...(name && !item.embed && !item.media_url ? [[`../full/${name}`, "Full size"]] : []),
	];
	return [
		item.credit ? `<p class="full">${esc(item.credit)}</p>` : "",
		item.rights ? `<p class="full">${esc(item.rights)}</p>` : "",
		links.length ? `<p class="full">${links.map(([u, t]) => `<span class="ui"><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></span>`).join(" ")}</p>` : "",
	].join("\n");
}

/**
 * What someone said about the thing, in a talk: each quotation with links to its moment in the
 * video and, where the talk has one, to the same moment in its transcript. An item's `said` is a
 * list of { at, video, words, by?, transcript? }; `by` defaults to the spec's `said_by`, and
 * `transcript` to the spec's `said_transcript` with `#t-<seconds>` added, the anchor each time
 * in a proofread transcript carries.
 * @param {any} item
 */
function said(item) {
	if (!item.said?.length) return "";
	const secs = (/** @type {string} */ t) => String(t).split(":").reduce((a, n) => a * 60 + Number(n), 0);
	return item.said
		.map((q) => {
			const tr = q.transcript ?? (spec.said_transcript ? `${spec.said_transcript}#t-${secs(q.at)}` : "");
			const read = tr ? ` \u00b7 <a href="${esc(tr)}" target="_blank" rel="noopener">in the transcript</a>` : "";
			return `<blockquote><p>\u201c${esc(q.words)}\u201d</p><p>${esc(q.by ?? spec.said_by ?? "")} <a href="${esc(q.video)}" target="_blank" rel="noopener">at ${esc(q.at)} in the video</a>${read}</p></blockquote>`;
		})
		.join("\n");
}

/**
 * A thing's page: title, picture, caption, and its facets and keywords as magnet links.
 * @param {any} item @param {Record<string, string[]>} facets @param {string} name
 */
function page(item, facets, name) {
	const room = spec.room ?? "/machine/";
	const words = { cat: "Cats", kind: "Kind", activity: "Doing", place: "Where", mood: "Mood", tags: "Tags" };
	const link = (search, text) =>
		`<a class="magnet tag" href="${esc(room)}?center=${encodeURIComponent(search)}" data-search="${esc(search)}" title="A magnet for ${esc(text)}">${esc(text)}</a>`;
	const rows = Object.entries(facets)
		.filter(([, vs]) => vs.length)
		.map(([f, vs]) => `<div><b>${esc(words[f] ?? f)}</b> ${vs.map((v) => link(`${f}:${v}`, v)).join(" ")}</div>`);
	if (item.keywords?.length) rows.push(`<div><b>Keywords</b> ${item.keywords.map((k) => link(k, k)).join(" ")}</div>`);
	return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(item.title)}</title>
<link rel="stylesheet" href="/fonts/reading.css">
<style>
/* The Machine Room's reading.css (apps/ties/static/fonts/reading.css) does the type, links and
   colors; here only a thing's page's own layout. */
body { padding: 14px 0 24px; }
h1 { text-align: left; font-size: 1.7em; margin: 0 0 12px; }
main { max-width: 52rem; }
img { display: block; width: auto; max-width: 100%; max-height: 70vh; height: auto; }
.facets { font: 15px/1.6 var(--MR-sans); color: var(--MR-text-quiet-color); margin-top: 1.2em; border-top: 1px solid var(--MR-rule-color); padding-top: 0.6em; }
.facets div { margin: 3px 0; }
.facets b { display: inline-block; min-width: 6.5em; font-weight: 600; font-variant-caps: small-caps; letter-spacing: 0.03em; }
.full { font: 14px/1.5 var(--MR-sans); color: var(--MR-text-quiet-color); }
.player { position: relative; width: 100%; aspect-ratio: 4 / 3; }
.player iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
video, audio { display: block; width: 100%; margin: 6px 0; }
</style></head><body><main>
<h1>${esc(item.title)}</h1>
${player(item, name)}
<p>${esc(item.caption)}</p>
${(item.paragraphs ?? []).map((t) => `<p>${esc(t)}</p>`).join("\n")}
${said(item)}
<div class="facets">${rows.join("\n")}</div>
${credits(item, name)}
</main>
<script>const CRAFTSPACE_THING = ${JSON.stringify(item.id)};
${PAGE_MARKS}</script>
<script>
// In a window on the space's page, a magnet link puts the magnet in the space beside this thing.
const framed = window.parent !== window;
for (const a of document.querySelectorAll("a.magnet"))
	a.addEventListener("click", (e) => {
		if (!framed) return;
		e.preventDefault();
		window.parent.postMessage({ craftspace: "magnet", search: a.dataset.search, thing: ${JSON.stringify(item.id)} }, location.origin);
	});
</script>
</body></html>
`;
}

for (const m of missing) console.error(`missing: ${m}`);
if (check) {
	console.log(`${things.length} items, ${missing.length} problems`);
	process.exit(missing.length ? 1 : 0);
}
mkdirSync(out, { recursive: true });
// Each facet's order, where the YAML gives one (its values, or an order for a free facet): the page
// places that facet's magnets clockwise from the top in this order.
const facetOrder = Object.fromEntries(facetNames.map((f) => [f, spec.facets[f]?.order ?? spec.facets[f]?.values]).filter(([, v]) => Array.isArray(v)));
writeFileSync(join(out, "things.json"), JSON.stringify({ id, title: spec.title, ...(Object.keys(facetOrder).length ? { facetOrder } : {}), things }, null, 1));
console.log(`${out}: ${things.length} things, ${things.filter((t) => t.pictures.length).length} with pictures, ${repeats} repeats left out (${basename(yml)})`);
