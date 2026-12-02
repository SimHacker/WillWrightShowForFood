// The bwtwo, Sun's monochrome SBus frame buffer: 1152 by 900 at one bit a pixel, a set bit black.
// The layout is MAME's bus/sbus/bwtwo.cpp: the FCode PROM at 0, the video control registers at
// 0x400000, video memory at 0x800000. MAME leaves the registers unimplemented; here the control
// and status bytes at 0x400010 work as Don's cgthree patch for MAME has them, with the vertical
// retrace interrupt the SunOS drivers wait on.

import type { SbusCard, SbusHost } from "./sbus.js";

export const BW2_WIDTH = 1152;
export const BW2_HEIGHT = 900;
/** Bytes in a row of pixels. */
export const BW2_STRIDE = BW2_WIDTH / 8;

const FBC_CTRL = 0x10;
const FBC_STATUS = 0x11;
const CTRL_IENAB = 0x80;
const STAT_INTR = 0x80;
const REFRESH_HZ = 72;

export class Bwtwo implements SbusCard {
	readonly level = 5;
	irq = false;
	/** Video memory as big-endian words: bit 31 of word 0 is the top left pixel. */
	readonly vram = new Int32Array(0x100000 / 4);
	/** Rows written since the display last cleared them. */
	readonly dirty = new Uint8Array(BW2_HEIGHT);
	readonly regs = new Uint8Array(32);
	private readonly prom = new Int32Array(0x8000 / 4).fill(-1);
	private host: SbusHost | null = null;
	private frame = 0;

	constructor(prom: Uint8Array) {
		for (let i = 0; i + 3 < prom.length && i < 0x8000; i += 4) {
			this.prom[i >> 2] = (prom[i]! << 24) | (prom[i + 1]! << 16) | (prom[i + 2]! << 8) | prom[i + 3]!;
		}
	}

	attach(host: SbusHost): void {
		this.host = host;
	}

	reset(): void {
		this.regs.fill(0);
		this.irq = false;
		this.host?.irq();
		if (this.host) {
			const frame = ++this.frame;
			const period = this.host.clock / REFRESH_HZ;
			const vblank = (): void => {
				if (frame !== this.frame || !this.host) return;
				if (this.regs[FBC_CTRL]! & CTRL_IENAB && !this.irq) {
					this.regs[FBC_STATUS]! |= STAT_INTR;
					this.irq = true;
					this.host.irq();
				}
				this.host.at(this.host.now() + period, vblank);
			};
			this.host.at(this.host.now() + period, vblank);
		}
	}

	read(offset: number, mask: number): number {
		if (offset < 0x8000) return this.prom[offset >>> 2]!;
		if (offset >= 0x800000 && offset < 0x900000) return this.vram[(offset - 0x800000) >>> 2]!;
		if (offset >= 0x400000 && offset < 0x400020) {
			const r = offset & 0x1c;
			let v = 0;
			for (let lane = 0; lane < 4; lane++) if (mask & (0xff000000 >>> (lane * 8))) v |= this.regs[r + lane]! << (24 - lane * 8);
			return v;
		}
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
		if (offset >= 0x400000 && offset < 0x400020) {
			const r = offset & 0x1c;
			for (let lane = 0; lane < 4; lane++) {
				if (!(mask & (0xff000000 >>> (lane * 8)))) continue;
				this.regWrite(r + lane, (data >>> (24 - lane * 8)) & 0xff);
			}
		}
	}

	private regWrite(r: number, b: number): void {
		switch (r) {
			case FBC_CTRL:
				this.regs[r] = b;
				if (!(b & CTRL_IENAB)) this.clearIrq();
				return;
			case FBC_STATUS:
				this.clearIrq();
				return;
		}
		this.regs[r] = b;
	}

	private clearIrq(): void {
		this.regs[FBC_STATUS]! &= ~STAT_INTR;
		if (this.irq) {
			this.irq = false;
			this.host?.irq();
		}
	}

	/** Video enable, bit 6 of the control register. */
	get enabled(): boolean {
		return (this.regs[FBC_CTRL]! & 0x40) !== 0;
	}
}
