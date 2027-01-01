// Plays a snapshot recipe (sparcstation/RECIPES.md) on the sun4c, headless: the machine it
// names, from power on or from a snapshot, through its steps, writing its shots, snapshots and a
// report of how long each stretch took, in emulated seconds and in wall time, and how many
// samples each machine's speaker played that were not silence (heard).
//
//   node scripts/sparc-recipe.mjs RECIPE.yml [--out DIR] [--from-mark LABEL] [--max S] [--quiet]
//   node scripts/sparc-recipe.mjs ops RECIPE.yml        the steps expanded, without running them
//
// Files go to DIR, /tmp/sparc-recipe/<recipe>/ unless --out says: <shot>.png (<shot>.s1.png,
// .s2.png with two screens), <save>.zip with each screen as it was saved, <save>.s1.png on,
// @<mark>.zip for a mark's checkpoint, and report.yml.
// A failed wait or check writes failed.png of every screen, the report, and exits 1.
// --from-mark LABEL resumes DIR/@LABEL.zip and plays on from the step after that mark.
// --max S stops a run that passes S emulated seconds (default 7200, none with --live).
// --live keeps the machine running after the steps and plays each DIR/live/*.yml as it appears
// (a list of steps, or steps:), in name order, writing <file>.out: done or failed, then the log
// and console since it began; DIR/live/ is served by TFTP as live/ (sparc-live.mjs sends them).
// It also serves the machine link on DIR/link.sock, every machine of the run on it (mx.mjs).
// Paths in the recipe's machine and from are in the work directory (SPARC_WORK,
// ~/GroundUp/git/sparcstation); includes and templates are beside the recipe. An include can
// give the machine too; the recipe's own machine settings win.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parse, stringify } from "yaml";
import { Sun4c, SS1, SS2 } from "../dist/sparc/sun4c.js";
import { Adapter } from "../dist/net/adapter.js";
import { TitanConsole } from "../dist/net/titan-console.js";
import { TitanWeb, frameBufferPicture, machinesReport, sunosReport, vmunixSymbols } from "../dist/titan/web.js";
import { Ufs, partitionDevice, readLabel } from "@wwsff/sunos-ufs";
import { SimCityPort } from "@wwsff/simcitynet";
import { Switch } from "../dist/net/switch.js";
import { ScsiDisk } from "../dist/sparc/scsi.js";
import { ScsiCdrom } from "../dist/sparc/cdrom.js";
import { SunKeyboard, SunMouse } from "../dist/sparc/sunkbd.js";
import { loadSun4cZip, saveSun4cZip } from "../dist/sparc/snapshot.js";
import { RecipePlayer, SECOND, afterMark, expandRecipe, parseRecipe, screenPicture, templatesOf } from "../dist/sparc/recipe.js";
import { crop, decodePng, encodePng } from "../dist/angel/png.js";
import { CdImageBlocks, FileBlocks, fileSha1, makeCard, writeCardPng } from "./sparc-host.mjs";
import { LinkHost, serveLink, sunLinkMachine } from "./sparc-link.mjs";
import { slotStopped } from "../dist/sparc/slots.js";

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
/** Titan's files for put and get: a file put is beside the recipe, or absolute; a file got goes to the output directory. */
const titanFiles = { read: (f) => readFileSync(resolve(here, f)), write: (f, b) => writeFileSync(join(out, f), b) };
mkdirSync(out, { recursive: true });
const quiet = args.includes("--quiet");
const live = args.includes("--live");
const liveDir = join(out, "live");
if (live) {
	mkdirSync(liveDir, { recursive: true });
	for (const f of readdirSync(liveDir)) rmSync(join(liveDir, f), { force: true });
}
const maxSeconds = Number(opt("--max", live ? "Infinity" : "7200"));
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
	const blocks = [];
	for (const [target, path] of Object.entries(diskPaths)) scsi[Number(target)] = new ScsiDisk((blocks[Number(target)] = new FileBlocks(path, false)));
	// The CD drive, on target 6 unless the recipe says: an ISO read only, or an empty drive.
	const cd = typeof mc.cdrom === "string" ? { image: mc.cdrom } : mc.cdrom;
	const cdrom = cd ? new ScsiCdrom(cd.image ? new CdImageBlocks(join(W, cd.image)) : null) : null;
	if (cdrom) {
		const t = cd.target ?? 6;
		if (scsi[t]) throw new Error(`SCSI target ${t} has a disk and the CD drive`);
		scsi[t] = cdrom;
	}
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
	if (serveRoot || live) net.files = served;
	m.plug(net);
	// Titan on the machine's network, at the router's address: the recipe's titan device and port,
	// and the port the machine's SimCitys dial, 7777: the recipe's simcity port and the link's cities.
	const titan = new TitanConsole(net.tcp, undefined, titanFiles);
	const simcities = new SimCityPort();
	if (spec.titan?.simcity !== false) net.tcp.listen(7777, (c) => simcities.take(c));
	// Files the guest puts by TFTP or HTTP, noted in Titan's text; and Titan's web on 80.
	net.received = (name, bytes) => titan.note(`received ${name} ${bytes.length} bytes`);
	const web = new TitanWeb(net);
	web.add({
		path: "/simcity",
		title: "SimCity",
		summary: () => (simcities.list.length ? simcities.list.map((c) => `${c.kind} on ${c.host}, pid ${c.pid}`).join("\n") : "no SimCity has called"),
		blocks: (sub) => (sub ? null : [simcities.list.length ? { table: { head: ["kind", "host", "pid", "from"], rows: simcities.list.map((c) => [c.kind, c.host, c.pid, c.remote]), left: [0, 1, 3] } } : { p: "No SimCity has called Titan on 7777." }]),
	});
	web.add(
		machinesReport(() => [
			{
				name: web.names[0],
				summary: () => `${m.model.name}, ${m.model.clock / 1e6} MHz, ${fbs.length} screen${fbs.length === 1 ? "" : "s"}, in a recipe\n${Math.round(m.cpu.cycles / m.model.clock)} seconds of its time`,
				blocks: () => [{ p: `${m.model.name} in sparc-recipe.mjs, ${Math.round(m.cpu.cycles / m.model.clock)} seconds of its time.` }],
				screens: () => fbs.map((fb, i) => ({ name: String(i + 1), title: `${fb.dac ? "cgthree, 8-bit color" : "bwtwo, monochrome"}, in SBus slot ${i + 1}`, picture: () => frameBufferPicture(fb) })),
			},
		]),
	);
	const bootBlocks = blocks[3] ?? blocks.find(Boolean);
	let syms;
	web.add(
		sunosReport(() => {
			if (syms === undefined) {
				try {
					const device = { blocks: bootBlocks.blocks, read: (lba, n, into) => bootBlocks.read(lba, n, into), write: () => false };
					syms = vmunixSymbols(new Ufs(partitionDevice(device, readLabel(device), "a")));
				} catch (e) {
					syms = `The boot disk's root holds no SunOS 4 file system (${e.message}).`;
				}
			}
			return typeof syms === "string" ? { m, syms: null, note: syms } : { m, syms, note: "" };
		}),
	);
	return { m, net, titan, simcities, fbs, keyboard, mouse, cdrom, heard: 0, bootDisk: blocks[3] ?? blocks.find(Boolean) ?? null };
}

// What a machine's speaker played, as the samples that were not silence, for the report.
const heardBuf = new Float32Array(8192);
function listen(pm) {
	for (let n; (n = pm.m.audio.take(heardBuf)); ) for (let i = 0; i < n; i++) if (heardBuf[i] !== 0) pm.heard++;
}

// A recipe's serve: directory, or list of them, by TFTP from every machine's router, read fresh at
// each request. Names are paths inside one, the first that has it; nothing outside them is served.
const serveRoots = [spec.serve ?? []].flat().map((d) => resolve(here, d));
const serveRoot = serveRoots.length ? serveRoots : null;
function served(name) {
	const n = name.replace(/^\/+/, "");
	for (const root of live && n.startsWith("live/") ? [out] : serveRoots) {
		const path = resolve(root, n);
		if (!path.startsWith(root + "/") || !existsSync(path)) continue;
		try {
			return new Uint8Array(readFileSync(path));
		} catch {
			return null;
		}
	}
	return null;
}

const primary = buildMachine();
const m = primary.m;
const fbs = primary.fbs;
const keyboard = primary.keyboard;
const mouse = primary.mouse;
// The switch (VIRTUAL-NETWORK.md): the primary is m0, 192.168.60.10; peers, if any, are m1 up.
const sw = new Switch();
sw.attach(primary.net, sw.nextAddress());

/** A machine's serial ports: what it printed on ttya (`text`) and ttyb (`textB`), and the bytes a recipe's serial steps send it, on ttya or ttyb. */
function consoleOn(mm, echo) {
	const c = { text: "", textB: "", queues: { a: [], b: [] }, fns: { a: new Set(), b: new Set() } };
	const heard = (port, ch) => {
		for (const fn of [...c.fns[port]]) fn(ch);
	};
	c.listen = (port, fn) => {
		c.fns[port].add(fn);
		return () => c.fns[port].delete(fn);
	};
	mm.scc1.a.port = {
		tx(b) {
			const ch = String.fromCharCode(b & 0x7f);
			c.text += ch;
			if (echo) process.stdout.write(ch);
			heard("a", ch);
		},
	};
	let lineB = "";
	mm.scc1.b.port = {
		tx(b) {
			const ch = String.fromCharCode(b & 0x7f);
			c.textB += ch;
			heard("b", ch);
			if (ch === "\n") {
				log(`ttyb: ${lineB.replace(/\r$/, "").replace(/[^\t\x20-\x7e]/g, ".").slice(0, 160)}`);
				lineB = "";
			} else lineB += ch;
		},
	};
	c.send = (text, port = "a") => {
		const queue = c.queues[port];
		for (const part of text.replace(/\\r/g, "\r").replace(/\\n/g, "\n").split(/(\{break\})/)) {
			if (part === "{break}") queue.push(-1);
			else for (const ch of part) queue.push(ch.charCodeAt(0));
		}
	};
	/** Characters as they are, for the link: no escapes, no breaks. */
	c.sendRaw = (text, port = "a") => {
		for (const ch of text) c.queues[port].push(ch.charCodeAt(0) & 0xff);
	};
	c.feed = () => {
		for (const port of ["a", "b"]) {
			const ch = mm.scc1[port];
			const queue = c.queues[port];
			if (queue[0] === -1) {
				queue.shift();
				ch.setLines(ch.dcd, ch.cts, true);
				mm.schedule(mm.cpu.cycles + SS1.clock / 100, () => ch.setLines(ch.dcd, ch.cts, false));
			} else if (queue.length && ch.receive(queue[0])) queue.shift();
		}
	};
	return c;
}
const ttya = consoleOn(m, !quiet);

let liveJob = null;
const log = (s) => {
	const line = `[${(m.cpu.cycles / SECOND).toFixed(1)} s] ${s}`;
	if (liveJob) liveJob.lines.push(line);
	process.stderr.write(`${line}\n`);
};

/** Shots of one machine's screens; a peer's are named m1-<shot>, m2-<shot>. */
async function shotOf(pm, prefix, name, screen, rect) {
	const which = screen ? [screen] : pm.fbs.map((_, i) => i + 1);
	const files = [];
	for (const n of which) {
		const fb = pm.fbs[n - 1];
		if (!fb) throw new Error(`there is no screen ${n}`);
		const base = `${prefix}${name}`;
		const file = join(out, which.length > 1 || (screen && pm.fbs.length > 1) ? `${base}.s${n}.png` : `${base}.png`);
		if (rect) writeFileSync(file, await encodePng(crop(screenPicture(fb), ...rect)));
		else writeCardPng(file, fb);
		log(`shot ${file}`);
		files.push(file);
	}
	return files.join(" ");
}
const shot = (name, screen, rect) => shotOf(primary, "", name, screen, rect);

/** The snapshot, and each screen as it was saved beside it, <name>.s1.png on: sparc-snap.mjs takes the entry's main one for its picture. */
async function saveOf(pm, prefix, name) {
	const file = join(out, `${prefix}${name}.zip`);
	writeFileSync(file, await saveSun4cZip(pm.m, name, diskShas()));
	pm.fbs.forEach((fb, i) => writeCardPng(join(out, `${prefix}${name}.s${i + 1}.png`), fb));
	log(`saved ${file}`);
	return file;
}
const save = (name) => saveOf(primary, "", name);

// A peer's steps are expanded like the recipe's, with the same includes and definitions.
const peerSpecs = spec.peers ?? [];
const peerOps = peerSpecs.map((peer) => (peer.steps ? expandRecipe({ ...spec, steps: peer.steps }, libraries) : []));

const templates = new Map();
for (const png of [...templatesOf(ops), ...peerOps.flatMap((o) => templatesOf(o))])
	if (!templates.has(png)) templates.set(png, await decodePng(readFileSync(resolve(here, png))));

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

/** A RecipePlayer driving one machine: its keyboard, mouse, screens and console. */
const playerFor = (pm, con, prefix, theOps, from) =>
	new RecipePlayer(
		{
			m: pm.m,
			keyboard: pm.keyboard,
			mouse: pm.mouse,
			screens: pm.fbs,
			desktop: mc.desktop,
			templates,
			console: (port) => (port === "b" ? con.textB : con.text),
			serial: con.send,
			shot: (name, screen, rect) => shotOf(pm, prefix, name, screen, rect),
			save: (name) => saveOf(pm, prefix, name),
			titan: pm.titan,
			room: { leave: (p) => leaveRoom(p), quiet: () => (pm.net.quiet = true) },
			...(pm.cdrom
				? {
						cdrom: {
							insert: (image) => {
								pm.cdrom.insert(new CdImageBlocks(join(W, image)));
								log(`${prefix}cdrom: ${image} in`);
							},
							eject: () => {
								pm.cdrom.insert(null);
								log(`${prefix}cdrom: out`);
							},
						},
					}
				: {}),
			simcities: pm.simcities,
			say: (text) => log(`${prefix}say: ${text}`),
			log: (s) => log(`${prefix}${s}`),
			now: () => performance.now(),
		},
		theOps,
		from,
	);

let player = playerFor(primary, ttya, "", ops, start);

// The room (VIRTUAL-NETWORK.md): the primary's switch is player 0's. A peer with `player: p` is on
// player p's switch, and every pair of switches has a trunk, a function here, a WebRTC data
// channel in the page.
const switches = new Map([[0, sw]]);
function switchOf(p) {
	if (!switches.has(p)) {
		const s = new Switch();
		s.player = p;
		for (const [q, o] of switches) {
			s.setTrunk(q, (packet) => o.fromTrunk(p, packet));
			o.setTrunk(p, (packet) => s.fromTrunk(q, packet));
		}
		switches.set(p, s);
	}
	return switches.get(p);
}

/** Player p leaves, as when their tab closes: every trunk to their switch goes down, and their machines run on alone. */
function leaveRoom(p) {
	const gone = switches.get(p);
	for (const [q, o] of switches) {
		if (q === p) continue;
		o.setTrunk(p, null);
		gone?.setTrunk(q, null);
	}
	log(`player ${p} left the room`);
}

// Peer machines (m1, m2, ... in file names), each resumed from its snapshot. A peer with steps
// plays them alongside the primary's, in lockstep; one without only answers the network.
const peers = [];
for (const [i, peer] of peerSpecs.entries()) {
	const from = peer.from ?? peer;
	const pm = buildMachine();
	if (from.snapshot && from.snapshot !== "boot") {
		await loadSun4cZip(pm.m, readFileSync(join(W, from.snapshot)), diskShas());
	}
	pm.m.setTime(clock);
	const psw = switchOf(peer.player ?? 0);
	psw.attach(pm.net, psw.nextAddress());
	pm.room = psw.player;
	pm.name = `m${i + 1}`;
	pm.ttya = consoleOn(pm.m, false);
	if (peerOps[i].length) pm.player = playerFor(pm, pm.ttya, `${pm.name}-`, peerOps[i], 0);
	peers.push(pm);
	log(`peer ${pm.name} ${pm.net.address.join(".")}${pm.room ? ` of player ${pm.room}` : ""} resumed ${from.snapshot ?? "boot"}${pm.player ? `, ${peerOps[i].length} ops` : ""}`);
}
const drivers = [{ name: "m0", player, feed: ttya.feed }, ...peers.filter((p) => p.player).map((p) => ({ name: p.name, player: p.player, feed: p.ttya.feed }))];

function liveDone(status) {
	if (liveJob.resolve) liveJob.resolve({ ok: status === "done", ...(status === "done" ? {} : { error: status.replace(/^failed /, "") }), log: liveJob.lines });
	else {
		writeFileSync(`${liveJob.file}.out`, `${status}\n${liveJob.lines.join("\n")}\n${ttya.text.slice(liveJob.from)}`);
		rmSync(liveJob.file, { force: true });
	}
	liveJob = null;
}
/** Steps from the link, played in turn with the live directory's files, before them. */
const linkJobs = [];
async function liveNext() {
	const job = linkJobs.shift();
	const name = job ? null : readdirSync(liveDir).filter((f) => f.endsWith(".yml")).sort()[0];
	if (!job && !name) return;
	const file = job ? null : join(liveDir, name);
	try {
		const y = job ? job.steps : parse(readFileSync(file, "utf8"));
		const liveOps = expandRecipe({ ...spec, steps: Array.isArray(y) ? y : y.steps }, libraries);
		for (const png of templatesOf(liveOps)) if (!templates.has(png)) templates.set(png, await decodePng(readFileSync(resolve(here, png))));
		// `machine: m1` plays them on a peer; its shots are m1-<name>.
		const peer = y.machine && y.machine !== "m0" ? peers.find((p) => p.name === y.machine) : null;
		if (y.machine && y.machine !== "m0" && !peer) throw new Error(`there is no machine ${y.machine}`);
		player = peer ? playerFor(peer, peer.ttya, `${peer.name}-`, liveOps, 0) : playerFor(primary, ttya, "", liveOps, 0);
		const d = drivers.find((d) => d.name === (peer?.name ?? "m0"));
		if (d) d.player = player;
		else drivers.push({ name: peer.name, player, feed: peer.ttya.feed });
		liveJob = { file, from: ttya.text.length, lines: [], resolve: job?.resolve };
		log(job ? `link play` : `live ${name}`);
	} catch (e) {
		if (job) job.resolve({ ok: false, error: e.message, log: [] });
		else {
			writeFileSync(`${file}.out`, `failed ${e.message}\n`);
			rmSync(file, { force: true });
		}
	}
}

// The machine link: m0 and its peers, each with its own console and boot disk.
if (live) {
	const runOf = (pm, con, prefix) => ({
		m: pm.m,
		con,
		net: pm.net,
		simcities: pm.simcities,
		bootDisk: pm.bootDisk,
		screens: pm.fbs.length,
		seconds: () => pm.m.cpu.cycles / SECOND,
		shot: (name, screen, rect) => shotOf(pm, prefix, name, screen, rect),
		save: (name) => saveOf(pm, prefix, name),
		play: (steps) =>
			new Promise((resolve) => {
				const list = Array.isArray(steps) ? steps : steps?.steps;
				if (!Array.isArray(list)) return resolve({ ok: false, error: "steps are a list", log: [] });
				linkJobs.push({ steps: { ...(prefix ? { machine: prefix.slice(0, -1) } : {}), steps: list }, resolve });
			}),
	});
	const host = new LinkHost([sunLinkMachine("m0", runOf(primary, ttya, "")), ...peers.map((p) => sunLinkMachine(p.name, runOf(p, p.ttya, `${p.name}-`)))]);
	serveLink(join(out, "link.sock"), host, log);
}

const wall0 = performance.now();
const emu0 = m.cpu.cycles / SECOND;
let lastProgress = wall0;
let lastWhere = "";

async function finish(why) {
	const failed = !!why || player.state !== "done";
	if (failed) {
		if (why) player.error ||= why;
		log(`FAILED: ${player.error}`);
		if (fbs.length) await shot("failed", null, null);
		for (const p of peers) if (p.fbs.length) await shotOf(p, `${p.name}-`, "failed", null, null);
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
		heard: Object.fromEntries([["m0", primary], ...peers.map((p) => [p.name, p])].map(([n, p]) => [n, p.heard])),
		...(peers.length || serveRoot
			? { network: { ...Object.fromEntries([...switches].map(([p, s]) => [switches.size > 1 ? `switch${p}` : "switch", { ...s.counts }])), ...Object.fromEntries([["m0", primary], ...peers.map((p) => [p.name, p])].map(([n, p]) => [n, { ...p.net.counts }])) } }
			: {}),
	};
	for (const [n, p] of [["m0", primary], ...peers.map((p) => [p.name, p])]) {
		if (p.titan.text()) writeFileSync(join(out, `${n}-titan.txt`), p.titan.text());
		if (p.simcities.text()) writeFileSync(join(out, `${n}-simcity.txt`), p.simcities.text());
	}
	// What each machine printed on its serial ports, for reading errors after the run.
	for (const [n, t] of [["m0", ttya], ...peers.map((p) => [p.name, p.ttya])]) {
		if (t.text) writeFileSync(join(out, `${n}-ttya.txt`), t.text);
		if (t.textB) writeFileSync(join(out, `${n}-ttyb.txt`), t.textB);
	}
	writeFileSync(join(out, "report.yml"), stringify(report));
	process.stderr.write(`\n${stringify(report)}`);
	process.exit(failed ? 1 : 0);
}

const slice = 20_000;
/** A slot stopped a machine: the whole run waits, as under a debugger, and the link still answers. */
const frozen = () => slotStopped(m.cpu) || peers.some((p) => slotStopped(p.m.cpu));
for (;;) {
	const until = Date.now() + 50;
	while (Date.now() < until && !frozen()) {
		if (m.cpu.errorMode) await finish(`the CPU stopped in error mode, trap ${m.cpu.errorTT.toString(16)}`);
		if (m.cpu.cycles / SECOND > maxSeconds) await finish(`ran past --max ${maxSeconds} emulated s`);
		m.run(slice);
		listen(primary);
		for (const p of peers) {
			p.m.run(slice);
			listen(p);
		}
		ttya.feed();
		for (const p of peers) p.ttya.feed();
		for (const d of drivers) {
			if (d.player.state !== "playing") continue;
			d.player.poll();
			if (d.player.pending) await d.player.pending;
			if (d.player.state === "failed" && live && d.player === player) {
				log(`FAILED: ${player.error}`);
				if (liveJob) liveDone(`failed ${player.error}`);
			} else if (d.player.state === "failed") await finish(d.player === player ? "" : `${d.name}: ${d.player.error}`);
		}
		if (live) {
			if (liveJob && player.state === "done") liveDone("done");
		} else if (drivers.every((d) => d.player.state === "done")) await finish("");
	}
	if (live && !liveJob && player.state !== "playing") await liveNext();
	const now = performance.now();
	const where = drivers
		.filter((d) => d.player.state === "playing")
		.map((d) => `${d.name === "m0" || drivers.length === 1 ? "" : `${d.name} `}${d.player.current?.where ?? ""} ${d.player.current?.op ?? ""}`)
		.join(" | ");
	if (where !== lastWhere || now - lastProgress > 30_000) {
		if (where !== lastWhere) log(where);
		lastWhere = where;
		lastProgress = now;
	}
	if (frozen()) await new Promise((r) => setTimeout(r, 20));
	else await new Promise((r) => setImmediate(r));
}
