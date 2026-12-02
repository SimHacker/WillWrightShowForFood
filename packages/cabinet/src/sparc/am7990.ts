// The AMD Am7990 LANCE Ethernet controller, after MAME's am79c90.cpp: the four CSRs, the
// initialization block, and the transmit and receive descriptor rings in memory. Frames sent
// go to onTransmit; frames for the machine come in through receive().

const CSR0_ERR = 0x8000;
const CSR0_BABL = 0x4000;
const CSR0_CERR = 0x2000;
const CSR0_MISS = 0x1000;
const CSR0_MERR = 0x0800;
const CSR0_RINT = 0x0400;
const CSR0_TINT = 0x0200;
const CSR0_IDON = 0x0100;
const CSR0_INTR = 0x0080;
const CSR0_INEA = 0x0040;
const CSR0_RXON = 0x0020;
const CSR0_TXON = 0x0010;
const CSR0_TDMD = 0x0008;
const CSR0_STOP = 0x0004;
const CSR0_STRT = 0x0002;
const CSR0_INIT = 0x0001;
const CSR0_ANY_ERR = CSR0_BABL | CSR0_CERR | CSR0_MISS | CSR0_MERR;
const CSR0_ANY_INTR = CSR0_BABL | CSR0_MISS | CSR0_MERR | CSR0_RINT | CSR0_TINT | CSR0_IDON;

const MODE_DRX = 0x0001;
const MODE_DTX = 0x0002;
const MODE_LOOP = 0x0004;
const MODE_DTCR = 0x0008;
const MODE_PROM = 0x8000;

const MD1_OWN = 0x8000;
const MD1_ERR = 0x4000;
const RMD1_BUFF = 0x0400;
const MD1_STP = 0x0200;
const MD1_ENP = 0x0100;
const TMD3_BUFF = 0x8000;
const TMD3_UFLO = 0x4000;

const RING_ADDR_MASK = 0xfffff8;
const INIT_ADDR_MASK = 0xfffffe;

/** The LANCE's view of memory: 16-bit words at 24-bit addresses. */
export interface LanceBus {
	read16(addr: number): number;
	write16(addr: number, data: number): void;
}

let crcTable: Int32Array | null = null;
export function crc32(b: Uint8Array): number {
	if (!crcTable) {
		crcTable = new Int32Array(256);
		for (let n = 0; n < 256; n++) {
			let c = n;
			for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
			crcTable[n] = c;
		}
	}
	let c = -1;
	for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
	return ~c >>> 0;
}

export class Am7990 {
	private csr = [CSR0_STOP, 0, 0, 0];
	private rap = 0;
	private mode = 0;
	private idon = false;
	readonly mac = new Uint8Array(6);
	private ladrf = [0, 0, 0, 0];
	private rxBase = 0;
	private txBase = 0;
	private rxMask = 0;
	private txMask = 0;
	private rxPos = 0;
	private txPos = 0;
	irq = false;
	onIrq: () => void = () => {};
	/** A frame the machine sent, without its FCS. */
	onTransmit: (frame: Uint8Array) => void = () => {};

	constructor(private readonly bus: LanceBus) {}

	reset(): void {
		this.rap = 0;
		this.csr[0] = CSR0_STOP;
		this.csr[3] = 0;
		this.mode = 0;
		this.idon = false;
		this.update();
	}

	/** Offset 0 is the register data port, 1 the register address port. */
	read(offset: number): number {
		if (offset) return this.rap;
		if (this.rap && !(this.csr[0]! & CSR0_STOP)) return 0;
		return this.csr[this.rap]!;
	}

	write(offset: number, data: number): void {
		if (offset) {
			this.rap = data & 3;
			return;
		}
		const c = this.csr;
		switch (this.rap) {
			case 0: {
				if (data & CSR0_STOP) {
					if (!(c[0]! & CSR0_STOP)) this.reset();
					return;
				}
				c[0]! &= ~(data & (CSR0_BABL | CSR0_CERR | CSR0_MISS | CSR0_MERR | CSR0_RINT | CSR0_TINT | CSR0_IDON));
				if (data & CSR0_INIT && !(c[0]! & CSR0_INIT)) {
					if (c[0]! & CSR0_STOP) this.initialize();
					else c[0]! |= this.idon ? CSR0_IDON : CSR0_INIT;
				}
				let poll = false;
				if (data & CSR0_STRT && !(c[0]! & CSR0_STRT)) {
					c[0]! |= CSR0_STRT;
					c[0]! &= ~CSR0_STOP;
					if (this.mode & MODE_DRX) c[0]! &= ~CSR0_RXON;
					else c[0]! |= CSR0_RXON;
					if (this.mode & MODE_DTX) c[0]! &= ~CSR0_TXON;
					else c[0]! |= CSR0_TXON;
					poll = true;
				}
				if (data & CSR0_TDMD && !(c[0]! & CSR0_TDMD)) {
					c[0]! |= CSR0_TDMD;
					poll = true;
				}
				if (data & CSR0_INEA) c[0]! |= CSR0_INEA;
				else c[0]! &= ~CSR0_INEA;
				this.flags();
				this.update();
				if (poll) this.transmitPoll();
				return;
			}
			case 1:
				if (c[0]! & CSR0_STOP) c[1] = data;
				return;
			case 2:
				if (c[0]! & CSR0_STOP) c[2] = data;
				return;
			case 3:
				if (c[0]! & CSR0_STOP) c[3] = data & 7;
				return;
		}
	}

	private flags(): void {
		const c = this.csr;
		if (c[0]! & CSR0_ANY_ERR) c[0]! |= CSR0_ERR;
		else c[0]! &= ~CSR0_ERR;
		if (c[0]! & CSR0_ANY_INTR) c[0]! |= CSR0_INTR;
		else c[0]! &= ~CSR0_INTR;
	}

	private update(): void {
		const v = !!(this.csr[0]! & CSR0_INEA) && !!(this.csr[0]! & CSR0_INTR);
		if (v !== this.irq) {
			this.irq = v;
			this.onIrq();
		}
	}

	private initialize(): void {
		const addr = ((this.csr[2]! << 16) | this.csr[1]!) & INIT_ADDR_MASK;
		const ib: number[] = [];
		for (let i = 0; i < 12; i++) ib.push(this.bus.read16(addr + i * 2));
		this.mode = ib[0]!;
		for (let i = 0; i < 3; i++) {
			this.mac[i * 2] = ib[1 + i]! & 0xff;
			this.mac[i * 2 + 1] = ib[1 + i]! >>> 8;
		}
		this.ladrf = [ib[4]!, ib[5]!, ib[6]!, ib[7]!];
		this.rxBase = ((ib[9]! << 16) | ib[8]!) & RING_ADDR_MASK;
		this.txBase = ((ib[11]! << 16) | ib[10]!) & RING_ADDR_MASK;
		this.rxMask = (1 << ((ib[9]! >>> 13) & 7)) - 1;
		this.txMask = (1 << ((ib[11]! >>> 13) & 7)) - 1;
		this.rxPos = 0;
		this.txPos = 0;
		this.csr[0]! |= CSR0_IDON | CSR0_INIT;
		this.csr[0]! &= ~CSR0_STOP;
		this.idon = true;
	}

	private static bufLength(md2: number): number {
		const n = -(md2 | 0xf000) & 0xffff;
		return n === 0 ? 4096 : n;
	}

	private ring(base: number, pos: number): number {
		return (base + (pos << 3)) & RING_ADDR_MASK;
	}

	private transmitPoll(): void {
		for (let guard = 0; guard <= this.txMask + 1; guard++) {
			if (!(this.csr[0]! & CSR0_TXON)) return;
			this.csr[0]! &= ~CSR0_TDMD;
			let ra = this.ring(this.txBase, this.txPos);
			let md1 = this.bus.read16(ra | 2);
			if (!(md1 & MD1_OWN)) return;
			if (!(md1 & MD1_STP)) {
				this.bus.write16(ra | 2, md1 & ~MD1_OWN);
				this.txPos = (this.txPos + 1) & this.txMask;
				continue;
			}
			const parts: Uint8Array[] = [];
			let ok = true;
			for (;;) {
				const md0 = this.bus.read16(ra);
				const len = Am7990.bufLength(this.bus.read16(ra | 4));
				md1 &= ~MD1_OWN;
				const at = ((md1 & 0xff) << 16) | md0;
				const buf = new Uint8Array(len);
				for (let i = 0; i < len; i++) buf[i] = this.readByte(at + i);
				parts.push(buf);
				if (md1 & MD1_ENP) break;
				const next = (this.txPos + 1) & this.txMask;
				const nra = this.ring(this.txBase, next);
				const nmd1 = nra !== ra ? this.bus.read16(nra | 2) : md1;
				if (!(nmd1 & MD1_OWN)) {
					md1 |= MD1_ERR;
					this.bus.write16(ra | 6, TMD3_BUFF | TMD3_UFLO);
					this.csr[0]! &= ~CSR0_TXON;
					ok = false;
					break;
				}
				this.bus.write16(ra | 2, md1);
				this.txPos = next;
				ra = nra;
				md1 = nmd1;
			}
			const frame = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
			let o = 0;
			for (const p of parts) {
				frame.set(p, o);
				o += p.length;
			}
			if (frame.length > 1518) this.csr[0]! |= CSR0_ERR | CSR0_BABL;
			this.bus.write16(ra | 2, md1);
			this.txPos = (this.txPos + 1) & this.txMask;
			this.csr[0]! |= CSR0_TINT;
			this.flags();
			this.update();
			if (!ok) return;
			if (this.mode & MODE_LOOP) this.receive(frame);
			else this.onTransmit(frame);
		}
	}

	private readByte(addr: number): number {
		const w = this.bus.read16(addr & ~1);
		return addr & 1 ? w & 0xff : w >>> 8;
	}

	private writeByte(addr: number, b: number): void {
		const w = this.bus.read16(addr & ~1);
		this.bus.write16(addr & ~1, addr & 1 ? (w & 0xff00) | b : (w & 0xff) | (b << 8));
	}

	private accepts(frame: Uint8Array): boolean {
		if (this.mode & MODE_PROM) return true;
		if (frame[0]! & 1) {
			if (frame.subarray(0, 6).every((b) => b === 0xff)) return true;
			// The top 6 bits of the address's CRC pick a bit of the 64-bit logical address filter.
			const bit = 63 - (crc32(frame.subarray(0, 6)) >>> 26);
			return !!(this.ladrf[bit >>> 4]! & (1 << (bit & 15)));
		}
		return frame.subarray(0, 6).every((b, i) => b === this.mac[i]);
	}

	/** A frame for the machine, without FCS. Returns false if it was not taken. */
	receive(frame: Uint8Array): boolean {
		if (!(this.csr[0]! & CSR0_RXON)) return false;
		if (!(this.mode & MODE_LOOP) && !this.accepts(frame)) return false;
		const full = new Uint8Array(frame.length + 4);
		full.set(frame);
		if (!(this.mode & MODE_DTCR)) {
			const c = crc32(frame);
			full[frame.length] = c & 0xff;
			full[frame.length + 1] = (c >>> 8) & 0xff;
			full[frame.length + 2] = (c >>> 16) & 0xff;
			full[frame.length + 3] = c >>> 24;
		}
		let ra = this.ring(this.rxBase, this.rxPos);
		let md1 = this.bus.read16(ra | 2);
		if (!(md1 & MD1_OWN)) {
			this.csr[0]! |= CSR0_MISS;
			this.flags();
			this.update();
			return false;
		}
		md1 |= MD1_STP;
		let off = 0;
		while (off < full.length) {
			const md0 = this.bus.read16(ra);
			const len = Am7990.bufLength(this.bus.read16(ra | 4));
			const at = ((md1 & 0xff) << 16) | md0;
			const n = Math.min(full.length - off, len);
			for (let i = 0; i < n; i++) this.writeByte(at + i, full[off + i]!);
			off += n;
			md1 &= ~MD1_OWN;
			if (off < full.length) {
				const next = (this.rxPos + 1) & this.rxMask;
				const nra = this.ring(this.rxBase, next);
				const nmd1 = nra !== ra ? this.bus.read16(nra | 2) : md1;
				if (!(nmd1 & MD1_OWN)) {
					md1 |= MD1_ERR | RMD1_BUFF;
					break;
				}
				this.bus.write16(ra | 2, md1);
				this.rxPos = next;
				ra = nra;
				md1 = nmd1;
			}
		}
		if (off === full.length) {
			md1 |= MD1_ENP;
			this.bus.write16(ra | 6, full.length & 0xfff);
		}
		this.bus.write16(ra | 2, md1);
		this.rxPos = (this.rxPos + 1) & this.rxMask;
		this.csr[0]! |= CSR0_RINT;
		this.flags();
		this.update();
		return true;
	}

	/** The registers and the rings, for a snapshot. */
	state(): LanceState {
		return {
			csr: [...this.csr], rap: this.rap, mode: this.mode, idon: this.idon, mac: [...this.mac], ladrf: [...this.ladrf],
			rxBase: this.rxBase, txBase: this.txBase, rxMask: this.rxMask, txMask: this.txMask, rxPos: this.rxPos, txPos: this.txPos, irq: this.irq,
		};
	}

	/** Puts back what `state` saved, without touching the interrupt hook. */
	setState(s: LanceState): void {
		this.csr = [...s.csr];
		this.rap = s.rap;
		this.mode = s.mode;
		this.idon = s.idon;
		this.mac.set(s.mac);
		this.ladrf = [...s.ladrf];
		this.rxBase = s.rxBase;
		this.txBase = s.txBase;
		this.rxMask = s.rxMask;
		this.txMask = s.txMask;
		this.rxPos = s.rxPos;
		this.txPos = s.txPos;
		this.irq = s.irq;
	}
}

/** What `Am7990.state` saves. */
export interface LanceState {
	csr: number[];
	rap: number;
	mode: number;
	idon: boolean;
	mac: number[];
	ladrf: number[];
	rxBase: number;
	txBase: number;
	rxMask: number;
	txMask: number;
	rxPos: number;
	txPos: number;
	irq: boolean;
}
