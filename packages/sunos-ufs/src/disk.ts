// A whole Sun disk: its label, and the file systems on it found by their superblocks and named by
// where SunOS last mounted them, so "/usr/local/bin" goes to the partition mounted on /usr. A
// device with no label and a file system from its first block, as Sun's UFS CDs are (NeWSprint
// 2.5), is one file system on partition c, mounted on /.

import type { BlockDevice } from "./blocks.js";
import { LETTERS, type SunLabel, partitionDevice, readLabel } from "./label.js";
import { Ufs } from "./ufs.js";

export interface Mounted {
	letter: string;
	/** From the root's /etc/fstab when there is one, else fs_fsmnt, else "/<letter>". "(b)" is in no fstab line and takes --part. */
	mount: string;
	fs: Ufs;
}

export class SunDisk {
	/** The disk's label, or null for a bare file system. */
	readonly label: SunLabel | null;
	readonly filesystems: Mounted[] = [];
	constructor(
		readonly dev: BlockDevice,
		readonly writable = false,
	) {
		let label: SunLabel | null = null;
		try {
			label = readLabel(dev);
		} catch (e) {
			let fs: Ufs;
			try {
				fs = new Ufs(dev, writable);
			} catch {
				throw e;
			}
			this.label = null;
			this.filesystems.push({ letter: "c", mount: "/", fs });
			return;
		}
		this.label = label;
		const starts = new Set<number>();
		for (const p of this.label.partitions) {
			if (!p || starts.has(p.start) || p.letter === "c") continue;
			let fs: Ufs;
			try {
				fs = new Ufs(partitionDevice(dev, this.label, p.letter), writable);
			} catch {
				continue;
			}
			starts.add(p.start);
			this.filesystems.push({ letter: p.letter, mount: fs.mountedOn || `/${p.letter}`, fs });
		}
		// The swap partition holds the installer's miniroot, which also says it was mounted on /.
		// When the root has an fstab, it says which partitions are what.
		const root = this.filesystems.find((m) => m.letter === "a" && m.mount === "/");
		const fstab = root?.fs.lookup("/etc/fstab", true);
		if (root && fstab != null) {
			const mounts = new Map<string, string>();
			for (const line of new TextDecoder("latin1").decode(root.fs.read(fstab)).split("\n")) {
				const m = /^\/dev\/sd\d+([a-h])\s+(\S+)\s+4\.2\b/.exec(line);
				if (m) mounts.set(m[1]!, m[2]!);
			}
			for (const m of this.filesystems) m.mount = mounts.get(m.letter) ?? `(${m.letter})`;
		}
	}

	partition(letter: string): Mounted {
		if (!LETTERS.includes(letter)) throw new Error(`no partition letter ${letter}`);
		const m = this.filesystems.find((x) => x.letter === letter);
		if (!m) throw new Error(`partition ${letter} holds no file system`);
		return m;
	}

	/** The file system a disk-wide path is on, and the path within it. */
	resolve(path: string, letter?: string): [Mounted, string] {
		if (letter) return [this.partition(letter), path];
		const clean = `/${path.split("/").filter(Boolean).join("/")}`;
		let best: Mounted | undefined;
		for (const m of this.filesystems) {
			if (!m.mount.startsWith("/")) continue;
			const at = m.mount === "/" ? "/" : `${m.mount}/`;
			if ((clean === m.mount || clean.startsWith(at)) && (!best || m.mount.length > best.mount.length)) best = m;
		}
		if (!best) throw new Error(`${path}: on no file system of this disk`);
		const rest = best.mount === "/" ? clean : clean.slice(best.mount.length) || "/";
		return [best, rest];
	}
}
