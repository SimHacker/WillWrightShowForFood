// The Intel 82072 floppy controller of the SPARCstation 1, with one drive and no disk in it:
// enough of the command, execution and result phases for the PROM and the SunOS fd driver
// to find the drive empty.

const MSR_RQM = 0x80;
const MSR_DIO = 0x40;
const MSR_CB = 0x10;

// Parameter bytes after the command byte, by command (low 5 bits).
const PARAMS: Record<number, number> = {
	0x02: 8, 0x03: 2, 0x04: 1, 0x05: 8, 0x06: 8, 0x07: 1, 0x08: 0, 0x09: 8, 0x0a: 1, 0x0c: 8,
	0x0d: 5, 0x0f: 2, 0x10: 0, 0x11: 8, 0x12: 1, 0x13: 3, 0x14: 0, 0x16: 8, 0x19: 8, 0x1d: 8,
};

/** What `I82072.state` saves. */
export interface FdcState {
	cmd: number[];
	result: number[];
	cylinder: number;
	pending: number[];
	started: boolean;
	irq: boolean;
}

export class I82072 {
	private cmd: number[] = [];
	private result: number[] = [];
	private cylinder = 0;
	/** ST0 values waiting for Sense Interrupt Status. */
	private pending: number[] = [];
	private started = false;
	irq = false;
	onIrq: (level: boolean) => void = () => {};

	reset(): void {
		this.cmd = [];
		this.result = [];
		this.cylinder = 0;
		this.pending = [];
		this.started = false;
		this.setIrq(false);
	}

	/** The command in progress, for a snapshot. */
	state(): FdcState {
		return { cmd: [...this.cmd], result: [...this.result], cylinder: this.cylinder, pending: [...this.pending], started: this.started, irq: this.irq };
	}

	/** Puts back what `state` saved, without touching the interrupt hook. */
	setState(s: FdcState): void {
		this.cmd = [...s.cmd];
		this.result = [...s.result];
		this.cylinder = s.cylinder;
		this.pending = [...s.pending];
		this.started = s.started;
		this.irq = s.irq;
	}

	private setIrq(on: boolean): void {
		if (on !== this.irq) {
			this.irq = on;
			this.onIrq(on);
		}
	}

	/** The first access takes the chip out of reset, which interrupts with one status per drive. */
	private start(): void {
		if (this.started) return;
		this.started = true;
		this.pending = [0xc0, 0xc1, 0xc2, 0xc3];
		this.setIrq(true);
	}

	/** Even registers are the main status register, odd ones the FIFO: the chip decodes only A0. */
	read(reg: number): number {
		this.start();
		reg &= 1;
		if (reg === 0) return this.result.length ? MSR_RQM | MSR_DIO | MSR_CB : MSR_RQM | (this.cmd.length ? MSR_CB : 0);
		if (reg === 1) {
			const v = this.result.shift() ?? 0;
			// Reading a failed transfer's results clears its interrupt.
			if (!this.result.length && !this.pending.length) this.setIrq(false);
			return v;
		}
		return 0;
	}

	write(reg: number, v: number): void {
		this.start();
		reg &= 1;
		if (reg === 0) {
			// The data rate select register; bit 7 is a software reset, which (as in MAME, with
			// drive polling off) leaves no interrupt behind.
			if (v & 0x80) {
				this.cmd = [];
				this.result = [];
				this.pending = [];
				this.setIrq(false);
			}
			return;
		}
		if (this.result.length) return;
		this.cmd.push(v);
		const op = this.cmd[0]! & 0x1f;
		const need = PARAMS[op];
		if (need === undefined) {
			this.cmd = [];
			this.result = [0x80];
			return;
		}
		if (this.cmd.length < need + 1) return;
		const c = this.cmd;
		this.cmd = [];
		const ds = (c[1] ?? 0) & 3;
		switch (op) {
			case 0x03: // specify
			case 0x12: // perpendicular mode
			case 0x13: // configure
				return;
			case 0x04: // sense drive status: ready, two-sided, at track 0 if there
				this.result = [0x28 | (this.cylinder === 0 ? 0x10 : 0) | ds];
				return;
			case 0x07: // recalibrate
				this.cylinder = 0;
				this.pending = [0x20 | ds];
				this.setIrq(true);
				return;
			case 0x0f: // seek
				this.cylinder = c[2]!;
				this.pending = [0x20 | ds];
				this.setIrq(true);
				return;
			case 0x08: { // sense interrupt status
				const st0 = this.pending.shift();
				this.result = st0 === undefined ? [0x80] : [st0, this.cylinder];
				if (!this.pending.length) this.setIrq(false);
				return;
			}
			case 0x10: // version: the 82072 does not have it
			case 0x14: // dumpreg
				this.result = [0x80];
				return;
			case 0x0a: // read id: no disk, no address mark
				this.result = [0x40 | ds, 0x01, 0x00, this.cylinder, 0, 1, 2];
				this.setIrq(true);
				return;
			default: // reads, writes, formats and scans: no disk
				this.result = [0x40 | ds, 0x01, 0x00, c[2] ?? 0, c[3] ?? 0, c[4] ?? 0, c[5] ?? 2];
				this.setIrq(true);
				return;
		}
	}
}
