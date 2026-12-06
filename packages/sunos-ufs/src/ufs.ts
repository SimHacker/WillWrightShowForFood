// SunOS 4's UFS: the 4.3BSD-Tahoe Fast File System, big-endian. A superblock at byte 8192,
// cylinder groups with the dynamic ("new") layout whose maps sit at offsets the group records,
// 128-byte inodes with 12 direct and 3 indirect block pointers, 4.2BSD directories in 512-byte
// chunks. Addresses are in fragments. Symlinks keep their target in a data fragment, and device
// files keep the device number in the first direct pointer.
//
// Read anything. Writes are held in memory until flush(), which writes the inodes, directories,
// cylinder groups, the summary area and the superblock, and rebuilds each touched group's maps
// and counts the way fsck's fifth pass computes them.

import { type BlockDevice, readBytes, writeBytes } from "./blocks.js";

export const SBOFF = 8192;
export const FS_MAGIC = 0x011954;
export const CG_MAGIC = 0x090255;
/** SunOS: a file system is clean when fs_state + fs_time is this and fs_clean says so. */
export const FSOKAY = 0x7c269d38;
export const FSACTIVE = 0;
export const FSCLEAN = 1;
export const FSSTABLE = 2;
export const ROOTINO = 2;
export const NDADDR = 12;
export const NIADDR = 3;
export const DIRBLKSIZ = 512;
export const INODE_SIZE = 128;
export const MAXNAMLEN = 255;

export const IFMT = 0o170000;
export const IFIFO = 0o010000;
export const IFCHR = 0o020000;
export const IFDIR = 0o040000;
export const IFBLK = 0o060000;
export const IFREG = 0o100000;
export const IFLNK = 0o120000;
export const IFSOCK = 0o140000;

/** The superblock fields this code reads, by byte offset. */
const F = {
	sblkno: 8, cblkno: 12, iblkno: 16, dblkno: 20, cgoffset: 24, cgmask: 28, time: 32, size: 36, dsize: 40,
	ncg: 44, bsize: 48, fsize: 52, frag: 56, minfree: 60, fragshift: 96, fsbtodb: 100, sbsize: 104,
	nindir: 116, inopb: 120, nspf: 124, npsect: 132, interleave: 136, trackskew: 140, csaddr: 152,
	cssize: 156, cgsize: 160, ntrak: 164, nsect: 168, spc: 172, ncyl: 176, cpg: 180, ipg: 184, fpg: 188,
	ndir: 192, nbfree: 196, nifree: 200, nffree: 204, state: 1336, postblformat: 1356, nrpos: 1360,
	postbloff: 1364, rotbloff: 1368, magic: 1372,
} as const;
const CLEAN = 209;
const FSMNT = 212;

export interface Csum {
	ndir: number;
	nbfree: number;
	nifree: number;
	nffree: number;
}

export interface Inode {
	mode: number;
	nlink: number;
	uid: number;
	gid: number;
	size: number;
	atime: number;
	mtime: number;
	ctime: number;
	/** 12 direct fragment addresses; a device file's number is in db[0]. */
	db: number[];
	/** Single, double and triple indirect blocks. */
	ib: number[];
	flags: number;
	/** 512-byte sectors held, indirect blocks included. */
	blocks: number;
	gen: number;
	/** The 128 bytes as read, so fields this code does not know about survive a rewrite. */
	raw: Uint8Array;
}

export interface DirEntry {
	ino: number;
	name: string;
	/** Byte offset of the entry in the directory. */
	offset: number;
	reclen: number;
}

export interface Stat extends Inode {
	ino: number;
}

/** What an inode's blocks are: data blocks by logical number, and the indirect blocks. */
export interface BlockList {
	/** [logical block, fragment address, fragments] for each allocated data block. */
	data: [number, number, number][];
	/** [fragment address, level]: 1 single, 2 double, 3 triple. */
	indirect: [number, number][];
}

/** Where data block lbn of a file being written goes: an address reserve() took, or undefined to allocate. */
export type Placement = (lbn: number, frags: number) => number | undefined;

export interface Attributes {
	mode?: number;
	uid?: number;
	gid?: number;
	atime?: number;
	mtime?: number;
	ctime?: number;
}

export interface WriteOptions {
	mode?: number;
	uid?: number;
	gid?: number;
	/** Seconds since 1970 for atime, mtime and ctime; default now. */
	time?: number;
}

const latin1 = new TextDecoder("latin1");
const encodeName = (s: string): Uint8Array => {
	const out = new Uint8Array(s.length);
	for (let i = 0; i < s.length; i++) {
		const c = s.charCodeAt(i);
		if (c > 255) throw new Error(`${JSON.stringify(s)}: names are bytes, and this one has a character past U+00FF`);
		out[i] = c;
	}
	return out;
};
/** Bytes a directory entry for a name this long takes, rounded to 4. */
export const dirsiz = (namlen: number): number => 8 + ((namlen + 1 + 3) & ~3);

const popcount8 = new Uint8Array(256).map((_, i) => {
	let n = 0;
	for (let b = i; b; b >>= 1) n += b & 1;
	return n;
});

/** One cylinder group block. */
export class CylinderGroup {
	readonly v: DataView;
	constructor(
		readonly cgx: number,
		readonly bytes: Uint8Array,
	) {
		this.v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	}
	get magic(): number {
		return this.v.getInt32(4);
	}
	get ncyl(): number {
		return this.v.getInt16(16);
	}
	get niblk(): number {
		return this.v.getInt16(18);
	}
	get ndblk(): number {
		return this.v.getInt32(20);
	}
	get cs(): Csum {
		const v = this.v;
		return { ndir: v.getInt32(24), nbfree: v.getInt32(28), nifree: v.getInt32(32), nffree: v.getInt32(36) };
	}
	set cs(c: Csum) {
		const v = this.v;
		v.setInt32(24, c.ndir);
		v.setInt32(28, c.nbfree);
		v.setInt32(32, c.nifree);
		v.setInt32(36, c.nffree);
	}
	frsum(i: number): number {
		return this.v.getInt32(52 + i * 4);
	}
	get btotoff(): number {
		return this.v.getInt32(84);
	}
	get boff(): number {
		return this.v.getInt32(88);
	}
	get iusedoff(): number {
		return this.v.getInt32(92);
	}
	get freeoff(): number {
		return this.v.getInt32(96);
	}
	get nextfreeoff(): number {
		return this.v.getInt32(100);
	}
	/** Fragment `d` of the group (counted from the group's base) is free. */
	isFree(d: number): boolean {
		return (this.bytes[this.freeoff + (d >> 3)]! & (1 << (d & 7))) !== 0;
	}
	setFree(d: number, free: boolean): void {
		const i = this.freeoff + (d >> 3);
		if (free) this.bytes[i]! |= 1 << (d & 7);
		else this.bytes[i]! &= ~(1 << (d & 7));
	}
	inodeUsed(i: number): boolean {
		return (this.bytes[this.iusedoff + (i >> 3)]! & (1 << (i & 7))) !== 0;
	}
	setInodeUsed(i: number, used: boolean): void {
		const k = this.iusedoff + (i >> 3);
		if (used) this.bytes[k]! |= 1 << (i & 7);
		else this.bytes[k]! &= ~(1 << (i & 7));
	}
	inodesUsed(ipg: number): number {
		let n = 0;
		const at = this.iusedoff;
		for (let i = 0; i < ipg >> 3; i++) n += popcount8[this.bytes[at + i]!]!;
		for (let i = ipg & ~7; i < ipg; i++) if (this.inodeUsed(i)) n++;
		return n;
	}
}

/** The maps and counts a group's free-fragment map implies, as fsck's fifth pass computes them. */
export interface GroupTallies {
	nbfree: number;
	nffree: number;
	frsum: number[];
	btot: number[];
	b: number[];
}

export class Ufs {
	readonly sb: Uint8Array;
	private readonly v: DataView;
	readonly bsize: number;
	readonly fsize: number;
	readonly frag: number;
	readonly ncg: number;
	readonly ipg: number;
	readonly fpg: number;
	readonly inopb: number;
	readonly nindir: number;
	readonly nspf: number;
	readonly size: number;
	private readonly csum: Csum[];
	private readonly cgs = new Map<number, CylinderGroup>();
	private readonly dirtyCgs = new Set<number>();
	private readonly inodes = new Map<number, Inode>();
	private readonly dirtyInodes = new Set<number>();
	private readonly dirs = new Map<number, Uint8Array>();
	private readonly dirtyDirs = new Set<number>();
	private readonly ndirDelta = new Map<number, number>();
	private readonly nameCache = new Map<number, Set<string>>();
	/** Per group, the lowest block that may be wholly free. */
	private readonly blockHint = new Map<number, number>();
	private genNext: number;

	constructor(
		readonly dev: BlockDevice,
		readonly writable = false,
	) {
		this.sb = readBytes(dev, SBOFF, 2048);
		this.v = new DataView(this.sb.buffer, this.sb.byteOffset, this.sb.length);
		const magic = this.f("magic");
		if (magic !== FS_MAGIC) throw new Error(`no UFS superblock: magic ${magic.toString(16)}, not ${FS_MAGIC.toString(16)}`);
		if (this.f("postblformat") !== 1) throw new Error(`fs_postblformat ${this.f("postblformat")}: only the Tahoe dynamic layout is known`);
		this.bsize = this.f("bsize");
		this.fsize = this.f("fsize");
		this.frag = this.f("frag");
		this.ncg = this.f("ncg");
		this.ipg = this.f("ipg");
		this.fpg = this.f("fpg");
		this.inopb = this.f("inopb");
		this.nindir = this.f("nindir");
		this.nspf = this.f("nspf");
		this.size = this.f("size");
		if (this.bsize !== this.fsize * this.frag || this.inopb !== this.bsize / INODE_SIZE) throw new Error("the superblock's sizes do not agree");
		const cs = readBytes(dev, this.f("csaddr") * this.fsize, this.ncg * 16);
		const cv = new DataView(cs.buffer, cs.byteOffset, cs.length);
		this.csum = Array.from({ length: this.ncg }, (_, c) => ({
			ndir: cv.getInt32(c * 16),
			nbfree: cv.getInt32(c * 16 + 4),
			nifree: cv.getInt32(c * 16 + 8),
			nffree: cv.getInt32(c * 16 + 12),
		}));
		this.genNext = (Math.floor(Date.now() / 1000) & 0x3fffffff) | 1;
	}

	/** A superblock field. */
	f(name: keyof typeof F): number {
		return this.v.getInt32(F[name]);
	}
	get mountedOn(): string {
		const b = this.sb.subarray(FSMNT, FSMNT + 512);
		const end = b.indexOf(0);
		return latin1.decode(b.subarray(0, end < 0 ? b.length : end));
	}
	get clean(): number {
		return this.sb[CLEAN]!;
	}
	/** SunOS's own test: fs_clean says clean or stable, and fs_state matches fs_time. */
	get isClean(): boolean {
		return (this.clean === FSCLEAN || this.clean === FSSTABLE) && ((this.f("state") + this.f("time")) | 0) === (FSOKAY | 0);
	}
	get total(): Csum {
		return { ndir: this.f("ndir"), nbfree: this.f("nbfree"), nifree: this.f("nifree"), nffree: this.f("nffree") };
	}
	summary(c: number): Csum {
		return { ...this.csum[c]! };
	}

	// ---- Geometry, in fragments ----

	cgbase(c: number): number {
		return this.fpg * c;
	}
	cgstart(c: number): number {
		return this.cgbase(c) + this.f("cgoffset") * (c & ~this.f("cgmask"));
	}
	cgsblock(c: number): number {
		return this.cgstart(c) + this.f("sblkno");
	}
	cgtod(c: number): number {
		return this.cgstart(c) + this.f("cblkno");
	}
	cgimin(c: number): number {
		return this.cgstart(c) + this.f("iblkno");
	}
	cgdmin(c: number): number {
		return this.cgstart(c) + this.f("dblkno");
	}
	/** Fragments in group c: fs_fpg, or what is left for the last group. */
	cgFrags(c: number): number {
		return Math.min(this.fpg, this.size - this.cgbase(c));
	}
	dtog(frag: number): number {
		return Math.floor(frag / this.fpg);
	}
	/** The first fragment the free map may mark free in group c: for groups past 0, the space before the superblock copy. */
	cgUsedFrom(c: number): number {
		return c === 0 ? 0 : this.cgsblock(c) - this.cgbase(c);
	}
	/** The end of group c's metadata, the summary area included in group 0. */
	cgUsedTo(c: number): number {
		let d = this.cgdmin(c) - this.cgbase(c);
		if (c === 0) d += Math.ceil(this.f("cssize") / this.fsize);
		return d;
	}
	cbtocylno(d: number): number {
		return Math.floor((d * this.nspf) / this.f("spc"));
	}
	cbtorpos(d: number): number {
		const x = d * this.nspf;
		const spc = this.f("spc");
		const nsect = this.f("nsect");
		const t = Math.floor((x % spc) / nsect) * this.f("trackskew") + ((x % spc) % nsect) * this.f("interleave");
		return Math.floor(((t % nsect) * this.f("nrpos")) / this.f("npsect"));
	}

	// ---- Raw reads and writes ----

	readFrags(frag: number, count: number): Uint8Array {
		return readBytes(this.dev, frag * this.fsize, count * this.fsize);
	}
	private writeFrags(frag: number, data: Uint8Array): void {
		this.mustWrite();
		writeBytes(this.dev, frag * this.fsize, data);
	}
	private mustWrite(): void {
		if (!this.writable) throw new Error("this file system was opened read-only");
	}

	cg(c: number): CylinderGroup {
		let g = this.cgs.get(c);
		if (!g) {
			if (c < 0 || c >= this.ncg) throw new Error(`no cylinder group ${c}`);
			g = new CylinderGroup(c, readBytes(this.dev, this.cgtod(c) * this.fsize, this.f("cgsize")));
			this.cgs.set(c, g);
		}
		return g;
	}

	// ---- Inodes ----

	private inodeOffset(ino: number): number {
		const c = Math.floor(ino / this.ipg);
		const i = ino % this.ipg;
		return (this.cgimin(c) + Math.floor(i / this.inopb) * this.frag) * this.fsize + (i % this.inopb) * INODE_SIZE;
	}

	inode(ino: number): Inode {
		const held = this.inodes.get(ino);
		if (held) return held;
		if (ino < 0 || ino >= this.ncg * this.ipg) throw new Error(`no inode ${ino}`);
		return decodeInode(readBytes(this.dev, this.inodeOffset(ino), INODE_SIZE));
	}

	/** Every inode of group c, read a block at a time, for fsck. */
	*groupInodes(c: number): Generator<[number, Inode]> {
		const perBlock = this.inopb;
		for (let k = 0; k < this.ipg; k += perBlock) {
			const block = this.readFrags(this.cgimin(c) + (k / perBlock) * this.frag, this.frag);
			for (let i = 0; i < perBlock && k + i < this.ipg; i++) {
				const ino = c * this.ipg + k + i;
				yield [ino, this.inodes.get(ino) ?? decodeInode(block.subarray(i * INODE_SIZE, (i + 1) * INODE_SIZE))];
			}
		}
	}

	private putInode(ino: number, inode: Inode): void {
		this.mustWrite();
		this.inodes.set(ino, inode);
		this.dirtyInodes.add(ino);
	}

	// ---- File data ----

	private indirect(addr: number): Uint32Array {
		const b = this.readFrags(addr, this.frag);
		const out = new Uint32Array(this.nindir);
		const v = new DataView(b.buffer, b.byteOffset, b.length);
		for (let i = 0; i < this.nindir; i++) out[i] = v.getUint32(i * 4);
		return out;
	}

	/** How many fragments logical block lbn of a file this size holds. */
	fragsAt(size: number, lbn: number): number {
		const last = Math.ceil(size / this.bsize) - 1;
		if (lbn < NDADDR && lbn === last) return Math.max(1, Math.ceil((size - lbn * this.bsize) / this.fsize));
		return this.frag;
	}

	blockList(inode: Inode): BlockList {
		const out: BlockList = { data: [], indirect: [] };
		const t = inode.mode & IFMT;
		if (t === IFCHR || t === IFBLK || t === IFIFO || t === IFSOCK) return out;
		const nblocks = Math.ceil(inode.size / this.bsize);
		for (let lbn = 0; lbn < NDADDR && lbn < nblocks; lbn++) {
			const a = inode.db[lbn]!;
			if (a) out.data.push([lbn, a, this.fragsAt(inode.size, lbn)]);
		}
		let base = NDADDR;
		let span = this.nindir;
		for (let level = 1; level <= NIADDR; level++) {
			const a = inode.ib[level - 1]!;
			if (a && base < nblocks) this.walkIndirect(a, level, base, nblocks, inode.size, out);
			base += span;
			span *= this.nindir;
		}
		return out;
	}

	private walkIndirect(addr: number, level: number, base: number, nblocks: number, size: number, out: BlockList): void {
		out.indirect.push([addr, level]);
		const p = this.indirect(addr);
		const each = this.nindir ** (level - 1);
		for (let i = 0; i < this.nindir; i++) {
			const lbn = base + i * each;
			if (lbn >= nblocks) break;
			const a = p[i]!;
			if (!a) continue;
			if (level === 1) out.data.push([lbn, a, this.fragsAt(size, lbn)]);
			else this.walkIndirect(a, level - 1, lbn, nblocks, size, out);
		}
	}

	read(ino: number): Uint8Array {
		const inode = this.inode(ino);
		if ((inode.mode & IFMT) === IFDIR) {
			const held = this.dirs.get(ino);
			if (held) return held.slice();
		}
		const out = new Uint8Array(inode.size);
		for (const [lbn, a, n] of this.blockList(inode).data) {
			const at = lbn * this.bsize;
			const len = Math.min(n * this.fsize, inode.size - at);
			out.set(this.readFrags(a, n).subarray(0, len), at);
		}
		return out;
	}

	/** Bytes `from` up to `from + length` of a file (fewer past its end), reading only the blocks they are in. */
	readRange(ino: number, from: number, length: number): Uint8Array {
		const inode = this.inode(ino);
		const end = Math.min(inode.size, from + length);
		const out = new Uint8Array(Math.max(0, end - from));
		for (const [lbn, a, n] of this.blockList(inode).data) {
			const at = lbn * this.bsize;
			const len = Math.min(n * this.fsize, inode.size - at);
			if (at + len <= from || at >= end) continue;
			const bytes = this.readFrags(a, n);
			const lo = Math.max(from, at);
			const hi = Math.min(end, at + len);
			out.set(bytes.subarray(lo - at, hi - at), lo - from);
		}
		return out;
	}

	// ---- Directories and names ----

	entries(ino: number): DirEntry[] {
		const inode = this.inode(ino);
		if ((inode.mode & IFMT) !== IFDIR) throw new Error(`inode ${ino} is not a directory`);
		return parseDir(this.dirData(ino));
	}

	private dirData(ino: number): Uint8Array {
		let d = this.dirs.get(ino);
		if (!d) {
			d = this.read(ino);
			if (this.writable) this.dirs.set(ino, d);
		}
		return d;
	}

	readlink(ino: number): string {
		const inode = this.inode(ino);
		if ((inode.mode & IFMT) !== IFLNK) throw new Error(`inode ${ino} is not a symlink`);
		return latin1.decode(this.read(ino));
	}

	/** The inode a path names, or null. Symlinks are followed on the way, and at the end only if `follow`. */
	lookup(path: string, follow = false): number | null {
		let ino = ROOTINO;
		const parts = path.split("/").filter((p) => p && p !== ".");
		let hops = 0;
		while (parts.length) {
			const name = parts.shift()!;
			if ((this.inode(ino).mode & IFMT) !== IFDIR) return null;
			const e = this.entries(ino).find((x) => x.name === name);
			if (!e) return null;
			const inode = this.inode(e.ino);
			if ((inode.mode & IFMT) === IFLNK && (parts.length || follow)) {
				if (++hops > 32) throw new Error(`${path}: too many symlinks`);
				const target = this.readlink(e.ino);
				parts.unshift(...target.split("/").filter((p) => p && p !== "."));
				if (target.startsWith("/")) ino = ROOTINO;
				continue;
			}
			ino = e.ino;
		}
		return ino;
	}

	stat(path: string, follow = false): Stat | null {
		const ino = this.lookup(path, follow);
		return ino === null ? null : { ino, ...this.inode(ino) };
	}

	/** Every path under `path`, depth first, directories before their contents. Symlinks are not followed. */
	*walk(path = "/"): Generator<[string, Stat]> {
		const top = this.stat(path);
		if (!top) throw new Error(`${path}: not found`);
		const go = function* (this: Ufs, p: string, s: Stat): Generator<[string, Stat]> {
			yield [p, s];
			if ((s.mode & IFMT) !== IFDIR) return;
			for (const e of this.entries(s.ino)) {
				if (e.name === "." || e.name === "..") continue;
				const child = p === "/" ? `/${e.name}` : `${p}/${e.name}`;
				yield* go.call(this, child, { ino: e.ino, ...this.inode(e.ino) });
			}
		};
		yield* go.call(this, path, top);
	}

	// ---- Allocation ----

	private cgw(c: number): CylinderGroup {
		this.mustWrite();
		this.dirtyCgs.add(c);
		return this.cg(c);
	}

	private allocInode(): number {
		for (let c = 0; c < this.ncg; c++) {
			if (this.csum[c]!.nifree <= 0) continue;
			const g = this.cg(c);
			for (let i = 0; i < this.ipg; i++) {
				if (g.inodeUsed(i)) continue;
				const ino = c * this.ipg + i;
				if (ino < ROOTINO) continue;
				this.cgw(c).setInodeUsed(i, true);
				this.csum[c]!.nifree--;
				return ino;
			}
		}
		throw new Error("no free inodes");
	}

	private freeInode(ino: number, wasDir: boolean): void {
		const c = Math.floor(ino / this.ipg);
		this.cgw(c).setInodeUsed(ino % this.ipg, false);
		this.csum[c]!.nifree++;
		if (wasDir) this.ndir(c, -1);
		this.putInode(ino, blankInode());
		this.dirs.delete(ino);
		this.dirtyDirs.delete(ino);
		this.nameCache.delete(ino);
	}

	private ndir(c: number, by: number): void {
		this.ndirDelta.set(c, (this.ndirDelta.get(c) ?? 0) + by);
		this.csum[c]!.ndir += by;
		this.dirtyCgs.add(c);
	}

	/** A run of n free fragments in one block (n up to fs_frag), lowest address first. */
	private allocFrags(n: number): number {
		const frag = this.frag;
		if (n < frag) {
			for (let c = 0; c < this.ncg; c++) {
				if (this.csum[c]!.nffree < n) continue;
				const g = this.cg(c);
				const end = this.cgFrags(c);
				for (let d = 0; d + frag <= end; d += frag) {
					const free = this.blockFree(g, d);
					if (free === 0 || free === frag || free < n) continue;
					for (let k = 0, run = 0; k < frag; k++) {
						run = g.isFree(d + k) ? run + 1 : 0;
						if (run === n) return this.take(c, d + k - n + 1, n);
					}
				}
			}
		}
		for (let c = 0; c < this.ncg; c++) {
			if (this.csum[c]!.nbfree <= 0) continue;
			const g = this.cg(c);
			const end = this.cgFrags(c);
			for (let d = this.blockHint.get(c) ?? 0; d + frag <= end; d += frag) {
				if (this.blockFree(g, d) !== frag) continue;
				this.blockHint.set(c, d);
				return this.take(c, d, n);
			}
		}
		throw new Error(`no ${n} free fragments together`);
	}

	private take(c: number, d: number, n: number): number {
		const g = this.cgw(c);
		this.change(c, g, d, () => {
			for (let k = 0; k < n; k++) {
				if (!g.isFree(d + k)) throw new Error(`fragment ${this.cgbase(c) + d + k} is not free`);
				g.setFree(d + k, false);
			}
		});
		return this.cgbase(c) + d;
	}

	private freeFrags(addr: number, n: number): void {
		const c = this.dtog(addr);
		const d = addr - this.cgbase(c);
		const g = this.cgw(c);
		const start = d - (d % this.frag);
		if (start < (this.blockHint.get(c) ?? 0)) this.blockHint.set(c, start);
		this.change(c, g, d, () => {
			for (let k = 0; k < n; k++) {
				if (g.isFree(d + k)) throw new Error(`fragment ${addr + k} is already free`);
				g.setFree(d + k, true);
			}
		});
	}

	/** Changes fragments of the block holding d, keeping the group's free-block and free-fragment counts. */
	private change(c: number, g: CylinderGroup, d: number, edit: () => void): void {
		const start = d - (d % this.frag);
		const cs = this.csum[c]!;
		const count = (before: boolean): void => {
			const free = this.blockFree(g, start);
			const by = before ? -1 : 1;
			if (free === this.frag) cs.nbfree += by;
			else cs.nffree += by * free;
		};
		count(true);
		edit();
		count(false);
	}

	private blockFree(g: CylinderGroup, d: number): number {
		if (this.frag === 8) return popcount8[g.bytes[g.freeoff + (d >> 3)]!]!;
		let free = 0;
		for (let k = 0; k < this.frag; k++) if (g.isFree(d + k)) free++;
		return free;
	}

	/** What group c's free map implies for its counts and rotational tables. */
	tallies(c: number, g: CylinderGroup): GroupTallies {
		const frag = this.frag;
		const end = this.cgFrags(c);
		const cpg = this.f("cpg");
		const nrpos = this.f("nrpos");
		const out: GroupTallies = { nbfree: 0, nffree: 0, frsum: new Array(frag).fill(0), btot: new Array(cpg).fill(0), b: new Array(cpg * nrpos).fill(0) };
		for (let d = 0; d < end; d += frag) {
			const n = Math.min(frag, end - d);
			let free = 0;
			for (let k = 0; k < n; k++) if (g.isFree(d + k)) free++;
			if (free === frag) {
				out.nbfree++;
				const cyl = this.cbtocylno(d);
				const rot = cyl * nrpos + this.cbtorpos(d);
				out.btot[cyl] = out.btot[cyl]! + 1;
				out.b[rot] = out.b[rot]! + 1;
				continue;
			}
			out.nffree += free;
			for (let k = 0, run = 0; k <= n; k++) {
				if (k < n && g.isFree(d + k)) run++;
				else {
					if (run) out.frsum[run] = out.frsum[run]! + 1;
					run = 0;
				}
			}
		}
		return out;
	}

	// ---- Writing files ----

	/**
	 * Writes data as the whole contents of an inode, reusing its blocks when the shape is unchanged.
	 * `place` may give a data block's address, which reserve() has already taken.
	 */
	private store(ino: number, inode: Inode, data: Uint8Array, place?: Placement): void {
		const old = this.blockList(inode);
		const nblocks = Math.ceil(data.length / this.bsize);
		const shape = (size: number, n: number): number[] => Array.from({ length: n }, (_, lbn) => this.fragsAt(size, lbn));
		const sameShape =
			!place &&
			old.indirect.length === 0 &&
			nblocks <= NDADDR &&
			old.data.length === Math.ceil(inode.size / this.bsize) &&
			JSON.stringify(old.data.map((d) => d[2])) === JSON.stringify(shape(data.length, nblocks));
		if (sameShape) {
			for (const [lbn, a, n] of old.data) this.writeFrags(a, padTo(data.subarray(lbn * this.bsize, lbn * this.bsize + n * this.fsize), n * this.fsize));
			inode.size = data.length;
			this.putInode(ino, inode);
			return;
		}
		for (const [, a, n] of old.data) this.freeFrags(a, n);
		for (const [a] of old.indirect) this.freeFrags(a, this.frag);
		inode.db = new Array(NDADDR).fill(0);
		inode.ib = new Array(NIADDR).fill(0);
		let frags = 0;
		const addrs: number[] = [];
		for (let lbn = 0; lbn < nblocks; lbn++) {
			const n = this.fragsAt(data.length, lbn);
			const a = place?.(lbn, n) ?? this.allocFrags(n);
			this.writeFrags(a, padTo(data.subarray(lbn * this.bsize, lbn * this.bsize + n * this.fsize), n * this.fsize));
			addrs.push(a);
			frags += n;
		}
		for (let lbn = 0; lbn < Math.min(NDADDR, nblocks); lbn++) inode.db[lbn] = addrs[lbn]!;
		let rest = addrs.slice(NDADDR);
		for (let level = 1; level <= NIADDR && rest.length; level++) {
			const span = this.nindir ** level;
			const mine = rest.slice(0, span);
			rest = rest.slice(span);
			const [top, used] = this.buildIndirect(mine, level);
			inode.ib[level - 1] = top;
			frags += used;
		}
		if (rest.length) throw new Error("the file is too big for triple indirect blocks");
		inode.size = data.length;
		inode.blocks = frags * this.nspf;
		this.putInode(ino, inode);
	}

	/** Indirect blocks over addrs at a level; returns the top block and how many fragments they took. */
	private buildIndirect(addrs: number[], level: number): [number, number] {
		const each = this.nindir ** (level - 1);
		const ptrs: number[] = [];
		let used = 0;
		for (let i = 0; i < addrs.length; i += each) {
			if (level === 1) ptrs.push(addrs[i]!);
			else {
				const [a, u] = this.buildIndirect(addrs.slice(i, i + each), level - 1);
				ptrs.push(a);
				used += u;
			}
		}
		const block = new Uint8Array(this.bsize);
		const v = new DataView(block.buffer);
		ptrs.forEach((p, i) => v.setUint32(i * 4, p));
		const a = this.allocFrags(this.frag);
		this.writeFrags(a, block);
		return [a, used + this.frag];
	}

	private splitPath(path: string): [number, string] {
		const parts = path.split("/").filter(Boolean);
		const name = parts.pop();
		if (!name || name === "." || name === "..") throw new Error(`${path}: needs a name at the end`);
		if (name.length > MAXNAMLEN) throw new Error(`${path}: the name is longer than ${MAXNAMLEN}`);
		const dir = this.lookup(`/${parts.join("/")}`, true);
		if (dir === null || (this.inode(dir).mode & IFMT) !== IFDIR) throw new Error(`${path}: the directory it goes in is missing`);
		return [dir, name];
	}

	/** A free inode, taken, and its contents: not on disk until it is put or flushed. */
	newInode(type: number, o: WriteOptions, nlink: number): [number, Inode] {
		const ino = this.allocInode();
		const t = o.time ?? Math.floor(Date.now() / 1000);
		const inode = blankInode();
		inode.mode = type | ((o.mode ?? (type === IFDIR ? 0o755 : type === IFLNK ? 0o777 : 0o644)) & 0o7777);
		inode.nlink = nlink;
		inode.uid = o.uid ?? 0;
		inode.gid = o.gid ?? 0;
		inode.atime = inode.mtime = inode.ctime = t;
		inode.gen = this.genNext++ & 0x7fffffff;
		return [ino, inode];
	}

	private names(dir: number): Set<string> {
		let s = this.nameCache.get(dir);
		if (!s) {
			s = new Set(parseDir(this.dirData(dir)).map((e) => e.name));
			this.nameCache.set(dir, s);
		}
		return s;
	}

	/** Throws unless `name` is a good name and not yet in directory `dir`. */
	private fresh(dir: number, name: string): void {
		if ((this.inode(dir).mode & IFMT) !== IFDIR) throw new Error(`inode ${dir} is not a directory`);
		if (!name || name === "." || name === ".." || name.includes("/") || name.includes("\0")) throw new Error(`${JSON.stringify(name)}: not a name for a file`);
		if (name.length > MAXNAMLEN) throw new Error(`${name}: longer than ${MAXNAMLEN}`);
		if (this.names(dir).has(name)) throw new Error(`${name}: already there`);
	}

	private touch(dir: number, time: number | undefined): void {
		const d = this.inode(dir);
		d.mtime = d.ctime = time ?? Math.floor(Date.now() / 1000);
		this.putInode(dir, d);
	}

	private addEntry(dir: number, name: string, ino: number, time?: number): void {
		this.fresh(dir, name);
		const bytes = this.dirData(dir);
		const need = dirsiz(name.length);
		const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
		let done = false;
		for (let chunk = 0; chunk < bytes.length && !done; chunk += DIRBLKSIZ) {
			for (let o = chunk; o < chunk + DIRBLKSIZ; ) {
				const eino = v.getUint32(o);
				const reclen = v.getUint16(o + 4);
				if (reclen === 0) break;
				const used = eino ? dirsiz(v.getUint16(o + 6)) : 0;
				if (reclen - used >= need) {
					if (eino) v.setUint16(o + 4, used);
					putEntry(bytes, o + used, ino, reclen - used, name);
					this.dirs.set(dir, bytes);
					done = true;
					break;
				}
				o += reclen;
			}
		}
		if (!done) {
			const grown = new Uint8Array(bytes.length + DIRBLKSIZ);
			grown.set(bytes);
			putEntry(grown, bytes.length, ino, DIRBLKSIZ, name);
			this.dirs.set(dir, grown);
		}
		this.dirtyDirs.add(dir);
		this.names(dir).add(name);
		this.touch(dir, time);
	}

	private removeEntry(dir: number, name: string): void {
		const bytes = this.dirData(dir);
		const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
		for (let chunk = 0; chunk < bytes.length; chunk += DIRBLKSIZ) {
			let prev = -1;
			for (let o = chunk; o < chunk + DIRBLKSIZ; ) {
				const reclen = v.getUint16(o + 4);
				if (reclen === 0) break;
				if (v.getUint32(o) && latin1.decode(bytes.subarray(o + 8, o + 8 + v.getUint16(o + 6))) === name) {
					if (prev < 0) v.setUint32(o, 0);
					else v.setUint16(prev + 4, v.getUint16(prev + 4) + reclen);
					this.dirtyDirs.add(dir);
					this.names(dir).delete(name);
					this.touch(dir, undefined);
					return;
				}
				prev = o;
				o += reclen;
			}
		}
		throw new Error(`${name}: not in directory ${dir}`);
	}

	/** The inode `name` names in directory `dir`, or null. */
	child(dir: number, name: string): number | null {
		if (!this.names(dir).has(name)) return null;
		return this.entries(dir).find((e) => e.name === name)?.ino ?? null;
	}

	/** A new directory in directory `dir`. `size` pads it with empty chunks, as newfs makes lost+found. */
	createDir(dir: number, name: string, o: WriteOptions = {}, size = DIRBLKSIZ): number {
		this.fresh(dir, name);
		const [ino, inode] = this.newInode(IFDIR, o, 2);
		const body = emptyDir(Math.max(DIRBLKSIZ, Math.ceil(size / DIRBLKSIZ) * DIRBLKSIZ));
		putEntry(body, 0, ino, 12, ".");
		putEntry(body, 12, dir, DIRBLKSIZ - 12, "..");
		this.putInode(ino, inode);
		this.dirs.set(ino, body);
		this.dirtyDirs.add(ino);
		this.ndir(Math.floor(ino / this.ipg), 1);
		this.addEntry(dir, name, ino, o.time);
		const p = this.inode(dir);
		p.nlink++;
		this.putInode(dir, p);
		return ino;
	}

	/** A new regular file in directory `dir`. */
	createFile(dir: number, name: string, data: Uint8Array, o: WriteOptions = {}, place?: Placement): number {
		this.fresh(dir, name);
		const [ino, inode] = this.newInode(IFREG, o, 1);
		this.store(ino, inode, data, place);
		this.addEntry(dir, name, ino, o.time);
		return ino;
	}

	createSymlink(dir: number, name: string, target: string, o: WriteOptions = {}): number {
		this.fresh(dir, name);
		const [ino, inode] = this.newInode(IFLNK, o, 1);
		this.store(ino, inode, encodeName(target));
		this.addEntry(dir, name, ino, o.time);
		return ino;
	}

	/** A device file, FIFO or socket in directory `dir`; `mode` carries the type. */
	createNode(dir: number, name: string, mode: number, rdev: number, o: WriteOptions = {}): number {
		const type = mode & IFMT;
		if (type !== IFCHR && type !== IFBLK && type !== IFIFO && type !== IFSOCK) throw new Error(`${name}: mknod makes devices, FIFOs and sockets`);
		this.fresh(dir, name);
		const [ino, inode] = this.newInode(type, { ...o, mode: mode & 0o7777 }, 1);
		if (type === IFCHR || type === IFBLK) inode.db[0] = rdev;
		this.putInode(ino, inode);
		this.addEntry(dir, name, ino, o.time);
		return ino;
	}

	/** Another name in directory `dir` for inode `ino`. */
	addLink(dir: number, name: string, ino: number): void {
		const inode = this.inode(ino);
		if ((inode.mode & IFMT) === IFDIR) throw new Error(`inode ${ino}: no hard links to directories`);
		this.addEntry(dir, name, ino);
		inode.nlink++;
		this.putInode(ino, inode);
	}

	mkdir(path: string, o: WriteOptions = {}): number {
		const [parent, name] = this.splitPath(path);
		return this.createDir(parent, name, o);
	}

	/** mkdir -p. */
	mkdirs(path: string, o: WriteOptions = {}): number {
		let ino = ROOTINO;
		for (const p of path.split("/").filter(Boolean)) {
			const have = this.child(ino, p);
			const next = have === null ? null : (this.inode(have).mode & IFMT) === IFLNK ? this.lookup(this.pathOf(ino, p), true) : have;
			if (next !== null) {
				if ((this.inode(next).mode & IFMT) !== IFDIR) throw new Error(`${path}: ${p} is not a directory`);
				ino = next;
			} else ino = this.createDir(ino, p, o);
		}
		return ino;
	}

	/** The path of `name` in directory `dir`, found by walking "..". */
	pathOf(dir: number, name?: string): string {
		const parts: string[] = name ? [name] : [];
		for (let d = dir, hops = 0; d !== ROOTINO; hops++) {
			if (hops > 4096) throw new Error(`directory ${dir} is not under the root`);
			const up = this.child(d, "..");
			if (up === null) throw new Error(`directory ${d} has no ".."`);
			const me = this.entries(up).find((e) => e.ino === d && e.name !== "." && e.name !== "..");
			if (!me) throw new Error(`directory ${d} is not in its ".."`);
			parts.unshift(me.name);
			d = up;
		}
		return `/${parts.join("/")}`;
	}

	/** Creates or replaces a regular file. */
	writeFile(path: string, data: Uint8Array, o: WriteOptions = {}): number {
		const [dir, name] = this.splitPath(path);
		const have = this.child(dir, name);
		if (have === null) return this.createFile(dir, name, data, o);
		const inode = this.inode(have);
		if ((inode.mode & IFMT) !== IFREG) throw new Error(`${path}: there and not a regular file`);
		if (o.mode !== undefined) inode.mode = IFREG | (o.mode & 0o7777);
		if (o.uid !== undefined) inode.uid = o.uid;
		if (o.gid !== undefined) inode.gid = o.gid;
		inode.atime = inode.mtime = inode.ctime = o.time ?? Math.floor(Date.now() / 1000);
		this.store(have, inode, data);
		return have;
	}

	symlink(path: string, target: string, o: WriteOptions = {}): number {
		const [dir, name] = this.splitPath(path);
		return this.createSymlink(dir, name, target, o);
	}

	mknod(path: string, mode: number, rdev: number, o: WriteOptions = {}): number {
		const [dir, name] = this.splitPath(path);
		return this.createNode(dir, name, mode, rdev, o);
	}

	link(existing: string, path: string): void {
		const ino = this.lookup(existing);
		if (ino === null) throw new Error(`${existing}: not found`);
		const [dir, name] = this.splitPath(path);
		this.addLink(dir, name, ino);
	}

	/** A directory inode with its contents, already allocated; for formatLike()'s root. */
	installDirectory(ino: number, inode: Inode, body: Uint8Array): void {
		this.putInode(ino, inode);
		this.dirs.set(ino, body);
		this.dirtyDirs.add(ino);
		this.ndir(Math.floor(ino / this.ipg), 1);
	}

	/** Takes fragments addr to addr+n, all in one block, so a placement can hand them out. */
	reserve(addr: number, n: number): void {
		const c = this.dtog(addr);
		this.take(c, addr - this.cgbase(c), n);
	}

	/** Removes a name; the file goes when its last link does. */
	unlink(path: string): void {
		const [dir, name] = this.splitPath(path);
		const e = this.entries(dir).find((x) => x.name === name);
		if (!e) throw new Error(`${path}: not found`);
		const inode = this.inode(e.ino);
		if ((inode.mode & IFMT) === IFDIR) throw new Error(`${path}: a directory; use rmdir`);
		this.removeEntry(dir, name);
		inode.nlink--;
		if (inode.nlink > 0) {
			this.putInode(e.ino, inode);
			return;
		}
		this.release(inode);
		this.freeInode(e.ino, false);
	}

	rmdir(path: string): void {
		const [dir, name] = this.splitPath(path);
		const e = this.entries(dir).find((x) => x.name === name);
		if (!e) throw new Error(`${path}: not found`);
		const inode = this.inode(e.ino);
		if ((inode.mode & IFMT) !== IFDIR) throw new Error(`${path}: not a directory`);
		if (this.entries(e.ino).some((x) => x.name !== "." && x.name !== "..")) throw new Error(`${path}: not empty`);
		this.removeEntry(dir, name);
		this.release(inode);
		this.freeInode(e.ino, true);
		const p = this.inode(dir);
		p.nlink--;
		this.putInode(dir, p);
	}

	/** rm -r. */
	remove(path: string): void {
		const s = this.stat(path);
		if (!s) throw new Error(`${path}: not found`);
		if ((s.mode & IFMT) === IFDIR) {
			for (const e of this.entries(s.ino)) if (e.name !== "." && e.name !== "..") this.remove(`${path.replace(/\/$/, "")}/${e.name}`);
			this.rmdir(path);
		} else this.unlink(path);
	}

	setAttributes(path: string, a: Attributes): void {
		const ino = this.lookup(path);
		if (ino === null) throw new Error(`${path}: not found`);
		this.setInodeAttributes(ino, a);
	}

	setInodeAttributes(ino: number, a: Attributes): void {
		const inode = this.inode(ino);
		if (a.mode !== undefined) inode.mode = (inode.mode & IFMT) | (a.mode & 0o7777);
		if (a.uid !== undefined) inode.uid = a.uid;
		if (a.gid !== undefined) inode.gid = a.gid;
		if (a.atime !== undefined) inode.atime = a.atime;
		if (a.mtime !== undefined) inode.mtime = a.mtime;
		if (a.ctime !== undefined) inode.ctime = a.ctime;
		this.putInode(ino, inode);
	}

	/** Edits an inode in place; for repairs. */
	updateInode(ino: number, edit: (i: Inode) => void): void {
		const inode = this.inode(ino);
		edit(inode);
		this.putInode(ino, inode);
	}

	/** Replaces group c's inode and fragment maps and its directory count; flush() recounts the rest. For repairs. */
	rebuildGroup(c: number, fragFree: (d: number) => boolean, inodeUsed: (i: number) => boolean, ndir: number): void {
		const g = this.cgw(c);
		const end = this.cgFrags(c);
		for (let d = 0; d < this.fpg; d++) g.setFree(d, d < end && fragFree(d));
		for (let i = 0; i < this.ipg; i++) g.setInodeUsed(i, inodeUsed(i));
		g.cs = { ...g.cs, ndir };
		this.ndirDelta.delete(c);
		const t = this.tallies(c, g);
		this.csum[c] = { ndir, nbfree: t.nbfree, nifree: this.ipg - g.inodesUsed(this.ipg), nffree: t.nffree };
		this.blockHint.delete(c);
	}

	private release(inode: Inode): void {
		const list = this.blockList(inode);
		for (const [, a, n] of list.data) this.freeFrags(a, n);
		for (const [a] of list.indirect) this.freeFrags(a, this.frag);
	}

	/**
	 * Writes everything held: directory contents, inodes, the touched cylinder groups with their maps
	 * and counts rebuilt, the summary area and the superblock, with fs_time `time` and the clean state.
	 */
	flush(time = Math.floor(Date.now() / 1000), clean = FSSTABLE): void {
		this.mustWrite();
		for (const ino of [...this.dirtyDirs]) {
			const inode = this.inode(ino);
			this.store(ino, inode, this.dirs.get(ino)!);
		}
		this.dirtyDirs.clear();
		for (const ino of this.dirtyInodes) writeBytes(this.dev, this.inodeOffset(ino), encodeInode(this.inodes.get(ino)!));
		this.dirtyInodes.clear();
		for (const c of this.dirtyCgs) {
			const g = this.cg(c);
			const t = this.tallies(c, g);
			const cs = { ndir: g.cs.ndir + (this.ndirDelta.get(c) ?? 0), nbfree: t.nbfree, nifree: this.ipg - g.inodesUsed(this.ipg), nffree: t.nffree };
			g.cs = cs;
			this.csum[c] = { ...cs };
			g.v.setInt32(8, time);
			for (let i = 0; i < this.frag; i++) g.v.setInt32(52 + i * 4, t.frsum[i]!);
			t.btot.forEach((n, i) => g.v.setInt32(g.btotoff + i * 4, n));
			t.b.forEach((n, i) => g.v.setInt16(g.boff + i * 2, n));
			writeBytes(this.dev, this.cgtod(c) * this.fsize, g.bytes);
		}
		this.dirtyCgs.clear();
		this.ndirDelta.clear();
		const area = new Uint8Array(this.f("cssize"));
		const av = new DataView(area.buffer);
		const total: Csum = { ndir: 0, nbfree: 0, nifree: 0, nffree: 0 };
		this.csum.forEach((cs, c) => {
			av.setInt32(c * 16, cs.ndir);
			av.setInt32(c * 16 + 4, cs.nbfree);
			av.setInt32(c * 16 + 8, cs.nifree);
			av.setInt32(c * 16 + 12, cs.nffree);
			total.ndir += cs.ndir;
			total.nbfree += cs.nbfree;
			total.nifree += cs.nifree;
			total.nffree += cs.nffree;
		});
		writeBytes(this.dev, this.f("csaddr") * this.fsize, area);
		this.v.setInt32(F.ndir, total.ndir);
		this.v.setInt32(F.nbfree, total.nbfree);
		this.v.setInt32(F.nifree, total.nifree);
		this.v.setInt32(F.nffree, total.nffree);
		this.v.setInt32(F.time, time);
		this.v.setInt32(F.state, (FSOKAY - time) | 0);
		this.sb[CLEAN] = clean;
		this.sb[208] = 0;
		writeBytes(this.dev, SBOFF, this.sb.subarray(0, this.f("sbsize")));
	}
}

/**
 * An empty file system on `dev` with the geometry of `template`, as newfs makes one: every group's
 * maps empty, its inode table zero and a superblock copy in it, then the root directory and
 * lost+found (`lostFound` bytes, default the template's). The label and boot block are left alone.
 * `fresh` says dev already reads as zeros, so the inode tables need no writing.
 * Nothing is final until flush().
 */
export function formatLike(dev: BlockDevice, template: Ufs, o: WriteOptions & { lostFound?: number; fresh?: boolean } = {}): Ufs {
	const t = template;
	const time = o.time ?? Math.floor(Date.now() / 1000);
	const zero = new Uint8Array(t.bsize);
	const sum = new Uint8Array(t.f("cssize"));
	const sv = new DataView(sum.buffer);
	const total: Csum = { ndir: 0, nbfree: 0, nifree: 0, nffree: 0 };
	for (let c = 0; c < t.ncg; c++) {
		const g = new CylinderGroup(c, t.cg(c).bytes.slice());
		g.bytes.fill(0, g.btotoff);
		g.v.setInt32(8, time);
		for (const at of [40, 44, 48]) g.v.setInt32(at, 0);
		const end = t.cgFrags(c);
		for (let d = 0; d < end; d++) if (d < t.cgUsedFrom(c) || d >= t.cgUsedTo(c)) g.setFree(d, true);
		if (c === 0) for (let i = 0; i < ROOTINO; i++) g.setInodeUsed(i, true);
		const tl = t.tallies(c, g);
		for (let i = 0; i < t.frag; i++) g.v.setInt32(52 + i * 4, tl.frsum[i]!);
		tl.btot.forEach((n, i) => g.v.setInt32(g.btotoff + i * 4, n));
		tl.b.forEach((n, i) => g.v.setInt16(g.boff + i * 2, n));
		const cs: Csum = { ndir: 0, nbfree: tl.nbfree, nifree: t.ipg - g.inodesUsed(t.ipg), nffree: tl.nffree };
		g.cs = cs;
		sv.setInt32(c * 16, 0);
		sv.setInt32(c * 16 + 4, cs.nbfree);
		sv.setInt32(c * 16 + 8, cs.nifree);
		sv.setInt32(c * 16 + 12, cs.nffree);
		total.nbfree += cs.nbfree;
		total.nifree += cs.nifree;
		total.nffree += cs.nffree;
		writeBytes(dev, t.cgtod(c) * t.fsize, g.bytes);
		if (!o.fresh) for (let k = 0; k < t.ipg / t.inopb; k++) writeBytes(dev, (t.cgimin(c) + k * t.frag) * t.fsize, zero);
	}
	writeBytes(dev, t.f("csaddr") * t.fsize, sum);
	const sb = t.sb.slice(0, t.f("sbsize"));
	const v = new DataView(sb.buffer);
	v.setInt32(F.ndir, 0);
	v.setInt32(F.nbfree, total.nbfree);
	v.setInt32(F.nifree, total.nifree);
	v.setInt32(F.nffree, total.nffree);
	v.setInt32(F.time, time);
	v.setInt32(F.state, (FSOKAY - time) | 0);
	v.setInt32(724, 0);
	sb[CLEAN] = FSSTABLE;
	sb[208] = 0;
	writeBytes(dev, SBOFF, sb);
	for (let c = 0; c < t.ncg; c++) writeBytes(dev, t.cgsblock(c) * t.fsize, sb);

	const fs = new Ufs(dev, true);
	const [root, inode] = fs.newInode(IFDIR, { ...o, mode: o.mode ?? 0o755 }, 2);
	if (root !== ROOTINO) throw new Error(`the root came out as inode ${root}`);
	const body = emptyDir(DIRBLKSIZ);
	putEntry(body, 0, ROOTINO, 12, ".");
	putEntry(body, 12, ROOTINO, DIRBLKSIZ - 12, "..");
	fs.installDirectory(ROOTINO, inode, body);
	const lf = o.lostFound ?? (() => {
		const ino = t.lookup("/lost+found");
		return ino === null ? DIRBLKSIZ * 16 : t.inode(ino).size;
	})();
	fs.createDir(ROOTINO, "lost+found", { ...o, mode: 0o755 }, lf);
	return fs;
}

export function blankInode(): Inode {
	return { mode: 0, nlink: 0, uid: 0, gid: 0, size: 0, atime: 0, mtime: 0, ctime: 0, db: new Array(NDADDR).fill(0), ib: new Array(NIADDR).fill(0), flags: 0, blocks: 0, gen: 0, raw: new Uint8Array(INODE_SIZE) };
}

export function decodeInode(b: Uint8Array): Inode {
	const v = new DataView(b.buffer, b.byteOffset, INODE_SIZE);
	return {
		mode: v.getUint16(0),
		nlink: v.getInt16(2),
		uid: v.getUint16(4),
		gid: v.getUint16(6),
		size: v.getUint32(8) * 2 ** 32 + v.getUint32(12),
		atime: v.getInt32(16),
		mtime: v.getInt32(24),
		ctime: v.getInt32(32),
		db: Array.from({ length: NDADDR }, (_, i) => v.getUint32(40 + i * 4)),
		ib: Array.from({ length: NIADDR }, (_, i) => v.getUint32(88 + i * 4)),
		flags: v.getInt32(100),
		blocks: v.getInt32(104),
		gen: v.getInt32(108),
		raw: b.slice(0, INODE_SIZE),
	};
}

export function encodeInode(i: Inode): Uint8Array {
	const b = i.raw.slice();
	const v = new DataView(b.buffer);
	v.setUint16(0, i.mode);
	v.setInt16(2, i.nlink);
	v.setUint16(4, i.uid);
	v.setUint16(6, i.gid);
	v.setUint32(8, Math.floor(i.size / 2 ** 32));
	v.setUint32(12, i.size >>> 0);
	v.setInt32(16, i.atime);
	v.setInt32(24, i.mtime);
	v.setInt32(32, i.ctime);
	i.db.forEach((a, k) => v.setUint32(40 + k * 4, a));
	i.ib.forEach((a, k) => v.setUint32(88 + k * 4, a));
	v.setInt32(100, i.flags);
	v.setInt32(104, i.blocks);
	v.setInt32(108, i.gen);
	return b;
}

export function parseDir(bytes: Uint8Array): DirEntry[] {
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	const out: DirEntry[] = [];
	for (let chunk = 0; chunk < bytes.length; chunk += DIRBLKSIZ) {
		for (let o = chunk; o < Math.min(chunk + DIRBLKSIZ, bytes.length); ) {
			const ino = v.getUint32(o);
			const reclen = v.getUint16(o + 4);
			const namlen = v.getUint16(o + 6);
			if (reclen < 8 || o + reclen > chunk + DIRBLKSIZ) break;
			if (ino) out.push({ ino, name: latin1.decode(bytes.subarray(o + 8, o + 8 + namlen)), offset: o, reclen });
			o += reclen;
		}
	}
	return out;
}

function putEntry(bytes: Uint8Array, at: number, ino: number, reclen: number, name: string): void {
	const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	const n = encodeName(name);
	bytes.fill(0, at, at + dirsiz(n.length));
	v.setUint32(at, ino);
	v.setUint16(at + 4, reclen);
	v.setUint16(at + 6, n.length);
	bytes.set(n, at + 8);
}

/** Directory contents of `size` bytes, each 512-byte chunk one empty entry. */
function emptyDir(size: number): Uint8Array {
	const out = new Uint8Array(size);
	const v = new DataView(out.buffer);
	for (let at = 0; at < size; at += DIRBLKSIZ) v.setUint16(at + 4, DIRBLKSIZ);
	return out;
}

function padTo(data: Uint8Array, length: number): Uint8Array {
	if (data.length === length) return data;
	const out = new Uint8Array(length);
	out.set(data);
	return out;
}
