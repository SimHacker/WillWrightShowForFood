/**
 * The MOS 6526 CIA, two of which are the C64's timers and ports. CIA 1 ($DC00) scans the
 * keyboard and reads the joysticks, and its timer A is the KERNAL's sixtieth-of-a-second IRQ.
 * CIA 2 ($DD00) picks the VIC-II's bank and drives the serial bus, and its interrupt is the NMI.
 *
 * Written from MOS's 6526 data sheet and the behavior the Lorenz CIA tests and VICE document:
 * a timer counts down each cycle it runs, from its latch through 0, and on the cycle after 0 it
 * underflows: it reloads from the latch, sets its interrupt flag, and in one-shot mode stops.
 * So a latch of N gives a period of N + 1 cycles. Stage 1 of KORZ-C64.md; the cycle of delay a
 * real CIA puts between an underflow and its IRQ line, and the serial shift register, come with
 * the Lorenz tests in stage 4.
 */

/** What pulls a port's pins low from outside (0 bits), given what the CIA itself drives: a wired AND with its own outputs. */
export type PortIn = (port: 0 | 1, driven: number) => number;

export type CiaState = {
	pra: number;
	prb: number;
	ddra: number;
	ddrb: number;
	ta: number;
	tb: number;
	latchA: number;
	latchB: number;
	cra: number;
	crb: number;
	icr: number;
	mask: number;
	tod: number[];
	alarm: number[];
};

export class Cia {
	pra = 0;
	prb = 0;
	ddra = 0;
	ddrb = 0;
	ta = 0xffff;
	tb = 0xffff;
	latchA = 0xffff;
	latchB = 0xffff;
	cra = 0;
	crb = 0;
	/** The interrupt flags that have happened, bits 0–4: TA, TB, TOD alarm, serial, FLAG. */
	icr = 0;
	mask = 0;
	/** Tenths, seconds, minutes, hours (bit 7 PM), in BCD, as the registers hold them. */
	tod = [0, 0, 0, 1];
	alarm = [0, 0, 0, 0];
	/** Reading the hours latches the clock until the tenths are read; writing hours stops it until tenths are written. */
	private todLatch: number[] | null = null;
	private todStopped = false;
	private todTicks = 0;
	/** The pins, read when a port is read. */
	portIn: PortIn = () => 0xff;

	/** The IRQ output: a flag happened that the mask lets through. */
	get irq(): boolean {
		return (this.icr & this.mask) !== 0;
	}

	reset(): void {
		this.pra = this.prb = this.ddra = this.ddrb = 0;
		this.ta = this.tb = this.latchA = this.latchB = 0xffff;
		this.cra = this.crb = this.icr = this.mask = 0;
		this.todLatch = null;
		this.todStopped = false;
	}

	/** One φ2 cycle. */
	tick(): void {
		let underA = false;
		if (this.cra & 1 && !(this.cra & 0x20)) {
			if (this.ta === 0) {
				underA = true;
				this.ta = this.latchA;
				this.icr |= 1;
				if (this.cra & 8) this.cra &= ~1;
			} else this.ta--;
		}
		if (this.crb & 1) {
			const source = (this.crb >> 5) & 3;
			// 0: every cycle; 2 and 3: timer A's underflows (with CNT high, which it is here).
			const count = source === 0 || ((source & 2) !== 0 && underA);
			if (count) {
				if (this.tb === 0) {
					this.tb = this.latchB;
					this.icr |= 2;
					if (this.crb & 8) this.crb &= ~1;
				} else this.tb--;
			}
		}
	}

	/**
	 * The TOD input, the mains: the board pulses it every frame, 50 times a second on a PAL C64,
	 * and the CIA divides it down to tenths.
	 */
	todPulse(): void {
		if (this.todStopped) return;
		// CRA bit 7 says the mains is 50 Hz, five pulses a tenth; else 60, six. A PAL C64 is 50 Hz, so
		// set for 60 its clock runs slow, as a real one does.
		const per = this.cra & 0x80 ? 5 : 6;
		if (++this.todTicks < per) return;
		this.todTicks = 0;
		const t = this.tod as [number, number, number, number];
		const inc = (bcd: number, top: number): [number, boolean] => {
			let lo = (bcd & 15) + 1;
			let hi = bcd >> 4;
			if (lo > 9) (lo = 0), hi++;
			const v = (hi << 4) | lo;
			return v > top ? [0, true] : [v, false];
		};
		let carry: boolean;
		[t[0], carry] = t[0] >= 9 ? [0, true] : [t[0] + 1, false];
		if (carry) [t[1], carry] = inc(t[1], 0x59);
		if (carry) [t[2], carry] = inc(t[2], 0x59);
		if (carry) {
			const pm = t[3] & 0x80;
			let h = t[3] & 0x1f;
			if (h === 0x11) t[3] = (pm ^ 0x80) | 0x12;
			else if (h === 0x12) t[3] = pm | 0x01;
			else {
				[h] = inc(h, 0x12);
				t[3] = pm | h;
			}
		}
		if (t.every((v, i) => v === this.alarm[i])) this.icr |= 4;
	}

	/** A register, without side effects: what a read would return. */
	peek(reg: number): number {
		switch (reg & 15) {
			// A pin reads low when the CIA drives it low or something outside pulls it low: the
			// joystick on CIA 1's port A pulls down even the lines the keyboard scan drives high.
			case 0: return (this.pra | ~this.ddra) & this.portIn(0, this.pra | ~this.ddra) & 0xff;
			case 1: return (this.prb | ~this.ddrb) & this.portIn(1, this.prb | ~this.ddrb) & 0xff;
			case 2: return this.ddra;
			case 3: return this.ddrb;
			case 4: return this.ta & 0xff;
			case 5: return this.ta >> 8;
			case 6: return this.tb & 0xff;
			case 7: return this.tb >> 8;
			case 8: case 9: case 10: case 11: return (this.todLatch ?? this.tod)[(reg & 15) - 8] ?? 0;
			case 12: return 0;
			case 13: return this.icr | (this.irq ? 0x80 : 0);
			case 14: return this.cra & ~0x10;
			default: return this.crb & ~0x10;
		}
	}

	read(reg: number): number {
		const r = reg & 15;
		const v = this.peek(r);
		if (r === 13) this.icr = 0;
		else if (r === 11) this.todLatch = [...this.tod];
		else if (r === 8) this.todLatch = null;
		return v;
	}

	write(reg: number, value: number): void {
		const v = value & 0xff;
		switch (reg & 15) {
			case 0: this.pra = v; break;
			case 1: this.prb = v; break;
			case 2: this.ddra = v; break;
			case 3: this.ddrb = v; break;
			case 4: this.latchA = (this.latchA & 0xff00) | v; break;
			case 5:
				this.latchA = (this.latchA & 0xff) | (v << 8);
				if (!(this.cra & 1)) this.ta = this.latchA;
				break;
			case 6: this.latchB = (this.latchB & 0xff00) | v; break;
			case 7:
				this.latchB = (this.latchB & 0xff) | (v << 8);
				if (!(this.crb & 1)) this.tb = this.latchB;
				break;
			case 8: case 9: case 10: case 11: {
				const i = (reg & 15) - 8;
				const target = this.crb & 0x80 ? this.alarm : this.tod;
				target[i] = i === 0 ? v & 15 : i === 3 ? v & 0x9f : v & 0x7f;
				if (target === this.tod) {
					if (i === 3) this.todStopped = true;
					if (i === 0) this.todStopped = false;
				}
				break;
			}
			case 12: break;
			case 13:
				if (v & 0x80) this.mask |= v & 0x1f;
				else this.mask &= ~(v & 0x1f);
				break;
			case 14:
				if (v & 0x10) this.ta = this.latchA;
				this.cra = v & ~0x10;
				break;
			default:
				if (v & 0x10) this.tb = this.latchB;
				this.crb = v & ~0x10;
		}
	}

	state(): CiaState {
		const { pra, prb, ddra, ddrb, ta, tb, latchA, latchB, cra, crb, icr, mask } = this;
		return { pra, prb, ddra, ddrb, ta, tb, latchA, latchB, cra, crb, icr, mask, tod: [...this.tod], alarm: [...this.alarm] };
	}

	restore(s: CiaState): void {
		Object.assign(this, { ...s, tod: [...s.tod], alarm: [...s.alarm] });
	}
}
