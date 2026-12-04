// The image tools. The real-disk tests read the SunOS 4.1.4 image and a desktop snapshot and write
// only to overlays in memory.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { test } from "node:test";
import {
	FileBlocks,
	FSACTIVE,
	IFCHR,
	IFMT,
	OverlayBlocks,
	SunDisk,
	ZeroBlocks,
	check,
	compose,
	exportTar,
	fromWritten,
	installTar,
	packDisk,
	readSnapshot,
	readTar,
	rewriteSnapshot,
	runs,
	Sha1,
	sha1,
	toWritten,
	unusedSectors,
	writeTar,
} from "./node.js";

const W = process.env.SPARC_WORK ?? `${homedir()}/GroundUp/git/sparcstation`;
const IMAGE = `${W}/disks/sunos414.hd`;
const SNAP = `${W}/snaps/sunos414-desktop.zip`;
const noImage = existsSync(IMAGE) ? false : `no disk image at ${IMAGE}`;
const noSnap = existsSync(SNAP) ? false : `no snapshot at ${SNAP}`;

const bytes = (n: number, seed: number): Uint8Array => new Uint8Array(n).map((_, i) => ((i + seed) * 2654435761) >>> 24);
const eq = (a: Uint8Array, b: Uint8Array): boolean => Buffer.from(a).equals(Buffer.from(b));

test("sha1 agrees with node:crypto, whole and in pieces", () => {
	for (const n of [0, 1, 55, 56, 63, 64, 65, 1000, 1_000_037]) {
		const b = bytes(n, n);
		const want = createHash("sha1").update(b).digest("hex");
		assert.equal(sha1(b), want, `${n} bytes`);
		const h = new Sha1();
		for (let i = 0; i < n; i += 777) h.update(b.subarray(i, i + 777));
		assert.equal(h.hex(), want, `${n} bytes in pieces`);
	}
});

test("deltas compose with the later layer winning, and come apart into runs", () => {
	const a = new Map([[1, bytes(512, 1)], [2, bytes(512, 2)], [9, bytes(512, 9)]]);
	const b = new Map([[2, bytes(512, 22)], [3, bytes(512, 3)]]);
	const c = compose(a, b);
	assert.ok(eq(c.get(2)!, bytes(512, 22)));
	assert.deepEqual(runs(c), [[1, 3], [9, 1]]);
	const w = toWritten(c);
	assert.deepEqual(w.blocks, [1, 2, 3, 9]);
	assert.ok(eq(fromWritten(w.blocks, w.bin).get(3)!, bytes(512, 3)));
});

test("tar files round trip, long paths and links included", () => {
	const long = `${"deep/".repeat(30)}file`;
	const entries = writeTar([
		{ path: "app", type: "dir", mode: 0o755, uid: 100, gid: 10, mtime: 700_000_000, link: "", major: 0, minor: 0, data: new Uint8Array(0) },
		{ path: "app/bin", type: "file", mode: 0o4755, uid: 0, gid: 0, mtime: 700_000_001, link: "", major: 0, minor: 0, data: bytes(9000, 4) },
		{ path: "app/sym", type: "symlink", mode: 0o777, uid: 0, gid: 0, mtime: 1, link: "bin", major: 0, minor: 0, data: new Uint8Array(0) },
		{ path: "app/hard", type: "link", mode: 0o4755, uid: 0, gid: 0, mtime: 1, link: "app/bin", major: 0, minor: 0, data: new Uint8Array(0) },
		{ path: "app/null", type: "char", mode: 0o666, uid: 0, gid: 0, mtime: 1, link: "", major: 3, minor: 2, data: new Uint8Array(0) },
		{ path: long, type: "file", mode: 0o644, uid: 0, gid: 0, mtime: 1, link: "", major: 0, minor: 0, data: bytes(3, 1) },
	]);
	const back = readTar(entries);
	assert.deepEqual(back.map((e) => [e.path, e.type]), [["app", "dir"], ["app/bin", "file"], ["app/sym", "symlink"], ["app/hard", "link"], ["app/null", "char"], [long, "file"]]);
	assert.equal(back[1]!.mode, 0o4755);
	assert.equal(back[0]!.uid, 100);
	assert.equal(back[1]!.mtime, 700_000_001);
	assert.ok(eq(back[1]!.data, bytes(9000, 4)));
	assert.equal(back[3]!.link, "app/bin");
	assert.deepEqual([back[4]!.major, back[4]!.minor], [3, 2]);
});

test("a snapshot rewritten unchanged is the same zip, and a flushed one names its image", { skip: noSnap }, async () => {
	const zip = readFileSync(SNAP);
	const s = await readSnapshot(zip);
	assert.equal(s.disks.length, 1);
	assert.equal(s.disks[0]!.id, 3);
	assert.equal(s.disks[0]!.blocks, 4194304);
	assert.ok(s.disks[0]!.written.size > 0);
	assert.ok(Buffer.from(await rewriteSnapshot(s, new Map())).equals(zip));
	const disk = { sha1: "95998fbabb200fe971c13d300e14e75e17f95e6b", name: "sunos414-desktop.hd", blocks: 4194304 };
	const flushed = await readSnapshot(await rewriteSnapshot(s, new Map([[3, { written: new Map(), disk }]])));
	assert.equal(flushed.disks[0]!.written.size, 0);
	assert.deepEqual(flushed.disks[0]!.disk, disk);
	assert.ok(!flushed.entries.some((e) => e.name.startsWith("scsi/3/written")));
	assert.equal(flushed.entries.length, s.entries.length - 1);
});

test("a tar installs across the mount points and checks clean", { skip: noImage }, () => {
	const disk = new SunDisk(new OverlayBlocks(new FileBlocks(IMAGE)), true);
	const tar = writeTar([
		{ path: "home/don", type: "dir", mode: 0o755, uid: 100, gid: 10, mtime: 700_000_000, link: "", major: 0, minor: 0, data: new Uint8Array(0) },
		{ path: "home/don/.cshrc", type: "file", mode: 0o644, uid: 100, gid: 10, mtime: 700_000_001, link: "", major: 0, minor: 0, data: new TextEncoder().encode("set path=(/usr/local/bin $path)\n") },
		{ path: "usr/local/lib/app/big", type: "file", mode: 0o755, uid: 0, gid: 0, mtime: 700_000_002, link: "", major: 0, minor: 0, data: bytes(300_000, 8) },
		{ path: "usr/local/lib/app/again", type: "link", mode: 0o755, uid: 0, gid: 0, mtime: 1, link: "usr/local/lib/app/big", major: 0, minor: 0, data: new Uint8Array(0) },
		{ path: "etc/motd.app", type: "symlink", mode: 0o777, uid: 0, gid: 0, mtime: 1, link: "/usr/local/lib/app/big", major: 0, minor: 0, data: new Uint8Array(0) },
	]);
	const wrote = installTar(disk, readTar(tar));
	assert.deepEqual([...wrote].map((m) => m.mount).sort(), ["/", "/home", "/usr"]);
	for (const m of wrote) {
		m.fs.flush(1_800_000_000);
		assert.deepEqual(check(m.fs).problems, [], m.mount);
	}
	const [home, p] = disk.resolve("/home/don/.cshrc");
	const s = home.fs.stat(p)!;
	assert.equal(s.uid, 100);
	assert.equal(new TextDecoder().decode(home.fs.read(s.ino)), "set path=(/usr/local/bin $path)\n");
	assert.equal(home.fs.stat("/don")!.mtime, 700_000_000);
	const [usr] = disk.resolve("/usr/local");
	assert.equal(usr.fs.stat("/local/lib/app/big")!.nlink, 2);
	const out = exportTar(usr.fs, "/local/lib/app");
	assert.deepEqual(out.map((e) => [e.path, e.type]).sort(), [[".", "dir"], ["again", "link"], ["big", "file"]].sort());
});

test("a tar installs within one partition, for a disk with no fstab", { skip: noImage }, () => {
	const disk = new SunDisk(new OverlayBlocks(new FileBlocks(IMAGE)), true);
	const tar = writeTar([{ path: "README", type: "file", mode: 0o644, uid: 0, gid: 10, mtime: 700_000_000, link: "", major: 0, minor: 0, data: new TextEncoder().encode("sources\n") }]);
	const wrote = installTar(disk, readTar(tar), { part: "h", prefix: "/hyperlook" });
	assert.deepEqual([...wrote].map((m) => m.letter), ["h"]);
	const h = disk.partition("h");
	h.fs.flush(1_800_000_000);
	assert.deepEqual(check(h.fs).problems, []);
	assert.equal(new TextDecoder().decode(h.fs.read(h.fs.stat("/hyperlook/README")!.ino)), "sources\n");
});

test("left out: swap, and only the free space of clean file systems", { skip: noImage }, () => {
	const dev = new OverlayBlocks(new FileBlocks(IMAGE));
	const before = unusedSectors(new SunDisk(dev));
	assert.ok(before.notes.some((n) => n.startsWith("partition b: swap")));
	assert.ok(before.notes.some((n) => n.startsWith("/usr:")));
	const busy = new SunDisk(dev, true);
	busy.resolve("/home")[0].fs.flush(1_800_000_000, FSACTIVE);
	const after = unusedSectors(new SunDisk(dev));
	assert.ok(after.notes.some((n) => n.startsWith("/home: not marked clean")));
	assert.ok(after.set.count < before.set.count);
});

test("a packed disk has the same files, front-loaded, with /boot where the boot block expects it", { skip: noImage }, () => {
	const src = new SunDisk(new FileBlocks(IMAGE));
	const out = new OverlayBlocks(new ZeroBlocks(src.dev.blocks));
	const report = packDisk(src, out, { time: 1_800_000_000 });
	const packed = new SunDisk(out);
	for (const m of src.filesystems.filter((x) => x.mount.startsWith("/"))) {
		const p = packed.partition(m.letter);
		const was = check(m.fs);
		const now = check(p.fs);
		assert.deepEqual(now.problems, [], m.mount);
		assert.equal(now.files, was.files, `${m.mount} files`);
		assert.equal(now.directories, was.directories, `${m.mount} directories`);
		assert.equal(now.fragsUsed, was.fragsUsed, `${m.mount} fragments`);
	}
	assert.ok(report.last < src.dev.blocks);
	const a = src.partition("a").fs;
	const b = packed.partition("a").fs;
	assert.deepEqual(b.blockList(b.inode(b.lookup("/boot")!)).data, a.blockList(a.inode(a.lookup("/boot")!)).data);
	for (const f of ["/vmunix", "/etc/passwd", "/boot"]) assert.ok(eq(b.read(b.lookup(f)!), a.read(a.lookup(f)!)), f);
	assert.equal(b.readlink(b.lookup("/sys")!), "./usr/kvm/sys");
	assert.equal(b.stat("/dev/null")!.mode & IFMT, IFCHR);
	assert.equal(b.stat("/dev/null")!.db[0], 770);
	const sbin = a.stat("/etc/passwd")!;
	assert.equal(b.stat("/etc/passwd")!.mtime, sbin.mtime);
	const usrA = src.partition("g").fs;
	const usrB = packed.partition("g").fs;
	for (const f of ["/bin/csh", "/lib/libc.so.1.9", "/local/bin/emacs"]) {
		const ia = usrA.lookup(f);
		if (ia === null) continue;
		assert.ok(eq(usrB.read(usrB.lookup(f)!), usrA.read(ia)), f);
	}
});
