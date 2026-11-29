import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { M6502 } from "../../m6502/m6502.js";
import { textRows } from "../../microm8/microm8.js";
import { MemoryStore } from "../../save/store.js";
import { packZip, unpackZip } from "../../save/zip.js";
import { Korz6502, type Korz6502Opts } from "../m6502.js";
import { DiskII } from "./disk2.js";
import { Apple2Plus } from "./plus.js";
import { type AppleBox, loadApple, saveApple } from "./snapshot.js";
import { Videx } from "./videx.js";

const file = (p: string): Uint8Array => new Uint8Array(readFileSync(new URL(`../../../${p}`, import.meta.url)));
const DOS33 = "disks/apple2/dos33/dos-3.3-january-1983.dsk";
const FORTH = "disks/apple2/forth/forth-ok.po";

/** The page's Apple: the language card, the Disk II in slot 6 with DOS 3.3, the Videx in slot 3. */
function apple(korz: Korz6502Opts["korz"] | "switch", image: string | null = DOS33): AppleBox {
	const board = new Apple2Plus(file("roms/apple2/apple2plus.rom"));
	board.installLanguageCard();
	const disk = new DiskII(file("roms/apple2/diskii.rom"));
	if (image) disk.insert(1, file(image), image.split("/").at(-1));
	board.plug(6, disk);
	const videx = new Videx(file("roms/apple2/videx-fw24.rom"), file("roms/apple2/videx-chr.rom"));
	board.plug(3, videx);
	const cpu = korz === "switch" ? new M6502(board) : new Korz6502(board, { korz });
	cpu.reset();
	return { board, cpu, disk, videx };
}

/** One instruction on any rung. */
const one = (cpu: M6502): void => (cpu instanceof Korz6502 ? cpu.one() : cpu.step());
const screen = (a: AppleBox): string => textRows(a.board.textPage()).join("\n");

/** Run, a key at a time as the keyboard strobe clears, until `done` or `limit` instructions. */
function run(a: AppleBox, keys: number[], done: () => boolean, limit = 30_000_000): void {
	for (let n = 0; n < limit; n++) {
		if ((n & 0x3fff) === 0 && done()) return;
		if (keys.length && !(a.board.key & 0x80)) a.board.press(keys.shift()!);
		if (a.cpu instanceof Korz6502 && a.cpu.compiler) a.cpu.step();
		else one(a.cpu);
	}
	assert.fail(`gave up after ${limit} instructions:\n${screen(a)}`);
}

const same = (a: AppleBox, b: AppleBox, at: string): void => {
	assert.deepEqual(b.cpu.state(), a.cpu.state(), at);
	assert.deepEqual(b.board.state(), a.board.state(), at);
	assert.deepEqual(b.board.language?.state(), a.board.language?.state(), `${at}: language card`);
	assert.deepEqual(b.disk?.state().state, a.disk?.state().state, `${at}: Disk II`);
	assert.deepEqual(b.videx?.state(), a.videx?.state(), `${at}: Videx`);
};

const sameMemory = (a: AppleBox, b: AppleBox, at: string): void => {
	assert.deepEqual(b.board.ram, a.board.ram, `${at}: RAM`);
	assert.deepEqual(b.board.language?.bytes(), a.board.language?.bytes(), `${at}: language card RAM`);
	assert.deepEqual(b.videx?.ram, a.videx?.ram, `${at}: Videx RAM`);
};

const ONTO = {
	"a fresh Apple on the compile rung": () => apple("compile", null),
	"a fresh Apple on the switch rung": () => apple("switch", null),
	"an Apple on the compile rung that has been running Forth": () => {
		const b = apple("compile", FORTH);
		run(b, [], () => /Warm start\./.test(b.videx!.text().join("\n")), 60_000_000);
		return b;
	},
};

for (const [onto, make] of Object.entries(ONTO)) {
	test(`an Apple saved while DOS writes a file runs on the same in ${onto}, and the disk comes out the same`, async () => {
		const a = apple("compile");
		run(a, [], () => /^\]/m.test(screen(a)));
		const keys = [...'10 PRINT "SNAPSHOT"\rSAVE SNAP\r'].map((c) => c.charCodeAt(0));
		const prompt = (m: AppleBox) => () => /^\]$/m.test(screen(m).split("\n").filter((l) => l.trim()).at(-1)?.trim() ?? "");
		const writing = () => !!a.disk?.state().state.drives[0]?.dirty;
		run(a, keys, () => keys.length === 0 && writing(), 30_000_000);
		for (let i = 0; i < 5_000; i++) one(a.cpu);
		assert.ok(writing() && !prompt(a)(), "DOS is partway through the save when the snapshot is taken");

		const store = await unpackZip(await packZip(save(a), "auto"));
		const b = make();
		loadApple(store, b);
		same(a, b, "loaded");
		sameMemory(a, b, "loaded");
		// The loaded Apple runs its own way, compiled blocks on the compile rung; the first catches up an instruction at a time.
		for (let i = 0; !(i % 4096 === 0 && prompt(a)()); i++) {
			assert.ok(i < 20_000_000, `no prompt after ${i} steps`);
			b.cpu.step();
			while (a.board.cycles < b.board.cycles) one(a.cpu);
			assert.equal(a.board.cycles, b.board.cycles, `step ${i}`);
			if (i % 997 === 0) same(a, b, `step ${i}`);
			if (i % 49_999 === 0) sameMemory(a, b, `step ${i}`);
		}
		same(a, b, "back at the prompt");
		sameMemory(a, b, "back at the prompt");
		const written = a.disk!.image(1)!;
		assert.notDeepEqual(written, file(DOS33), "DOS wrote the file");
		assert.deepEqual(b.disk!.image(1), written);
		assert.equal(screen(b), screen(a));
	});
}

function save(a: AppleBox): MemoryStore {
	const store = new MemoryStore();
	saveApple(store, a, "apple");
	return store;
}

test("every switch and register an Apple snapshot has comes back, over an Apple that was doing something else", () => {
	const a = apple("compile");
	run(a, [], () => /^\]/m.test(screen(a)));
	// Straight into the fields, not through the setState under test.
	const poke = (o: object, fields: Record<string, unknown>): void => void Object.assign(o, fields);
	const lc = a.board.language!.state();
	poke(a.board.language!, { bank1Selected: !lc.bank1Selected, readRam: !lc.readRam, writing: !lc.writing, prewrite: !lc.prewrite });
	const disk = a.disk!.state().state;
	poke(a.disk!, { q7: !disk.q7, latch: 0xd5, bus: 0xaa, skip: disk.skip + 3 });
	poke((a.disk as unknown as { drives: object[] }).drives[0]!, { head: 1234, protected: true });
	poke(a.videx!, { select: 9, page: 2 });
	a.videx!.regs.forEach((r, i, regs) => (regs[i] = (r + i + 1) & 0xff));
	const b = apple("compile", FORTH);
	run(b, [], () => /Warm start\./.test(b.videx!.text().join("\n")), 60_000_000);
	loadApple(save(a), b);
	same(a, b, "loaded");
	sameMemory(a, b, "loaded");
});

test("an Apple snapshot wants the cards it was taken with", () => {
	const a = apple("compile");
	for (let i = 0; i < 1000; i++) one(a.cpu);
	const store = save(a);
	const bare = new Apple2Plus(file("roms/apple2/apple2plus.rom"));
	assert.throws(() => loadApple(store, { board: bare, cpu: new M6502(bare), disk: null, videx: null }), /language card/);
});
