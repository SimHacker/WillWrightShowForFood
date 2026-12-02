// The cgthree, Sun's unaccelerated 8-bit colour SBus frame buffer, 1152 by 900, after MAME's
// bus/sbus/cgthree.cpp with Don's patch: the FCode PROM (501-1415) at 0, the Bt458 at 0x400000,
// the video control block at 0x400010 (fbc.ts), and a byte a pixel at 0x800000, which MAME also
// maps at 0xbff800.

import { Bt458 } from "./bt458.js";
import { VideoControl, eachLane, readLanes } from "./fbc.js";
import type { SbusCard, SbusHost } from "./sbus.js";

export const CG3_WIDTH = 1152;
export const CG3_HEIGHT = 900;

export class Cgthree implements SbusCard {
	readonly level = 5;
	/** A byte a pixel, row by row. */
	readonly vram = new Uint8Array(0x100000);
	/** Rows written since the display last cleared them. */
	readonly dirty = new Uint8Array(CG3_HEIGHT);
	readonly fbc = new VideoControl(66);
	readonly dac = new Bt458();
	private readonly prom = new Int32Array(0x800 / 4).fill(-1);

	constructor(prom: Uint8Array) {
		for (let i = 0; i + 3 < prom.length && i < 0x800; i += 4) {
			this.prom[i >> 2] = (prom[i]! << 24) | (prom[i + 1]! << 16) | (prom[i + 2]! << 8) | prom[i + 3]!;
		}
	}

	get irq(): boolean {
		return this.fbc.irq;
	}

	attach(host: SbusHost): void {
		this.fbc.attach(host);
	}

	reset(): void {
		this.fbc.reset();
	}

	resume(): void {
		this.fbc.resume();
	}

	/** A 4 KB page that is entirely pixels, or null for the PROM, the RAMDAC and the control block. */
	framePage(offset: number): { vram: Uint8Array; index: number; dirty: Uint8Array; stride: number } | null {
		const page = offset & ~0xfff;
		let index = -1;
		if (page >= 0x800000 && page + 0x1000 <= 0x900000) index = page - 0x800000;
		else if (page >= 0xbff800 && page + 0x1000 <= 0xcff800) index = page - 0xbff800;
		if (index < 0) return null;
		return { vram: this.vram, index, dirty: this.dirty, stride: CG3_WIDTH };
	}

	private vramOffset(offset: number): number {
		if (offset >= 0x800000 && offset < 0x900000) return offset - 0x800000;
		if (offset >= 0xbff800 && offset < 0xcff800) return offset - 0xbff800;
		return -1;
	}

	read(offset: number, mask: number): number {
		if (offset < 0x800) return this.prom[offset >>> 2]!;
		const v = this.vramOffset(offset);
		if (v >= 0) {
			const m = this.vram;
			return (m[v]! << 24) | (m[v + 1]! << 16) | (m[v + 2]! << 8) | m[v + 3]!;
		}
		if (offset >= 0x400000 && offset < 0x400010) {
			const port = (offset >>> 2) & 3;
			return readLanes(mask, () => this.dac.read(port));
		}
		if (offset >= 0x400010 && offset < 0x400020) return readLanes(mask, (lane) => this.fbc.read((offset & 0xc) | lane));
		return 0;
	}

	write(offset: number, data: number, mask: number): void {
		const v = this.vramOffset(offset);
		if (v >= 0) {
			eachLane(data, mask, (lane, b) => (this.vram[v + lane] = b));
			const row = (v / CG3_WIDTH) | 0;
			if (row < CG3_HEIGHT) this.dirty[row] = 1;
			return;
		}
		if (offset >= 0x400000 && offset < 0x400010) {
			const port = (offset >>> 2) & 3;
			eachLane(data, mask, (_lane, b) => this.dac.write(port, b));
			return;
		}
		if (offset >= 0x400010 && offset < 0x400020) eachLane(data, mask, (lane, b) => this.fbc.write((offset & 0xc) | lane, b));
	}
}
