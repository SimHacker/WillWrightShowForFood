import type { Card } from "./plus.js";

/**
 * The Mockingboard, usually in slot 4: two 6522 VIAs, at `$Cn00` and `$Cn80`, each driving an
 * AY-3-8910 family sound chip, the first on the left and the second on the right. Port A of a
 * VIA is the AY's data bus. Port B bits 0-2 are its BC1, BDIR and RESET lines. The card has no
 * ROM: programs find it by watching a timer count.
 *
 * The timers are arithmetic on the bus cycle, so nothing runs between accesses but the cycle a
 * timer passes zero on, which the board is asked for through `due`. Sound is made afterwards,
 * from a log of register writes and their cycles. The speech chip some boards carried is absent.
 *
 * From the MOS 6522 and General Instrument AY-3-8910 data sheets.
 */

const T1 = 0x40;
const T2 = 0x20;
/** The bits each AY register keeps. */
const KEPT = [0xff, 0x0f, 0xff, 0x0f, 0xff, 0x0f, 0x1f, 0xff, 0x1f, 0x1f, 0x1f, 0xff, 0xff, 0x0f, 0xff, 0xff];
/** Sixteen volumes, 3 dB apart, the bottom one silent. */
const LEVEL = Float64Array.from({ length: 16 }, (_, v) => (v === 0 ? 0 : 2 ** ((v - 15) / 2)));
/** The AY divides its clock, the Apple's, by 8 before anything here counts. */
const TICK = 8;
const LOG_MAX = 1 << 16;

export type ViaState = {
	orb: number;
	ora: number;
	ddrb: number;
	ddra: number;
	acr: number;
	pcr: number;
	ifr: number;
	ier: number;
	latch1: number;
	load1: number;
	at1: number;
	armed1: boolean;
	latch2: number;
	load2: number;
	at2: number;
	armed2: boolean;
};
export type MockingboardState = { vias: ViaState[]; chips: { select: number; regs: number[] }[] };

/** An AY as the program sees it, its registers, and as the ear does, a tone at a time. */
class Ay {
	select = 0;
	readonly regs = new Uint8Array(16);
	/** The registers as of the sound made so far; `regs` runs ahead of them. */
	private readonly heard = new Uint8Array(16);
	private log: { cycle: number; reg: number; value: number }[] = [];
	private readonly count = [0, 0, 0];
	private readonly high = [0, 0, 0];
	private noiseCount = 0;
	private lfsr = 1;
	private envCount = 0;
	private envStep = 0;

	write(reg: number, value: number, cycle: number): void {
		this.regs[reg] = value & KEPT[reg]!;
		this.log.push({ cycle, reg, value: this.regs[reg]! });
		if (this.log.length > LOG_MAX) for (const w of this.log.splice(0, LOG_MAX >> 1)) this.hear(w.reg, w.value);
	}

	reset(cycle: number): void {
		this.select = 0;
		for (let r = 0; r < 16; r++) if (this.regs[r]) this.write(r, 0, cycle);
	}

	setState(s: { select: number; regs: number[] }): void {
		this.select = s.select;
		this.log = [];
		for (let r = 0; r < 16; r++) {
			this.regs[r] = (s.regs[r] ?? 0) & KEPT[r]!;
			this.hear(r, this.regs[r]!);
		}
	}

	/** Whether any channel is turned up. */
	get loud(): boolean {
		return ((this.regs[8]! | this.regs[9]! | this.regs[10]!) & 0x1f) !== 0;
	}

	private hear(reg: number, value: number): void {
		this.heard[reg] = value;
		if (reg === 13) this.envStep = this.envCount = 0;
	}

	/** Take the writes up to now without making sound. */
	skip(): void {
		for (const w of this.log) this.hear(w.reg, w.value);
		this.log = [];
	}

	/** Fill `out[0..n)` with the sound from cycle `start` to `end`, 0 to 1. */
	render(out: Float32Array, n: number, start: number, end: number): void {
		let at = 0;
		let cycle = start;
		let level = this.level();
		for (let s = 0; s < n; s++) {
			const stop = start + ((s + 1) * (end - start)) / n;
			let sum = 0;
			let ticks = 0;
			while (cycle < stop) {
				while (at < this.log.length && this.log[at]!.cycle <= cycle) {
					const w = this.log[at++]!;
					this.hear(w.reg, w.value);
				}
				this.tick();
				level = this.level();
				sum += level;
				ticks++;
				cycle += TICK;
			}
			out[s] = ticks ? sum / ticks : level;
		}
		this.log.splice(0, at);
	}

	private tick(): void {
		const r = this.heard;
		for (let c = 0; c < 3; c++) {
			const period = r[c * 2]! | (r[c * 2 + 1]! << 8) || 1;
			if (++this.count[c]! >= period) {
				this.count[c] = 0;
				this.high[c]! ^= 1;
			}
		}
		if (++this.noiseCount >= (r[6]! || 1) * 2) {
			this.noiseCount = 0;
			this.lfsr = (this.lfsr >> 1) | (((this.lfsr ^ (this.lfsr >> 3)) & 1) << 16);
		}
		if (++this.envCount >= (r[11]! | (r[12]! << 8) || 1) * 2) {
			this.envCount = 0;
			// Past the second ramp the pattern repeats every two.
			if (++this.envStep >= 48) this.envStep = 16;
		}
	}

	/** R13: bit 3 continue, 2 attack, 1 alternate, 0 hold. */
	private envelope(): number {
		const shape = this.heard[13]!;
		const up = (shape & 4) !== 0;
		const ramp = this.envStep >> 4;
		const step = this.envStep & 15;
		if (ramp === 0) return up ? step : 15 - step;
		if ((shape & 8) === 0) return 0;
		if (shape & 1) return up !== ((shape & 2) !== 0) ? 15 : 0;
		const rising = shape & 2 ? up !== ((ramp & 1) !== 0) : up;
		return rising ? step : 15 - step;
	}

	private level(): number {
		const r = this.heard;
		const mixer = r[7]!;
		let sum = 0;
		for (let c = 0; c < 3; c++) {
			const volume = r[8 + c]!;
			if (volume === 0) continue;
			const tone = this.high[c]! | ((mixer >> c) & 1);
			const noise = (this.lfsr & 1) | ((mixer >> (3 + c)) & 1);
			if (tone & noise) sum += LEVEL[volume & 16 ? this.envelope() : volume]!;
		}
		return sum / 3;
	}
}

class Via {
	orb = 0;
	ora = 0;
	ddrb = 0;
	ddra = 0;
	acr = 0;
	pcr = 0;
	ifr = 0;
	ier = 0;
	/** A timer holds `load` at cycle `at` and loses one a cycle; it passes zero at `at + load + 1`. */
	latch1 = 0xffff;
	load1 = 0xffff;
	at1 = 0;
	armed1 = false;
	latch2 = 0;
	load2 = 0xffff;
	at2 = 0;
	armed2 = false;

	constructor(readonly ay: Ay) {}

	get irq(): boolean {
		return (this.ifr & this.ier & 0x7f) !== 0;
	}

	reset(cycle: number): void {
		this.orb = this.ora = this.ddrb = this.ddra = this.acr = this.pcr = this.ifr = this.ier = 0;
		this.armed1 = this.armed2 = false;
		this.ay.reset(cycle);
	}

	state(): ViaState {
		const { orb, ora, ddrb, ddra, acr, pcr, ifr, ier, latch1, load1, at1, armed1, latch2, load2, at2, armed2 } = this;
		return { orb, ora, ddrb, ddra, acr, pcr, ifr, ier, latch1, load1, at1, armed1, latch2, load2, at2, armed2 };
	}

	due(): number {
		return Math.min(this.armed1 ? this.at1 + this.load1 + 1 : Infinity, this.armed2 ? this.at2 + this.load2 + 1 : Infinity);
	}

	event(cycle: number): void {
		if (this.armed1 && cycle > this.at1 + this.load1) {
			this.ifr |= T1;
			if (this.acr & 0x40) this.reload(cycle);
			else this.armed1 = false;
		}
		if (this.armed2 && cycle > this.at2 + this.load2) {
			this.ifr |= T2;
			this.armed2 = false;
		}
	}

	/** Timer 1 takes its latch again the cycle after it passes zero, in both modes. */
	private reload(cycle: number): void {
		while (cycle > this.at1 + this.load1) {
			this.at1 += this.load1 + 2;
			this.load1 = this.latch1;
		}
	}

	private count1(cycle: number): number {
		if (cycle > this.at1 + this.load1 + 1) this.reload(cycle);
		return (this.load1 - (cycle - this.at1)) & 0xffff;
	}

	private count2(cycle: number): number {
		return (this.load2 - (cycle - this.at2)) & 0xffff;
	}

	/** Port A's pins: what the program drives, and the AY's byte or a pull-up on the rest. */
	private portA(): number {
		const lines = this.orb & this.ddrb & 7;
		const pins = lines === 5 ? this.ay.regs[this.ay.select & 15]! : 0xff;
		return (this.ora & this.ddra) | (pins & ~this.ddra);
	}

	/** BDIR and BC1: 1 read, 2 write, 3 latch the register number. RESET is low when 0. */
	private strobe(cycle: number): void {
		const lines = this.orb & this.ddrb & 7;
		if ((lines & 4) === 0) {
			if (this.ddrb & 4) this.ay.reset(cycle);
			return;
		}
		const data = this.portA();
		if (lines === 7) this.ay.select = data;
		else if (lines === 6 && this.ay.select < 16) this.ay.write(this.ay.select, data, cycle);
	}

	read(reg: number, cycle: number): number {
		switch (reg) {
			case 0: return (this.orb & this.ddrb) | (0xff & ~this.ddrb);
			case 1:
			case 15: return this.portA();
			case 2: return this.ddrb;
			case 3: return this.ddra;
			case 4: this.ifr &= ~T1; return this.count1(cycle) & 0xff;
			case 5: return this.count1(cycle) >> 8;
			case 6: return this.latch1 & 0xff;
			case 7: return this.latch1 >> 8;
			case 8: this.ifr &= ~T2; return this.count2(cycle) & 0xff;
			case 9: return this.count2(cycle) >> 8;
			case 11: return this.acr;
			case 12: return this.pcr;
			case 13: return this.ifr | (this.irq ? 0x80 : 0);
			case 14: return this.ier | 0x80;
			default: return 0;
		}
	}

	write(reg: number, value: number, cycle: number): void {
		switch (reg) {
			case 0: this.orb = value; this.strobe(cycle); break;
			case 1:
			case 15: this.ora = value; break;
			case 2: this.ddrb = value; break;
			case 3: this.ddra = value; break;
			case 4:
			case 6: this.count1(cycle); this.latch1 = (this.latch1 & 0xff00) | value; break;
			case 5:
				this.latch1 = (this.latch1 & 0xff) | (value << 8);
				this.load1 = this.latch1;
				this.at1 = cycle + 1;
				this.armed1 = true;
				this.ifr &= ~T1;
				break;
			case 7: this.count1(cycle); this.latch1 = (this.latch1 & 0xff) | (value << 8); this.ifr &= ~T1; break;
			case 8: this.latch2 = value; break;
			case 9:
				this.load2 = this.latch2 | (value << 8);
				this.at2 = cycle + 1;
				this.armed2 = true;
				this.ifr &= ~T2;
				break;
			case 11: this.acr = value; break;
			case 12: this.pcr = value; break;
			case 13: this.ifr &= ~value & 0x7f; break;
			case 14: this.ier = value & 0x80 ? this.ier | (value & 0x7f) : this.ier & ~value & 0x7f; break;
		}
	}
}

export class Mockingboard implements Card {
	readonly chips = [new Ay(), new Ay()] as const;
	private readonly vias = [new Via(this.chips[0]), new Via(this.chips[1])] as const;
	private last = 0;

	get irq(): boolean {
		return this.vias[0].irq || this.vias[1].irq;
	}

	/** Whether either chip has a channel turned up. */
	get loud(): boolean {
		return this.chips[0].loud || this.chips[1].loud;
	}

	due(): number {
		return Math.min(this.vias[0].due(), this.vias[1].due());
	}

	event(cycles: number): void {
		this.last = cycles;
		this.vias[0].event(cycles);
		this.vias[1].event(cycles);
	}

	readPage(offset: number, cycles: number): number {
		this.last = cycles;
		return this.vias[(offset >> 7) as 0 | 1].read(offset & 15, cycles);
	}

	writePage(offset: number, value: number, cycles: number): void {
		this.last = cycles;
		this.vias[(offset >> 7) as 0 | 1].write(offset & 15, value, cycles);
	}

	reset(): void {
		for (const via of this.vias) via.reset(this.last);
	}

	/** The sound from cycle `start` to `end`, 0 to 1, the first chip in `left`. */
	render(left: Float32Array, right: Float32Array, n: number, start: number, end: number): void {
		this.chips[0].render(left, n, start, end);
		this.chips[1].render(right, n, start, end);
	}

	/** Time passed unheard: take the register writes and make nothing. */
	skip(): void {
		for (const chip of this.chips) chip.skip();
	}

	state(): MockingboardState {
		return { vias: this.vias.map((v) => v.state()), chips: this.chips.map((c) => ({ select: c.select, regs: [...c.regs] })) };
	}

	setState(s: MockingboardState): void {
		this.vias.forEach((via, i) => Object.assign(via, s.vias[i]));
		this.chips.forEach((chip, i) => chip.setState(s.chips[i]!));
	}
}
