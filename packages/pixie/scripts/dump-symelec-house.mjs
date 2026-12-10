// Plays SYMELEC's house demo headless and writes its ring area to fixtures/symelec-house.json.
// Needs packages/cabinet built (npm run build there). Run from anywhere:
//   node packages/pixie/scripts/dump-symelec-house.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cabinet = new URL("../../cabinet/dist/", import.meta.url);
const load = (f) => import(new URL(f, cabinet).href);
const { Cabinet } = await load("cabinet.js");
const { loadSymelec } = await load("symelec-fixtures.js");
const { DemoPlayer, houseDemo } = await load("symelec-demo.js");
const { Clock } = await load("plugins/clock.js");
const { LightPen } = await load("plugins/lightpen.js");
const { Pdp7 } = await load("plugins/pdp7.js");
const { Teletype } = await load("plugins/teletype.js");
const { TinyTitan } = await load("plugins/tiny-titan.js");
const { Type340 } = await load("plugins/type340.js");

const cpu = new Pdp7({ coreWords: 8192 });
loadSymelec(cpu, ["core8k", "bigpic"]);
const pen = new LightPen({ aperture: 12, name: "demo", enabled: false });
const t340 = new Type340({ fetch: (a) => cpu.read(a), store: (a, w) => cpu.write(a, w), pens: [pen] });
const box = new Cabinet({ cpu, devices: [t340, new Teletype({ printCycles: 200 }), new Clock({ cpu }), new TinyTitan()] });
t340.clock = () => box.cycles;
cpu.pc = 0o22;
for (let i = 0; i < 30 && !t340.lastFrame; i += 1) box.run(100_000);
const player = new DemoPlayer(houseDemo({ cpu, pen }));
let spent = 0;
while (!player.done && spent < 40_000_000) spent += player.advance((n) => box.run(n), 50_000);

// Addresses from tapes/symelec/symelec-symbols.tsv.
const at = { SAVINS: 0o5146, SAVSUB: 0o5147, BEG: 0o5162, END: 0o5163, FREE: 0o12011 };
const o = (w) => w.toString(8);
const beg = cpu.read(at.BEG) & 0o17777;
const end = cpu.read(at.END) & 0o17777;
const words = [];
for (let a = beg; a < end; a += 1) words.push(o(cpu.read(a)));
const out = {
	note: "SYMELEC (core8k, bigpic) after the house demo: BEG to END. Words in octal.",
	beg: o(beg),
	savins: o(cpu.read(at.SAVINS)),
	savsub: o(cpu.read(at.SAVSUB)),
	free: o(cpu.read(at.FREE) & 0o17777),
	words,
};
const file = fileURLToPath(new URL("../fixtures/symelec-house.json", import.meta.url));
writeFileSync(file, `${JSON.stringify(out)}\n`);
console.log(`${words.length} words from ${o(beg)}; SAVINS ${out.savins}, SAVSUB ${out.savsub}`);
