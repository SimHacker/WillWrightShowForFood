import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ProDOSVolume } from "../../apple2/prodos.js";
import { M6502 } from "../../m6502/m6502.js";
import { MemoryStore } from "../../save/store.js";
import { Korz6502 } from "../m6502.js";
import { type Blocks, HardDisk, HardImage, MemoryBlocks, RangeBlocks, VOLUME_BLOCKS } from "./hard.js";
import { DiskII } from "./disk2.js";
import { textOf } from "./iie-video.js";
import { Apple2e } from "./iie.js";
import { Apple2Plus } from "./plus.js";
import { loadApple, saveApple } from "./snapshot.js";

const HERE = join(import.meta.dirname, "../../..");
const rom = (name: string): Uint8Array => new Uint8Array(readFileSync(join(HERE, "roms/apple2", name)));

/** Two 32-megabyte volumes: /BIG, which boots ProDOS 1.1.1 into BASIC, and /MORE. */
function twoVolumes(): Uint8Array {
	const users = ProDOSVolume.fromImage(new Uint8Array(readFileSync(join(HERE, "disks/apple2/prodos/prodos-1.1.1-users-disk.dsk"))));
	const boot = new Uint8Array(1024);
	boot.set(users.block(0));
	boot.set(users.block(1), 512);
	const big = ProDOSVolume.format("BIG", 65535, { boot });
	for (const name of ["PRODOS", "BASIC.SYSTEM"]) {
		const e = users.find(name)!;
		big.write(name, users.read(e), { type: e.type, aux: e.aux });
	}
	const more = ProDOSVolume.format("MORE", 65535);
	more.writeText("HELLO", "HI");
	const out = new Uint8Array((VOLUME_BLOCKS + 300) * 512);
	out.set(big.data);
	out.set(more.data.subarray(0, 300 * 512), VOLUME_BLOCKS * 512);
	return out;
}
const IMAGE = twoVolumes();

/** A server that answers ranges, late. */
const server = (async (_url: string, init: RequestInit) => {
	const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init.headers as Record<string, string>).Range!)!;
	await new Promise((r) => setTimeout(r, Math.random() * 3));
	return new Response(IMAGE.slice(+a!, +b! + 1), { status: 206, headers: { "Content-Range": `bytes ${a}-${b}/${IMAGE.length}` } });
}) as unknown as typeof fetch;

function build(which: "apple2plus" | "apple2e", from: Blocks, compiled: boolean, blocks = 2 * VOLUME_BLOCKS) {
	const e = which === "apple2e";
	const board = e ? new Apple2e(rom("apple2e-enhanced.rom")) : new Apple2Plus(rom("apple2plus.rom"));
	if (!e) board.installLanguageCard({ select: "legend", banks: 64 });
	const hard = new HardDisk(new HardImage("big", from, blocks), 7, board);
	board.plug(7, hard);
	const disk = new DiskII(rom("diskii.rom"));
	board.plug(6, disk);
	const flavor = e ? "wdc65c02" : "nmos";
	const cpu = compiled ? new Korz6502(board, { korz: "compile", flavor }) : new M6502(board, flavor);
	board.wire(cpu);
	cpu.reset();
	const run = async (cycles: number): Promise<void> => {
		for (const end = board.cycles + cycles; board.cycles < end; ) {
			cpu.step();
			if (hard.waiting) await hard.waiting;
		}
	};
	const type = async (text: string): Promise<void> => {
		for (const ch of `${text}\r`) {
			board.press(ch.charCodeAt(0));
			await run(60_000);
		}
		await run(5_000_000);
	};
	const text = (): string => (board instanceof Apple2e ? textOf(board).join("\n") : Array.from({ length: 24 }, (_, r) => String.fromCharCode(...board.ram.subarray(0x400 + (r % 8) * 128 + Math.floor(r / 8) * 40).subarray(0, 40).map((c) => c & 0x7f))).join("\n"));
	return { board, cpu, hard, run, type, text, disk, videx: null };
}

for (const which of ["apple2plus", "apple2e"] as const) {
	test(`${which}: boots from a hard disk of two volumes over the network, saves to it, and comes back from a snapshot`, async () => {
		const a = build(which, new RangeBlocks("http://x/big.hdv", IMAGE.length, server), true);
		await a.run(9_000_000);
		assert.match(a.text(), /PRODOS BASIC/);
		await a.type("NEW");
		await a.type('10 PRINT 6*7');
		await a.type("SAVE /MORE/ANSWER");
		await a.type("CATALOG /MORE");
		assert.match(a.text(), /HELLO +TXT/);
		assert.match(a.text(), /ANSWER +BAS/);
		assert.ok(a.hard.image.written.size > 0 && [...a.hard.image.written.keys()].every((n) => n >= VOLUME_BLOCKS), "written to the second volume, and only in the overlay");
		const store = new MemoryStore();
		saveApple(store, a, "t");
		const b = build(which, new RangeBlocks("http://x/big.hdv", IMAGE.length, server), true);
		loadApple(store, b);
		await b.type("RUN /MORE/ANSWER");
		assert.match(b.text(), /\n42\s/);
	});
}

test("the Apple can't tell the network from memory: the same cycle, whatever the wait", async () => {
	const a = build("apple2plus", new RangeBlocks("http://x/big.hdv", IMAGE.length, server), false);
	const b = build("apple2plus", new MemoryBlocks(IMAGE), false);
	await a.run(9_000_000);
	await b.run(9_000_000);
	assert.equal(a.board.cycles, b.board.cycles);
	assert.equal(a.cpu.pc, b.cpu.pc);
	assert.deepEqual(a.board.ram, b.board.ram);
	assert.ok((a.hard.image.from as RangeBlocks).fetched < 1_000_000, "and only the pieces it read were fetched");
});

test("a picked volume, the size of each, and a server that fails", async () => {
	const failing: Blocks = { blocks: 8, read: () => null, fetch: () => Promise.reject(new Error("no")) };
	const board = new Apple2Plus(rom("apple2plus.rom"));
	const hard = new HardDisk(new HardImage("x", failing, 3 * VOLUME_BLOCKS - 100), 7, board);
	board.plug(7, hard);
	const ask = (unit: number) => {
		[0, unit, 0, 0x20, 0, 0].forEach((v, i) => board.poke(0x42 + i, v));
		board.write(0xc0f0, 0);
		return [board.read(0xc0f1), board.read(0xc0f2) | (board.read(0xc0f3) << 8)];
	};
	assert.equal(board.read(0xc0f6), 3);
	assert.deepEqual(ask(0x70), [0, 65535]);
	board.write(0xc0f4, 2);
	assert.deepEqual(ask(0x70), [0, 65436]);
	board.write(0xc0f4, 3);
	assert.equal(ask(0x70)[0], 0x28);
	board.write(0xc0f4, 0);
	board.poke(0x42, 1);
	board.write(0xc0f0, 0);
	await hard.waiting;
	assert.equal(board.read(0xc0f1), 0x27);
});

test("ProDOS 1.1.1 boots from a disk of one volume with a Disk II beside it", async () => {
	const a = build("apple2plus", new MemoryBlocks(IMAGE.subarray(0, 65535 * 512)), true, 65535);
	await a.run(9_000_000);
	assert.match(a.text(), /PRODOS BASIC/);
});
