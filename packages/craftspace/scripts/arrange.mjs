// A starting arrangement for a CraftSpace pack, from its collection's YAML: a magnet for each value
// of one facet, in the order the YAML lists the facet's values, placed clockwise around the circle
// from the top, then the space settled and saved as the pack's arrangement.json. So a collection
// whose values tell a story (AtkinsonSpace's stages of the Lisa's design) opens in that order.
//
//   node packages/craftspace/scripts/arrange.mjs COLLECTION.yml FACET
//
// Run it after media-pack.mjs, which writes the pack's things.json.
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { Space, Magnet, FAR } from "../dist/index.js";

const [yml, facet] = process.argv.slice(2);
if (!yml || !facet) throw new Error("usage: node arrange.mjs COLLECTION.yml FACET");
const spec = parse(readFileSync(yml, "utf8"));
const values = spec.facets?.[facet]?.values;
if (!values?.length) throw new Error(`${yml}: facet ${facet} lists no values`);
const out = join(process.env.CRAFTSPACE_WORK ?? join(homedir(), "GroundUp/git/craftspace-packs"), spec.id);
const collection = JSON.parse(readFileSync(join(out, "things.json"), "utf8"));
const space = new Space(collection.things);
const r = space.ringRadius();
space.magnets = values.map((v, i) => {
	const a = (i / values.length) * 2 * Math.PI - Math.PI / 2;
	return new Magnet(`${facet}:${v}`, v, { radius: FAR, strength: 2, scoreMin: 0.8 }, { x: Math.cos(a) * r, y: Math.sin(a) * r }, facet);
});
const steps = space.settle(4000);
space.setHome();
writeFileSync(join(out, "arrangement.json"), JSON.stringify(space.arrangement()));
console.log(`${out}/arrangement.json: ${values.length} ${facet} magnets in order, settled in ${steps} steps`);
