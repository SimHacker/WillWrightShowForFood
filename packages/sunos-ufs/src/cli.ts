#!/usr/bin/env node
// sunos-ufs: read and write the file systems on a SunOS 4 disk image.

import { lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, symlinkSync, utimesSync, writeFileSync, chmodSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { FileBlocks, FSACTIVE, IFBLK, IFCHR, IFDIR, IFIFO, IFLNK, IFMT, IFREG, IFSOCK, OverlayFile, SunDisk, Ufs, check, exportTar, installTar, readTar, repair, writeTar, type BlockDevice, type Mounted, type WriteOptions } from "./node.js";
import { IMAGE_COMMANDS, IMAGE_USAGE, imageCommand } from "./workflow.js";

const USAGE = `usage: sunos-ufs <command> <image> [args] [options]

  label <image>                     the disk label and partitions
  info <image>                      each file system: where it mounts, size, free, clean
  ls <image> <path>                 a directory, long form
  find <image> <path>               every path under one
  cat <image> <path>                a file to stdout
  get <image> <path> <dest>         a file, or a tree, copied out to the Mac
  put <image> <src> <path>          a Mac file or tree copied in
  mkdir <image> <path>              with its parents
  ln <image> <target> <path>        a symlink
  mknod <image> <path> c|b <major> <minor>
  rm <image> <path>                 a file, or a tree
  chmod <image> <octal> <path>
  chown <image> <uid>[:<gid>] <path>
  install <image> <app.tar>         a tar's tree onto the disk (--prefix <path>, --uid, --gid)
  tar <image> <path> <out.tar>      a tree off the disk as a tar
  check <image>                     fsck -n, all file systems
  fix <image>                       rebuild link counts, maps and counts

Paths are disk-wide: /usr/local goes to the file system SunOS mounted on /usr.
options:
  --part <letter>    use this partition and take paths within it
  --overlay <file>   leave the image alone: read and write the page's SPOV overlay file instead
  --uid <n> --gid <n> --mode <octal>   for what is written (default 0, 0, the Mac's mode)
  --time <seconds>   for what is written and for fs_time (default now; put keeps Mac mtimes)
`;

const FLAGS = new Set(["go", "pack", "zero-free", "zero-swap", "keep-swap", "in-place", "no-verify"]);
const WRITES = new Set(["install", "put", "mkdir", "ln", "mknod", "rm", "chmod", "chown", "fix"]);

async function main(argv: string[]): Promise<number> {
	const opts: Record<string, string> = {};
	const flags = new Set<string>();
	const args: string[] = [];
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i]!;
		if (FLAGS.has(a.slice(2))) flags.add(a.slice(2));
		else if (a.startsWith("--")) opts[a.slice(2)] = argv[++i] ?? "";
		else args.push(a);
	}
	const [cmd, image, ...rest] = args;
	if (cmd && IMAGE_COMMANDS.has(cmd)) return imageCommand(cmd, args.slice(1), opts, flags);
	if (!cmd || !image) {
		process.stderr.write(`${USAGE}
${IMAGE_USAGE}`);
		return 2;
	}
	const writes = WRITES.has(cmd);
	const file = new FileBlocks(image, writes && !opts.overlay);
	const overlay = opts.overlay ? new OverlayFile(file, opts.overlay) : null;
	const dev: BlockDevice = overlay ?? file;
	const disk = new SunDisk(dev, writes);
	const touched = new Set<Mounted>();
	const time = opts.time ? Number(opts.time) : undefined;
	const wopts = (mode?: number, t?: number): WriteOptions => {
		const o: WriteOptions = { uid: Number(opts.uid ?? 0), gid: Number(opts.gid ?? 0) };
		const m = opts.mode ? parseInt(opts.mode, 8) : mode;
		if (m !== undefined) o.mode = m;
		const tt = time ?? t;
		if (tt !== undefined) o.time = tt;
		return o;
	};
	const at = (path: string): [Ufs, string, Mounted] => {
		const [m, p] = disk.resolve(path, opts.part);
		return [m.fs, p, m];
	};
	const forWrite = (path: string): [Ufs, string] => {
		const [fs, p, m] = at(path);
		if (!touched.has(m)) {
			if (!fs.isClean) {
				const r = check(fs);
				if (r.problems.length) throw new Error(`${m.mount} is not clean and fsck finds ${r.problems.length + r.more} problems; run fix first`);
			}
			touched.add(m);
		}
		return [fs, p];
	};
	const targets = (): Mounted[] => (opts.part ? [disk.partition(opts.part)] : disk.filesystems.filter((m) => m.mount.startsWith("/")));
	const need = (n: number): void => {
		if (rest.length < n) throw new Error(`${cmd} needs ${n} more arguments\n\n${USAGE}`);
	};

	switch (cmd) {
		case "label": {
			const l = disk.label;
			if (!l) {
				console.log(`no label: one file system on the whole device, ${disk.dev.blocks} sectors (${(disk.dev.blocks / 2048).toFixed(1)} MB)`);
				break;
			}
			console.log(`${l.ascii}\n${l.ncyl} cylinders, ${l.acyl} alternates, ${l.nhead} heads, ${l.nsect} sectors, ${l.rpm} rpm`);
			for (const p of l.partitions) if (p) console.log(`  ${p.letter}  cylinder ${p.startCylinder}, sector ${p.start}, ${p.blocks} sectors (${(p.blocks / 2048).toFixed(1)} MB)`);
			break;
		}
		case "info":
			for (const { letter, mount, fs } of disk.filesystems) {
				const t = fs.total;
				const free = t.nbfree * fs.frag + t.nffree;
				console.log(`${letter}  ${mount.padEnd(8)} ${((fs.size * fs.fsize) / 2 ** 20).toFixed(1)} MB, ${((free * fs.fsize) / 2 ** 20).toFixed(1)} MB free, ${t.nifree} inodes free, ${t.ndir} directories, ${fs.isClean ? "clean" : "not clean"}, last written ${new Date(fs.f("time") * 1000).toISOString()}`);
			}
			break;
		case "ls": {
			const [fs, p] = at(rest[0] ?? "/");
			const s = fs.stat(p);
			if (!s) throw new Error(`${rest[0]}: not found`);
			const list = (s.mode & IFMT) === IFDIR ? fs.entries(s.ino).map((e) => [e.name, e.ino] as const) : [[p, s.ino] as const];
			for (const [name, ino] of list) {
				const i = fs.inode(ino);
				const t = i.mode & IFMT;
				const size = t === IFCHR || t === IFBLK ? `${i.db[0]! >> 8}, ${i.db[0]! & 255}` : String(i.size);
				const link = t === IFLNK ? ` -> ${fs.readlink(ino)}` : "";
				console.log(`${modeString(i.mode)} ${String(i.nlink).padStart(3)} ${String(i.uid).padStart(5)} ${String(i.gid).padStart(5)} ${size.padStart(9)} ${new Date(i.mtime * 1000).toISOString().slice(0, 16)} ${name}${link}`);
			}
			break;
		}
		case "find": {
			const [fs, p, m] = at(rest[0] ?? "/");
			const prefix = m.mount === "/" || opts.part ? "" : m.mount;
			for (const [path] of fs.walk(p)) console.log(prefix + (path === "/" && prefix ? "" : path));
			break;
		}
		case "cat": {
			need(1);
			const [fs, p] = at(rest[0]!);
			const ino = fs.lookup(p, true);
			if (ino === null) throw new Error(`${rest[0]}: not found`);
			process.stdout.write(fs.read(ino));
			break;
		}
		case "get": {
			need(2);
			const [fs, p] = at(rest[0]!);
			if (fs.lookup(p) === null) throw new Error(`${rest[0]}: not found`);
			const n = getTree(fs, p, rest[1]!);
			console.error(`${n} copied out`);
			break;
		}
		case "put": {
			need(2);
			const [fs, p] = forWrite(rest[1]!);
			const into = fs.stat(p, true);
			const to = into && (into.mode & IFMT) === IFDIR ? `${p === "/" ? "" : p}/${basename(rest[0]!.replace(/\/+$/, ""))}` : p;
			fs.mkdirs(dirname(to), wopts(0o755));
			const n = putTree(fs, rest[0]!, to, wopts);
			console.error(`${n} copied in`);
			break;
		}
		case "mkdir": {
			need(1);
			const [fs, p] = forWrite(rest[0]!);
			fs.mkdirs(p, wopts(0o755));
			break;
		}
		case "ln": {
			need(2);
			const [fs, p] = forWrite(rest[1]!);
			fs.symlink(p, rest[0]!, wopts(0o777));
			break;
		}
		case "mknod": {
			need(4);
			const [fs, p] = forWrite(rest[0]!);
			const type = rest[1] === "b" ? IFBLK : rest[1] === "c" ? IFCHR : 0;
			if (!type) throw new Error("mknod: c or b");
			fs.mknod(p, type | (opts.mode ? parseInt(opts.mode, 8) : 0o666), (Number(rest[2]) << 8) | Number(rest[3]), wopts());
			break;
		}
		case "rm": {
			need(1);
			const [fs, p] = forWrite(rest[0]!);
			fs.remove(p);
			break;
		}
		case "chmod": {
			need(2);
			const [fs, p] = forWrite(rest[1]!);
			fs.setAttributes(p, { mode: parseInt(rest[0]!, 8) });
			break;
		}
		case "chown": {
			need(2);
			const [fs, p] = forWrite(rest[1]!);
			const [u, g] = rest[0]!.split(":");
			fs.setAttributes(p, { uid: Number(u), ...(g ? { gid: Number(g) } : {}) });
			break;
		}
		case "install": {
			need(1);
			const entries = readTar(readFileSync(rest[0]!));
			if (opts.part) forWrite("/");
			else for (const m of disk.filesystems) if (m.mount.startsWith("/")) forWrite(m.mount);
			const o: { prefix?: string; part?: string; uid?: number; gid?: number } = {};
			if (opts.prefix) o.prefix = opts.prefix;
			if (opts.part) o.part = opts.part;
			if (opts.uid) o.uid = Number(opts.uid);
			if (opts.gid) o.gid = Number(opts.gid);
			const wrote = installTar(disk, entries, o);
			for (const m of [...touched]) if (!wrote.has(m)) touched.delete(m);
			console.error(`${entries.length} entries installed on ${[...wrote].map((m) => m.mount).join(", ")}`);
			break;
		}
		case "tar": {
			need(2);
			const [fs, p] = at(rest[0]!);
			const entries = exportTar(fs, p);
			writeFileSync(rest[1]!, writeTar(entries));
			console.error(`${entries.length} entries`);
			break;
		}
		case "check": {
			let bad = 0;
			for (const { letter, mount, fs } of targets()) {
				const r = check(fs);
				bad += r.problems.length + r.more;
				console.log(`${letter}  ${mount}: ${r.files} files, ${r.directories} directories, ${r.fragsUsed} of ${fs.size} fragments used, ${r.problems.length + r.more ? `${r.problems.length + r.more} problems` : "no problems"}${fs.isClean ? "" : ", not marked clean"}`);
				for (const p of r.problems) console.log(`   pass ${p.pass}: ${p.message}${p.fixable ? "" : " (needs a person)"}`);
				if (r.more) console.log(`   and ${r.more} more`);
			}
			return bad ? 1 : 0;
		}
		case "fix":
			for (const m of targets()) {
				const r = repair(m.fs, time);
				console.log(`${m.letter}  ${m.mount}: ${r.problems.length ? `fixed ${r.problems.length}` : "nothing to fix"}`);
			}
			overlay?.save();
			return 0;
		default:
			process.stderr.write(`${USAGE}
${IMAGE_USAGE}`);
			return 2;
	}

	if (!touched.size) return 0;
	let bad = 0;
	for (const m of touched) {
		m.fs.flush(time);
		const r = check(m.fs);
		if (r.problems.length) {
			bad++;
			m.fs.flush(time, FSACTIVE);
			console.error(`${m.mount}: the check after writing found ${r.problems.length + r.more} problems, so it is left marked not clean:`);
			for (const p of r.problems.slice(0, 20)) console.error(`   pass ${p.pass}: ${p.message}`);
		}
	}
	overlay?.save();
	return bad ? 1 : 0;
}

function modeString(mode: number): string {
	const t = mode & IFMT;
	const c = t === IFDIR ? "d" : t === IFLNK ? "l" : t === IFCHR ? "c" : t === IFBLK ? "b" : t === IFIFO ? "p" : t === IFSOCK ? "s" : "-";
	let s = c;
	for (let i = 8; i >= 0; i--) s += mode & (1 << i) ? "rwx"[(8 - i) % 3] : "-";
	return s;
}

function getTree(fs: Ufs, path: string, dest: string): number {
	let n = 0;
	const s = fs.stat(path)!;
	const go = (p: string, ino: number, to: string): void => {
		const i = fs.inode(ino);
		const t = i.mode & IFMT;
		n++;
		if (t === IFDIR) {
			mkdirSync(to, { recursive: true });
			for (const e of fs.entries(ino)) if (e.name !== "." && e.name !== "..") go(`${p}/${e.name}`, e.ino, join(to, e.name));
			chmodSync(to, i.mode & 0o7777 | 0o700);
		} else if (t === IFLNK) symlinkSync(fs.readlink(ino), to);
		else if (t === IFREG) {
			writeFileSync(to, fs.read(ino));
			chmodSync(to, i.mode & 0o7777);
		} else {
			console.error(`${p}: a device or FIFO, not copied`);
			n--;
			return;
		}
		if (t !== IFLNK) utimesSync(to, i.atime, i.mtime);
	};
	go(path === "/" ? "" : path, s.ino, dest);
	return n;
}

function putTree(fs: Ufs, src: string, path: string, wopts: (mode?: number, time?: number) => WriteOptions): number {
	let n = 0;
	const go = (from: string, to: string): void => {
		const st = lstatSync(from);
		const t = Math.floor(st.mtimeMs / 1000);
		n++;
		if (st.isDirectory()) {
			if (fs.lookup(to) === null) fs.mkdir(to, wopts(st.mode & 0o7777, t));
			for (const name of readdirSync(from).sort()) {
				if (name === ".DS_Store") continue;
				go(join(from, name), `${to === "/" ? "" : to}/${name}`);
			}
		} else if (st.isSymbolicLink()) {
			if (fs.lookup(to) !== null) fs.unlink(to);
			fs.symlink(to, readlinkSync(from), wopts(0o777, t));
		} else if (st.isFile()) fs.writeFile(to, readFileSync(from), wopts(st.mode & 0o7777, t));
		else n--;
	};
	go(src, path);
	return n;
}

main(process.argv.slice(2)).then(
	(code) => {
		process.exitCode = code;
	},
	(e: Error) => {
		console.error(`sunos-ufs: ${e.message}`);
		process.exitCode = 1;
	},
);
