/** The disk tools: what is on an image, files in and out, and between two images (TOOLS.md). */
import { Dos33Volume } from "../apple2/dos33.js";
import { PascalVolume } from "../apple2/pascal.js";
import { ProDOSVolume } from "../apple2/prodos.js";
import { tool, type Arg, type Tool, type ToolContext } from "./tool.js";
import { openVolume, type Kind, type PutOptions, type Volume, type VolumeEntry } from "./volume.js";

const DISK: Arg = { name: "disk", about: "The disk image" };
const FILE: Arg = { name: "file", about: "The file's name on the disk; ProDOS takes a path" };
const KINDS = ["text", "binary", "applesoft", "integer", "other"] as const;

const open = async (ctx: ToolContext, ref: unknown): Promise<Volume> => openVolume(await ctx.read(String(ref)), String(ref));

/** Runs a change on a volume that can take it, and writes the image back. */
async function change<K extends "write" | "remove" | "rename" | "mkdir">(ctx: ToolContext, ref: unknown, what: K, run: (f: NonNullable<Volume[K]>) => void): Promise<void> {
	const v = await open(ctx, ref);
	const f = v[what];
	if (!f || !v.save) throw new Error(`${v.fs} disks can't ${what} here`);
	run(f.bind(v) as NonNullable<Volume[K]>);
	await ctx.write(String(ref), v.save());
}

const hex = (n: number): string => `$${n.toString(16).toUpperCase().padStart(4, "0")}`;
const base = (path: string): string => path.replace(/^.*\//, "");

export const DISK_TOOLS: Tool[] = [
	tool<{ fs: string; name: string; unit: string; free?: number; total: number; files: VolumeEntry[] }>({
		name: "disk ls",
		aliases: ["disk catalog", "disk dir"],
		about: "Lists the files on a disk image: DOS 3.3, ProDOS, Apple Pascal or Commodore 1541",
		args: [DISK, { name: "dir", about: "A ProDOS directory; without it, everything", optional: true }],
		async run(ctx, a) {
			const v = await open(ctx, a.disk);
			if (a.dir && v.fs !== "prodos") throw new Error(`${v.fs} disks have no directories`);
			return { fs: v.fs, name: v.name, unit: v.unit, ...(v.free === undefined ? {} : { free: v.free }), total: v.total, files: v.list(a.dir as string | undefined) };
		},
		text: (r) =>
			[
				`${r.name}  ${r.fs}  ${r.free === undefined ? `${r.total} ${r.unit}` : `${r.free} of ${r.total} ${r.unit} free`}`,
				...r.files.map((f) => `${f.locked ? "*" : " "} ${f.path.padEnd(32)} ${f.type.padEnd(5)} ${f.address === undefined ? "     " : hex(f.address)} ${String(f.size ?? "").padStart(8)} ${String(f.used).padStart(5)}`),
			].join("\n"),
	}),
	tool<Uint8Array>({
		name: "disk cat",
		about: "A file's contents: text as plain text, anything else as its bytes",
		args: [DISK, FILE, { name: "raw", type: "boolean", about: "The bytes as stored, header and all", optional: true }],
		run: async (ctx, a) => (await open(ctx, a.disk)).read(String(a.file), a.raw === true).bytes,
		text: (r) => r,
	}),
	tool<{ file: string; to: string; kind: Kind; type: string; size: number; address?: number }>({
		name: "disk get",
		about: "Copies a file out of a disk image",
		writes: true,
		args: [DISK, FILE, { name: "to", about: "Where to; without it, the file's own name here", optional: true }, { name: "raw", type: "boolean", about: "The bytes as stored, header and all", optional: true }],
		async run(ctx, a) {
			const f = (await open(ctx, a.disk)).read(String(a.file), a.raw === true);
			const to = String(a.to ?? base(String(a.file)));
			await ctx.write(to, f.bytes);
			return { file: String(a.file), to, kind: f.kind, type: f.type, size: f.bytes.length, ...(f.address === undefined ? {} : { address: f.address }) };
		},
		text: (r) => `${r.file} -> ${r.to}  ${r.type}${r.address === undefined ? "" : ` ${hex(r.address)}`}  ${r.size} bytes`,
	}),
	tool<{ file: string; disk: string; size: number }>({
		name: "disk put",
		about: "Copies a file onto a disk image, over one of the same name",
		writes: true,
		args: [
			DISK,
			{ name: "from", about: "The file to copy in; - reads the pipe" },
			{ name: "file", about: "Its name on the disk; without it, its own", optional: true },
			{ name: "kind", oneOf: KINDS, flag: true, about: "What it is; text is put in the disk's own form (default binary)", optional: true },
			{ name: "type", flag: true, about: "The file system's own type: SYS or $C1, B, code", optional: true },
			{ name: "address", type: "number", flag: true, about: "Load address, or a ProDOS aux type", optional: true },
		],
		async run(ctx, a) {
			const bytes = await ctx.read(String(a.from));
			if (a.from === "-" && !a.file) throw new Error("a file from the pipe needs a name");
			const file = String(a.file ?? base(String(a.from)));
			const o: PutOptions = { kind: (a.kind as Kind | undefined) ?? "binary" };
			if (a.type !== undefined) o.type = String(a.type);
			if (a.address !== undefined) o.address = Number(a.address);
			await change(ctx, a.disk, "write", (write) => write(file, bytes, o));
			return { file, disk: String(a.disk), size: bytes.length };
		},
		text: (r) => `${r.file} -> ${r.disk}  ${r.size} bytes`,
	}),
	tool<{ file: string; disk: string; as: string; kind: Kind }>({
		name: "disk cp",
		about: "Copies a file from one disk image to another, across file systems, keeping what kind it is and its address",
		writes: true,
		args: [DISK, FILE, { name: "onto", about: "The disk image to copy to" }, { name: "as", about: "Its name there; without it, the same", optional: true }],
		async run(ctx, a) {
			const from = await open(ctx, a.disk);
			const f = from.read(String(a.file));
			if (f.kind === "directory") throw new Error(`${a.file} is a directory`);
			const as = String(a.as ?? base(String(a.file)));
			const there = (await open(ctx, a.onto)).fs;
			await change(ctx, a.onto, "write", (write) => {
				const o: PutOptions = { kind: f.kind };
				if (f.kind === "other") {
					if (there !== from.fs) throw new Error(`${a.file} is ${f.type}, which ${there} has no match for: get it, then put it with --type`);
					o.type = f.type;
				}
				if (f.address !== undefined && f.kind !== "text") o.address = f.address;
				write(as, f.bytes, o);
			});
			return { file: String(a.file), disk: String(a.onto), as, kind: f.kind };
		},
		text: (r) => `${r.file} -> ${r.disk} ${r.as}  ${r.kind}`,
	}),
	tool<{ removed: string }>({
		name: "disk rm",
		about: "Removes a file from a disk image",
		writes: true,
		args: [DISK, FILE],
		async run(ctx, a) {
			await change(ctx, a.disk, "remove", (remove) => remove(String(a.file)));
			return { removed: String(a.file) };
		},
		text: (r) => `removed ${r.removed}`,
	}),
	tool<{ file: string; to: string }>({
		name: "disk mv",
		about: "Renames a file on a disk image",
		writes: true,
		args: [DISK, FILE, { name: "to", about: "Its new name" }],
		async run(ctx, a) {
			await change(ctx, a.disk, "rename", (rename) => rename(String(a.file), String(a.to)));
			return { file: String(a.file), to: String(a.to) };
		},
		text: (r) => `${r.file} -> ${r.to}`,
	}),
	tool<{ made: string }>({
		name: "disk mkdir",
		about: "Makes a directory on a ProDOS image",
		writes: true,
		args: [DISK, { name: "dir", about: "Its path" }],
		async run(ctx, a) {
			await change(ctx, a.disk, "mkdir", (mkdir) => mkdir(String(a.dir)));
			return { made: String(a.dir) };
		},
		text: (r) => `made ${r.made}`,
	}),
	tool<{ disk: string; fs: string; size: number }>({
		name: "disk new",
		aliases: ["disk format", "disk init"],
		about: "Makes a blank formatted disk image; it won't write over one that's there",
		writes: true,
		args: [
			DISK,
			{ name: "fs", oneOf: ["prodos", "dos33", "pascal"], about: "The file system" },
			{ name: "name", about: "The volume's name, or a DOS 3.3 volume number", optional: true },
			{ name: "blocks", type: "number", flag: true, about: "Size in 512-byte blocks (default 280, a floppy)", optional: true },
		],
		async run(ctx, a) {
			const ref = String(a.disk);
			if (await ctx.exists(ref)) throw new Error(`${ref} exists`);
			const blocks = Number(a.blocks ?? 280);
			const order = blocks !== 280 || /\.(po|hdv)$/i.test(ref) ? "prodos" : "dos";
			let bytes: Uint8Array;
			if (a.fs === "dos33") {
				if (blocks !== 280) throw new Error("a DOS 3.3 disk is 280 blocks");
				const v = Dos33Volume.format(Number(a.name ?? 254) || 254);
				v.order = order;
				bytes = v.save();
			} else if (a.fs === "prodos") bytes = ProDOSVolume.format(String(a.name ?? "BLANK"), blocks, { order }).image();
			else bytes = PascalVolume.format(String(a.name ?? "BLANK"), blocks, { dosOrder: order === "dos" }).image();
			await ctx.write(ref, bytes);
			return { disk: ref, fs: String(a.fs), size: bytes.length };
		},
		text: (r) => `${r.disk}  ${r.fs}  ${r.size} bytes`,
	}),
	tool<{ ok: boolean; problems: string[] }>({
		name: "disk check",
		about: "Looks for damage in a disk image's file system",
		args: [DISK],
		async run(ctx, a) {
			const v = await open(ctx, a.disk);
			if (!v.check) throw new Error(`${v.fs} disks can't be checked here yet`);
			const problems = v.check();
			return { ok: problems.length === 0, problems };
		},
		text: (r) => (r.ok ? "ok" : r.problems.join("\n")),
	}),
];
