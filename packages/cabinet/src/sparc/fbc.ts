// The video control block of Sun's SBus frame buffers (struct fbcontrol after the DAC in NetBSD's
// bwtworeg.h and cgthreereg.h): control, status and timing bytes, and the vertical retrace
// interrupt the SunOS drivers wait on, as Don's cgthree patch for MAME has them. Byte 0 is
// control, byte 1 status.

import type { SbusHost } from "./sbus.js";

const CTRL = 0;
const STATUS = 1;
const CTRL_IENAB = 0x80;
const STAT_INTR = 0x80;

export class VideoControl {
	readonly regs = new Uint8Array(16);
	irq = false;
	/** The cycle the next retrace is due. */
	due = 0;
	private host: SbusHost | null = null;
	private frame = 0;

	constructor(private readonly refreshHz: number) {}

	attach(host: SbusHost): void {
		this.host = host;
	}

	reset(): void {
		this.regs.fill(0);
		this.setIrq(false);
		if (!this.host) return;
		this.frame++;
		this.scheduleAt(this.host.now() + this.host.clock / this.refreshHz);
	}

	/** The board dropped its event queue: the next retrace stays at `due`, and the registers stay. */
	resume(): void {
		if (!this.host) return;
		this.frame++;
		this.scheduleAt(this.due);
	}

	private scheduleAt(at: number): void {
		const host = this.host;
		if (!host) return;
		const frame = this.frame;
		this.due = at;
		const vblank = (): void => {
			if (frame !== this.frame) return;
			if (this.regs[CTRL]! & CTRL_IENAB) {
				this.regs[STATUS]! |= STAT_INTR;
				this.setIrq(true);
			}
			this.scheduleAt(host.now() + host.clock / this.refreshHz);
		};
		host.at(at, vblank);
	}

	read(r: number): number {
		return this.regs[r & 15]!;
	}

	write(r: number, b: number): void {
		r &= 15;
		if (r === CTRL) {
			this.regs[CTRL] = b;
			if (!(b & CTRL_IENAB)) this.clear();
		} else if (r === STATUS) this.clear();
		else this.regs[r] = b;
	}

	/** Video enable, bit 6 of the control register. */
	get enabled(): boolean {
		return (this.regs[CTRL]! & 0x40) !== 0;
	}

	private clear(): void {
		this.regs[STATUS]! &= ~STAT_INTR;
		this.setIrq(false);
	}

	private setIrq(on: boolean): void {
		if (on === this.irq) return;
		this.irq = on;
		this.host?.irq();
	}
}

/** Calls fn for each byte lane the mask selects, with the lane (0 the most significant) and its byte. */
export function eachLane(data: number, mask: number, fn: (lane: number, b: number) => void): void {
	for (let lane = 0; lane < 4; lane++) {
		const shift = 24 - lane * 8;
		if ((mask >>> shift) & 0xff) fn(lane, (data >>> shift) & 0xff);
	}
}

/** Assembles a word from the byte lanes the mask selects. */
export function readLanes(mask: number, fn: (lane: number) => number): number {
	let v = 0;
	for (let lane = 0; lane < 4; lane++) {
		const shift = 24 - lane * 8;
		if ((mask >>> shift) & 0xff) v |= (fn(lane) & 0xff) << shift;
	}
	return v;
}
