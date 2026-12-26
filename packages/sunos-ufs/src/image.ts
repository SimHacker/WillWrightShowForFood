// Whole-disk work: copying an image onto a fresh one leaving out what does not matter, packing
// each file system into a fresh one with everything at the front, and installing tar files.
// Browser-safe: every function takes block devices, so the output can be a file in Node or an
// origin-private file in the browser.
//
// What may be left out, or moved, depends on whether anything still remembers the old layout. A
// snapshot's kernel remembers the disk as it was when it was saved: its buffer cache, its inodes,
// its free maps. So an image a snapshot runs on can be copied and have deltas applied, but its
// free space is not zeroed and it is not packed. Those are for images that are booted fresh.

import { type BlockDevice, SECTOR, SliceBlocks } from "./blocks.js";
import { check } from "./check.js";
import type { Mounted, SunDisk } from "./disk.js";
import type { TarEntry } from "./tar.js";
import { type Attributes, type Inode, IFBLK, IFCHR, IFDIR, IFIFO, IFLNK, IFMT, IFREG, IFSOCK, type Placement, ROOTINO, type Ufs, type WriteOptions, formatLike } from "./ufs.js";

/** A set of sectors, a bit each. */
export class SectorSet {
	readonly bits: Uint8Array;
	count = 0;
	constructor(readonly blocks: number) {
		this.bits = new Uint8Array(Math.ceil(blocks / 8));
	}
	has(lba: number): boolean {
		return (this.bits[lba >> 3]! & (1 << (lba & 7))) !== 0;
	}
	add(lba: number, n = 1): void {
		for (let i = lba; i < lba + n; i++) {
			if (this.has(i)) continue;
			this.bits[i >> 3]! |= 1 << (i & 7);
			this.count++;
		}
	}
}

export interface UnusedOptions {
	/** Free fragments of clean file systems. Default true. */
	free?: boolean;
	/** Partitions that are swap (SunOS 4 swaps on b). Default ["b"]; [] keeps them. */
	swap?: string[];
}

/** The sectors whose contents nothing reads before writing them: swap, and the free space of clean file systems. */
export function unusedSectors(disk: SunDisk, o: UnusedOptions = {}): { set: SectorSet; notes: string[] } {
	const set = new SectorSet(disk.dev.blocks);
	const notes: string[] = [];
	const mounted = new Set(disk.filesystems.filter((m) => m.mount.startsWith("/")).map((m) => m.letter));
	for (const letter of o.swap ?? ["b"]) {
		const p = disk.label?.partitions["abcdefgh".indexOf(letter)];
		if (!p) continue;
		if (mounted.has(letter)) {
			notes.push(`partition ${letter} holds a file system in the fstab, so it is not swap`);
			continue;
		}
		set.add(p.start, p.blocks);
		notes.push(`partition ${letter}: swap, ${p.blocks} sectors left out`);
	}
	if (o.free ?? true)
		for (const m of disk.filesystems) {
			if (!mounted.has(m.letter)) continue;
			const fs = m.fs;
			if (!fs.isClean) {
				notes.push(`${m.mount}: not marked clean, so its free space is kept (a snapshot's kernel may know better than its maps)`);
				continue;
			}
			const r = check(fs, 1);
			if (r.problems.length) {
				notes.push(`${m.mount}: fsck finds problems, so its free space is kept: ${r.problems[0]!.message}`);
				continue;
			}
			const start = disk.label ? disk.label.partitions["abcdefgh".indexOf(m.letter)]!.start : 0;
			const before = set.count;
			for (let c = 0; c < fs.ncg; c++) {
				const g = fs.cg(c);
				const end = fs.cgFrags(c);
				const base = fs.cgbase(c);
				for (let d = 0; d < end; d++) if (g.isFree(d)) set.add(start + (base + d) * fs.nspf, fs.nspf);
			}
			notes.push(`${m.mount}: ${set.count - before} free sectors left out`);
		}
	return { set, notes };
}

/** Copies `src` onto `out`, which must read as zeros, writing only sectors that are neither zero nor in `skip`. */
export function copyImage(src: BlockDevice, out: BlockDevice, skip?: SectorSet, step = 2048): { written: number; last: number } {
	if (out.blocks !== src.blocks) throw new Error(`the copy is ${out.blocks} sectors, the image ${src.blocks}`);
	const buf = new Uint8Array(step * SECTOR);
	let written = 0;
	let last = -1;
	for (let lba = 0; lba < src.blocks; lba += step) {
		const n = Math.min(step, src.blocks - lba);
		if (!src.read(lba, n, buf.subarray(0, n * SECTOR))) throw new Error(`cannot read sectors ${lba}+${n}`);
		let run = -1;
		const flush = (end: number): void => {
			if (run < 0) return;
			if (!out.write(lba + run, buf.subarray(run * SECTOR, end * SECTOR))) throw new Error(`cannot write sectors ${lba + run}+${end - run}`);
			written += end - run;
			last = lba + end - 1;
			run = -1;
		};
		for (let i = 0; i < n; i++) {
			const keep = !skip?.has(lba + i) && !zero(buf, i * SECTOR);
			if (keep && run < 0) run = i;
			else if (!keep) flush(i);
		}
		flush(n);
	}
	return { written, last };
}

export interface PackOptions {
	/** fs_time and the times of anything with none; default now. */
	time?: number;
	/** Partitions that are swap, left out. Default ["b"]. */
	swap?: string[];
}

export interface PackReport {
	filesystems: { letter: string; mount: string; files: number; directories: number; fragsBefore: number; fragsAfter: number }[];
	written: number;
	last: number;
}

/**
 * The disk with each file system made fresh and filled from the front: same label, same geometry,
 * same boot block, and /boot on the root at the fragments the boot block lists. Swap is left out.
 * Every file system must be clean. `out` must read as zeros.
 */
export function packDisk(src: SunDisk, out: BlockDevice, o: PackOptions = {}): PackReport {
	const targets = src.filesystems.filter((m) => m.mount.startsWith("/"));
	for (const m of targets) {
		if (!m.fs.isClean) throw new Error(`${m.mount} is not marked clean: pack only an image that is booted fresh, not one a snapshot runs on`);
		const r = check(m.fs, 1);
		if (r.problems.length) throw new Error(`${m.mount}: fsck finds problems; fix them first: ${r.problems[0]!.message}`);
	}
	const skip = unusedSectors(src, { free: false, ...(o.swap ? { swap: o.swap } : {}) }).set;
	for (const m of targets) {
		const p = src.label ? src.label.partitions["abcdefgh".indexOf(m.letter)]! : { start: 0, blocks: src.dev.blocks };
		skip.add(p.start + 16, p.blocks - 16);
	}
	const copied = copyImage(src.dev, out, skip);
	const report: PackReport = { filesystems: [], written: copied.written, last: copied.last };
	for (const m of targets) {
		const p = src.label ? src.label.partitions["abcdefgh".indexOf(m.letter)]! : { start: 0, blocks: src.dev.blocks };
		const dev = new SliceBlocks(out, p.start, p.blocks);
		const dst = formatLike(dev, m.fs, { fresh: true, ...(o.time === undefined ? {} : { time: o.time }) });
		const pins = new Map<number, Placement>();
		const boot = m.mount === "/" ? m.fs.lookup("/boot") : null;
		if (boot !== null && (m.fs.inode(boot).mode & IFMT) === IFREG) {
			const at = new Map<number, number>();
			for (const [lbn, a, n] of m.fs.blockList(m.fs.inode(boot)).data) {
				dst.reserve(a, n);
				at.set(lbn, a);
			}
			pins.set(boot, (lbn) => at.get(lbn));
		}
		const counts = copyTree(m.fs, ROOTINO, dst, ROOTINO, { pins });
		dst.setInodeAttributes(ROOTINO, attributes(m.fs.inode(ROOTINO)));
		dst.flush(o.time);
		const r = check(dst);
		if (r.problems.length) throw new Error(`${m.mount}: the packed file system fails fsck: ${r.problems[0]!.message}`);
		report.filesystems.push({ letter: m.letter, mount: m.mount, ...counts, fragsBefore: check(m.fs, 0).fragsUsed, fragsAfter: r.fragsUsed });
		let last = -1;
		const g = (c: number): void => {
			const cg = dst.cg(c);
			for (let d = dst.cgFrags(c) - 1; d >= 0; d--)
				if (!cg.isFree(d)) {
					last = Math.max(last, p.start + (dst.cgbase(c) + d + 1) * dst.nspf - 1);
					return;
				}
		};
		for (let c = 0; c < dst.ncg; c++) g(c);
		report.last = Math.max(report.last, last);
	}
	return report;
}

const attributes = (i: Inode): Attributes => ({ mode: i.mode & 0o7777, uid: i.uid, gid: i.gid, atime: i.atime, mtime: i.mtime, ctime: i.ctime });

/** Copies directory `from` of `src` into directory `to` of `dst`: modes, owners, times, hard links, devices. */
export function copyTree(src: Ufs, from: number, dst: Ufs, to: number, o: { pins?: Map<number, Placement>; links?: Map<number, number> } = {}): { files: number; directories: number } {
	const links = o.links ?? new Map<number, number>();
	const counts = { files: 0, directories: 0 };
	const go = (sdir: number, ddir: number): void => {
		for (const e of src.entries(sdir)) {
			if (e.name === "." || e.name === "..") continue;
			const i = src.inode(e.ino);
			const t = i.mode & IFMT;
			const seen = links.get(e.ino);
			if (seen !== undefined && t !== IFDIR) {
				dst.addLink(ddir, e.name, seen);
				continue;
			}
			const w: WriteOptions = { mode: i.mode & 0o7777, uid: i.uid, gid: i.gid, time: i.mtime };
			let ino: number;
			if (t === IFDIR) {
				ino = dst.child(ddir, e.name) ?? dst.createDir(ddir, e.name, w, i.size);
				counts.directories++;
				go(e.ino, ino);
			} else {
				counts.files++;
				if (t === IFREG) ino = dst.createFile(ddir, e.name, src.read(e.ino), w, o.pins?.get(e.ino));
				else if (t === IFLNK) ino = dst.createSymlink(ddir, e.name, src.readlink(e.ino), w);
				else if (t === IFCHR || t === IFBLK || t === IFIFO || t === IFSOCK) ino = dst.createNode(ddir, e.name, i.mode, i.db[0]!, w);
				else throw new Error(`inode ${e.ino}: type ${t.toString(8)}`);
				links.set(e.ino, ino);
			}
			dst.setInodeAttributes(ino, attributes(i));
		}
	};
	go(from, to);
	return counts;
}

export interface InstallOptions {
	/** Put the tree under this disk-wide path. Default "/". */
	prefix?: string;
	/** Take the prefix within this partition instead, as --part does. */
	part?: string;
	/** Owner and group for everything, instead of the tar's. */
	uid?: number;
	gid?: number;
}

/**
 * Installs a tar's tree onto the disk's file systems, by their mount points, replacing what is there.
 * Returns the file systems written, to be flushed (and checked) by the caller.
 */
export function installTar(disk: SunDisk, entries: readonly TarEntry[], o: InstallOptions = {}): Set<Mounted> {
	const touched = new Set<Mounted>();
	const prefix = (o.prefix ?? "/").replace(/\/+$/, "");
	const where = (p: string): [Ufs, string] => {
		const [m, path] = disk.resolve(`${prefix}/${p}`, o.part);
		touched.add(m);
		return [m.fs, path];
	};
	const dirs: [Ufs, string, Attributes][] = [];
	for (const e of entries) {
		if (!e.path || e.path === ".") continue;
		const [fs, path] = where(e.path);
		const parent = path.slice(0, path.lastIndexOf("/")) || "/";
		const w: WriteOptions = { mode: e.mode, uid: o.uid ?? e.uid, gid: o.gid ?? e.gid, time: e.mtime };
		const attrs: Attributes = { mode: e.mode, uid: w.uid!, gid: w.gid!, atime: e.mtime, mtime: e.mtime, ctime: e.mtime };
		fs.mkdirs(parent, { ...w, mode: 0o755 });
		const have = fs.stat(path);
		if (e.type === "dir") {
			if (!have) fs.mkdir(path, w);
			else if ((have.mode & IFMT) !== IFDIR) throw new Error(`${prefix}/${e.path}: there and not a directory`);
			dirs.push([fs, path, attrs]);
			continue;
		}
		if (have && (have.mode & IFMT) === IFDIR) throw new Error(`${prefix}/${e.path}: a directory is there`);
		if (have && !(e.type === "file" && (have.mode & IFMT) === IFREG)) fs.unlink(path);
		if (e.type === "file") fs.writeFile(path, e.data, w);
		else if (e.type === "symlink") fs.symlink(path, e.link, w);
		else if (e.type === "link") {
			const [lfs, lpath] = where(e.link);
			if (lfs !== fs) throw new Error(`${e.path}: a hard link to ${e.link}, on another file system`);
			fs.link(lpath, path);
			continue;
		} else {
			const type = e.type === "char" ? IFCHR : e.type === "block" ? IFBLK : IFIFO;
			fs.mknod(path, type | e.mode, (e.major << 8) | e.minor, w);
		}
		fs.setAttributes(path, attrs);
	}
	for (const [fs, path, attrs] of dirs.reverse()) fs.setAttributes(path, attrs);
	return touched;
}

/** A tree of one file system as tar entries, paths relative to `path`. */
export function exportTar(fs: Ufs, path: string): TarEntry[] {
	const out: TarEntry[] = [];
	const seen = new Map<number, string>();
	const top = path === "/" ? "" : path.replace(/\/+$/, "");
	for (const [p, s] of fs.walk(path)) {
		const rel = p === path ? "." : p.slice(top.length + 1);
		const t = s.mode & IFMT;
		const base = { path: rel, mode: s.mode & 0o7777, uid: s.uid, gid: s.gid, mtime: s.mtime, link: "", major: 0, minor: 0, data: new Uint8Array(0) };
		if (t !== IFDIR && seen.has(s.ino)) {
			out.push({ ...base, type: "link", link: seen.get(s.ino)! });
			continue;
		}
		seen.set(s.ino, rel);
		if (t === IFDIR) out.push({ ...base, type: "dir" });
		else if (t === IFREG) out.push({ ...base, type: "file", data: fs.read(s.ino) });
		else if (t === IFLNK) out.push({ ...base, type: "symlink", link: fs.readlink(s.ino) });
		else if (t === IFCHR || t === IFBLK) out.push({ ...base, type: t === IFCHR ? "char" : "block", major: s.db[0]! >> 8, minor: s.db[0]! & 255 });
		else if (t === IFIFO) out.push({ ...base, type: "fifo" });
	}
	return out;
}

function zero(b: Uint8Array, at: number): boolean {
	for (let i = at; i < at + SECTOR; i++) if (b[i]) return false;
	return true;
}
