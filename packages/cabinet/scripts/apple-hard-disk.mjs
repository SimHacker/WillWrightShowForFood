// The library: a hard disk for the Apple's block card (src/korz/apple2/hard.ts), made of every
// file on the cabinet's floppies that DOS 3.3 or ProDOS can name.
//
//   node scripts/apple-hard-disk.mjs [OUT]      disks/apple2/hard/library-1.hdv by default
//
// Snapshots and the writes people keep in their browsers belong to one image, block for block. A
// changed library gets the next number, and the old file stays.
//
// The volume says it has 32 megabytes, the most ProDOS allows; the file stops at the last block
// with anything in it, and the card reads the rest as zeros. It boots ProDOS 1.1.1, which runs on
// both a ][+ and a //e. Each floppy is a directory under its collection's name. DOS 3.3's A, I, B and T files keep their
// types, B files their addresses; a program that calls DOS 3.3 by address still won't run.
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { openImage } from "../dist/apple2/disk.js";
import { Dos33Volume } from "../dist/apple2/dos33.js";
import { ProDOSVolume } from "../dist/apple2/prodos.js";

const ROOT = join(import.meta.dirname, "../disks/apple2");
const OUT = process.argv[2] ?? join(ROOT, "hard/library-1.hdv");
const load = (f) => new Uint8Array(readFileSync(join(ROOT, f)));

const users = ProDOSVolume.fromImage(load("prodos/prodos-1.1.1-users-disk.dsk"));
const boot = new Uint8Array(1024);
boot.set(users.block(0));
boot.set(users.block(1), 512);
const disk = ProDOSVolume.format("LIBRARY", 65535, { boot });
for (const name of ["PRODOS", "BASIC.SYSTEM"]) {
	const e = users.find(name);
	disk.write(name, users.read(e), { type: e.type, aux: e.aux });
}

/** A ProDOS name: 15 letters, digits and dots, a letter first, and not one already `taken`. */
function named(text, taken) {
	let s = text.toUpperCase().replace(/[^A-Z0-9]+/g, ".").replace(/^[^A-Z]+/, "").replace(/\.+$/, "").slice(0, 15).replace(/\.+$/, "") || "FILE";
	for (let n = 2; taken.has(s); n++) s = `${s.slice(0, 14 - String(n).length)}.${n}`;
	taken.add(s);
	return s;
}

const TYPES = { A: ["BAS", 0x801], I: ["INT", 0], B: ["BIN", 0], T: ["TXT", 0] };
/** An image's files as [name, bytes, options], or null when no file system is on it. */
function filesOf(f) {
	const bytes = load(f);
	const { fs } = openImage(bytes, f);
	if (fs === "prodos") {
		const v = ProDOSVolume.fromImage(bytes, f);
		return v.walk().filter((e) => e.storage < 0xd || e.type === 0x0f).map((e) => [e.path, e.type === 0x0f ? null : v.read(e), { type: e.type, aux: e.aux }, true]);
	}
	if (fs !== "dos33") return null;
	const v = Dos33Volume.fromImage(bytes, f);
	return v.entries.filter((e) => !e.deleted && TYPES[e.type] && e.name.trim()).map((e) => {
		const file = v.file(e);
		const text = e.type === "T" ? file.bytes.map((c) => c & 0x7f) : file.bytes;
		return [e.name, text, { type: TYPES[e.type][0], aux: e.type === "B" ? file.address : TYPES[e.type][1] }];
	});
}

const dirs = new Map();
const taken = new Set(["PRODOS", "BASIC.SYSTEM"]);
let count = 0;
for (const f of execSync("git ls-files .", { cwd: ROOT }).toString().split("\n").filter((n) => /\.(dsk|do|po|2mg)$/.test(n)).sort()) {
	let files;
	try {
		files = filesOf(f)?.filter(([, bytes]) => !bytes || bytes.length);
	} catch (e) {
		console.log(`${f}: ${e.message}`);
		continue;
	}
	if (!files?.length) continue;
	const shelf = basename(dirname(f));
	if (!dirs.has(shelf)) {
		dirs.set(shelf, { name: named(shelf, taken), taken: new Set() });
		disk.mkdir(dirs.get(shelf).name);
	}
	const at = dirs.get(shelf);
	const dir = `${at.name}/${named(basename(f).replace(/\.\w+$/, "").replace(/-(4am|san-inc|dos33)$/, ""), at.taken)}`;
	disk.mkdir(dir);
	const names = new Set();
	for (const [name, bytes, options, asIs] of files) {
		const path = `${dir}/${asIs ? name.replace(/^\//, "") : named(name, names)}`;
		try {
			if (bytes) disk.write(path, bytes, options);
			else disk.mkdir(path);
			count += 1;
		} catch (e) {
			console.log(`${path}: ${e.message}`);
		}
	}
	console.log(`${dir}  ${files.length}`);
}

const problems = disk.check();
if (problems.length) throw new Error(problems.join("\n"));
let end = disk.data.length;
while (end > 0 && !disk.data[end - 1]) end -= 1;
end = Math.ceil(end / 512) * 512;
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, disk.data.subarray(0, end));
console.log(`${OUT}: ${count} files, ${end} bytes`);
