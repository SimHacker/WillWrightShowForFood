import assert from "node:assert/strict";
import { existsSync, openSync, readFileSync, readSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { SnapshotLibrary } from "../save/library.js";
import { MemoryShelf } from "../save/shelf.js";
import { MemoryStore } from "../save/store.js";
import { packZip, unpackZip } from "../save/zip.js";
import { type BlockStore, OverlayPack } from "./devices.js";

/** The ITS packs in unit order (packages/cabinet/its/packs.json). */
const ITS_UNITS: string[] = JSON.parse(readFileSync(new URL("../../its/packs.json", import.meta.url), "utf8")).units;
import { ItsMachine, type RungName } from "./its.js";
import { lockstep } from "./lockstep.js";
import { Tops10Machine } from "./tops10.js";

const I = (op: number, ac: number, y: number, x = 0): bigint => (BigInt(op) << 27n) | (BigInt(ac) << 23n) | (BigInt(x) << 18n) | BigInt(y);
const DATAO = (dev: number, y: number): bigint => (7n << 33n) | (BigInt(dev >> 2) << 26n) | (3n << 23n) | BigInt(y);

/** Count down from 0o40000, typing an A on the console every 0o1000 rounds, forever; a tape sits in the reader. */
function counting(rung: RungName): ItsMachine {
	const m = new ItsMachine({ rung });
	m.cpu.reset();
	m.pt.attach(new Uint8Array([0o201, 0o202, 0o203]));
	const prog = [
		I(0o201, 1, 0o40000), // 100 MOVEI 1,40000
		I(0o200, 2, 1), // 101 MOVE 2,1
		I(0o405, 2, 0o777), // 102 ANDI 2,777
		I(0o326, 2, 0o105), // 103 JUMPN 2,105
		DATAO(0o120, 0o114), // 104 DATAO TTY,114
		I(0o367, 1, 0o101), // 105 SOJG 1,101
		I(0o254, 0, 0o100), // 106 JRST 100
	];
	prog.forEach((w, i) => m.cpu.deposit(0o100 + i, w));
	m.cpu.deposit(0o114, 0o101n);
	m.cpu.PC = 0o100;
	return m;
}

const same = (a: ItsMachine, b: ItsMachine): void => {
	assert.deepEqual(b.cpu.events.pending(), a.cpu.events.pending());
	assert.deepEqual(b.cty.state(), a.cty.state());
	assert.deepEqual(b.tk.state(), a.tk.state());
	assert.deepEqual(b.dp.state(), a.dp.state());
	assert.deepEqual(b.pt.state(), a.pt.state());
	assert.deepEqual(b.pd.state(), a.pd.state());
};

for (const rung of ["simh", "halves"] as const) {
	test(`a ${rung} snapshot, through a zip, restores to a machine that runs on in lockstep`, async () => {
		const a = counting(rung);
		a.cpu.run(300_000);
		a.cty.type("hello");
		a.cpu.run(1_234);
		const saved = new MemoryStore();
		a.saveSnapshot(saved);
		const mark = a.output.length;
		const store = await unpackZip(await packZip(saved));

		const b = new ItsMachine({ rung });
		b.loadSnapshot(store);
		same(a, b);
		assert.deepEqual(b.cpu.state(), a.cpu.state());
		assert.equal(lockstep(a.cpu, b.cpu, 50_000, { memEvery: 5_000 }), undefined);
		same(a, b);
		const before = a.output.length;
		a.cpu.run(200_000);
		b.cpu.run(200_000);
		assert.ok(a.output.length > before, "it went on typing");
		assert.equal(b.output, a.output.slice(mark));
		same(a, b);
	});
}

test("a snapshot of the halves rung runs on in lockstep on the SIMH port", () => {
	const a = counting("halves");
	a.cpu.run(250_000);
	const store = new MemoryStore();
	a.saveSnapshot(store);
	const b = new ItsMachine({ rung: "simh" });
	b.loadSnapshot(store);
	assert.equal(lockstep(a.cpu, b.cpu, 30_000, { memEvery: 3_000 }), undefined);
	same(a, b);
});

test("the snapshot library keeps KA10 snapshots as it keeps the PDP-7's", async () => {
	const lib = new SnapshotLibrary(new MemoryShelf());
	const a = counting("halves");
	a.cpu.run(100_000);
	const info = await lib.create(a, { name: "Counting down", cartridge: "its" });
	assert.equal(info.slug, "counting-down");
	assert.equal(info.cycles, a.cpu.instructions);
	assert.deepEqual((await lib.list("its")).map((s) => s.name), ["Counting down"]);
	const zip = await lib.exportZip(info.slug);
	assert.ok(zip.bytes.length < 200_000, `8 MB of core deflates: the zip is ${zip.bytes.length} bytes`);
	const again = await lib.importZip(zip.bytes);
	assert.equal(again.slug, "counting-down-2");
	const b = new ItsMachine({ rung: "halves" });
	await lib.load(again.slug, b);
	assert.equal(lockstep(a.cpu, b.cpu, 10_000, { memEvery: 10_000 }), undefined);
});

test("a snapshot names its machine, and a machine of the other kind refuses it", () => {
	const store = new MemoryStore();
	counting("simh").saveSnapshot(store);
	assert.match(store.text("SNAPSHOT.yml"), /machine: its/);
	store.put("SNAPSHOT.yml", store.text("SNAPSHOT.yml").replace("machine: its", "machine: tops10"));
	assert.throws(() => new ItsMachine().loadSnapshot(store), /tops10 machine, not its/);
});

const dir = process.env.KA10_ITS ?? join(homedir(), "GroundUp/git/its/dl/pdp10-mr");

class FilePack implements BlockStore {
	private readonly fd: number;
	private readonly bytes = Buffer.alloc(1024);
	constructor(path: string) {
		this.fd = openSync(path, "r");
	}
	read(block: number, into: BigUint64Array): void {
		this.bytes.fill(0);
		readSync(this.fd, this.bytes, 0, 1024, block * 1024);
		for (let i = 0; i < 128; i++) into[i] = this.bytes.readBigUInt64LE(i * 8);
	}
	write(): void {
		throw new Error("a FilePack is read-only; put an OverlayPack over it");
	}
}

const tops10Dir = process.env.KA10_TOPS10 ?? join(homedir(), "GroundUp/git/tops10/out");

test("TOPS-10 saved with the date typed but not yet read comes up the same from the snapshot", { skip: !existsSync(join(tops10Dir, "ka_dskb0.rp3")) && "no TOPS-10 packs" }, () => {
	const make = (): Tops10Machine => {
		const m = new Tops10Machine({ rung: "halves" });
		[0, 1, 2, 3].forEach((u) => m.dp.attach(u, new OverlayPack(new FilePack(join(tops10Dir, `ka_dskb${u}.rp3`)))));
		return m;
	};
	/** run.ini's answers, as ka10-tops10.mjs types them: wait for the text, half a second more, then type. */
	const answers: [string, string][] = [
		["\r\n", "SYSTEM\r"],
		["WHY RELOAD:", "SCHED\r"],
		["DATE:", "DEC-1-79\r"],
		["TIME:", "1400\r"],
		["STARTUP OPTION", "QUICK\r"],
	];
	const drive = (m: Tops10Machine, steps: [string, string][], from: number): void => {
		let mark = from;
		for (const [wait, keys] of steps) {
			const end = m.cpu.events.now + 60_000_000;
			while (m.output.indexOf(wait, mark) < 0 && m.cpu.events.now < end) assert.notEqual(m.cpu.run(10_000), "halt");
			assert.ok(m.output.includes(wait, mark), `waited for ${JSON.stringify(wait)}`);
			const t = m.cpu.events.now;
			while (m.cpu.events.now < t + 500_000) m.cpu.run(10_000);
			mark = m.output.length;
			m.cty.type(keys);
		}
	};
	const a = make();
	a.boot();
	drive(a, answers.slice(0, 3), 0);
	assert.ok(a.cty.typeahead > 0);
	const store = new MemoryStore();
	a.saveSnapshot(store);
	const mark = a.output.length;
	const b = make();
	b.loadSnapshot(store);
	assert.equal(b.cty.typeahead, a.cty.typeahead);
	assert.equal(lockstep(a.cpu, b.cpu, 20_000, { memEvery: 10_000 }), undefined);
	drive(a, answers.slice(3), mark);
	drive(b, answers.slice(3), 0);
	for (const m of [a, b]) for (let t = m.cpu.events.now; m.cpu.events.now < t + 3_000_000; ) m.cpu.run(10_000);
	assert.equal(b.output, a.output.slice(mark));
	assert.match(b.output, /STARTUP OPTION/);
	assert.deepEqual(b.cpu.state(), a.cpu.state());
	assert.deepEqual(b.cpu.events.pending(), a.cpu.events.pending());
});

const PACKS = ITS_UNITS;
const its = (): ItsMachine => {
	const m = new ItsMachine({ rung: "halves", now: () => new Date(2026, 10, 26, 12, 0, 0) });
	PACKS.forEach((f, i) => m.dp.attach(i, new OverlayPack(new FilePack(join(dir, f)))));
	return m;
};

test("ITS saved halfway through its boot comes up the same from the snapshot", { skip: !existsSync(join(dir, "rp03.0")) && "no ITS packs" }, () => {
	const a = its();
	a.pt.attach(new Uint8Array(readFileSync(join(dir, "dskdmp.rim"))));
	a.bootPtr();
	const until = (m: ItsMachine, text: string, from: number, seconds: number): void => {
		const end = m.cpu.events.now + seconds * 1_000_000;
		while (m.output.indexOf(text, from) < 0 && m.cpu.events.now < end) assert.notEqual(m.cpu.run(10_000), "halt");
		assert.ok(m.output.includes(text, from), `waited for ${text}, got ${m.output.slice(from)}`);
	};
	until(a, "DSKDMP", 0, 20);
	let mark = a.output.length;
	a.cty.type("its\r");
	until(a, "\n", mark, 5);
	a.cty.type("\x1bg");
	while (a.dp.writes === 0) a.cpu.run(10_000);
	a.cpu.run(777);

	const store = new MemoryStore();
	a.saveSnapshot(store);
	const written = [...store.files.keys()].filter((f) => f.endsWith("written.bin"));
	assert.ok(written.some((f) => store.get(f)!.byteLength > 0), `the written blocks are saved: ${written}`);
	const b = its();
	b.loadSnapshot(store);
	same(a, b);
	assert.equal(lockstep(a.cpu, b.cpu, 20_000, { memEvery: 10_000 }), undefined);

	mark = a.output.length - b.output.length;
	until(a, "IN OPERATION", mark, 90);
	until(b, "IN OPERATION", 0, 90);
	assert.equal(b.output, a.output.slice(mark));
	assert.match(b.output, /MR ITS 1652/);
	same(a, b);
	assert.deepEqual(b.cpu.state(), a.cpu.state());
	assert.ok(Buffer.from(b.cpu.saveMemory()).equals(Buffer.from(a.cpu.saveMemory())), "core is the same");
	const writes = (m: ItsMachine) => m.dp.units.flatMap((u, i) => (u.pack instanceof OverlayPack ? [...u.pack.dirty].map(([n, w]) => `${i}:${n}:${w.join()}`) : [])).sort();
	assert.ok(writes(a).length > 0);
	assert.deepEqual(writes(b), writes(a));
});
