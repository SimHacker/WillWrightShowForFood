// The AMD Am79C30A on the SPARCstation 1, the chip SunOS calls audio0. It sits at obio
// 0xf7201000 and interrupts at level 13. Sun wired the audio encoder to the microprocessor's
// Bb channel: one μ-law byte in, one byte out, 8000 times a second, each one an interrupt.
// The MAP's gain filters are stored and not applied; the byte the driver writes is the sample.

export interface Am79c30Host {
	now(): number;
	readonly clock: number;
	at(t: number, fn: () => void): void;
	irq(): void;
}

export interface Am79c30State {
	init: number;
	mcr4: number;
	cr: number;
	seq: number;
	irq: boolean;
	ireg: string;
	hi: string;
}

const ULAW = new Float32Array(256);
for (let i = 0; i < 256; i++) {
	const u = (~i) & 0xff;
	const sign = u & 0x80;
	const exp = (u >> 4) & 7;
	const man = u & 0x0f;
	let sample = (((man << 3) + 0x84) << exp) - 0x84;
	if (sign) sample = -sample;
	ULAW[i] = sample / 32768;
}

function hex(a: Uint8Array): string {
	let s = "";
	for (let i = 0; i < a.length; i++) s += a[i]!.toString(16).padStart(2, "0");
	return s;
}

function unhex(s: string, into: Uint8Array): void {
	into.fill(0);
	for (let i = 0; i < into.length && i * 2 + 1 < s.length; i++) into[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
}

const INIT = 0x21;
const MCR4 = 0x44;
const IR_BBUFF = 0x10;

export class Am79c30 {
	irq = false;
	private init = 0;
	private mcr4 = 0;
	private cr = 0;
	private seq = 0;
	private gen = 0;
	private due = 0;
	private readonly ireg = new Uint8Array(256);
	private readonly hi = new Uint8Array(256);
	private readonly out = new Float32Array(8192);
	private outR = 0;
	private outW = 0;
	private outN = 0;

	constructor(private readonly host: Am79c30Host) {}

	reset(): void {
		this.gen++;
		this.due = 0;
		this.init = 0;
		this.mcr4 = 0;
		this.cr = 0;
		this.seq = 0;
		this.irq = false;
		this.ireg.fill(0);
		this.hi.fill(0);
	}

	/** Direct register 0..7. Reads of the interrupt register clear it. */
	read(reg: number): number {
		switch (reg & 7) {
			case 0: {
				const v = this.irq ? IR_BBUFF : 0;
				if (this.irq) {
					this.irq = false;
					this.host.irq();
				}
				return v;
			}
			case 1:
				return this.readDr();
			case 5:
				return 0xff;
			default:
				return 0;
		}
	}

	write(reg: number, data: number): void {
		const b = data & 0xff;
		switch (reg & 7) {
			case 0:
				this.cr = b;
				this.seq = 0;
				return;
			case 1:
				this.writeDr(b);
				return;
			case 5:
				this.push(ULAW[b]!);
				return;
			default:
				return;
		}
	}

	/** Copies queued speaker samples into dst and returns how many. */
	take(dst: Float32Array): number {
		const n = Math.min(dst.length, this.outN);
		const mask = this.out.length - 1;
		for (let i = 0; i < n; i++) {
			dst[i] = this.out[this.outR]!;
			this.outR = (this.outR + 1) & mask;
		}
		this.outN -= n;
		return n;
	}

	state(): Am79c30State {
		return {
			init: this.init, mcr4: this.mcr4, cr: this.cr, seq: this.seq, irq: this.irq,
			ireg: hex(this.ireg), hi: hex(this.hi),
		};
	}

	/**
	 * The chip as SunOS 4.1.3's audio driver leaves it at attach: idle (INIT 5), the Bb interrupt
	 * enabled (MCR4 8), the MUX and MAP set. Opening /dev/audio then writes INIT 1 and the bytes flow.
	 */
	attached(): void {
		this.reset();
		const set: [number, number, number?][] = [
			[INIT, 0x05], [0x41, 0x43], [0x42, 0x00], [0x43, 0x00], [MCR4, 0x08], [0x67, 0x00, 0x00], [0x68, 0x00, 0x00],
			[0x64, 0xba, 0x03], [0x65, 0x1f, 0x43], [0x63, 0xe5, 0x2a], [0x66, 0x08, 0x90], [0x6a, 0x03], [0x69, 0x4e],
		];
		for (const [reg, lo, hi] of set) {
			this.ireg[reg] = lo;
			if (hi !== undefined) this.hi[reg] = hi;
		}
		this.init = 0x05;
		this.mcr4 = 0x08;
	}

	setState(s: Am79c30State): void {
		this.gen++;
		this.due = 0;
		this.init = s.init & 0xff;
		this.mcr4 = s.mcr4 & 0xff;
		this.cr = s.cr & 0xff;
		this.seq = s.seq & 1;
		this.irq = s.irq;
		unhex(s.ireg, this.ireg);
		unhex(s.hi, this.hi);
	}

	/** After the board has dropped its event queue. */
	rearm(): void {
		this.due = 0;
		if (this.armed()) this.schedule();
	}

	private armed(): boolean {
		return (this.init & 3) !== 0 && (this.init & 4) === 0 && (this.mcr4 & 8) !== 0;
	}

	private readDr(): number {
		const v = this.seq === 0 ? this.ireg[this.cr]! : this.hi[this.cr]!;
		this.seq ^= 1;
		return v;
	}

	private writeDr(b: number): void {
		if (this.seq === 0) {
			this.ireg[this.cr] = b;
			if (this.cr === INIT) this.init = b;
			else if (this.cr === MCR4) this.mcr4 = b;
		} else this.hi[this.cr] = b;
		this.seq ^= 1;
		if (this.armed()) this.schedule();
	}

	private schedule(): void {
		if (this.due) return;
		const gen = this.gen;
		const t = this.host.now() + ((this.host.clock / 8000) | 0);
		this.due = t;
		this.host.at(t, () => {
			if (gen !== this.gen) return;
			this.due = 0;
			if (!this.armed()) return;
			this.irq = true;
			this.host.irq();
			this.schedule();
		});
	}

	private push(sample: number): void {
		const mask = this.out.length - 1;
		if (this.outN === this.out.length) {
			this.outR = (this.outR + 1) & mask;
			this.outN--;
		}
		this.out[this.outW] = sample;
		this.outW = (this.outW + 1) & mask;
		this.outN++;
	}
}
