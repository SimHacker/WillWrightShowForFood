// The disks in a cabinet SPARCstation snapshot (packages/cabinet/src/sparc/snapshot.ts). Each SCSI
// disk target N has scsi/N/sense.bin and, when the machine wrote to it, scsi/N/written.yml (the
// sector numbers) and scsi/N/written.bin (their bytes). Loading puts those sectors back over the
// disk image, so a snapshot only runs on the image it was saved against, plus its own writes.
//
// Flushing a snapshot moves its writes into a new image and leaves the snapshot without them,
// naming the image it now needs in scsi/N/disk.yml (the sha1, the file name, the sector count).
// The cabinet's loader does not read disk.yml; the tools and the page check it. Browser-safe.

import { type Delta, fromWritten, toWritten } from "./delta.js";
import { type ZipEntry, entryBytes, makeEntry, readZip, writeZip } from "./zip.js";

export interface DiskRef {
	sha1: string;
	/** The image's file name, as the page finds it under packs/sparc/. */
	name?: string;
	blocks: number;
}

export interface SnapshotDisk {
	/** The SCSI target. */
	id: number;
	/** Sectors, as SNAPSHOT.yml requires. */
	blocks: number | null;
	written: Delta;
	/** The image a flushed snapshot needs, from scsi/N/disk.yml. */
	disk: DiskRef | null;
}

export interface Snapshot {
	id: string;
	entries: ZipEntry[];
	disks: SnapshotDisk[];
}

const text = async (e: ZipEntry): Promise<string> => new TextDecoder().decode(await entryBytes(e));

export async function readSnapshot(bytes: Uint8Array): Promise<Snapshot> {
	const entries = readZip(bytes);
	const byName = new Map(entries.map((e) => [e.name, e]));
	const head = byName.get("SNAPSHOT.yml");
	if (!head) throw new Error("not a snapshot: no SNAPSHOT.yml");
	const yml = await text(head);
	if (!/^format: snapshot$/m.test(yml)) throw new Error("not a snapshot: SNAPSHOT.yml has no format: snapshot");
	const id = /^id: (.+)$/m.exec(yml)?.[1]?.trim() ?? "";
	const required = new Map<number, number>();
	for (const m of yml.matchAll(/-\s+blocks:\s*(\d+)\s*\n\s+id:\s*(\d+)|-\s+id:\s*(\d+)\s*\n\s+blocks:\s*(\d+)/g)) {
		if (m[1]) required.set(Number(m[2]), Number(m[1]));
		else required.set(Number(m[3]), Number(m[4]));
	}
	const disks: SnapshotDisk[] = [];
	for (const e of entries) {
		const m = /^scsi\/(\d+)\/sense\.bin$/.exec(e.name);
		if (!m) continue;
		const n = Number(m[1]);
		const list = byName.get(`scsi/${n}/written.yml`);
		const bin = byName.get(`scsi/${n}/written.bin`);
		let written: Delta = new Map();
		if (list && bin) {
			const y = await text(list);
			if (!/^bytes: 512$/m.test(y)) throw new Error(`scsi/${n}/written.yml is not in 512-byte sectors`);
			const at = y.indexOf("blocks:");
			const end = y.indexOf("bytes:", at);
			const nums = [...y.slice(at + 7, end > at ? end : undefined).matchAll(/\d+/g)].map((x) => Number(x[0]));
			written = fromWritten(nums, (await entryBytes(bin)).slice());
		} else if (list || bin) throw new Error(`scsi/${n} has only one of written.yml and written.bin`);
		const ref = byName.get(`scsi/${n}/disk.yml`);
		let disk: DiskRef | null = null;
		if (ref) {
			const y = await text(ref);
			const sha = /^sha1: ([0-9a-f]{40})$/m.exec(y)?.[1];
			const blocks = Number(/^blocks: (\d+)$/m.exec(y)?.[1]);
			if (!sha || !blocks) throw new Error(`scsi/${n}/disk.yml needs sha1 and blocks`);
			const name = /^name: (.+)$/m.exec(y)?.[1]?.trim();
			disk = { sha1: sha, blocks, ...(name ? { name } : {}) };
		}
		disks.push({ id: n, blocks: required.get(n) ?? null, written, disk });
	}
	return { id, entries, disks };
}

/** The snapshot with new writes for some disks, and the image each now needs (null to drop disk.yml). */
export async function rewriteSnapshot(s: Snapshot, changes: ReadonlyMap<number, { written: Delta; disk: DiskRef | null }>): Promise<Uint8Array> {
	const out: ZipEntry[] = [];
	const drop = (name: string): boolean => {
		const m = /^scsi\/(\d+)\/(written\.yml|written\.bin|disk\.yml)$/.exec(name);
		return !!m && changes.has(Number(m[1]));
	};
	for (const e of s.entries) {
		if (drop(e.name)) continue;
		out.push(e);
		const m = /^scsi\/(\d+)\/sense\.bin$/.exec(e.name);
		const c = m ? changes.get(Number(m[1])) : undefined;
		if (!m || !c) continue;
		const n = m[1];
		if (c.written.size) {
			const { blocks, bin } = toWritten(c.written);
			out.push(await makeEntry(`scsi/${n}/written.yml`, new TextEncoder().encode(`blocks:\n${blocks.map((b) => `  - ${b}\n`).join("")}bytes: 512\n`)));
			out.push(await makeEntry(`scsi/${n}/written.bin`, bin));
		}
		if (c.disk) {
			const d = c.disk;
			out.push(await makeEntry(`scsi/${n}/disk.yml`, new TextEncoder().encode(`sha1: ${d.sha1}\n${d.name ? `name: ${d.name}\n` : ""}blocks: ${d.blocks}\n`)));
		}
	}
	return writeZip(out);
}
