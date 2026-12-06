// Against the real SunOS 4.1.4 disk, read-only: every write goes to an overlay in memory.
// A clean SunOS disk is the oracle: its own fsck left it with nothing for ours to find.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { test } from "node:test";
import { FileBlocks, IFCHR, IFMT, IFREG, OverlayBlocks, Ufs, check, partitionDevice, readLabel, readOverlay, repair, writeOverlay } from "./node.js";

const IMAGE = process.env.SUNOS414_HD ?? `${homedir()}/GroundUp/git/sparcstation/disks/sunos414.hd`;
const skip = existsSync(IMAGE) ? false : `no disk image at ${IMAGE}`;

function open(letter: string): { fs: Ufs; overlay: OverlayBlocks } {
	const disk = new FileBlocks(IMAGE);
	const overlay = new OverlayBlocks(disk);
	return { fs: new Ufs(partitionDevice(overlay, readLabel(disk), letter), true), overlay };
}

const reopen = (fs: Ufs): Ufs => new Ufs(fs.dev, true);

function bytes(n: number, seed: number): Uint8Array {
	const out = new Uint8Array(n);
	let x = seed >>> 0 || 1;
	for (let i = 0; i < n; i++) {
		x ^= x << 13;
		x ^= x >>> 17;
		x ^= x << 5;
		out[i] = x & 255;
	}
	return out;
}

const problems = (fs: Ufs): string[] => check(fs).problems.map((p) => `${p.pass}: ${p.message}`);

test("the label and the three file systems as SunOS left them", { skip }, () => {
	const disk = new FileBlocks(IMAGE);
	const label = readLabel(disk);
	assert.equal(label.nhead, 19);
	assert.equal(label.nsect, 80);
	assert.equal(label.partitions[6]?.startCylinder, 171);
	for (const [l, mnt] of [["a", "/"], ["g", "/usr"], ["h", "/home"]] as const) {
		const fs = new Ufs(partitionDevice(disk, label, l));
		assert.equal(fs.mountedOn, mnt);
		assert.ok(fs.isClean, `${l} is clean`);
		assert.deepEqual(problems(fs), [], `${l} checks clean`);
	}
});

test("reads files, symlinks and devices on the root", { skip }, () => {
	const { fs } = open("a");
	const passwd = new TextDecoder().decode(fs.read(fs.lookup("/etc/passwd")!));
	assert.match(passwd, /^root::0:1:Operator:\/:\/bin\/csh\n/);
	assert.equal(fs.readlink(fs.lookup("/sys")!), "./usr/kvm/sys");
	const vmunix = fs.stat("/vmunix")!;
	assert.equal(vmunix.size, 1740330);
	const whole = fs.read(vmunix.ino);
	assert.equal(whole.length, 1740330);
	for (const [from, n] of [[0, 32], [8190, 5000], [1740000, 1000], [1740330, 10]] as const)
		assert.deepEqual(fs.readRange(vmunix.ino, from, n), whole.subarray(from, from + n), `${from}+${n}`);
	const devnull = fs.stat("/dev/null")!;
	assert.equal(devnull.mode & IFMT, IFCHR);
	assert.equal(devnull.db[0], (3 << 8) | 2);
	assert.equal(fs.lookup("/etc/../etc/./passwd"), fs.lookup("/etc/passwd"));
	assert.equal(fs.lookup("/no/such"), null);
});

test("writes, checks, reads back, removes and checks again", { skip }, () => {
	const { fs, overlay } = open("h");
	const before = fs.total;
	const sizes = { tiny: 100, tail: 30_000, block: 8192, twelve: 12 * 8192, single: 200_000, double: 17_500_000 };
	fs.mkdirs("/don/a/b", { uid: 100, gid: 10 });
	const files = Object.entries(sizes).map(([name, n], i) => [`/don/a/${name}`, bytes(n, i + 1)] as const);
	for (const [path, data] of files) fs.writeFile(path, data, { uid: 100, gid: 10, mode: 0o640 });
	fs.symlink("/don/link", "a/tiny");
	fs.mknod("/don/a/b/null", IFCHR | 0o666, (3 << 8) | 2);
	fs.link("/don/a/tiny", "/don/a/b/hard");
	for (let i = 0; i < 200; i++) fs.writeFile(`/don/a/b/many-${i}`, bytes(i * 37, i));
	fs.flush(1_800_000_000);
	assert.ok(overlay.writtenBlocks().size > 0);
	assert.deepEqual(problems(fs), []);

	const back = reopen(fs);
	assert.ok(back.isClean);
	assert.equal(back.f("time"), 1_800_000_000);
	for (const [path, data] of files) {
		const s = back.stat(path)!;
		assert.equal(s.mode & IFMT, IFREG);
		assert.equal(s.mode & 0o7777, 0o640);
		assert.equal(s.uid, 100);
		assert.ok(Buffer.from(back.read(s.ino)).equals(Buffer.from(data)), `${path} reads back`);
	}
	assert.equal(back.stat("/don/a/tiny")!.nlink, 2);
	assert.equal(back.lookup("/don/link", true), back.lookup("/don/a/tiny"));
	assert.equal(back.stat("/don/a/b/null")!.db[0], 770);
	assert.equal(back.stat("/don/a/b/many-199")!.size, 199 * 37);
	assert.equal(back.stat("/don/a")!.nlink, 3);

	back.writeFile("/don/a/tail", bytes(29_000, 99));
	back.writeFile("/don/a/single", bytes(5, 98));
	back.unlink("/don/a/b/hard");
	back.flush(1_800_000_001);
	assert.deepEqual(problems(back), []);
	assert.equal(reopen(back).stat("/don/a/tiny")!.nlink, 1);
	assert.ok(Buffer.from(reopen(back).read(back.lookup("/don/a/single")!)).equals(Buffer.from(bytes(5, 98))));

	back.remove("/don");
	back.flush(1_800_000_002);
	assert.deepEqual(problems(back), []);
	assert.deepEqual(reopen(back).total, before, "all the space and inodes come back");
});

test("repair rebuilds the maps and counts it can derive", { skip }, () => {
	const { fs } = open("h");
	fs.writeFile("/x", bytes(50_000, 7));
	fs.flush(1_800_000_000);
	const g = fs.cg(0);
	const d = fs.cgUsedTo(0) + 400;
	g.setFree(d, !g.isFree(d));
	const raw = new Uint8Array(g.bytes);
	(fs.dev as { write(lba: number, b: Uint8Array): boolean }).write((fs.cgtod(0) * fs.fsize) / 512, raw);
	fs.updateInode(fs.lookup("/x")!, (i) => {
		i.nlink = 5;
	});
	fs.flush(1_800_000_000);
	const broken = reopen(fs);
	const found = check(broken).problems;
	assert.ok(found.some((p) => p.pass === 5));
	assert.ok(found.some((p) => p.pass === 4));
	repair(broken, 1_800_000_100);
	assert.deepEqual(problems(reopen(broken)), []);
	assert.equal(reopen(broken).stat("/x")!.nlink, 1);
});

test("the page's overlay format round trips", () => {
	const blocks = new Map([
		[7, bytes(512, 1)],
		[3, bytes(512, 2)],
	]);
	const file = writeOverlay(blocks);
	assert.equal(new TextDecoder().decode(file.subarray(0, 4)), "SPOV");
	assert.equal(file.length, 4 + 2 * 516);
	const back = readOverlay(file);
	assert.deepEqual([...back.keys()], [3, 7]);
	assert.ok(Buffer.from(back.get(7)!).equals(Buffer.from(blocks.get(7)!)));
	assert.deepEqual([...readOverlay(file.subarray(0, file.length - 10)).keys()], [3]);
});
