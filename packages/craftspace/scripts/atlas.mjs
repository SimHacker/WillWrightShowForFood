// Thumbnail atlases for a CraftSpace pack: every thing's picture, small, on a few big sheets, at
// several sizes, so the page draws hundreds of pictures from a handful of files. The page first
// loads level 0, one sheet with every picture at 32 pixels, and the whole space shows at once;
// as you zoom in, it loads the sheets of the next level that hold what's on screen, and past the
// largest level it loads the thing's own picture.
//
//   level   cell    per sheet      sheet size
//   0       32 px   all of them    up to ceil(sqrt(n)) cells square (601 pictures: 800 px)
//   1       64 px   256            1024 px
//   2       128 px  64             1024 px
//   3       256 px  16             1024 px
//
// A picture is fitted into its cell, not cropped, and centered; atlas.json says where each one is
// on each level: { cells, sheets: [[url, ...] per level], at: { id: [[sheet, x, y, w, h] per level] } },
// the urls relative to the pack. Sheets are WebP. Needs ImageMagick (magick).
//
//   node packages/craftspace/scripts/atlas.mjs PACK_DIR      (e.g. ~/GroundUp/git/craftspace-packs/catspace)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const dir = process.argv[2];
if (!dir || !existsSync(join(dir, "things.json"))) {
	console.error("usage: node atlas.mjs PACK_DIR (a pack with things.json)");
	process.exit(2);
}
const id = basename(dir);
const { things } = JSON.parse(readFileSync(join(dir, "things.json"), "utf8"));
const prefix = `/packs/craftspace/${id}/`;

// Each thing's first picture, as a file in the pack.
const items = [];
for (const t of things) {
	const url = t.pictures?.[0]?.url;
	if (!url?.startsWith(prefix)) continue;
	const file = join(dir, url.slice(prefix.length));
	if (existsSync(file)) items.push({ id: t.id, file });
}
if (!items.length) {
	console.error(`${dir}: no pictures in the pack to make an atlas of`);
	process.exit(1);
}

// Their sizes, in one call.
const dims = execFileSync("magick", ["identify", "-format", "%w %h\n", ...items.map((i) => `${i.file}[0]`)], { maxBuffer: 1 << 26 })
	.toString()
	.trim()
	.split("\n")
	.map((l) => l.split(" ").map(Number));
items.forEach((it, k) => ([it.w, it.h] = dims[k]));

const CELLS = [32, 64, 128, 256];
const SHEET = 1024;
const out = join(dir, "atlas");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const sheets = [];
const at = Object.fromEntries(items.map((i) => [i.id, []]));
CELLS.forEach((cell, level) => {
	const cols = level === 0 ? Math.ceil(Math.sqrt(items.length)) : SHEET / cell;
	const per = level === 0 ? items.length : cols * cols;
	const urls = [];
	for (let s = 0; s * per < items.length; s++) {
		const group = items.slice(s * per, (s + 1) * per);
		const rows = Math.ceil(group.length / cols);
		const name = `atlas/${level}-${s}.webp`;
		execFileSync(
			"magick",
			["montage", ...group.map((i) => `${i.file}[0]`), "-tile", `${cols}x${rows}`, "-geometry", `${cell}x${cell}+0+0`, "-background", "none", "-quality", "80", join(dir, name)],
			{ maxBuffer: 1 << 26 }
		);
		urls.push(name);
		group.forEach((it, k) => {
			const f = Math.min(cell / it.w, cell / it.h);
			const w = Math.max(1, Math.round(it.w * f));
			const h = Math.max(1, Math.round(it.h * f));
			const x = (k % cols) * cell + Math.floor((cell - w) / 2);
			const y = Math.floor(k / cols) * cell + Math.floor((cell - h) / 2);
			at[it.id].push([s, x, y, w, h]);
		});
	}
	sheets.push(urls);
	console.log(`level ${level}: ${cell} px, ${urls.length} sheet${urls.length > 1 ? "s" : ""}`);
});
writeFileSync(join(dir, "atlas.json"), JSON.stringify({ cells: CELLS, sheets, at }));
console.log(`${dir}/atlas.json: ${items.length} pictures`);
