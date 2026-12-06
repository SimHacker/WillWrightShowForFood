// A saved machine and the machine it was saved from run the same afterwards: the same cycles,
// the same RAM, the same timer and the same screen.

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Cgthree } from "./cgthree.js";
import { ScsiDisk, type BlockDevice } from "./scsi.js";
import { SS1, Sun4c } from "./sun4c.js";
import { SunKeyboard, SunMouse } from "./sunkbd.js";
import { loadSun4cZip, saveSun4cZip } from "./snapshot.js";

/** A disk that keeps its writes in a map, as the page's disk does. */
class OverlayDisk implements BlockDevice {
	readonly blocks: number;
	private readonly data: Uint8Array;
	private readonly written = new Map<number, Uint8Array>();
	constructor(blocks: number) {
		this.blocks = blocks;
		this.data = new Uint8Array(blocks * 512);
	}
	read(lba: number, count: number, into: Uint8Array): boolean {
		if (lba + count > this.blocks) return false;
		for (let i = 0; i < count; i++) {
			const kept = this.written.get(lba + i);
			into.set(kept ?? this.data.subarray((lba + i) * 512, (lba + i + 1) * 512), i * 512);
		}
		return true;
	}
	write(lba: number, data: Uint8Array): boolean {
		const count = data.length / 512;
		if (lba + count > this.blocks) return false;
		for (let i = 0; i < count; i++) this.written.set(lba + i, data.slice(i * 512, (i + 1) * 512));
		return true;
	}
	writtenBlocks(): ReadonlyMap<number, Uint8Array> {
		return this.written;
	}
	setWrittenBlocks(blocks: Iterable<[number, Uint8Array]>): void {
		this.written.clear();
		for (const [lba, b] of blocks) this.written.set(lba, b.slice());
	}
}

function machine(): { m: Sun4c; disk: OverlayDisk; fb: Cgthree; kbd: SunKeyboard } {
	const disk = new OverlayDisk(64);
	const fb = new Cgthree(new Uint8Array(0x800));
	const kbd = new SunKeyboard();
	const m = new Sun4c({
		rom: Uint8Array.of(0x10, 0x80, 0, 0, 0x01, 0, 0, 0),
		ramMB: 4,
		epoch: Date.UTC(1992, 0, 1) / 1000,
		scsi: [null, null, null, new ScsiDisk(disk)],
		sbus: [fb],
		keyboard: kbd,
		mouse: new SunMouse(),
	});
	return { m, disk, fb, kbd };
}

function same(a: ArrayLike<number>, b: ArrayLike<number>, what: string): void {
	assert.equal(a.length, b.length, what);
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) assert.fail(`${what} word ${i}: ${(a[i]! >>> 0).toString(16)} and ${(b[i]! >>> 0).toString(16)}`);
}

test("a snapshot resumes in lockstep with the machine it was saved from", async () => {
	const a = machine();
	a.m.type1Write(0x0a400010, 0x80000000 | 0, 0xff000000 | 0);
	a.m.run(SS1.clock / 20);
	a.m.ram[100] = 0x12345678;
	a.fb.vram[10] = 0x42;
	a.fb.dac.colors.set([0, 0, 0, 0x11, 0x22, 0x33], 0);
	a.disk.write(3, new Uint8Array(512).fill(0x5a));
	a.kbd.keyDown(0x4d);
	const zip = await saveSun4cZip(a.m, "lockstep");

	const b = machine();
	const snap = await loadSun4cZip(b.m, zip);
	assert.equal(snap.id, "lockstep");
	assert.equal(b.m.ram[100], 0x12345678);
	assert.equal(b.fb.vram[10], 0x42);
	assert.equal(b.fb.dac.abgr[1], 0xff332211);
	assert.equal(b.disk.writtenBlocks().get(3)?.[0], 0x5a);
	assert.equal(b.kbd.queue[0], 0x4d);
	assert.equal(b.m.cpu.cycles, a.m.cpu.cycles);
	assert.equal(b.fb.fbc.irq, a.fb.fbc.irq);

	const n = SS1.clock / 20;
	a.m.run(n);
	b.m.run(n);
	assert.equal(b.m.cpu.errorMode, false);
	assert.equal(b.m.cpu.cycles, a.m.cpu.cycles);
	assert.equal(b.m.cpu.pc, a.m.cpu.pc);
	assert.equal(b.m.cpu.npc, a.m.cpu.npc);
	assert.equal(b.m.cpu.irl, a.m.cpu.irl);
	same(a.m.timerCount, b.m.timerCount, "timer");
	same(a.m.ram, b.m.ram, "ram");
	same(a.fb.vram, b.fb.vram, "video memory");
	same(a.fb.fbc.regs, b.fb.fbc.regs, "video control");
	assert.deepEqual([...b.kbd.queue], [...a.kbd.queue]);
	assert.deepEqual(b.disk.writtenBlocks().get(3), a.disk.writtenBlocks().get(3));
});

test("a snapshot refuses a disk whose sha1 is not the one it was made on", async () => {
	const zip = await saveSun4cZip(machine().m, "made", { 3: "a".repeat(40) });
	await loadSun4cZip(machine().m, zip, { 3: "a".repeat(40) });
	await loadSun4cZip(machine().m, zip);
	await assert.rejects(loadSun4cZip(machine().m, zip, { 3: "b".repeat(40) }), /another image of SCSI target 3/);
});

test("the image a flushed snapshot runs on goes through a load and the next save", async () => {
	const a = machine();
	const yml = new TextEncoder().encode("sha1: 95998fbabb200fe971c13d300e14e75e17f95e6b\nname: sunos414-desktop.hd\nblocks: 64\n");
	(a.m.esp.targets[3] as ScsiDisk).image = yml;
	const b = machine();
	await loadSun4cZip(b.m, await saveSun4cZip(a.m, "flushed"));
	assert.deepEqual((b.m.esp.targets[3] as ScsiDisk).image, yml);
	const c = machine();
	await loadSun4cZip(c.m, await saveSun4cZip(b.m, "again"));
	assert.deepEqual((c.m.esp.targets[3] as ScsiDisk).image, yml);
	await loadSun4cZip(c.m, await saveSun4cZip(machine().m, "plain"));
	assert.equal((c.m.esp.targets[3] as ScsiDisk).image, null);
});
