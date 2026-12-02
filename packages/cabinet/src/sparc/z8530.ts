// The Zilog Z8530 (Z85C30) serial communications controller, in asynchronous mode only: the
// registers, the receive FIFO, transmit timing and the interrupt logic that the PROM and the
// SunOS zs driver use. The sun4c has two: one for the keyboard (A) and mouse (B), one for
// ttya (A) and ttyb (B).

export interface SerialPort {
	/** A byte the SCC transmitted. */
	tx(byte: number): void;
}

const RR0_RX_AVAIL = 0x01;
const RR0_TX_EMPTY = 0x04;
const RR0_DCD = 0x08;
const RR0_CTS = 0x20;
const RR0_TX_UNDERRUN = 0x40;
const RR0_BREAK = 0x80;

// Interrupt-pending bits within a channel.
const IP_EXT = 1;
const IP_TX = 2;
const IP_RX = 4;

export class SccChannel {
	readonly wr = new Uint8Array(16);
	ptr = 0;
	rx: number[] = [];
	txEmpty = true;
	allSent = true;
	/** The cycle at which the byte in the shift register is out, or -1. */
	txDone = -1;
	txByte = 0;
	ip = 0;
	/** Receive interrupts on the first character only, until re-enabled (WR1 mode 1). */
	rxFirstArmed = true;
	/** The modem inputs: DCD, CTS, and a break on the line. */
	dcd = true;
	cts = true;
	brk = false;
	/** RR0's external/status bits as latched at the last reset of the external/status interrupt. */
	latched = 0;
	port: SerialPort | null = null;

	constructor(
		readonly scc: Z8530,
		readonly isA: boolean,
	) {
		this.reset();
	}

	reset(): void {
		this.wr.fill(0);
		this.wr[4] = 0x04;
		this.wr[11] = 0x08;
		this.wr[14] = 0x30;
		this.wr[15] = 0xf8;
		this.ptr = 0;
		this.rx = [];
		this.txEmpty = true;
		this.allSent = true;
		this.txDone = -1;
		this.ip = 0;
		this.rxFirstArmed = true;
		this.latched = this.status();
	}

	/** RR0's live external/status bits. */
	private status(): number {
		return (this.dcd ? RR0_DCD : 0) | (this.cts ? RR0_CTS : 0) | (this.brk ? RR0_BREAK : 0) | RR0_TX_UNDERRUN;
	}

	/** RR0: the modem bits are live, or as latched while an external/status interrupt is pending. */
	rr0(): number {
		const st = this.ip & IP_EXT ? this.latched : this.status();
		return (this.rx.length ? RR0_RX_AVAIL : 0) | (this.txEmpty ? RR0_TX_EMPTY : 0) | st;
	}

	/** The read registers; on the 85C30, RR4 to RR7 and the odd ones above 8 are images of others. */
	readControl(): number {
		const p = this.ptr;
		this.ptr = 0;
		switch (p) {
			case 0: case 4: return this.rr0();
			case 1: case 5: return (this.allSent ? 1 : 0) | 0x06;
			case 2: case 6: return this.isA ? this.scc.wr2 : this.scc.vector();
			case 3: case 7: return this.isA ? this.scc.rr3() : 0;
			case 8: return this.readData();
			case 9: case 13: return this.wr[13]!;
			case 12: return this.wr[12]!;
			case 10: case 14: return 0;
			case 11: case 15: return this.wr[15]!;
		}
		return 0;
	}

	writeControl(v: number): void {
		const p = this.ptr;
		this.ptr = 0;
		if (p === 0) {
			this.ptr = v & 7;
			if (((v >>> 3) & 7) === 1) this.ptr |= 8;
			switch ((v >>> 3) & 7) {
				case 2: // reset external/status interrupts
					this.latched = this.status();
					this.ip &= ~IP_EXT;
					break;
				case 4: // enable interrupt on next receive character
					this.rxFirstArmed = true;
					break;
				case 5: // reset transmit interrupt pending
					this.ip &= ~IP_TX;
					break;
				case 7: // reset highest interrupt under service
					break;
			}
			this.scc.update();
			return;
		}
		switch (p) {
			case 2:
				this.scc.wr2 = v;
				return;
			case 8:
				return this.writeData(v);
			case 9:
				this.scc.writeWr9(v);
				return;
		}
		this.wr[p] = v;
		if (p === 1 || p === 15) {
			this.rxIp();
			this.scc.update();
		}
	}

	readData(): number {
		const v = this.rx.length ? this.rx.shift()! : 0;
		this.rxIp();
		this.scc.update();
		return v;
	}

	writeData(v: number): void {
		this.txByte = v & 0xff;
		this.txEmpty = false;
		this.allSent = false;
		this.ip &= ~IP_TX;
		this.txDone = this.scc.now() + this.scc.txCycles;
		this.scc.schedule(this.txDone);
		this.scc.update();
	}

	/** Called at txDone: the byte leaves, the buffer empties, and the transmit interrupt is pending. */
	finishTx(): void {
		this.txDone = -1;
		this.port?.tx(this.txByte);
		this.txEmpty = true;
		this.allSent = true;
		if (this.wr[1]! & 0x02) this.ip |= IP_TX;
		this.scc.update();
	}

	/** A byte arriving from the line. The FIFO holds three; a fourth overruns. */
	receive(byte: number): boolean {
		if (!(this.wr[3]! & 1) || this.rx.length >= 3) return false;
		this.rx.push(byte & 0xff);
		this.rxIp();
		this.scc.update();
		return true;
	}

	/** The receive interrupt follows the FIFO and WR1's mode. */
	private rxIp(): void {
		const mode = (this.wr[1]! >>> 3) & 3;
		let on = false;
		if (this.rx.length) {
			if (mode === 2) on = true;
			else if (mode === 1 && this.rxFirstArmed) {
				on = true;
				this.rxFirstArmed = false;
			} else if (mode === 1 && this.ip & IP_RX) on = true;
		}
		this.ip = on ? this.ip | IP_RX : this.ip & ~IP_RX;
	}

	/** A change on DCD, CTS or break latches RR0 and raises the external/status interrupt if enabled. */
	setLines(dcd: boolean, cts: boolean, brk = this.brk): void {
		const changed = (this.dcd !== dcd ? 0x08 : 0) | (this.cts !== cts ? 0x20 : 0) | (this.brk !== brk ? 0x80 : 0);
		this.dcd = dcd;
		this.cts = cts;
		this.brk = brk;
		if (changed && !(this.ip & IP_EXT)) {
			this.latched = this.status();
			if (this.wr[1]! & 1 && this.wr[15]! & changed) this.ip |= IP_EXT;
		}
		this.scc.update();
	}
}

export class Z8530 {
	readonly a: SccChannel;
	readonly b: SccChannel;
	wr2 = 0;
	wr9 = 0;
	/** Cycles to send one character. */
	txCycles = 200;
	irq = false;
	onIrq: (level: boolean) => void = () => {};
	/** The board's clock and event queue. */
	now: () => number = () => 0;
	schedule: (cycle: number) => void = () => {};

	constructor() {
		this.a = new SccChannel(this, true);
		this.b = new SccChannel(this, false);
	}

	reset(): void {
		this.a.reset();
		this.b.reset();
		this.wr2 = 0;
		this.wr9 = 0;
		this.update();
	}

	writeWr9(v: number): void {
		switch (v >>> 6) {
			case 1: this.b.reset(); break;
			case 2: this.a.reset(); break;
			case 3: this.a.reset(); this.b.reset(); this.wr2 = 0; break;
		}
		this.wr9 = v & 0x3f;
		this.update();
	}

	/** RR3: the pending interrupts of both channels. */
	rr3(): number {
		const b = this.b.ip;
		const a = this.a.ip;
		return (b & IP_EXT ? 0x01 : 0) | (b & IP_TX ? 0x02 : 0) | (b & IP_RX ? 0x04 : 0) |
			(a & IP_EXT ? 0x08 : 0) | (a & IP_TX ? 0x10 : 0) | (a & IP_RX ? 0x20 : 0);
	}

	/** The vector as RR2 of channel B reads it, modified by the highest-priority pending interrupt. */
	vector(): number {
		const a = this.a.ip;
		const b = this.b.ip;
		let st = 3;
		if (a & IP_RX) st = 6;
		else if (a & IP_TX) st = 4;
		else if (a & IP_EXT) st = 5;
		else if (b & IP_RX) st = 2;
		else if (b & IP_TX) st = 0;
		else if (b & IP_EXT) st = 1;
		if (this.wr9 & 0x10) {
			const rev = ((st & 1) << 2) | (st & 2) | ((st >> 2) & 1);
			return (this.wr2 & 0x8f) | (rev << 4);
		}
		return (this.wr2 & 0xf1) | (st << 1);
	}

	/** Recomputes the interrupt output from the master enable and the pending bits. */
	update(): void {
		const on = (this.wr9 & 0x08) !== 0 && (this.a.ip | this.b.ip) !== 0;
		if (on !== this.irq) {
			this.irq = on;
			this.onIrq(on);
		}
	}

	/** Runs the transmitters whose characters are out by cycle t. */
	tick(t: number): void {
		if (this.a.txDone >= 0 && this.a.txDone <= t) this.a.finishTx();
		if (this.b.txDone >= 0 && this.b.txDone <= t) this.b.finishTx();
	}

	/** The next cycle at which a transmitter finishes, or Infinity. */
	nextEvent(): number {
		let t = Infinity;
		if (this.a.txDone >= 0) t = Math.min(t, this.a.txDone);
		if (this.b.txDone >= 0) t = Math.min(t, this.b.txDone);
		return t;
	}

	/**
	 * The sun4c's byte-lane decoding (MAME's ab_dc): bit 2 of the byte address picks the channel,
	 * A when set; bit 1 picks data over control.
	 */
	read(byteAddr: number): number {
		const ch = byteAddr & 4 ? this.a : this.b;
		return byteAddr & 2 ? ch.readData() : ch.readControl();
	}

	write(byteAddr: number, v: number): void {
		const ch = byteAddr & 4 ? this.a : this.b;
		if (byteAddr & 2) ch.writeData(v);
		else ch.writeControl(v);
	}

	/** Both channels, for a snapshot. The port hooks are not part of it. */
	state(): SccState {
		return { wr2: this.wr2, wr9: this.wr9, txCycles: this.txCycles, irq: this.irq, a: channelState(this.a), b: channelState(this.b) };
	}

	/** Puts back what `state` saved. */
	setState(s: SccState): void {
		this.wr2 = s.wr2;
		this.wr9 = s.wr9;
		this.txCycles = s.txCycles;
		this.irq = s.irq;
		setChannel(this.a, s.a);
		setChannel(this.b, s.b);
	}
}

/** One channel as a snapshot saves it. */
export interface SccChannelState {
	wr: number[];
	ptr: number;
	rx: number[];
	txEmpty: boolean;
	allSent: boolean;
	txDone: number;
	txByte: number;
	ip: number;
	rxFirstArmed: boolean;
	dcd: boolean;
	cts: boolean;
	brk: boolean;
	latched: number;
}

/** Both channels as a snapshot saves them. */
export interface SccState {
	wr2: number;
	wr9: number;
	txCycles: number;
	irq: boolean;
	a: SccChannelState;
	b: SccChannelState;
}

function channelState(c: SccChannel): SccChannelState {
	return {
		wr: [...c.wr], ptr: c.ptr, rx: [...c.rx], txEmpty: c.txEmpty, allSent: c.allSent, txDone: c.txDone,
		txByte: c.txByte, ip: c.ip, rxFirstArmed: c.rxFirstArmed, dcd: c.dcd, cts: c.cts, brk: c.brk, latched: c.latched,
	};
}

function setChannel(c: SccChannel, s: SccChannelState): void {
	c.wr.set(s.wr);
	c.ptr = s.ptr;
	c.rx = [...s.rx];
	c.txEmpty = s.txEmpty;
	c.allSent = s.allSent;
	c.txDone = s.txDone;
	c.txByte = s.txByte;
	c.ip = s.ip;
	c.rxFirstArmed = s.rxFirstArmed;
	c.dcd = s.dcd;
	c.cts = s.cts;
	c.brk = s.brk;
	c.latched = s.latched;
}
