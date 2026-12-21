import { parse } from "yaml";
import { Cabinet } from "../cabinet.js";
import { loadCabinet, saveCabinet } from "./cabinet.js";
import { PICTURE_FILES } from "./picture.js";
import { type SnapshotInfo, type SnapshotParent, type SnapshotShelf } from "./shelf.js";
import { MemoryStore } from "./store.js";
import { toYaml } from "./yaml.js";
import { packZip, unpackZip } from "./zip.js";

/** What a library keeps: a cabinet, or a machine that writes and reads its own snapshot directory. */
export type Snapshottable = Cabinet | { readonly cycles: number; saveSnapshot(store: MemoryStore, id: string): void; loadSnapshot(store: MemoryStore): void };

const saveTo = (store: MemoryStore, box: Snapshottable, id: string): void => (box instanceof Cabinet ? saveCabinet(store, box, id) : box.saveSnapshot(store, id));
const loadFrom = (store: MemoryStore, box: Snapshottable): void => (box instanceof Cabinet ? loadCabinet(store, box) : box.loadSnapshot(store));

/** About the snapshot, not the machine: left out of `stateHash`. */
const ABOUT = /^(SNAPSHOT\.yml|PICTURE\.[a-z]+|JOURNAL\.yml)$/;

/** The SHA-1 of the machine's files, by path. Undefined where the browser gives a page no digests (plain http). */
export async function stateHash(store: MemoryStore): Promise<string | undefined> {
	const subtle = globalThis.crypto?.subtle;
	if (!subtle) return undefined;
	const hex = async (data: Uint8Array) => [...new Uint8Array(await subtle.digest("SHA-1", new Uint8Array(data)))].map((b) => b.toString(16).padStart(2, "0")).join("");
	const lines: string[] = [];
	for (const path of [...store.files.keys()].filter((p) => !ABOUT.test(p)).sort()) lines.push(`${await hex(store.files.get(path)!)} ${path}\n`);
	return hex(new TextEncoder().encode(lines.join("")));
}

/** Named snapshots of one machine, kept on a shelf and passed around as a zip. */
export class SnapshotLibrary {
	constructor(private readonly shelf: SnapshotShelf) {}

	/** Newest first. With a cartridge, only the snapshots of that cartridge. */
	async list(cartridge?: string): Promise<SnapshotInfo[]> {
		const rows: SnapshotInfo[] = [];
		for (const slug of await this.shelf.slugs()) {
			try {
				rows.push(await this.info(slug));
			} catch {
				// A directory that is not a snapshot stays on the shelf and out of the list.
			}
		}
		const mine = cartridge === undefined ? rows : rows.filter((row) => row.cartridge === cartridge);
		return mine.sort((a, b) => b.time - a.time || a.name.localeCompare(b.name));
	}

	async info(slug: string): Promise<SnapshotInfo> {
		return readInfo(await this.shelf.read(slug), slug);
	}

	/** Pause the cabinet first. The name becomes the slug, with a number if that slug is taken. */
	async create(box: Snapshottable, opts: { name: string; cartridge: string; entry?: string; from?: SnapshotParent }): Promise<SnapshotInfo> {
		const name = opts.name.trim() || "snapshot";
		const slug = await this.freshSlug(slugify(name));
		const store = new MemoryStore();
		saveTo(store, box, slug);
		const state = await stateHash(store);
		const info: SnapshotInfo = {
			slug,
			name,
			cartridge: opts.cartridge,
			time: Date.now(),
			cycles: box.cycles,
			...(opts.entry ? { entry: opts.entry } : {}),
			...(state ? { state } : {}),
			...(opts.from ? { from: opts.from } : {}),
		};
		stamp(store, info);
		await this.shelf.write(slug, store);
		return info;
	}

	/** The same name and slug, the machine as it is now, and what it continued from. */
	async replace(slug: string, box: Snapshottable, from?: SnapshotParent): Promise<SnapshotInfo> {
		const { state: _state, from: _from, ...prev } = await this.info(slug);
		const store = new MemoryStore();
		saveTo(store, box, slug);
		const state = await stateHash(store);
		const info: SnapshotInfo = { ...prev, time: Date.now(), cycles: box.cycles, ...(state ? { state } : {}), ...(from ? { from } : {}) };
		stamp(store, info);
		await this.shelf.write(slug, store);
		return info;
	}

	/** A new name, and a new slug when the old one no longer spells the name. */
	async rename(slug: string, name: string): Promise<SnapshotInfo> {
		const store = await this.shelf.read(slug);
		const prev = readInfo(store, slug);
		const next = name.trim() || prev.name;
		const taken = new Set((await this.shelf.slugs()).filter((id) => id !== slug));
		const info: SnapshotInfo = { ...prev, name: next, slug: uniqueSlug(taken, slugify(next)) };
		stamp(store, info);
		await this.shelf.write(info.slug, store);
		if (info.slug !== slug) await this.shelf.remove(slug);
		return info;
	}

	async remove(slug: string): Promise<void> {
		await this.shelf.remove(slug);
	}

	/** Load into a cabinet that already has the same devices. One saved before `state` was recorded gets it worked out here. */
	async load(slug: string, box: Snapshottable): Promise<SnapshotInfo> {
		const store = await this.shelf.read(slug);
		loadFrom(store, box);
		const info = readInfo(store, slug);
		const state = info.state ?? (await stateHash(store));
		return { ...info, ...(state ? { state } : {}) };
	}

	async exportZip(slug: string): Promise<{ name: string; bytes: Uint8Array }> {
		const store = await this.shelf.read(slug);
		const info = readInfo(store, slug);
		return { name: `${info.slug}.zip`, bytes: await packZip(store, "auto") };
	}

	/** A zip of one snapshot. A missing cartridge becomes `cartridge`, when one is given. */
	async importZip(bytes: Uint8Array, cartridge?: string): Promise<SnapshotInfo> {
		const store = await unpackZip(bytes);
		if (!store.has("SNAPSHOT.yml")) throw new Error("zip has no SNAPSHOT.yml");
		const info = readInfo(store, "snapshot");
		if (!info.cartridge && cartridge) info.cartridge = cartridge;
		info.slug = await this.freshSlug(slugify(info.slug || info.name));
		info.name = info.name || info.slug;
		stamp(store, info);
		await this.shelf.write(info.slug, store);
		return info;
	}

	private async freshSlug(base: string): Promise<string> {
		return uniqueSlug(new Set(await this.shelf.slugs()), base);
	}
}

export function slugify(name: string): string {
	const slug = name
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
	return slug || "snapshot";
}

function uniqueSlug(taken: Set<string>, base: string): string {
	if (!taken.has(base)) return base;
	for (let n = 2; ; n += 1) {
		const slug = `${base}-${n}`;
		if (!taken.has(slug)) return slug;
	}
}

function readInfo(store: MemoryStore, slug: string): SnapshotInfo {
	const doc = parse(store.text("SNAPSHOT.yml")) as {
		format?: string;
		id?: string;
		name?: string;
		slug?: string;
		cartridge?: string;
		time?: number;
		cycles?: number;
		entry?: string;
		state?: string;
		from?: SnapshotParent;
	};
	if (doc?.format !== "snapshot") throw new Error("not a snapshot");
	const picture = pictureOf(store);
	return {
		slug: String(doc.slug || slug),
		name: String(doc.name || doc.id || slug),
		cartridge: String(doc.cartridge ?? ""),
		time: typeof doc.time === "number" ? doc.time : 0,
		cycles: typeof doc.cycles === "number" ? doc.cycles : 0,
		...(doc.entry ? { entry: String(doc.entry) } : {}),
		...(picture ? { picture } : {}),
		...(doc.state ? { state: String(doc.state) } : {}),
		...(doc.from?.state ? { from: doc.from } : {}),
	};
}

function pictureOf(store: MemoryStore): string | undefined {
	for (const [file, type] of Object.entries(PICTURE_FILES)) {
		const bytes = store.get(file);
		if (!bytes) continue;
		let text = "";
		for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
		return `data:${type};base64,${btoa(text)}`;
	}
	return undefined;
}

function stamp(store: MemoryStore, info: SnapshotInfo): void {
	const doc = parse(store.text("SNAPSHOT.yml")) as Record<string, unknown>;
	store.put(
		"SNAPSHOT.yml",
		toYaml({ ...doc, id: info.slug, name: info.name, slug: info.slug, cartridge: info.cartridge, time: info.time, ...(info.entry ? { entry: info.entry } : {}), ...(info.state ? { state: info.state } : {}), ...(info.from ? { from: { ...info.from } } : {}) }),
	);
}
