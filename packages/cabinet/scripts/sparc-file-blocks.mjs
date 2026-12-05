// A disk image as a block device for the scripts that time or check the SPARCstation: read only,
// with every write kept in memory, so a run never changes the image.

import { fstatSync, openSync, readSync } from "node:fs";

export class FileBlocks {
	/** @param {string} path */
	constructor(path) {
		this.fd = openSync(path, "r");
		this.blocks = Math.floor(fstatSync(this.fd).size / 512);
		/** @type {Map<number, Uint8Array>} */
		this.overlay = new Map();
	}
	read(lba, count, into) {
		if (lba + count > this.blocks) return false;
		readSync(this.fd, into, 0, count * 512, lba * 512);
		for (let i = 0; i < count; i++) {
			const b = this.overlay.get(lba + i);
			if (b) into.set(b, i * 512);
		}
		return true;
	}
	write(lba, data) {
		const count = data.length / 512;
		if (lba + count > this.blocks) return false;
		for (let i = 0; i < count; i++) this.overlay.set(lba + i, data.slice(i * 512, (i + 1) * 512));
		return true;
	}
	writtenBlocks() {
		return this.overlay;
	}
	setWrittenBlocks(blocks) {
		this.overlay.clear();
		for (const [lba, b] of blocks) this.overlay.set(lba, b.slice());
	}
}
