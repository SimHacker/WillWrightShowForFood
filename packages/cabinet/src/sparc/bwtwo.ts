// The bwtwo, Sun's monochrome SBus frame buffer: 1152 by 900 at one bit a pixel, a set bit black.
// The layout is MAME's bus/sbus/bwtwo.cpp: the FCode PROM at 0, the video control registers at
// 0x400000, video memory at 0x800000. MAME leaves the registers unimplemented; here the video
// control block at 0x400010 works as on the cgthree (fbc.ts).

import { VideoControl, eachLane, readLanes } from "./fbc.js";
import type { SbusCard, SbusHost } from "./sbus.js";

export const BW2_WIDTH = 1152;
export const BW2_HEIGHT = 900;
/** Bytes in a row of pixels. */
export const BW2_STRIDE = BW2_WIDTH / 8;

export class Bwtwo implements SbusCard {
	readonly level = 5;
	/** Video memory as big-endian words: bit 31 of word 0 is the top left pixel. */
	readonly vram = new Int32Array(0x100000 / 4);
	/** Rows written since the display last cleared them. */
	readonly dirty = new Uint8Array(BW2_HEIGHT);
	readonly fbc = new VideoControl(72);
	private readonly prom = new Int32Array(0x8000 / 4).fill(-1);

	constructor(prom: Uint8Array) {
		for (let i = 0; i + 3 < prom.length && i < 0x8000; i += 4) {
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

	read(offset: number, mask: number): number {
		if (offset < 0x8000) return this.prom[offset >>> 2]!;
		if (offset >= 0x800000 && offset < 0x900000) return this.vram[(offset - 0x800000) >>> 2]!;
		if (offset >= 0x400010 && offset < 0x400020) return readLanes(mask, (lane) => this.fbc.read((offset & 0xc) | lane));
		return 0;
	}

	write(offset: number, data: number, mask: number): void {
		if (offset >= 0x800000 && offset < 0x900000) {
			const w = (offset - 0x800000) >>> 2;
			this.vram[w] = (this.vram[w]! & ~mask) | (data & mask);
			const row = ((w << 2) / BW2_STRIDE) | 0;
			if (row < BW2_HEIGHT) this.dirty[row] = 1;
			return;
		}
		if (offset >= 0x400010 && offset < 0x400020) eachLane(data, mask, (lane, b) => this.fbc.write((offset & 0xc) | lane, b));
	}
}
