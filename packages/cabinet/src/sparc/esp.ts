// The NCR 53C90 SCSI controller (the ESP), as initiator, with the targets on its bus. Registers,
// commands, sequence steps and interrupt status follow MAME's ncr53c90.cpp; the bus is not
// modelled signal by signal, because the targets answer every byte at once. A command runs to
// its end in one pass, stopping only to wait for DMA, and its interrupt arrives after the time
// its bytes would have taken.

import { cdbLength, CHECK_CONDITION, GOOD, ScsiDisk, type ScsiResult, type ScsiTarget } from "./scsi.js";

// Status register.
const S_GROSS_ERROR = 0x40;
const S_PARITY = 0x20;
const S_TC0 = 0x10;
const S_TCC = 0x08;

// Interrupt status register.
export const I_SCSI_RESET = 0x80;
export const I_ILLEGAL = 0x40;
export const I_DISCONNECT = 0x20;
export const I_BUS = 0x10;
export const I_FUNCTION = 0x08;

// Bus phases: MSG, C/D, I/O.
export const DATA_OUT = 0;
export const DATA_IN = 1;
export const COMMAND = 2;
export const STATUS = 3;
export const MSG_OUT = 6;
export const MSG_IN = 7;

const CM_NOP = 0x00;
const CM_FLUSH_FIFO = 0x01;
const CM_RESET = 0x02;
const CM_RESET_BUS = 0x03;
const CI_XFER = 0x10;
const CI_COMPLETE = 0x11;
const CI_MSG_ACCEPT = 0x12;
const CI_PAD = 0x18;
const CI_SET_ATN = 0x1a;
const CI_RESET_ATN = 0x1b;
const CD_SELECT = 0x41;
const CD_SELECT_ATN = 0x42;
const CD_SELECT_ATN_STOP = 0x43;
const CD_ENABLE_SEL = 0x44;
const CD_DISABLE_SEL = 0x45;

const MODE_D = 0;
const MODE_T = 1;
const MODE_I = 2;

const enum DmaDir {
	NONE,
	IN,
	OUT,
}

const enum St {
	IDLE,
	BUSRESET,
	ARB,
	SEL_TIMEOUT,
	SEL_FIFO,
	SEL_MSG,
	SEL_CMD,
	XFR,
	XFR_WAIT,
	XFR_FUNCTION_DONE,
	XFR_BUS_DONE,
	CPT_STATUS,
	CPT_MSG,
	MSG_ACCEPT,
	PAD,
}

/** One target's side of a connection: the phases a command goes through. */
export class Link {
	phase: number;
	/** Set when the target has released the bus. */
	free = false;
	lun = 0;
	private identified = false;
	private cdb: number[] = [];
	private result: ScsiResult | null = null;
	private dataIn: Uint8Array | null = null;
	private dataOut: Uint8Array | null = null;
	private pos = 0;
	private msgIn: number[] = [];
	private msgPos = 0;
	/** The phase to go back to after a message out that ATN interrupted. */
	private resume = -1;
	private ackHeld = false;

	constructor(
		readonly target: ScsiTarget,
		atn: boolean,
	) {
		this.phase = atn ? MSG_OUT : COMMAND;
	}

	/** The initiator sends a byte; atn is the ATN line once it has gone. */
	put(b: number, atn: boolean): void {
		switch (this.phase) {
			case MSG_OUT:
				if (b & 0x80) {
					this.lun = b & 7;
					this.identified = true;
				} else if (b === 0x06 || b === 0x0c) {
					this.free = true;
					return;
				}
				if (!atn) {
					if (this.resume >= 0) {
						this.phase = this.resume;
						this.resume = -1;
					} else this.phase = this.result ? STATUS : COMMAND;
				}
				return;
			case COMMAND:
				this.cdb.push(b);
				if (this.cdb.length >= cdbLength(this.cdb[0]!)) this.execute();
				break;
			case DATA_OUT: {
				const d = this.dataOut!;
				d[this.pos++] = b;
				if (this.pos >= d.length) this.toStatus(this.result!.onData ? this.result!.onData(d) : this.result!.status);
				break;
			}
			default:
				return;
		}
		this.checkAtn(atn);
	}

	/** The initiator takes a byte. The last message byte holds ACK until ack(). */
	get(atn: boolean): number {
		switch (this.phase) {
			case DATA_IN: {
				const b = this.dataIn![this.pos++]!;
				if (this.pos >= this.dataIn!.length) this.toStatus(this.result!.status);
				this.checkAtn(atn);
				return b;
			}
			case STATUS: {
				const b = this.result!.status;
				this.phase = MSG_IN;
				this.msgIn = [0x00];
				this.msgPos = 0;
				this.checkAtn(atn);
				return b;
			}
			case MSG_IN: {
				const b = this.msgIn[this.msgPos++] ?? 0;
				this.ackHeld = true;
				return b;
			}
		}
		return 0;
	}

	/** The initiator releases ACK after a message byte. */
	ack(atn: boolean): void {
		if (!this.ackHeld) return;
		this.ackHeld = false;
		if (this.msgPos < this.msgIn.length) return;
		if (atn) {
			this.resume = -1;
			this.phase = MSG_OUT;
		} else this.free = true;
	}

	private execute(): void {
		const cdb = Uint8Array.from(this.cdb);
		if (!this.identified) this.lun = cdb[1]! >>> 5;
		const r = this.target.command(cdb, this.lun);
		this.result = r;
		this.pos = 0;
		if (r.dataIn && r.dataIn.length) {
			this.dataIn = r.dataIn;
			this.phase = DATA_IN;
		} else if (r.dataOut) {
			this.dataOut = new Uint8Array(r.dataOut);
			this.phase = DATA_OUT;
		} else this.toStatus(r.status);
	}

	private toStatus(status: number): void {
		this.result = { status };
		this.phase = STATUS;
	}

	private checkAtn(atn: boolean): void {
		if (atn && this.phase !== MSG_OUT && !this.free) {
			this.resume = this.phase;
			this.phase = MSG_OUT;
		}
	}

	/** This connection, for a snapshot. `target` is its index on the bus. */
	save(target: number): LinkSaved {
		return {
			target, phase: this.phase, free: this.free, lun: this.lun, identified: this.identified, cdb: [...this.cdb],
			status: this.result ? this.result.status : null, dataIn: this.dataIn ? this.dataIn.slice() : null,
			dataOut: this.dataOut ? this.dataOut.slice() : null, pos: this.pos, msgIn: [...this.msgIn], msgPos: this.msgPos,
			resume: this.resume, ackHeld: this.ackHeld,
		};
	}

	/** Puts back what `save` returned. `onData` completes a data-out that was still open. */
	restore(s: LinkSaved, onData?: (data: Uint8Array) => number): void {
		this.phase = s.phase;
		this.free = s.free;
		this.lun = s.lun;
		this.identified = s.identified;
		this.cdb = [...s.cdb];
		this.dataIn = s.dataIn ? s.dataIn.slice() : null;
		this.dataOut = s.dataOut ? s.dataOut.slice() : null;
		this.pos = s.pos;
		this.msgIn = [...s.msgIn];
		this.msgPos = s.msgPos;
		this.resume = s.resume;
		this.ackHeld = s.ackHeld;
		const result: ScsiResult | null = s.status === null ? null : { status: s.status };
		if (result && this.dataIn) result.dataIn = this.dataIn;
		if (result && this.dataOut) result.dataOut = this.dataOut.length;
		if (result && onData) result.onData = onData;
		this.result = result;
	}
}

/** One SCSI connection as a snapshot saves it. The data buffers are the bytes still in the transfer. */
export interface LinkSaved {
	target: number;
	phase: number;
	free: boolean;
	lun: number;
	identified: boolean;
	cdb: number[];
	status: number | null;
	dataIn: Uint8Array | null;
	dataOut: Uint8Array | null;
	pos: number;
	msgIn: number[];
	msgPos: number;
	resume: number;
	ackHeld: boolean;
}

export interface EspHost {
	/** The current time in CPU cycles. */
	now(): number;
	/** Calls fn at time t (CPU cycles). */
	at(t: number, fn: () => void): void;
	/** The DMA request line; the host may call dmaRead or dmaWrite before returning. */
	drq(state: boolean): void;
	irq(state: boolean): void;
}

export class Esp {
	readonly targets: (ScsiTarget | null)[] = [null, null, null, null, null, null, null, null];
	/** CPU cycles per ESP clock. */
	cyclesPerClock = 2;
	/** ESP clocks a byte takes on the bus. */
	byteClocks = 8;

	private fifo: number[] = [];
	private command = [0, 0];
	private commandPos = 0;
	private tcount = 0;
	private tcounter = 0;
	private status = 0;
	private istatus = 0;
	seq = 0;
	private config = 0;
	private busId = 0;
	private selectTimeout = 0;
	private syncPeriod = 5;
	private syncOffset = 0;
	private clockConv = 2;
	private mode = MODE_D;
	private dmaCommand = false;
	private dmaDir = DmaDir.NONE;
	private drqLine = false;
	irq = false;
	private atn = false;
	private xfrPhase = 0;
	private state = St.IDLE;
	link: Link | null = null;
	/** When the ESP's current work is done, in CPU cycles. */
	private t = 0;
	private timerGen = 0;
	/** The one live timer, if its generation is still `timerGen`. */
	private armed: { t: number; gen: number; op: "step" | "finish"; bits: number } | null = null;
	private stepping = false;
	private again = false;

	constructor(private readonly host: EspHost) {
		this.reset();
	}

	reset(): void {
		this.fifo = [];
		this.clockConv = 2;
		this.syncPeriod = 5;
		this.syncOffset = 0;
		this.seq = 0;
		this.config &= 7;
		this.status = 0;
		this.istatus = 0;
		this.setIrq(false);
		this.state = St.IDLE;
		this.timerGen++;
		this.armed = null;
		this.dmaDir = DmaDir.NONE;
		this.checkDrq();
		this.tcount = 0;
		this.tcounter = 0;
		this.resetDisconnect();
	}

	private resetDisconnect(): void {
		this.link = null;
		this.atn = false;
		this.commandPos = 0;
		this.command[0] = this.command[1] = 0;
		this.mode = MODE_D;
	}

	// ---- Registers ----

	read(reg: number): number {
		switch (reg) {
			case 0: return this.tcounter & 0xff;
			case 1: return (this.tcounter >>> 8) & 0xff;
			case 2: {
				const b = this.fifo.length ? this.fifo.shift()! : 0;
				this.checkDrq();
				return b;
			}
			case 3: return this.command[0]!;
			case 4: return this.status | (this.link && !this.link.free ? this.link.phase : 0);
			case 5: {
				const res = this.istatus;
				if (this.irq) {
					this.status &= ~(S_GROSS_ERROR | S_PARITY | S_TCC);
					this.istatus = 0;
					this.seq = 0;
				}
				this.checkIrq();
				if (res) this.commandPopAndChain();
				return res;
			}
			case 6: return this.seq;
			case 7: return this.fifo.length;
			case 8: return this.config;
		}
		return 0;
	}

	write(reg: number, b: number): void {
		switch (reg) {
			case 0: this.tcount = (this.tcount & ~0xff) | b; return;
			case 1: this.tcount = (this.tcount & ~0xff00) | (b << 8); return;
			case 2:
				if (this.fifo.length < 16) this.fifo.push(b);
				this.checkDrq();
				this.step();
				return;
			case 3: return this.commandWrite(b);
			case 4: this.busId = b & 7; return;
			case 5: this.selectTimeout = b; return;
			case 6: this.syncPeriod = b; return;
			case 7: this.syncOffset = b; return;
			case 8: this.config = b; return;
			case 9: this.clockConv = b & 7; return;
		}
	}

	// ---- DMA, called by the host while drq is high ----

	/** Device to memory: the next byte from the FIFO. */
	dmaRead(): number {
		const b = this.fifo.length ? this.fifo.shift()! : 0;
		if (this.syncOffset !== 0 || this.xfrPhase !== DATA_IN) this.decrementTcounter();
		this.checkDrq();
		return b;
	}

	/** Memory to device: a byte into the FIFO. */
	dmaWrite(b: number): void {
		if (this.fifo.length < 16) this.fifo.push(b);
		this.decrementTcounter();
		this.checkDrq();
	}

	/** The host's DMA engine has started or moved bytes outside a drq callback. */
	dmaMoved(): void {
		this.step();
	}

	private decrementTcounter(): void {
		if (!this.dmaCommand) return;
		if (!(this.status & S_TC0)) this.tcounter = (this.tcounter - 1) & 0xffff;
		else this.tcounter = 0;
		if (this.tcounter === 0) this.status |= S_TC0;
	}

	private checkDrq(): void {
		let d = false;
		switch (this.dmaDir) {
			case DmaDir.IN:
				d = this.syncOffset === 0 ? this.fifo.length > 0 : !(this.status & S_TC0) && this.fifo.length > 0;
				break;
			case DmaDir.OUT:
				d = !(this.status & S_TC0) && this.fifo.length < 16;
				break;
		}
		if (d !== this.drqLine) {
			this.drqLine = d;
			this.host.drq(d);
		}
	}

	private checkIrq(): void {
		this.setIrq(this.istatus !== 0);
	}

	private setIrq(v: boolean): void {
		if (v !== this.irq) {
			this.irq = v;
			this.host.irq(v);
		}
	}

	// ---- Commands ----

	private commandWrite(b: number): void {
		const c = b & 0x7f;
		if (c === CM_RESET || c === CM_RESET_BUS) this.commandPos = 0;
		else if (this.commandPos === 2) {
			this.status |= S_GROSS_ERROR;
			this.checkIrq();
			return;
		}
		this.command[this.commandPos++] = b;
		if (this.commandPos === 1) this.startCommand();
	}

	private commandPopAndChain(): void {
		if (this.commandPos) {
			this.commandPos--;
			if (this.commandPos) {
				this.command[0] = this.command[1]!;
				this.startCommand();
			}
		}
	}

	private validCommand(c: number): boolean {
		const sub = c & 15;
		switch ((c >>> 4) & 7) {
			case 0: return sub <= 3;
			case 4: return this.mode === MODE_D && sub <= 5;
			case 2: return this.mode === MODE_T && sub <= 11 && sub !== 6;
			case 1: return this.mode === MODE_I && (sub <= 2 || sub === 8 || sub === 10 || sub === 11);
		}
		return false;
	}

	private get c(): number {
		return this.command[0]! & 0x7f;
	}

	private startCommand(): void {
		const c = this.c;
		if (!this.validCommand(c)) {
			this.istatus |= I_ILLEGAL;
			this.checkIrq();
			return;
		}
		this.dmaCommand = !!(this.command[0]! & 0x80);
		if (this.dmaCommand) {
			this.tcounter = this.tcount & 0xffff;
			this.status &= ~S_TC0;
		} else this.tcounter = 0;
		this.t = Math.max(this.t, this.host.now());

		switch (c) {
			case CM_NOP:
				this.commandPopAndChain();
				return;
			case CM_FLUSH_FIFO:
				this.fifo = [];
				this.checkDrq();
				this.commandPopAndChain();
				return;
			case CM_RESET:
				this.reset();
				return;
			case CM_RESET_BUS:
				this.state = St.BUSRESET;
				this.mode = MODE_D;
				this.link = null;
				for (const t of this.targets) t?.reset();
				this.delay(130);
				return;
			case CD_SELECT:
			case CD_SELECT_ATN:
			case CD_SELECT_ATN_STOP:
				this.seq = 0;
				this.state = St.ARB;
				this.dmaDir = this.dmaCommand ? DmaDir.OUT : DmaDir.NONE;
				this.delay(19);
				return;
			case CD_ENABLE_SEL:
				this.commandPopAndChain();
				return;
			case CD_DISABLE_SEL:
				this.finish(I_FUNCTION);
				this.commandPopAndChain();
				return;
			case CI_XFER:
				this.state = St.XFR;
				this.xfrPhase = this.busPhase();
				this.dmaDir = this.dmaCommand ? (this.xfrPhase & 1 ? DmaDir.IN : DmaDir.OUT) : DmaDir.NONE;
				this.checkDrq();
				this.step();
				return;
			case CI_COMPLETE:
				this.state = St.CPT_STATUS;
				this.dmaDir = this.dmaCommand ? DmaDir.IN : DmaDir.NONE;
				this.step();
				return;
			case CI_MSG_ACCEPT:
				this.state = St.MSG_ACCEPT;
				this.seq = 2;
				this.step();
				return;
			case CI_PAD:
				this.xfrPhase = this.busPhase();
				this.state = St.PAD;
				this.step();
				return;
			case CI_SET_ATN:
				this.atn = true;
				this.commandPopAndChain();
				return;
			case CI_RESET_ATN:
				this.atn = false;
				this.commandPopAndChain();
				return;
		}
		// Target mode and reselection are never needed with the ESP as the only initiator.
		this.istatus |= I_ILLEGAL;
		this.checkIrq();
	}

	private busPhase(): number {
		return this.link && !this.link.free ? this.link.phase : -1;
	}

	/** Waits n clocks, scaled by the clock conversion factor as MAME's delay() is, then steps. */
	private delay(n: number): void {
		this.t += n * (this.clockConv || 8) * this.cyclesPerClock;
		this.arm(this.t, ++this.timerGen, "step", 0);
	}

	/** Ends a command: the interrupt bits arrive when the bytes are done. */
	private finish(bits: number): void {
		this.state = St.IDLE;
		this.dmaDir = DmaDir.NONE;
		this.checkDrq();
		const apply = (): void => {
			this.istatus |= bits;
			this.checkIrq();
		};
		if (this.t <= this.host.now()) apply();
		else this.arm(this.t, ++this.timerGen, "finish", bits);
	}

	/** Remembers the timer and schedules it. A timer from an older generation does nothing. */
	private arm(t: number, gen: number, op: "step" | "finish", bits: number): void {
		this.armed = { t, gen, op, bits };
		this.host.at(t, () => this.fire(gen));
	}

	private fire(gen: number): void {
		const a = this.armed;
		if (!a || gen !== this.timerGen) return;
		this.armed = null;
		if (a.op === "step") this.step(true);
		else {
			this.istatus |= a.bits;
			this.checkIrq();
		}
	}

	private sendByte(): void {
		const b = this.fifo.shift()!;
		this.checkDrq();
		this.link!.put(b, this.atn);
		this.t += this.byteClocks * this.cyclesPerClock;
	}

	private recvByte(): void {
		const link = this.link!;
		const phase = link.phase;
		this.fifo.push(link.get(this.atn));
		if (this.mode === MODE_I && this.syncOffset === 0 && phase === DATA_IN) this.decrementTcounter();
		this.t += this.byteClocks * this.cyclesPerClock;
		this.checkDrq();
	}

	private step(timeout = false): void {
		if (this.stepping) {
			this.again = true;
			return;
		}
		this.stepping = true;
		this.t = Math.max(this.t, this.host.now());
		try {
			do {
				this.again = false;
				this.run(timeout);
				timeout = false;
			} while (this.again);
		} finally {
			this.stepping = false;
		}
	}

	private run(timeout: boolean): void {
		const tc0 = (): boolean => !!(this.status & S_TC0);
		for (;;) {
			if (this.mode === MODE_I && (!this.link || this.link.free)) {
				this.resetDisconnect();
				this.finish(I_DISCONNECT);
				return;
			}
			switch (this.state) {
				case St.IDLE:
					return;

				case St.BUSRESET:
					if (!timeout) return;
					this.state = St.IDLE;
					this.resetDisconnect();
					if (!(this.config & 0x40)) {
						this.istatus |= I_SCSI_RESET;
						this.checkIrq();
					}
					return;

				case St.ARB: {
					if (!timeout) return;
					const target = this.busId !== (this.config & 7) ? this.targets[this.busId] : null;
					if (!target) {
						this.state = St.SEL_TIMEOUT;
						this.delay(8192 * this.selectTimeout + 1000);
						return;
					}
					this.link = new Link(target, this.c !== CD_SELECT);
					this.mode = MODE_I;
					this.state = St.SEL_FIFO;
					break;
				}

				case St.SEL_TIMEOUT:
					if (!timeout) return;
					this.state = St.IDLE;
					this.resetDisconnect();
					this.istatus |= I_DISCONNECT;
					this.checkIrq();
					return;

				case St.SEL_FIFO:
					if (!this.fifo.length) {
						this.seq = 1;
						this.checkDrq();
						if (!this.fifo.length) return;
					}
					this.state = this.c === CD_SELECT ? St.SEL_CMD : St.SEL_MSG;
					break;

				case St.SEL_MSG:
					if (this.link!.phase !== MSG_OUT) {
						this.finish(I_FUNCTION);
						return;
					}
					if (this.c === CD_SELECT_ATN) this.atn = false;
					else this.atn = true;
					this.sendByte();
					if (this.c === CD_SELECT_ATN_STOP) {
						this.seq = 1;
						this.finish(I_FUNCTION | I_BUS);
						return;
					}
					this.state = St.SEL_CMD;
					break;

				case St.SEL_CMD:
					if (this.link!.free) break;
					if (this.link!.phase !== COMMAND) {
						this.seq = (!this.dmaCommand || tc0()) && !this.fifo.length ? 4 : 2;
						this.finish(I_FUNCTION | I_BUS);
						return;
					}
					if (!this.fifo.length) {
						this.checkDrq();
						if (!this.fifo.length) return;
					}
					if (this.seq < 3) this.seq = 3;
					this.sendByte();
					if ((!this.dmaCommand || tc0()) && !this.fifo.length) this.seq = 4;
					break;

				case St.XFR:
					switch (this.xfrPhase) {
						case DATA_OUT:
						case COMMAND:
						case MSG_OUT: {
							if (!this.fifo.length) {
								this.checkDrq();
								if (!this.fifo.length) return;
							}
							const remaining = this.fifo.length + (this.dmaCommand ? this.tcounter : 0);
							if (this.xfrPhase === MSG_OUT && remaining === 1) this.atn = false;
							this.sendByte();
							this.state = St.XFR_WAIT;
							break;
						}
						case DATA_IN:
						case STATUS:
						case MSG_IN: {
							if (this.fifo.length >= 16) {
								this.checkDrq();
								if (this.fifo.length >= 16) return;
							}
							const nack = this.xfrPhase === MSG_IN && (!this.dmaCommand || this.tcounter === 1);
							this.recvByte();
							if (nack) this.state = St.XFR_FUNCTION_DONE;
							else {
								this.link!.ack(this.atn);
								this.state = St.XFR_WAIT;
							}
							break;
						}
						default:
							this.finish(I_FUNCTION);
							return;
					}
					break;

				case St.XFR_WAIT: {
					if (this.link!.free) break;
					const input = (this.xfrPhase & 1) === 1;
					const done =
						(this.dmaCommand && tc0() && (this.dmaDir === DmaDir.IN || !this.fifo.length)) ||
						(!this.dmaCommand && !input && !this.fifo.length) ||
						(!this.dmaCommand && input && this.fifo.length === 1);
					if (done) this.state = St.XFR_BUS_DONE;
					else if (this.link!.phase !== this.xfrPhase) {
						this.commandPos = 0;
						this.state = St.XFR_BUS_DONE;
					} else this.state = St.XFR;
					break;
				}

				case St.XFR_FUNCTION_DONE:
					if (this.dmaCommand && (!tc0() || this.fifo.length)) {
						this.checkDrq();
						if (!tc0() || this.fifo.length) return;
					}
					this.finish(I_FUNCTION);
					return;

				case St.XFR_BUS_DONE:
					if (this.dmaCommand && this.drqLine) return;
					this.finish(I_BUS);
					return;

				case St.CPT_STATUS:
					this.recvByte();
					this.state = St.CPT_MSG;
					break;

				case St.CPT_MSG:
					if (this.link!.phase !== MSG_IN) {
						this.commandPos = 0;
						this.finish(I_BUS);
						return;
					}
					this.recvByte();
					this.finish(I_FUNCTION);
					return;

				case St.MSG_ACCEPT:
					this.link!.ack(this.atn);
					if (this.link!.free) break;
					this.finish(I_BUS);
					return;

				case St.PAD: {
					const phase = this.link!.phase;
					if (phase !== this.xfrPhase) {
						this.commandPos = 0;
						this.finish(I_BUS);
						return;
					}
					if (phase & 1) this.link!.get(this.atn);
					else this.link!.put(0, this.atn);
					this.t += this.byteClocks * this.cyclesPerClock;
					this.decrementTcounter();
					if (tc0()) {
						this.finish(I_FUNCTION);
						return;
					}
					break;
				}
			}
		}
	}

	/** The controller, for a snapshot, including a transfer still in progress. */
	saveState(): EspSaved {
		let link: LinkSaved | null = null;
		if (this.link) {
			const target = this.targets.indexOf(this.link.target);
			if (target < 0) throw new Error("the ESP's target is not on its bus");
			link = this.link.save(target);
		}
		const armed = this.armed && this.armed.gen === this.timerGen ? this.armed : null;
		return {
			cyclesPerClock: this.cyclesPerClock, byteClocks: this.byteClocks, fifo: [...this.fifo], command: [...this.command],
			commandPos: this.commandPos, tcount: this.tcount, tcounter: this.tcounter, status: this.status, istatus: this.istatus,
			seq: this.seq, config: this.config, busId: this.busId, selectTimeout: this.selectTimeout, syncPeriod: this.syncPeriod,
			syncOffset: this.syncOffset, clockConv: this.clockConv, mode: this.mode, dmaCommand: this.dmaCommand, dmaDir: this.dmaDir,
			drqLine: this.drqLine, irq: this.irq, atn: this.atn, xfrPhase: this.xfrPhase, state: this.state, t: this.t,
			timerGen: this.timerGen, stepping: this.stepping, again: this.again, armed, link,
		};
	}

	/** Puts back what `saveState` returned. The board rearms the timer after it drops its event queue. */
	loadState(s: EspSaved): void {
		if (s.stepping || s.again) throw new Error("the snapshot was taken inside an ESP step");
		const target = s.link ? this.targets[s.link.target] : null;
		if (s.link && !target) throw new Error(`the snapshot has a transfer on SCSI target ${s.link.target}, which has no device`);
		this.cyclesPerClock = s.cyclesPerClock;
		this.byteClocks = s.byteClocks;
		this.fifo = [...s.fifo];
		this.command = [s.command[0] ?? 0, s.command[1] ?? 0];
		this.commandPos = s.commandPos;
		this.tcount = s.tcount;
		this.tcounter = s.tcounter;
		this.status = s.status;
		this.istatus = s.istatus;
		this.seq = s.seq;
		this.config = s.config;
		this.busId = s.busId;
		this.selectTimeout = s.selectTimeout;
		this.syncPeriod = s.syncPeriod;
		this.syncOffset = s.syncOffset;
		this.clockConv = s.clockConv;
		this.mode = s.mode;
		this.dmaCommand = s.dmaCommand;
		this.dmaDir = s.dmaDir;
		this.drqLine = s.drqLine;
		this.irq = s.irq;
		this.atn = s.atn;
		this.xfrPhase = s.xfrPhase;
		this.state = s.state;
		this.t = s.t;
		this.timerGen = s.timerGen;
		this.stepping = false;
		this.again = false;
		this.armed = s.armed;
		if (s.link && target) {
			const link = new Link(target, false);
			link.restore(s.link, dataOutDone(target, s.link.cdb));
			this.link = link;
		} else this.link = null;
	}

	/** Schedules the saved timer again. */
	rearm(): void {
		const a = this.armed;
		if (!a || a.gen !== this.timerGen) return;
		this.host.at(a.t, () => this.fire(a.gen));
	}
}

/** The ESP as a snapshot saves it. */
export interface EspSaved {
	cyclesPerClock: number;
	byteClocks: number;
	fifo: number[];
	command: number[];
	commandPos: number;
	tcount: number;
	tcounter: number;
	status: number;
	istatus: number;
	seq: number;
	config: number;
	busId: number;
	selectTimeout: number;
	syncPeriod: number;
	syncOffset: number;
	clockConv: number;
	mode: number;
	dmaCommand: boolean;
	dmaDir: number;
	drqLine: boolean;
	irq: boolean;
	atn: boolean;
	xfrPhase: number;
	state: number;
	t: number;
	timerGen: number;
	stepping: boolean;
	again: boolean;
	armed: { t: number; gen: number; op: "step" | "finish"; bits: number } | null;
	link: LinkSaved | null;
}

/** The callback that finishes a data-out still open when the snapshot was taken: a write goes to the disk, and anything else is accepted. */
function dataOutDone(target: ScsiTarget, cdb: number[]): ((data: Uint8Array) => number) | undefined {
	const op = cdb[0] ?? 0;
	if (op !== 0x0a && op !== 0x2a) return () => GOOD;
	if (!(target instanceof ScsiDisk)) return () => CHECK_CONDITION;
	const lba = op === 0x0a ? ((cdb[1]! & 0x1f) << 16) | (cdb[2]! << 8) | cdb[3]! : ((cdb[2]! << 24) | (cdb[3]! << 16) | (cdb[4]! << 8) | cdb[5]!) >>> 0;
	return (data) => (target.dev.write(lba, data) ? GOOD : CHECK_CONDITION);
}
