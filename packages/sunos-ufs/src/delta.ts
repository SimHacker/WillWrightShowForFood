// A delta is the sectors that differ from a base disk image: what the page's overlay logs, what a
// snapshot keeps in scsi/N/written.bin, and what one image has that another does not. Later
// layers win. Browser-safe.

import { type BlockDevice, SECTOR } from "./blocks.js";
import { Sha1 } from "./sha1.js";

export type Delta = Map<number, Uint8Array>;

/** The layers' sectors, a later layer's winning. */
export function compose(...layers: Iterable<[number, Uint8Array]>[]): Delta {
	const out: Delta = new Map();
	for (const layer of layers) for (const [lba, b] of layer) out.set(lba, b);
	return out;
}

/** [first sector, count] for each run of neighboring sectors, in order. */
export function runs(delta: ReadonlyMap<number, Uint8Array>): [number, number][] {
	const lbas = [...delta.keys()].sort((a, b) => a - b);
	const out: [number, number][] = [];
	for (const lba of lbas) {
		const last = out[out.length - 1];
		if (last && last[0] + last[1] === lba) last[1]++;
		else out.push([lba, 1]);
	}
	return out;
}

/** Writes the delta's sectors, a run at a time. */
export function applyDelta(dev: BlockDevice, delta: ReadonlyMap<number, Uint8Array>): void {
	for (const [start, n] of runs(delta)) {
		const buf = new Uint8Array(n * SECTOR);
		for (let i = 0; i < n; i++) buf.set(delta.get(start + i)!, i * SECTOR);
		if (!dev.write(start, buf)) throw new Error(`cannot write sectors ${start}+${n}`);
	}
}

/** The sectors where `next` differs from `base`; the two must be the same size. */
export function diffDevices(base: BlockDevice, next: BlockDevice, step = 2048): Delta {
	if (base.blocks !== next.blocks) throw new Error(`the images are ${base.blocks} and ${next.blocks} sectors`);
	const out: Delta = new Map();
	const a = new Uint8Array(step * SECTOR);
	const b = new Uint8Array(step * SECTOR);
	for (let lba = 0; lba < base.blocks; lba += step) {
		const n = Math.min(step, base.blocks - lba);
		if (!base.read(lba, n, a.subarray(0, n * SECTOR)) || !next.read(lba, n, b.subarray(0, n * SECTOR))) throw new Error(`cannot read sectors ${lba}+${n}`);
		for (let i = 0; i < n; i++) {
			const at = i * SECTOR;
			for (let k = at; k < at + SECTOR; k++)
				if (a[k] !== b[k]) {
					out.set(lba + i, b.slice(at, at + SECTOR));
					break;
				}
		}
	}
	return out;
}

/** The delta without the sectors that already hold what it would write. */
export function dropSame(base: BlockDevice, delta: ReadonlyMap<number, Uint8Array>): Delta {
	const out: Delta = new Map();
	const have = new Uint8Array(SECTOR);
	for (const [lba, b] of delta) {
		if (!base.read(lba, 1, have)) throw new Error(`cannot read sector ${lba}`);
		if (!same(have, b)) out.set(lba, b);
	}
	return out;
}

/** A snapshot's scsi/N/written.yml block list and written.bin, as a delta. */
export function fromWritten(blocks: readonly number[], bin: Uint8Array): Delta {
	if (bin.length !== blocks.length * SECTOR) throw new Error(`written.bin is ${bin.length} bytes for ${blocks.length} sectors`);
	return new Map(blocks.map((lba, i) => [lba, bin.subarray(i * SECTOR, (i + 1) * SECTOR)]));
}

/** The delta in a snapshot's form: sectors in order, and their bytes end to end. */
export function toWritten(delta: ReadonlyMap<number, Uint8Array>): { blocks: number[]; bin: Uint8Array } {
	const blocks = [...delta.keys()].sort((a, b) => a - b);
	const bin = new Uint8Array(blocks.length * SECTOR);
	blocks.forEach((lba, i) => bin.set(delta.get(lba)!, i * SECTOR));
	return { blocks, bin };
}

/** The sha1 of a whole device, read `step` sectors at a time. */
export function sha1Device(dev: BlockDevice, step = 2048): string {
	const h = new Sha1();
	const buf = new Uint8Array(step * SECTOR);
	for (let lba = 0; lba < dev.blocks; lba += step) {
		const n = Math.min(step, dev.blocks - lba);
		const part = buf.subarray(0, n * SECTOR);
		if (!dev.read(lba, n, part)) throw new Error(`cannot read sectors ${lba}+${n}`);
		h.update(part);
	}
	return h.hex();
}

function same(a: Uint8Array, b: Uint8Array): boolean {
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
	return true;
}
