// Plays a snapshot recipe (sparcstation/RECIPES.md) on the sun4c, headless: the machine it
// names, from power on or from a snapshot, through its steps, writing its shots, snapshots and a
// report of how long each stretch took, in emulated seconds and in wall time.
//
//   node scripts/sparc-recipe.mjs RECIPE.yml [--out DIR] [--from-mark LABEL] [--max S] [--quiet]
//   node scripts/sparc-recipe.mjs ops RECIPE.yml        the steps expanded, without running them
//
// Files go to DIR, /tmp/sparc-recipe/<recipe>/ unless --out says: <shot>.png (<shot>.s1.png,
// .s2.png with two screens), <save>.zip, @<mark>.zip for a mark's checkpoint, and report.yml.
// A failed wait or check writes failed.png of every screen, the report, and exits 1.
// --from-mark LABEL resumes DIR/@LABEL.zip and plays on from the step after that mark.
// --max S stops a run that passes S emulated seconds (default 7200).
// Paths in the recipe's machine and from are in the work directory (SPARC_WORK,
// ~/GroundUp/git/sparcstation); includes and templates are beside the recipe. An include can
// give the machine too; the recipe's own machine settings win.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parse, stringify } from "yaml";
import { Sun4c, SS1, SS2 } from "../dist/sparc/sun4c.js";
import { Adapter } from "../dist/net/adapter.js";
import { Switch } from "../dist/net/switch.js";
import { ScsiDisk } from "../dist/sparc/scsi.js";
import { SunKeyboard, SunMouse } from "../dist/sparc/sunkbd.js";
import { loadSun4cZip, saveSun4cZip } from "../dist/sparc/snapshot.js";
import { RecipePlayer, SECOND, afterMark, expandRecipe, parseRecipe, screenPicture, templatesOf } from "../dist/sparc/recipe.js";
import { crop, decodePng, encodePng } from "../dist/angel/png.js";
import { FileBlocks, fileSha1, makeCard, writeCardPng } from "./sparc-host.mjs";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : dflt;
};
const W = process.env.SPARC_WORK ?? join(homedir(), "GroundUp/git/sparcstation");
const onlyOps = args[0] === "ops";
const recipePath = resolve(onlyOps ? args[1] : args[0] ?? "");
if (!existsSync(recipePath)) {
	process.stderr.write("usage: node scripts/sparc-recipe.mjs [ops] RECIPE.yml [--out DIR] [--from-mark LABEL] [--max S] [--quiet]\n");
	process.exit(2);
}
const here = dirname(recipePath);
const spec = parseRecipe(readFileSync(recipePath, "utf8"));
const libraries = (spec.include ?? []).map((f) => ({ recipe: f, steps: [], ...parse(readFileSync(resolve(here, f), "utf8")) }));
const ops = expandRecipe(spec, libraries);
if (onlyOps) {
	for (const o of ops) {
		const { where, op, ...rest } = o;
		process.stdout.write(`${where.padEnd(36)} ${op} ${JSON.stringify(rest)}\n`);
	}
	process.exit(0);
}

const out = resolve(opt("--out", join("/tmp/sparc-recipe", spec.recipe)));
mkdirSync(out, { recursive: true });
const quiet = args.includes("--quiet");
const maxSeconds = Number(opt("--max", "7200"));
const fromMark = opt("--from-mark", null);

const mc = Object.assign({}, ...libraries.map((l) => l.machine ?? {}), spec.machine ?? {});
const model = { ss1: SS1, ss2: SS2 }[mc.model ?? "ss2"];
if (!model) throw new Error(`unknown machine model ${mc.model}`);
const romPath = join(W, mc.rom ?? (model === SS2 ? "roms/sun4_300/ss2-29.rom" : "roms/sun4_300/ss1v29.rom"));
const nvPath = join(W, mc.nvram ?? (model === SS2 ? "nvram/sun4_75/timekpr" : "nvram/sun4_60/timekpr"));

const diskPaths = {};
for (const [target, path] of Object.entries(mc.disks ?? {})) diskPaths[target] = join(W, path);
/** Each disk's sha1 by SCSI target, from its .sha1 sidecar when it has one, as snapshots record them. */
let shas = null;
const diskShas = () => {
	if (shas) return shas;
	shas = {};
	for (const [target, path] of Object.entries(diskPaths)) {
		const side = `${path}.sha1`;
		shas[target] = existsSync(side) ? readFileSync(side, "utf8").trim().split(/\s+/)[0] : fileSha1(path);
	}
	return shas;
};

const clock = mc.clock && mc.clock !== "now" ? Date.parse(mc.clock) / 1000 : Date.now() / 1000;
if (!Number.isFinite(clock)) throw new Error(`machine clock ${mc.clock} is not a date`);

const romBytes = readFileSync(romPath);
const nvBytes = existsSync(nvPath) ? readFileSync(nvPath) : undefined;

/** One machine from the recipe's config: a primary to drive, or a peer that only answers the network. */
function buildMachine() {
	const scsi = [];
	for (const [target, path] of Object.entries(diskPaths)) scsi[Number(target)] = new ScsiDisk(new FileBlocks(path, false));
	const fbs = (Array.isArray(mc.fb) ? mc.fb : mc.fb ? [mc.fb] : []).map((name) => makeCard(name, W));
	const keyboard = mc.kbd ? new SunKeyboard() : null;
	const mouse = mc.kbd ? new SunMouse() : null;
	const m = new Sun4c({
		model,
		rom: romBytes,
		nvram: nvBytes,
		ramMB: mc.ram ?? 16,
		epoch: Math.floor(clock),
		scsi,
		sbus: fbs.length ? fbs : [null],
		keyboard: keyboard ?? undefined,
		mouse: mouse ?? undefined,
	});
	m.scc1.txCycles = 40;
	// The cabinet's adapter on the LANCE: the router at 192.168.60.1 and 1:1 NAT to the switch (VIRTUAL-NETWORK.md).
	const net = new Adapter();
	net.toGuest = (f) => m.receiveFrame(f);
	m.plug(net);
	return { m, net, fbs, keyboard, mouse };
}

const primary = buildMachine();
const m = primary.m;
const fbs = primary.fbs;
const keyboard = primary.keyboard;
const mouse = primary.mouse;
// The switch (VIRTUAL-NETWORK.md): the primary is m0, 192.168.60.10; peers, if any, are m1 up.
const sw = new Switch();
sw.attach(primary.net, sw.nextAddress());

let consoleText = "";
m.scc1.a.port = {
	tx(b) {
		const c = String.fromCharCode(b & 0x7f);
		consoleText += c;
		if (!quiet) process.stdout.write(c);
	},
};
const serialIn = [];
function feedSerial() {
	if (serialIn[0] === -1) {
		serialIn.shift();
		const a = m.scc1.a;
		a.setLines(a.dcd, a.cts, true);
		m.schedule(m.cpu.cycles + SS1.clock / 100, () => a.setLines(a.dcd, a.cts, false));
	} else if (serialIn.length && m.scc1.a.receive(serialIn[0])) serialIn.shift();
}

const log = (s) => process.stderr.write(`[${(m.cpu.cycles / SECOND).toFixed(1)} s] ${s}\n`);

async function shot(name, screen, rect) {
	const which = screen ? [screen] : fbs.map((_, i) => i + 1);
	for (const n of which) {
		const fb = fbs[n - 1];
		if (!fb) throw new Error(`there is no screen ${n}`);
		const file = join(out, which.length > 1 || (screen && fbs.length > 1) ? `${name}.s${n}.png` : `${name}.png`);
		if (rect) writeFileSync(file, await encodePng(crop(screenPicture(fb), ...rect)));
		else writeCardPng(file, fb);
		log(`shot ${file}`);
	}
}

async function save(name) {
	const file = join(out, `${name}.zip`);
	writeFileSync(file, await saveSun4cZip(m, name, diskShas()));
	log(`saved ${file}`);
}

const templates = new Map();
for (const png of templatesOf(ops)) templates.set(png, await decodePng(readFileSync(resolve(here, png))));

let start = 0;
if (fromMark) {
	start = afterMark(ops, fromMark);
	if (start < 0) throw new Error(`the recipe has no mark ${fromMark}`);
	const zip = join(out, `@${fromMark}.zip`);
	await loadSun4cZip(m, readFileSync(zip), diskShas());
	log(`resumed ${zip}`);
} else if (spec.from && spec.from !== "boot") {
	const zip = join(W, spec.from.snapshot);
	await loadSun4cZip(m, readFileSync(zip), diskShas());
	log(`resumed ${zip}`);
}
m.setTime(clock);

// Peer machines on the switch (m1, m2, ...): booted from their snapshots, they only answer the
// network while the primary's recipe runs, for a two-machine ping and, later, SimCity's AddPlayer.
const peers = [];
for (const peer of spec.peers ?? []) {
	const from = peer.from ?? peer;
	const pm = buildMachine();
	if (from.snapshot && from.snapshot !== "boot") {
		await loadSun4cZip(pm.m, readFileSync(join(W, from.snapshot)), diskShas());
	}
	pm.m.setTime(clock);
	sw.attach(pm.net, sw.nextAddress());
	peers.push(pm);
	log(`peer ${pm.net.address.join(".")} resumed ${from.snapshot ?? "boot"}`);
}

const player = new RecipePlayer(
	{
		m,
		keyboard,
		mouse,
		screens: fbs,
		desktop: mc.desktop,
		templates,
		console: () => consoleText,
		serial: (text) => {
			for (const part of text.replace(/\\r/g, "\r").replace(/\\n/g, "\n").split(/(\{break\})/)) {
				if (part === "{break}") serialIn.push(-1);
				else for (const ch of part) serialIn.push(ch.charCodeAt(0));
			}
		},
		shot,
		save,
		say: (text) => log(`say: ${text}`),
		log,
		now: () => performance.now(),
	},
	ops,
	start,
);

const wall0 = performance.now();
const emu0 = m.cpu.cycles / SECOND;
let lastProgress = wall0;
let lastWhere = "";

async function finish(why) {
	const failed = player.state !== "done";
	if (failed) {
		if (why) player.error ||= why;
		log(`FAILED: ${player.error}`);
		if (fbs.length) await shot("failed", null, null);
	}
	const wall = (performance.now() - wall0) / 1000;
	const emulated = m.cpu.cycles / SECOND - emu0;
	const report = {
		recipe: spec.recipe,
		result: failed ? "failed" : "done",
		...(failed ? { error: player.error } : {}),
		run: new Date().toISOString(),
		...(fromMark ? { "from-mark": fromMark } : {}),
		emulated: Number(emulated.toFixed(2)),
		wall: Number(wall.toFixed(2)),
		speed: Number((emulated / wall).toFixed(2)),
		laps: player.laps.map((l) => ({
			label: l.label,
			from: Number(l.from.toFixed(2)),
			seconds: Number((l.to - l.from).toFixed(2)),
			wall: Number((l.wall / 1000).toFixed(2)),
			speed: l.wall > 0 ? Number(((l.to - l.from) / (l.wall / 1000)).toFixed(2)) : null,
		})),
		...(player.learned.length ? { learned: player.learned } : {}),
	};
	writeFileSync(join(out, "report.yml"), stringify(report));
	process.stderr.write(`\n${stringify(report)}`);
	process.exit(failed ? 1 : 0);
}

const slice = 20_000;
for (;;) {
	const until = Date.now() + 50;
	while (Date.now() < until) {
		if (m.cpu.errorMode) await finish(`the CPU stopped in error mode, trap ${m.cpu.errorTT.toString(16)}`);
		if (m.cpu.cycles / SECOND > maxSeconds) await finish(`ran past --max ${maxSeconds} emulated s`);
		m.run(slice);
		for (const p of peers) p.m.run(slice);
		feedSerial();
		player.poll();
		if (player.pending) await player.pending;
		if (player.state !== "playing") await finish("");
	}
	const now = performance.now();
	const where = player.current?.where ?? "";
	if (where !== lastWhere || now - lastProgress > 30_000) {
		if (where !== lastWhere) log(`${where} ${player.current?.op ?? ""}`);
		lastWhere = where;
		lastProgress = now;
	}
	await new Promise((r) => setImmediate(r));
}
