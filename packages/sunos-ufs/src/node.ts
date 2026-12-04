// Disk image files for Node. The images are sparse (an APFS or ext4 file with holes where the disk
// is zero), so a write of zeros over zeros is skipped rather than filling a hole.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, fstatSync, ftruncateSync, openSync, readFileSync, readSync, writeFileSync, writeSync } from "node:fs";
import { type BlockDevice, OverlayBlocks, SECTOR } from "./blocks.js";
import { copyImage } from "./image.js";
import { readOverlay, writeOverlay } from "./overlay.js";

export * from "./index.js";

/** A new image file of `blocks` sectors that reads as zeros and takes no space until written. */
export function createImage(path: string, blocks: number): FileBlocks {
	const fd = openSync(path, "wx");
	ftruncateSync(fd, blocks * SECTOR);
	closeSync(fd);
	return new FileBlocks(path, true);
}

/**
 * A copy of an image to write on. On APFS, btrfs or XFS it is a clone that shares the blocks until
 * they change, made by the system's cp: Node's own clone flag falls back to a copy that fills
 * every hole. Elsewhere only the sectors that are not zero are copied.
 */
export function cloneImage(from: string, to: string): FileBlocks {
	if (existsSync(to)) throw new Error(`${to} is already there`);
	const cp = process.platform === "darwin" ? ["-c", from, to] : process.platform === "linux" ? ["--reflink=auto", "--sparse=always", from, to] : null;
	if (cp && spawnSync("cp", cp, { stdio: "inherit" }).status === 0) return new FileBlocks(to, true);
	const src = new FileBlocks(from);
	const out = createImage(to, src.blocks);
	copyImage(src, out);
	src.close();
	return out;
}

export function sha1File(path: string): string {
	const h = createHash("sha1");
	const fd = openSync(path, "r");
	const buf = Buffer.alloc(8 << 20);
	try {
		for (let n; (n = readSync(fd, buf, 0, buf.length, null)) > 0; ) h.update(buf.subarray(0, n));
	} finally {
		closeSync(fd);
	}
	return h.digest("hex");
}

/** Writes `<path>.sha1` as the packs upload does, and returns the sum. */
export function writeSha1Sidecar(path: string): string {
	const sum = sha1File(path);
	writeFileSync(`${path}.sha1`, `${sum}\n`);
	return sum;
}

export class FileBlocks implements BlockDevice {
	private fd: number;
	readonly blocks: number;
	constructor(
		readonly path: string,
		readonly writable = false,
	) {
		this.fd = openSync(path, writable ? "r+" : "r");
		this.blocks = Math.floor(fstatSync(this.fd).size / SECTOR);
	}
	read(lba: number, count: number, into: Uint8Array): boolean {
		if (lba < 0 || lba + count > this.blocks) return false;
		const want = count * SECTOR;
		let got = 0;
		while (got < want) {
			const n = readSync(this.fd, into, got, want - got, lba * SECTOR + got);
			if (n <= 0) return false;
			got += n;
		}
		return true;
	}
	write(lba: number, data: Uint8Array): boolean {
		if (!this.writable) throw new Error(`${this.path} was opened read-only`);
		const n = data.length / SECTOR;
		if (lba < 0 || lba + n > this.blocks) return false;
		const old = new Uint8Array(SECTOR);
		for (let i = 0; i < n; ) {
			const sector = data.subarray(i * SECTOR, (i + 1) * SECTOR);
			if (isZero(sector)) {
				this.read(lba + i, 1, old);
				if (isZero(old)) {
					i++;
					continue;
				}
			}
			let j = i + 1;
			while (j < n && !isZero(data.subarray(j * SECTOR, (j + 1) * SECTOR))) j++;
			const run = data.subarray(i * SECTOR, j * SECTOR);
			for (let at = 0; at < run.length; ) at += writeSync(this.fd, run, at, run.length - at, (lba + i) * SECTOR + at);
			i = j;
		}
		return true;
	}
	close(): void {
		closeSync(this.fd);
	}
}

function isZero(b: Uint8Array): boolean {
	for (let i = 0; i < b.length; i++) if (b[i]) return false;
	return true;
}

/**
 * A disk image that is not written, with an overlay file of the page's kind: read from
 * `overlayPath` if it is there, and written back by save().
 */
export class OverlayFile extends OverlayBlocks {
	constructor(
		readonly image: FileBlocks,
		readonly overlayPath: string,
	) {
		super(image, existsSync(overlayPath) ? readOverlay(readFileSync(overlayPath)) : undefined);
	}
	save(): void {
		writeFileSync(this.overlayPath, writeOverlay(this.writtenBlocks()));
	}
}
