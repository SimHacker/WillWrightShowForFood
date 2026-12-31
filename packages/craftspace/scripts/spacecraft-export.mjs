#!/usr/bin/env node
// Make a CraftSpace pack from one of SpaceCraft's exported collections: the items its Unity demo
// showed (WebSites/SpaceCraft/StreamingAssets/Content/collections/<id>), each with its cover.
// The pack is a directory the page loads from /packs/craftspace/<id>/:
//
//   things.json       the collection, as CraftSpace things, covers at their pack URLs
//   arrangement.json  a starting arrangement, settled here around the magnets below
//   covers/<id>.jpg   each item's cover
//
// The pack goes to $CRAFTSPACE_WORK (~/GroundUp/git/craftspace-packs), out of git; upload it with
// scripts/craftspace-packs-upload.sh.
//
//   node packages/craftspace/scripts/spacecraft-export.mjs [SPACECRAFT_COLLECTION_DIR] [ID]
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readSpaceCraft } from "../dist/node.js";
import { Space } from "../dist/index.js";

const SRC = process.argv[2] ?? join(process.env.HOME, "GroundUp/SpaceCraft/SpaceCraft/WebSites/SpaceCraft/StreamingAssets/Content/collections/scifi");
const ID = process.argv[3] ?? "scifi";
const OUT = join(process.env.CRAFTSPACE_WORK ?? join(process.env.HOME, "GroundUp/git/craftspace-packs"), ID);
const BASE = `/packs/craftspace/${ID}/`;

// Magnets for the demo's first arrangement: searches that gather the books into neighborhoods.
// Each pulls 5 to 21 of the 154 books, and the 29 that are only "science fiction" stay in the middle.
const MAGNETS = ["time travel", "space voyages", "aliens life on other planets", "mars martians", "comics", "dystopias", "artificial intelligence", "short stories magazine", "asimov", "dune"];

const collection = readSpaceCraft(SRC, (id) => `${BASE}covers/${id}.jpg`);
mkdirSync(join(OUT, "covers"), { recursive: true });
for (const t of collection.things) {
	const from = join(SRC, "items", t.id, "cover.jpg");
	if (existsSync(from)) copyFileSync(from, join(OUT, "covers", `${t.id}.jpg`));
}
// The books' own pictures are tall, so give them a little more room.
const space = new Space(collection.things, { baseSize: 64 });
const r = space.ringRadius() * 1.15;
MAGNETS.forEach((q, i) => {
	const a = (i / MAGNETS.length) * 2 * Math.PI - Math.PI / 2;
	space.addMagnet(q, { x: Math.cos(a) * r, y: Math.sin(a) * r }, { scoreMin: 0.5 });
});
const steps = space.settle(4000);
space.setHome();
writeFileSync(join(OUT, "things.json"), JSON.stringify(collection));
writeFileSync(join(OUT, "arrangement.json"), JSON.stringify(space.arrangement()));
console.log(`${collection.things.length} things, ${collection.things.filter((t) => t.pictures.length).length} covers, settled in ${steps} steps, into ${OUT}`);
