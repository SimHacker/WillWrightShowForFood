/**
 * One interface over every file system the cabinet can open whole: DOS 3.3, ProDOS, Apple Pascal
 * and the Commodore's 1541. A file is its bytes and what kind it is, in words every one of them
 * shares, so copying from one system to another keeps a program a program.
 */
import { openImage } from "../apple2/disk.js";
import { Dos33Volume, type DosType } from "../apple2/dos33.js";
import { PASCAL_KINDS, PascalVolume, type PascalKind } from "../apple2/pascal.js";
import { ProDOSVolume } from "../apple2/prodos.js";
import { D64 } from "../c64/d64.js";

export type Kind = "text" | "binary" | "applesoft" | "integer" | "directory" | "other";

export interface VolumeEntry {
	path: string;
	/** The file system's own word: BIN, B, code, PRG. */
	type: string;
	kind: Kind;
	/** Bytes, where the file system keeps a length. */
	size?: number;
	/** What it takes on the disk, in the volume's `unit`. */
	used: number;
	address?: number;
	locked?: boolean;
	modified?: string;
}

export interface VolumeFile {
	kind: Kind;
	type: string;
	bytes: Uint8Array;
	address?: number;
}

export interface PutOptions {
	kind?: Kind;
	/** The file system's own type, over `kind`. */
	type?: string;
	address?: number;
}

export interface Volume {
	fs: "dos33" | "prodos" | "pascal" | "d64";
	name: string;
	unit: "sectors" | "blocks";
	free?: number;
	total: number;
	list(dir?: string): VolumeEntry[];
	/** A text file comes as plain text with newlines, unless `raw`. */
	read(path: string, raw?: boolean): VolumeFile;
	/** Undefined where we can only read. */
	write?(path: string, bytes: Uint8Array, o: PutOptions): void;
	remove?(path: string): void;
	rename?(path: string, to: string): void;
	mkdir?(path: string): void;
	check?(): string[];
	/** The image with its changes, in the order and wrapper it came in. */
	save?(): Uint8Array;
}

const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s);
const plain = (b: Uint8Array): string => new TextDecoder().decode(b);

const PRODOS_KIND: Record<string, Kind> = { TXT: "text", BIN: "binary", SYS: "binary", BAS: "applesoft", INT: "integer", DIR: "directory" };
const DOS_KIND: Record<string, Kind> = { T: "text", B: "binary", A: "applesoft", I: "integer" };
const kindOf = (map: Record<string, Kind>, type: string): Kind => map[type] ?? "other";
const typeOf = (map: Record<string, Kind>, kind: Kind | undefined, fallback: string): string => Object.keys(map).find((k) => map[k] === kind) ?? fallback;

function prodos(bytes: Uint8Array, name: string): Volume {
	const v = ProDOSVolume.fromImage(bytes, name);
	const must = (path: string) => {
		const e = v.find(path);
		if (!e) throw new Error(`no ${path} on /${v.name}`);
		return e;
	};
	return {
		fs: "prodos",
		name: `/${v.name}`,
		unit: "blocks",
		get free() {
			return v.freeBlocks();
		},
		total: v.totalBlocks,
		list: (dir) =>
			(dir ? v.list(dir) : v.walk()).map((e) => ({
				path: e.path,
				type: e.typeName,
				kind: kindOf(PRODOS_KIND, e.typeName),
				size: e.eof,
				used: e.blocksUsed,
				address: e.aux,
				locked: (e.access & 0x02) === 0,
				...(e.modified ? { modified: e.modified.toISOString() } : {}),
			})),
		read(path, raw) {
			const e = must(path);
			const kind = kindOf(PRODOS_KIND, e.typeName);
			return { kind, type: e.typeName, address: e.aux, bytes: kind === "text" && !raw ? utf8(v.text(e)) : v.read(e) };
		},
		write(path, b, o) {
			const type = o.type ?? typeOf(PRODOS_KIND, o.kind, "BIN");
			const aux = o.address === undefined ? {} : { aux: o.address };
			if (o.kind === "text" && (type === "TXT" || !o.type)) v.writeText(path, plain(b), aux);
			else v.write(path, b, { type, ...aux });
		},
		remove: (path) => v.remove(path),
		rename: (path, to) => void v.rename(path, to),
		mkdir: (path) => void v.mkdir(path),
		check: () => [...v.check(), ...(v.unclaimed().length ? [`${v.unclaimed().length} blocks marked used that no file holds`] : [])],
		save: () => v.image(),
	};
}

function dos33(bytes: Uint8Array, name: string): Volume {
	const v = Dos33Volume.fromImage(bytes, name);
	return {
		fs: "dos33",
		name: `volume ${v.volume}`,
		unit: "sectors",
		get free() {
			return v.freeSectors();
		},
		total: v.image.length / 256,
		list: () => v.entries.filter((e) => !e.deleted).map((e) => ({ path: e.name, type: e.type, kind: kindOf(DOS_KIND, e.type), used: e.sectors, locked: e.locked })),
		read(path, raw) {
			const e = v.find(path);
			if (!e) throw new Error(`no ${path} on the disk`);
			const kind = kindOf(DOS_KIND, e.type);
			if (raw) return { kind, type: e.type, bytes: v.raw(e) };
			if (kind === "text") return { kind, type: e.type, bytes: utf8(v.text(e)) };
			const f = v.file(e);
			return { kind, type: e.type, bytes: f.bytes, ...(f.address === undefined ? {} : { address: f.address }) };
		},
		write(path, b, o) {
			const type = (o.type ?? typeOf(DOS_KIND, o.kind, "B")) as DosType;
			if (o.kind === "text" && type === "T") v.writeText(path, plain(b));
			else v.write(path, type, b, o.address === undefined ? {} : { address: o.address });
		},
		remove: (path) => v.delete(path),
		rename: (path, to) => void v.rename(path, to),
		check: () => [...v.check(), ...(v.unclaimed().length ? [`${v.unclaimed().length} sectors marked used that no file holds`] : [])],
		save: () => v.save(),
	};
}

function pascal(bytes: Uint8Array, name: string): Volume {
	const v = PascalVolume.fromImage(bytes, name);
	const kind = (k: string): Kind => (k === "text" ? "text" : k === "code" || k === "data" ? "binary" : "other");
	return {
		fs: "pascal",
		name: `${v.name}:`,
		unit: "blocks",
		get free() {
			return v.freeBlocks();
		},
		total: v.totalBlocks,
		list: () => v.entries.map((e) => ({ path: e.name, type: e.kind, kind: kind(e.kind), used: e.next - e.first, ...(e.date ? { modified: String(e.date) } : {}) })),
		read(path, raw) {
			const e = v.find(path);
			return { kind: kind(e.kind), type: e.kind, bytes: e.kind === "text" && !raw ? utf8(v.text(path)) : v.raw(path) };
		},
		write(path, b, o) {
			const type = (o.type ?? (o.kind === "text" ? "text" : "data")) as PascalKind;
			if (!PASCAL_KINDS.includes(type)) throw new Error(`${type} is not a Pascal kind: ${PASCAL_KINDS.join(", ")}`);
			if (o.kind === "text" && type === "text") v.writeText(path, plain(b), { krunch: true });
			else v.write(path, b, type, { krunch: true });
		},
		remove: (path) => v.delete(path),
		rename: (path, to) => void v.rename(path, to),
		check: () => v.check(),
		save: () => v.image(),
	};
}

function d64(bytes: Uint8Array): Volume {
	const v = new D64(bytes);
	return {
		fs: "d64",
		name: `${v.diskName},${v.diskId}`,
		unit: "blocks",
		total: Math.floor(bytes.length / 256),
		list: () => v.entries.map((e) => ({ path: e.name, type: String(e.type), kind: "other" as Kind, used: e.blocks })),
		read(path) {
			const e = v.entries.find((x) => x.name === path);
			if (!e) throw new Error(`no ${path} on the disk`);
			return { kind: "other", type: String(e.type), bytes: v.read(e) };
		},
	};
}

/** Opens an image by what is in it; `name` helps with the sector order. */
export function openVolume(bytes: Uint8Array, name = ""): Volume {
	if (/\.d64$/i.test(name) || bytes.length === 174848 || bytes.length === 175531) return d64(bytes);
	const fs = openImage(bytes, name).fs;
	if (fs === "prodos") return prodos(bytes, name);
	if (fs === "dos33") return dos33(bytes, name);
	if (fs === "pascal") return pascal(bytes, name);
	throw new Error(`${name || "the image"}: no DOS 3.3, ProDOS, Pascal or 1541 file system found`);
}
