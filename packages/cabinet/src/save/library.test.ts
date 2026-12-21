import assert from "node:assert/strict";
import test from "node:test";
import { Cabinet } from "../cabinet.js";
import type { ByteStore } from "../plugins/titan-files.js";
import { Pdp7, pdp7 } from "../plugins/pdp7.js";
import { saveCabinet } from "./cabinet.js";
import { SnapshotLibrary } from "./library.js";
import { paperSvg } from "./picture.js";
import { ByteShelf, DirectoryShelf, type DirHandle, type FileHandle, MemoryShelf } from "./shelf.js";
import { MemoryStore } from "./store.js";
import { packZip, unpackZip } from "./zip.js";

function machine(word: number): { cpu: Pdp7; box: Cabinet } {
	const cpu = new Pdp7({ coreWords: 64 });
	cpu.write(0, pdp7.mr(pdp7.jmp, 0));
	cpu.write(3, word);
	cpu.pc = 0;
	const box = new Cabinet({ cpu });
	box.run(4);
	return { cpu, box };
}

class MapBytes implements ByteStore {
	private readonly map = new Map<string, string>();
	getItem(key: string): string | null {
		return this.map.get(key) ?? null;
	}
	setItem(key: string, value: string): void {
		this.map.set(key, value);
	}
	removeItem(key: string): void {
		this.map.delete(key);
	}
	get length(): number {
		return this.map.size;
	}
	key(index: number): string | null {
		return [...this.map.keys()][index] ?? null;
	}
}

class MemFile implements FileHandle {
	kind = "file";
	private bytes = new Uint8Array();
	async getFile(): Promise<{ arrayBuffer(): Promise<ArrayBuffer> }> {
		const copy = this.bytes.slice();
		return { arrayBuffer: async () => copy.buffer };
	}
	async createWritable(): Promise<{ write(data: Uint8Array): Promise<void>; close(): Promise<void> }> {
		const chunks: Uint8Array[] = [];
		return {
			write: async (data) => {
				chunks.push(data.slice());
			},
			close: async () => {
				const size = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
				const out = new Uint8Array(size);
				let at = 0;
				for (const chunk of chunks) {
					out.set(chunk, at);
					at += chunk.length;
				}
				this.bytes = out;
			},
		};
	}
}

class MemDir implements DirHandle {
	kind = "directory";
	private readonly kids = new Map<string, MemDir | MemFile>();
	async getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<DirHandle> {
		let child = this.kids.get(name);
		if (!child && options?.create) {
			child = new MemDir();
			this.kids.set(name, child);
		}
		if (!(child instanceof MemDir)) throw new Error(`not a directory: ${name}`);
		return child;
	}
	async getFileHandle(name: string, options?: { create?: boolean }): Promise<FileHandle> {
		let child = this.kids.get(name);
		if (!child && options?.create) {
			child = new MemFile();
			this.kids.set(name, child);
		}
		if (!(child instanceof MemFile)) throw new Error(`not a file: ${name}`);
		return child;
	}
	async removeEntry(name: string): Promise<void> {
		this.kids.delete(name);
	}
	async *entries(): AsyncGenerator<[string, { kind: string } & Partial<DirHandle & FileHandle>]> {
		for (const [name, child] of this.kids) yield [name, child];
	}
}

test("snapshots: create, rename, replace, load, and delete, per cartridge", async () => {
	const lib = new SnapshotLibrary(new MemoryShelf());
	const first = machine(0o111);
	const saved = await lib.create(first.box, { name: "Mid drawing", cartridge: "symelec" });
	assert.equal(saved.slug, "mid-drawing");
	assert.equal(saved.cycles, 4);
	const again = await lib.create(machine(0o222).box, { name: "Mid drawing", cartridge: "symelec" });
	assert.equal(again.slug, "mid-drawing-2");
	await lib.create(machine(0o333).box, { name: "At login", cartridge: "unix" });
	assert.deepEqual(
		(await lib.list("symelec")).map((row) => row.slug).sort(),
		["mid-drawing", "mid-drawing-2"],
	);

	const renamed = await lib.rename(saved.slug, "After lunch");
	assert.equal(renamed.slug, "after-lunch");
	assert.equal((await lib.list("symelec")).some((row) => row.slug === "mid-drawing"), false);

	const next = machine(0);
	await lib.load(renamed.slug, next.box);
	assert.equal(next.cpu.read(3), 0o111);
	assert.equal(next.box.cycles, 4);
	next.cpu.write(3, 0o444);
	next.box.run(2);
	const replaced = await lib.replace(renamed.slug, next.box);
	assert.equal(replaced.slug, renamed.slug);
	assert.equal(replaced.cycles, 6);
	const third = machine(0);
	await lib.load(renamed.slug, third.box);
	assert.equal(third.cpu.read(3), 0o444);

	await lib.remove(renamed.slug);
	assert.equal((await lib.list("symelec")).length, 1);
});

test("snapshots: a byte shelf and a directory shelf keep the same files", async () => {
	const live = machine(0o123);
	const memory = new SnapshotLibrary(new MemoryShelf());
	const saved = await memory.create(live.box, { name: "Held", cartridge: "duel" });
	const zip = await memory.exportZip(saved.slug);

	for (const shelf of [new ByteShelf(new MapBytes()), new DirectoryShelf(new MemDir())]) {
		const lib = new SnapshotLibrary(shelf);
		const imported = await lib.importZip(zip.bytes);
		assert.equal(imported.cartridge, "duel");
		assert.equal(imported.name, "Held");
		const box = machine(0).box;
		await lib.load(imported.slug, box);
		assert.equal(box.cpu.read(3), 0o123);
		const out = await lib.exportZip(imported.slug);
		const back = await unpackZip(out.bytes);
		const from = await unpackZip(zip.bytes);
		assert.equal(back.files.size, from.files.size);
		for (const [path, bytes] of from.files) assert.deepEqual(back.get(path), bytes);
	}
});

test("snapshots: the entry a snapshot was saved from stays with it, through rename, replace and a zip", async () => {
	const lib = new SnapshotLibrary(new MemoryShelf());
	const saved = await lib.create(machine(0o55).box, { name: "Welcome", cartridge: "sparc-newsws", entry: "simcity-hyperlook" });
	assert.equal(saved.entry, "simcity-hyperlook");
	const renamed = await lib.rename(saved.slug, "Welcome again");
	assert.equal(renamed.entry, "simcity-hyperlook");
	assert.equal((await lib.replace(renamed.slug, machine(0o56).box)).entry, "simcity-hyperlook");
	const zip = await lib.exportZip(renamed.slug);
	assert.equal((await new SnapshotLibrary(new MemoryShelf()).importZip(zip.bytes)).entry, "simcity-hyperlook");
	const plain = await lib.create(machine(0o57).box, { name: "Plain", cartridge: "sparc-newsws" });
	assert.equal("entry" in (await lib.info(plain.slug)), false);
});

test("snapshots: a deflated zip and a wrapping folder both load", async () => {
	const lib = new SnapshotLibrary(new MemoryShelf());
	const saved = await lib.create(machine(0o77).box, { name: "Flat", cartridge: "forth" });
	const plain = await lib.exportZip(saved.slug);
	const folder = new MemoryStore();
	const inner = await unpackZip(plain.bytes);
	for (const [path, bytes] of inner.files) folder.put(`flat/${path}`, bytes);
	const wrapped = await packZip(folder);
	const deflated = await packZip(inner, "deflate");
	for (const bytes of [wrapped, deflated]) {
		const imported = await lib.importZip(bytes);
		const box = machine(0).box;
		await lib.load(imported.slug, box);
		assert.equal(box.cpu.read(3), 0o77);
	}
});

test("a snapshot's PICTURE.svg comes back in its info as a data: URL", async () => {
	const { box } = machine(0o123);
	const lib = new SnapshotLibrary(new MemoryShelf());
	const svg = paperSvg(["(C1) diff(x^3,x);", "(D1) 3 X"]);
	const pictured = {
		cycles: box.cycles,
		saveSnapshot: (store: MemoryStore, id: string) => {
			saveCabinet(store, box, id);
			store.put("PICTURE.svg", svg);
		},
		loadSnapshot() {},
	};
	const info = await lib.create(pictured, { name: "macsyma", cartridge: "pdp10-its" });
	assert.equal(info.picture, undefined);
	const picture = (await lib.list())[0]?.picture ?? "";
	assert.ok(picture.startsWith("data:image/svg+xml;base64,"));
	const bytes = Uint8Array.from(atob(picture.split(",")[1] ?? ""), (c) => c.charCodeAt(0));
	assert.equal(new TextDecoder().decode(bytes), svg);
	const plain = await lib.create(box, { name: "bare", cartridge: "pdp10-its" });
	assert.equal((await lib.info(plain.slug)).picture, undefined);
});

test("a snapshot says which one it continued from, by a hash that renaming and zipping leave alone", async () => {
	const { cpu, box } = machine(0o1234);
	const lib = new SnapshotLibrary(new MemoryShelf());
	const first = await lib.create(box, { name: "First", cartridge: "demo" });
	const again = await lib.create(box, { name: "Same machine", cartridge: "demo" });
	assert.match(first.state!, /^[0-9a-f]{40}$/);
	assert.equal(again.state, first.state);
	assert.equal(first.from, undefined);
	cpu.write(3, 0o4321);
	const next = await lib.create(box, { name: "Next", cartridge: "demo", from: { state: first.state!, name: first.name } });
	assert.notEqual(next.state, first.state);
	const renamed = await lib.rename(next.slug, "Another name");
	const other = new SnapshotLibrary(new MemoryShelf());
	const came = await other.importZip((await lib.exportZip(renamed.slug)).bytes);
	assert.equal(came.state, next.state);
	assert.deepEqual(came.from, { state: first.state, name: "First" });
	assert.equal((await lib.replace(renamed.slug, box)).from, undefined);
});
