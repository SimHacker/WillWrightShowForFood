// What sparc-prom.mjs and sparc-recipe.mjs share to run the sun4c under Node: disk images read
// through a file descriptor, the SBus frame buffer cards, disk sha1s, and screens as PNGs.

import { execFileSync } from "node:child_process";
import { closeSync, fstatSync, openSync, readSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";
import { createHash } from "node:crypto";
import { Bwtwo, BW2_WIDTH, BW2_HEIGHT, BW2_STRIDE } from "../dist/sparc/bwtwo.js";
import { Cgthree, CG3_WIDTH } from "../dist/sparc/cgthree.js";

/** A raw disk image read through a file descriptor. Writes stay in memory unless `writable`. */
export class FileBlocks {
	constructor(path, writable) {
		this.fd = openSync(path, writable ? "r+" : "r");
		this.blocks = Math.floor(fstatSync(this.fd).size / 512);
		this.writable = writable;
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
		if (this.writable) writeSync(this.fd, data, 0, data.length, lba * 512);
		else for (let i = 0; i < count; i++) this.overlay.set(lba + i, data.slice(i * 512, (i + 1) * 512));
		return true;
	}
	/** The blocks written since the image, for a snapshot. */
	writtenBlocks() {
		return this.overlay;
	}
	/** Replaces those blocks. */
	setWrittenBlocks(blocks) {
		this.overlay.clear();
		for (const [lba, b] of blocks) this.overlay.set(lba, b.slice());
	}
}

/** A frame buffer card by name, with its FCode PROM from roms/bwtwo.zip or roms/cgthree.zip in the work directory W. */
export function makeCard(name, W) {
	if (name === "bwtwo") return new Bwtwo(execFileSync("unzip", ["-p", join(W, "roms/bwtwo.zip"), "bw2_525-1081-01.bin"]));
	if (name === "cgthree") return new Cgthree(execFileSync("unzip", ["-p", join(W, "roms/cgthree.zip"), "sunw,501-1415.bin"]));
	throw new Error(`unknown frame buffer ${name}`);
}

/** A file's sha1, read 64 MB at a time. */
export function fileSha1(path) {
	const hash = createHash("sha1");
	const fd = openSync(path, "r");
	const buf = Buffer.alloc(64 << 20);
	for (let at = 0, n; (n = readSync(fd, buf, 0, buf.length, at)) > 0; at += n) hash.update(buf.subarray(0, n));
	closeSync(fd);
	return hash.digest("hex");
}

/** A screen as a PNG: 1-bit grayscale for the bwtwo, 8-bit with the color map for the cgthree. */
export function writeCardPng(file, fb) {
	const color = fb instanceof Cgthree;
	const stride = color ? CG3_WIDTH : BW2_STRIDE;
	const raw = Buffer.alloc(BW2_HEIGHT * (stride + 1));
	for (let y = 0; y < BW2_HEIGHT; y++) {
		const row = y * (stride + 1);
		if (color) raw.set(fb.vram.subarray(y * stride, (y + 1) * stride), row + 1);
		else
			for (let x = 0; x < stride; x++) {
				const off = y * stride + x;
				raw[row + 1 + x] = ~(fb.vram[off >> 2] >>> (24 - (off & 3) * 8)) & 0xff;
			}
	}
	const chunk = (type, data) => {
		const len = Buffer.alloc(4);
		len.writeUInt32BE(data.length);
		const td = Buffer.concat([Buffer.from(type), data]);
		const crc = Buffer.alloc(4);
		crc.writeUInt32BE(crc32(td));
		return Buffer.concat([len, td, crc]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(BW2_WIDTH, 0);
	ihdr.writeUInt32BE(BW2_HEIGHT, 4);
	ihdr[8] = color ? 8 : 1;
	ihdr[9] = color ? 3 : 0;
	const plte = color ? [chunk("PLTE", Buffer.from(fb.dac.colors))] : [];
	writeFileSync(
		file,
		Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), ...plte, chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]),
	);
}
