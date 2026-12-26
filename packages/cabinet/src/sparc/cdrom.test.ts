import { strict as assert } from "node:assert";
import { test } from "node:test";
import { ScsiCdrom, msf } from "./cdrom.js";
import { MemoryBlocks } from "./scsi.js";

/** A disc of 100 sectors of 2048 bytes, each sector's first byte its number. */
function disc(): MemoryBlocks {
	const data = new Uint8Array(100 * 2048);
	for (let s = 0; s < 100; s++) data[s * 2048] = s;
	return new MemoryBlocks(data);
}
const cmd = (cd: ScsiCdrom, ...b: number[]) => cd.command(Uint8Array.from(b), 0);
const senseOf = (cd: ScsiCdrom) => {
	const s = cmd(cd, 0x03, 0, 0, 0, 18, 0).dataIn!;
	return [s[2], s[12]];
};

test("CD-ROM: inquiry says a removable CD-ROM drive", () => {
	const cd = new ScsiCdrom(disc());
	const b = cmd(cd, 0x12, 0, 0, 0, 36, 0).dataIn!;
	assert.equal(b[0], 0x05);
	assert.equal(b[1], 0x80);
	assert.equal(String.fromCharCode(...b.subarray(8, 16)), "SONY    ");
	assert.equal(cd.command(Uint8Array.of(0x12, 0, 0, 0, 36, 0), 1).dataIn![0], 0x7f);
});

test("CD-ROM: 512-byte blocks to start, 2048 after a mode select, and read capacity in either", () => {
	const cd = new ScsiCdrom(disc());
	const cap = () => {
		const c = cmd(cd, 0x25, 0, 0, 0, 0, 0, 0, 0, 0, 0).dataIn!;
		return [((c[0]! << 24) | (c[1]! << 16) | (c[2]! << 8) | c[3]!) + 1, (c[6]! << 8) | c[7]!];
	};
	assert.deepEqual(cap(), [400, 512]);
	const r = cmd(cd, 0x08, 0, 0, 4 * 3, 1, 0);
	assert.equal(r.dataIn!.length, 512);
	assert.equal(r.dataIn![0], 3);

	const sel = cmd(cd, 0x15, 0x10, 0, 0, 12, 0);
	assert.equal(sel.dataOut, 12);
	assert.equal(sel.onData!(Uint8Array.of(0, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0x08, 0)), 0);
	assert.deepEqual(cap(), [100, 2048]);
	const r2 = cmd(cd, 0x28, 0, 0, 0, 0, 7, 0, 0, 2, 0);
	assert.equal(r2.dataIn!.length, 4096);
	assert.equal(r2.dataIn![0], 7);
	assert.equal(r2.dataIn![2048], 8);
	assert.equal(cmd(cd, 0x28, 0, 0, 0, 0, 99, 0, 0, 2, 0).status, 2);
	assert.deepEqual(senseOf(cd), [0x05, 0x21]);
});

test("CD-ROM: the TOC has track 1 at the start and the lead-out after the last sector", () => {
	const cd = new ScsiCdrom(disc());
	const t = cmd(cd, 0x43, 0, 0, 0, 0, 0, 0, 0, 100, 0).dataIn!;
	assert.equal(t.length, 20);
	assert.deepEqual([t[2], t[3], t[5], t[6]], [1, 1, 0x14, 1]);
	assert.equal(t[14], 0xaa);
	assert.equal((t[18]! << 8) | t[19]!, 400); // 100 sectors, in 512-byte blocks
	const m = cmd(cd, 0x43, 2, 0, 0, 0, 0, 0, 0, 100, 0).dataIn!;
	assert.deepEqual([...m.subarray(16, 20)], [0, ...msf(100)]);
	assert.deepEqual(msf(0), [0, 2, 0]);
});

test("CD-ROM: a changed disc is unit attention once; no disc is not ready; eject waits for allow", () => {
	const cd = new ScsiCdrom(null);
	assert.equal(cmd(cd, 0x00, 0, 0, 0, 0, 0).status, 2);
	assert.deepEqual(senseOf(cd), [0x02, 0x3a]);
	cd.insert(disc());
	assert.equal(cmd(cd, 0x00, 0, 0, 0, 0, 0).status, 2);
	assert.deepEqual(senseOf(cd), [0x06, 0x28]);
	assert.equal(cmd(cd, 0x00, 0, 0, 0, 0, 0).status, 0);

	let ejected = 0;
	cd.onEject = () => ejected++;
	cmd(cd, 0x1e, 0, 0, 0, 1, 0);
	assert.equal(cmd(cd, 0x1b, 0, 0, 0, 2, 0).status, 2);
	assert.deepEqual(senseOf(cd), [0x05, 0x53]);
	cmd(cd, 0x1e, 0, 0, 0, 0, 0);
	assert.equal(cmd(cd, 0x1b, 0, 0, 0, 2, 0).status, 0);
	assert.equal(ejected, 1);
	assert.equal(cd.disc, null);
	assert.equal(cmd(cd, 0x00, 0, 0, 0, 0, 0).status, 2);
});

test("CD-ROM: writes are refused, and a snapshot's state comes back", () => {
	const cd = new ScsiCdrom(disc());
	assert.equal(cmd(cd, 0x2a, 0, 0, 0, 0, 0, 0, 0, 1, 0).status, 2);
	assert.deepEqual(senseOf(cd), [0x07, 0x27]);
	cd.command(Uint8Array.of(0x15, 0x10, 0, 0, 12, 0), 0).onData!(Uint8Array.of(0, 0, 0, 8, 0, 0, 0, 0, 0, 0, 0x08, 0));
	const saved = cd.save();
	const again = new ScsiCdrom(disc());
	again.load(saved);
	assert.equal(again.blockSize, 2048);
	assert.equal(again.attention, false);
	const other = new ScsiCdrom(null);
	other.load(saved);
	assert.equal(other.attention, true);
});
