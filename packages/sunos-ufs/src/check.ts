// fsck for SunOS 4 UFS, in the same five passes as the real one:
//   1  every inode: its type, and the fragments it claims (in range, not metadata, not claimed twice,
//      and as many as di_blocks says);
//   2  every directory: entries well formed, "." and ".." first, names and inode numbers sane;
//   3  every directory reachable from the root, and its ".." naming the directory that holds it;
//   4  every inode's link count matching the names it has, and no inode left without a name;
//   5  every cylinder group's inode and fragment maps, counts, fragment summary and rotational
//      tables, the summary area and the superblock totals, against what passes 1 to 4 found.
// repair() fixes what can be rebuilt from the rest: link counts and everything pass 5 compares.
// Lost files, duplicate blocks and broken directories are reported and left alone.

import { CylinderGroup, CG_MAGIC, type Csum, DIRBLKSIZ, dirsiz, FSSTABLE, IFBLK, IFCHR, IFDIR, IFIFO, IFLNK, IFMT, IFREG, IFSOCK, type Inode, MAXNAMLEN, NDADDR, ROOTINO, Ufs } from "./ufs.js";

export interface Problem {
	pass: 1 | 2 | 3 | 4 | 5;
	ino?: number;
	cg?: number;
	message: string;
	/** repair() can fix it. */
	fixable: boolean;
}

export interface CheckResult {
	problems: Problem[];
	files: number;
	directories: number;
	fragsUsed: number;
	/** Problems past the first `limit` are counted but not kept. */
	more: number;
}

interface Scan {
	result: CheckResult;
	type: Uint8Array;
	nlink: Int32Array;
	refs: Int32Array;
	claimed: Uint8Array;
	dirsPerCg: number[];
}

const TYPES = new Set([IFIFO, IFCHR, IFDIR, IFBLK, IFREG, IFLNK, IFSOCK]);
const latin1 = new TextDecoder("latin1");

export function check(fs: Ufs, limit = 500): CheckResult {
	return scan(fs, limit).result;
}

/** Fixes link counts and pass 5, then flushes. Returns what the check found before. */
export function repair(fs: Ufs, time?: number): CheckResult {
	const s = scan(fs, Infinity);
	const unfixable = s.result.problems.filter((p) => !p.fixable);
	if (unfixable.length) throw new Error(`not repairing: ${unfixable.length} problems need a person, the first: ${unfixable[0]!.message}`);
	for (const p of s.result.problems)
		if (p.pass === 4 && p.ino !== undefined) {
			const n = s.refs[p.ino]!;
			fs.updateInode(p.ino, (i) => {
				i.nlink = n;
			});
		}
	for (let c = 0; c < fs.ncg; c++) {
		const base = fs.cgbase(c);
		fs.rebuildGroup(
			c,
			(d) => !s.claimed[base + d] && !isMetadata(fs, c, d),
			(i) => {
				const ino = c * fs.ipg + i;
				return ino < ROOTINO || s.type[ino] !== 0;
			},
			s.dirsPerCg[c]!,
		);
	}
	fs.flush(time, FSSTABLE);
	return s.result;
}

function isMetadata(fs: Ufs, c: number, d: number): boolean {
	return d >= fs.cgUsedFrom(c) && d < fs.cgUsedTo(c);
}

function scan(fs: Ufs, limit: number): Scan {
	const ninodes = fs.ncg * fs.ipg;
	const s: Scan = {
		result: { problems: [], files: 0, directories: 0, fragsUsed: 0, more: 0 },
		type: new Uint8Array(ninodes),
		nlink: new Int32Array(ninodes),
		refs: new Int32Array(ninodes),
		claimed: new Uint8Array(fs.size),
		dirsPerCg: new Array(fs.ncg).fill(0),
	};
	const r = s.result;
	const say = (p: Problem): void => {
		if (r.problems.length < limit) r.problems.push(p);
		else r.more++;
	};
	const sb = fs.f("sbsize");
	if (fs.f("cssize") < fs.ncg * 16) say({ pass: 1, message: `the summary area holds ${fs.f("cssize") / 16} groups, not ${fs.ncg}`, fixable: false });
	if (sb < 1376) say({ pass: 1, message: `fs_sbsize ${sb} is too small`, fixable: false });

	// Pass 1: inodes and their blocks. Metadata is claimed first, so a file on top of it is a duplicate.
	for (let c = 0; c < fs.ncg; c++) for (let d = fs.cgUsedFrom(c); d < fs.cgUsedTo(c); d++) s.claimed[fs.cgbase(c) + d] = 1;
	const dirs: number[] = [];
	for (let c = 0; c < fs.ncg; c++) {
		for (const [ino, inode] of fs.groupInodes(c)) {
			if (ino < ROOTINO || inode.mode === 0) continue;
			const t = inode.mode & IFMT;
			if (!TYPES.has(t)) {
				say({ pass: 1, ino, message: `inode ${ino}: unknown type ${inode.mode.toString(8)}`, fixable: false });
				continue;
			}
			s.type[ino] = t >> 12;
			s.nlink[ino] = inode.nlink;
			if (t === IFDIR) {
				dirs.push(ino);
				s.dirsPerCg[c] = s.dirsPerCg[c]! + 1;
				r.directories++;
				if (inode.size % DIRBLKSIZ) say({ pass: 1, ino, message: `directory ${ino}: size ${inode.size} is not a multiple of ${DIRBLKSIZ}`, fixable: false });
			} else r.files++;
			claimBlocks(fs, s, ino, inode, say);
		}
	}
	if (s.type[ROOTINO] !== IFDIR >> 12) {
		say({ pass: 1, ino: ROOTINO, message: "the root inode is not a directory", fixable: false });
		return s;
	}

	// Pass 2: directory contents. Pass 3 needs each directory's parent and its "..".
	const parent = new Int32Array(ninodes);
	const dotdot = new Int32Array(ninodes);
	parent[ROOTINO] = ROOTINO;
	for (const dir of dirs) {
		let bytes: Uint8Array;
		try {
			bytes = fs.read(dir);
		} catch (e) {
			say({ pass: 2, ino: dir, message: `directory ${dir}: ${(e as Error).message}`, fixable: false });
			continue;
		}
		const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
		let index = 0;
		for (let chunk = 0; chunk < bytes.length; chunk += DIRBLKSIZ) {
			for (let o = chunk; o < chunk + DIRBLKSIZ; ) {
				const ino = v.getUint32(o);
				const reclen = v.getUint16(o + 4);
				const namlen = v.getUint16(o + 6);
				const bad = reclen < 8 || reclen % 4 || o + reclen > chunk + DIRBLKSIZ || namlen > MAXNAMLEN || (ino !== 0 && reclen < dirsiz(namlen));
				if (bad) {
					say({ pass: 2, ino: dir, message: `directory ${dir}: a bad entry at byte ${o} (reclen ${reclen}, namlen ${namlen})`, fixable: false });
					break;
				}
				o += reclen;
				if (!ino) {
					index++;
					continue;
				}
				const name = latin1.decode(bytes.subarray(o - reclen + 8, o - reclen + 8 + namlen));
				const where = `directory ${dir} entry ${JSON.stringify(name)}`;
				if (index === 0 && (name !== "." || ino !== dir)) say({ pass: 2, ino: dir, message: `directory ${dir}: the first entry is not "." for itself`, fixable: false });
				if (index === 1 && name !== "..") say({ pass: 2, ino: dir, message: `directory ${dir}: the second entry is not ".."`, fixable: false });
				index++;
				if (name.includes("/") || name.includes("\0") || !namlen) say({ pass: 2, ino: dir, message: `${where}: a bad name`, fixable: false });
				if (ino >= ninodes || ino < ROOTINO || !s.type[ino]) {
					say({ pass: 2, ino: dir, message: `${where}: inode ${ino} is not in use`, fixable: false });
					continue;
				}
				s.refs[ino] = s.refs[ino]! + 1;
				if (name === ".") continue;
				if (name === "..") {
					dotdot[dir] = ino;
					continue;
				}
				if (s.type[ino] === IFDIR >> 12) {
					if (parent[ino]) say({ pass: 3, ino, message: `directory ${ino} is in both ${parent[ino]} and ${dir}`, fixable: false });
					else parent[ino] = dir;
				}
			}
		}
	}

	// Pass 3: connectivity.
	for (const dir of dirs) {
		if (!parent[dir]) say({ pass: 3, ino: dir, message: `directory ${dir} is in no directory`, fixable: false });
		else if (dotdot[dir] !== parent[dir]) say({ pass: 3, ino: dir, message: `directory ${dir}: ".." is ${dotdot[dir]}, not ${parent[dir]}`, fixable: false });
	}

	// Pass 4: link counts.
	for (let ino = ROOTINO; ino < ninodes; ino++) {
		if (!s.type[ino]) continue;
		if (!s.refs[ino]) say({ pass: 4, ino, message: `inode ${ino} has no name`, fixable: false });
		else if (s.refs[ino] !== s.nlink[ino]) say({ pass: 4, ino, message: `inode ${ino}: link count ${s.nlink[ino]}, should be ${s.refs[ino]}`, fixable: true });
	}

	// Pass 5: the cylinder groups and totals.
	const total: Csum = { ndir: 0, nbfree: 0, nifree: 0, nffree: 0 };
	for (let c = 0; c < fs.ncg; c++) {
		const g = fs.cg(c);
		const at = `group ${c}`;
		if (g.magic !== CG_MAGIC || g.v.getInt32(12) !== c) {
			say({ pass: 5, cg: c, message: `${at}: not a cylinder group (magic ${g.magic.toString(16)})`, fixable: false });
			continue;
		}
		const end = fs.cgFrags(c);
		const base = fs.cgbase(c);
		let badFree = 0;
		for (let d = 0; d < fs.fpg; d++) {
			const want = d < end && !s.claimed[base + d] && !isMetadata(fs, c, d);
			if (g.isFree(d) !== want) badFree++;
		}
		if (badFree) say({ pass: 5, cg: c, message: `${at}: ${badFree} fragments wrong in the free map`, fixable: true });
		let badUsed = 0;
		for (let i = 0; i < fs.ipg; i++) {
			const ino = c * fs.ipg + i;
			if (g.inodeUsed(i) !== (ino < ROOTINO || s.type[ino] !== 0)) badUsed++;
		}
		if (badUsed) say({ pass: 5, cg: c, message: `${at}: ${badUsed} inodes wrong in the inode map`, fixable: true });
		const want = new CylinderGroup(c, g.bytes.slice());
		for (let d = 0; d < fs.fpg; d++) want.setFree(d, d < end && !s.claimed[base + d] && !isMetadata(fs, c, d));
		const t = fs.tallies(c, want);
		let nifree = 0;
		for (let i = 0; i < fs.ipg; i++) {
			const ino = c * fs.ipg + i;
			if (ino >= ROOTINO && !s.type[ino]) nifree++;
		}
		const cs: Csum = { ndir: s.dirsPerCg[c]!, nbfree: t.nbfree, nifree, nffree: t.nffree };
		const have = g.cs;
		for (const k of ["ndir", "nbfree", "nifree", "nffree"] as const) if (have[k] !== cs[k]) say({ pass: 5, cg: c, message: `${at}: cs_${k} ${have[k]}, should be ${cs[k]}`, fixable: true });
		const sum = fs.summary(c);
		for (const k of ["ndir", "nbfree", "nifree", "nffree"] as const) if (sum[k] !== cs[k]) say({ pass: 5, cg: c, message: `summary area, ${at}: cs_${k} ${sum[k]}, should be ${cs[k]}`, fixable: true });
		for (let i = 1; i < fs.frag; i++) if (g.frsum(i) !== t.frsum[i]) say({ pass: 5, cg: c, message: `${at}: ${g.frsum(i)} free runs of ${i} fragments, should be ${t.frsum[i]}`, fixable: true });
		let badRot = 0;
		t.btot.forEach((n, i) => {
			if (g.v.getInt32(g.btotoff + i * 4) !== n) badRot++;
		});
		t.b.forEach((n, i) => {
			if (g.v.getInt16(g.boff + i * 2) !== n) badRot++;
		});
		if (badRot) say({ pass: 5, cg: c, message: `${at}: ${badRot} entries wrong in the rotational tables`, fixable: true });
		total.ndir += cs.ndir;
		total.nbfree += cs.nbfree;
		total.nifree += cs.nifree;
		total.nffree += cs.nffree;
	}
	const sbt = fs.total;
	for (const k of ["ndir", "nbfree", "nifree", "nffree"] as const) if (sbt[k] !== total[k]) say({ pass: 5, message: `superblock: cs_${k} ${sbt[k]}, should be ${total[k]}`, fixable: true });
	let used = 0;
	for (let i = 0; i < fs.size; i++) used += s.claimed[i]!;
	r.fragsUsed = used;
	return s;
}

function claimBlocks(fs: Ufs, s: Scan, ino: number, inode: Inode, say: (p: Problem) => void): void {
	const t = inode.mode & IFMT;
	if (t === IFCHR || t === IFBLK || t === IFIFO || t === IFSOCK) {
		if (inode.blocks) say({ pass: 1, ino, message: `inode ${ino}: a device or FIFO with ${inode.blocks} sectors`, fixable: false });
		return;
	}
	const nblocks = Math.ceil(inode.size / fs.bsize);
	for (let lbn = nblocks; lbn < NDADDR; lbn++)
		if (inode.db[lbn]) {
			say({ pass: 1, ino, message: `inode ${ino}: a block past the end, at ${lbn}`, fixable: false });
			break;
		}
	let list;
	try {
		list = fs.blockList(inode);
	} catch (e) {
		say({ pass: 1, ino, message: `inode ${ino}: ${(e as Error).message}`, fixable: false });
		return;
	}
	let frags = 0;
	const claim = (a: number, n: number, what: string): void => {
		frags += n;
		if (a + n > fs.size || Math.floor(a / fs.frag) !== Math.floor((a + n - 1) / fs.frag)) {
			say({ pass: 1, ino, message: `inode ${ino}: ${what} at ${a}+${n} is outside the file system or crosses a block`, fixable: false });
			return;
		}
		for (let k = 0; k < n; k++) {
			if (s.claimed[a + k]) {
				say({ pass: 1, ino, message: `inode ${ino}: ${what} fragment ${a + k} is claimed twice`, fixable: false });
				return;
			}
			s.claimed[a + k] = 1;
		}
	};
	for (const [a] of list.indirect) claim(a, fs.frag, "indirect block");
	for (const [lbn, a, n] of list.data) claim(a, n, `block ${lbn}`);
	if (frags * fs.nspf !== inode.blocks) say({ pass: 1, ino, message: `inode ${ino}: di_blocks ${inode.blocks}, should be ${frags * fs.nspf}`, fixable: false });
}
