// The sun4c board: the MMU (segment and page maps, contexts, the boot state that fetches from
// the PROM), RAM, and the on-board I/O of type 1 space (the two SCCs, the M48T02 clock and
// NVRAM, the counter-timers, the interrupt register, auxio). Address decoding and register
// behaviour follow MAME's sun4.cpp and sun4c_mmu.cpp for the SPARCstation 1 (sun4_60).

import { Am7990 } from "./am7990.js";
import { Am79c30, type Am79c30State } from "./am79c30.js";
import { Sparc, type SparcBus } from "./cpu.js";
import { Esp } from "./esp.js";
import { I82072 } from "./i82072.js";
import { SBUS_TO_CPU, type SbusCard, type SbusHost } from "./sbus.js";
import type { ScsiTarget } from "./scsi.js";
import { SunKeyboard, SunMouse, type SerialDevice } from "./sunkbd.js";
import { type SccChannel, Z8530 } from "./z8530.js";

export interface Sun4cModel {
	name: string;
	nwindows: number;
	ctxMask: number;
	pmegMask: number;
	/** CPU clock in Hz. */
	clock: number;
	/**
	 * The IDPROM machine types this model's PROM takes, the first being the one a repaired IDPROM
	 * gets: 0x51 the SS1 and 0x52 the SS1+, which share a PROM; 0x55 the SS2.
	 */
	machineTypes: number[];
	/**
	 * Cycles added to each read of the boot PROM, instructions included. The SS2's POST times
	 * its level-14 counter against a loop run from the PROM, which on the board is an uncached
	 * 8-bit EPROM at about a microsecond a word; at RAM speed the loop ends first and the test
	 * fails. The SS1's PROM has no such test, and its timing is left as it was.
	 */
	promWait: number;
	/** The asynchronous error register's bits that a write sets: the SS2's POST checks 0x3f3. */
	aerMask: number;
	/** The asynchronous error address register copies bit 29 up into bits 30 and 31 when written, as the SS1's does; the SS2's keeps what was written. */
	aevaSignExtend: boolean;
	/** The asynchronous error data registers, words 4 and 5 of the error registers, keep what is written to them, as the SS2's POST checks. */
	aedWritable: boolean;
	/** Bits a cache data word reads back with whatever was written: bit 19 on the SS1, none on the SS2, whose POST checks each word. */
	cacheDataSet: number;
	/**
	 * A write the bus times out, through the write buffer, interrupts at level 15 until the
	 * interrupt register's enable-all bit is cleared, as the PROM's and NetBSD's handlers do.
	 * The SS2's POST waits for it; on the SS1 the error is only recorded, as before.
	 */
	asyncErrorIrq: boolean;
	/** Words in a line of the cache: 4 on the SS1 (16 bytes), 8 on the SS2 (32 bytes). */
	cacheLine: number;
}

export const SS1: Sun4cModel = { name: "SPARCstation 1", nwindows: 7, ctxMask: 7, pmegMask: 0x7f, clock: 20_000_000, machineTypes: [0x51, 0x52], promWait: 0, aerMask: 0xb0, aevaSignExtend: true, aedWritable: false, cacheDataSet: 1 << 19, asyncErrorIrq: false, cacheLine: 4 };
export const SS2: Sun4cModel = { name: "SPARCstation 2", nwindows: 8, ctxMask: 15, pmegMask: 0xff, clock: 40_000_000, machineTypes: [0x55], promWait: 39, aerMask: 0x3f3, aevaSignExtend: false, aedWritable: true, cacheDataSet: 0, asyncErrorIrq: true, cacheLine: 8 };

export interface Sun4cOptions {
	model?: Sun4cModel;
	/** The boot PROM image. */
	rom: Uint8Array;
	/** RAM in MB: 4, 8, 12, 16 (the default), 20, 24, 32, 48 or 64. */
	ramMB?: number;
	/** The 2 KB M48T02 contents, as MAME saves them in nvram/<machine>/timekpr. */
	nvram?: Uint8Array;
	/** The time the clock chip starts at, in seconds since 1970 (default: now). */
	epoch?: number;
	/** The SCSI targets by ID; the ESP is ID 7. */
	scsi?: (ScsiTarget | null)[];
	/** The cards in SBus slots 1 to 3. */
	sbus?: (SbusCard | null)[];
	/** On the keyboard SCC's channel A; without it the PROM reports no keyboard and uses ttya. */
	keyboard?: SunKeyboard;
	/** On the keyboard SCC's channel B. */
	mouse?: SunMouse;
}

// Page table entry bits.
export const PTE_VALID = 0x80000000 | 0;
export const PTE_WRITE = 0x40000000;
export const PTE_SYSTEM = 0x20000000;
export const PTE_NOCACHE = 0x10000000;
export const PTE_ACCESSED = 0x02000000;
export const PTE_MODIFIED = 0x01000000;

/** Direct-mapped translations. A hit is a RAM page; devices and faults stay on the walk. */
const TLB_MASK = 8191;
const TLB_WRITE = 1;
const TLB_SYSTEM = 2;
const TLB_DIRTY = 4;

// System enable register bits.
const ENA_NOTBOOT = 0x80;
const ENA_CACHE = 0x10;
const ENA_RESET = 0x04;

// DMA control register bits.
const DMA_DEV_ID = 0x80000000 | 0;
const DMA_TC = 0x4000;
const DMA_EN_CNT = 0x2000;
const DMA_BYTE_ADDR = 0x1800;
const DMA_REQ_PEND = 0x0400;
const DMA_EN_DMA = 0x0200;
const DMA_WRITE = 0x0100;
const DMA_RESET = 0x0080;
const DMA_DRAIN = 0x0040;
const DMA_FLUSH = 0x0020;
const DMA_INT_EN = 0x0010;
const DMA_PACK_CNT = 0x000c;
const DMA_ERR_PEND = 0x0002;
const DMA_INT_PEND = 0x0001;
const DMA_WRITE_ONLY = DMA_FLUSH;
const DMA_READ_WRITE = DMA_EN_CNT | DMA_EN_DMA | DMA_WRITE | DMA_RESET | DMA_DRAIN | DMA_INT_EN;

const LANE_SHIFT = [24, 16, 8, 0];
const LANE_MASK = [0xff000000 | 0, 0x00ff0000, 0x0000ff00, 0x000000ff];

const bcd = (n: number): number => ((Math.floor(n / 10) % 10) << 4) | n % 10;
const unbcd = (b: number): number => (b >> 4) * 10 + (b & 15);
/** Sun's kernels count the clock chip's year from 1968: SunOS 4.1.4 writes 58 for 2026, and a chip
 * that says 26 is "not initialized", so the kernel falls back to the file system's time. */
const YEAR0 = 1968;

/** The board registers `boardState` saves. Memory and the device state are not in it. */
export interface BoardState {
	clockBase: number;
	context: number;
	segBase: number;
	systemEnable: number;
	boot: boolean;
	parityErr: number;
	memErr: number;
	/** Absent in snapshots made before the SS2 had it. */
	asyncIrq?: boolean;
	irqReg: number;
	auxio: number;
	timerCount: number[];
	timerLimit: number[];
	dmaCtrl: number;
	dmaAddr: number;
	dmaCount: number;
	dmaPack: number;
	dmaTcRead: boolean;
	dmaIrq: boolean;
	nextTick: number;
	type1Va: number;
	resets: number;
	serial: { busy: boolean; due: number }[];
	/** Absent in snapshots taken before the audio chip was saved. */
	audio?: Am79c30State;
}

export class Sun4c implements SparcBus {
	readonly model: Sun4cModel;
	readonly cpu: Sparc;
	readonly ram: Int32Array;
	readonly rom: Int32Array;
	private readonly ramSetBase = new Int32Array(4);
	private readonly ramSetMask = new Int32Array(4);
	readonly ramWords: number;

	// MMU
	context = 0;
	readonly segmap = new Uint8Array(16 * 4096);
	readonly pte: Int32Array;
	private segBase = 0;
	systemEnable = 0;
	boot = true;
	readonly buserr = new Int32Array(16);
	readonly cacheTags = new Int32Array(0x4000);
	readonly cacheData = new Int32Array(0x4000);
	private type1Va = 0;
	parityErr = 0;
	memErr = 0;
	/** An asynchronous write error is interrupting at level 15. */
	asyncIrq = false;
	/**
	 * RAM words written while the memory error register's test bit (0x20) was set, with the
	 * byte lanes, 1 for the byte at offset 0 to 8 for offset 3, whose parity is wrong. While the
	 * bit is set or any word is here, RAM pages are kept out of the TLB and the CPU's page
	 * caches, so each access comes here to be checked. Only the POST does this, with the machine
	 * fresh from reset; a snapshot doesn't keep it.
	 */
	private readonly badParity = new Map<number, number>();
	private parityHeld = false;
	/**
	 * The cache is modelled only while the boot PROM has it on in the boot state, which is its
	 * self-test: tags filled on a read miss, data from a line on a hit, writes through. Then RAM
	 * pages stay out of the TLB and the CPU's page caches, as for parity. Once the PROM leaves
	 * the boot state the cache is not modelled, and costs nothing.
	 */
	private cacheHeld = false;
	private readonly inert = new Uint8Array(256);

	// Board
	readonly scc0 = new Z8530();
	readonly scc1 = new Z8530();
	readonly fdc = new I82072();
	readonly nvram: Uint8Array;
	private clockBase: number;
	readonly timerCount = new Int32Array(2);
	readonly timerLimit = new Int32Array(2);
	irqReg = 0;
	auxio = 0xc0;
	dmaCtrl = 0;
	dmaAddr = 0;
	dmaCount = 0;
	private dmaPack = 0;
	private dmaTcRead = false;
	private dmaIrq = false;
	private dmaBusy = false;
	readonly esp: Esp;
	readonly lance: Am7990;
	readonly audio: Am79c30;
	/** The cards in SBus slots 1 to 3. */
	readonly sbus: (SbusCard | null)[] = [null, null, null];
	private serial: { channel: SccChannel; dev: SerialDevice; busy: boolean; due: number }[] = [];

	private nextTick = 0;
	private readonly tlbCtx = new Uint16Array(TLB_MASK + 1);
	private readonly tlbVpn = new Int32Array(TLB_MASK + 1);
	private readonly tlbBase = new Int32Array(TLB_MASK + 1);
	private readonly tlbPerm = new Uint8Array(TLB_MASK + 1);
	private readonly cyclesPerTick: number;
	private sccEvent = Infinity;
	private events: { t: number; fn: () => void; disk: boolean }[] = [];
	private eventAt = Infinity;
	/** The first of the ESP's events pending: while there is one, idle time is the disk's, and skipped without the budget. */
	private diskAt = Infinity;
	/** Set when the PROM or the OS resets the machine through the system enable register. */
	resets = 0;

	constructor(opts: Sun4cOptions) {
		this.model = opts.model ?? SS1;
		this.cpu = new Sparc(this, { nwindows: this.model.nwindows });
		this.cpu.onIdle = (now) => this.idleSkip(now);
		// ASIs 5 to 7 and 0xc to 0xf are the cache flushes. Outside the PROM the cache is not emulated, so they do nothing.
		for (const asi of [5, 6, 7, 0xc, 0xd, 0xe, 0xf]) this.inert[asi] = 1;
		this.cpu.inertAsi = this.inert;
		this.cyclesPerTick = this.model.clock / 1_000_000;

		const mb = opts.ramMB ?? 16;
		const bytes = mb * 0x100000;
		const sets16 = Math.floor(bytes / 0x1000000);
		const sets4 = Math.floor((bytes % 0x1000000) / 0x400000);
		let base = 0;
		for (let s = 0; s < 4; s++) {
			if (s < sets16) {
				this.ramSetBase[s] = base;
				this.ramSetMask[s] = 0x3fffff;
				base += 0x400000;
			} else if (s < sets16 + sets4) {
				this.ramSetBase[s] = base;
				this.ramSetMask[s] = 0xfffff;
				base += 0x100000;
			}
		}
		this.ramWords = (sets16 + sets4) * 0x400000;
		this.ram = new Int32Array(Math.max(base, 1));

		this.rom = new Int32Array(0x20000).fill(-1);
		for (let i = 0; i + 3 < opts.rom.length && i < 0x80000; i += 4) {
			this.rom[i >> 2] = (opts.rom[i]! << 24) | (opts.rom[i + 1]! << 16) | (opts.rom[i + 2]! << 8) | opts.rom[i + 3]!;
		}

		this.pte = new Int32Array((this.model.pmegMask + 1) * 64);
		this.nvram = new Uint8Array(2048);
		if (opts.nvram) this.nvram.set(opts.nvram.subarray(0, 2048));
		this.repairIdprom();
		this.clockBase = opts.epoch ?? Math.floor(Date.now() / 1000);

		for (const scc of [this.scc0, this.scc1]) {
			scc.now = () => this.cpu.cycles;
			scc.schedule = (t) => {
				if (t < this.sccEvent) this.sccEvent = t;
				this.cpu.stopBy(t);
			};
			scc.onIrq = () => this.updateIrq();
		}
		this.fdc.onIrq = () => this.updateIrq();
		this.esp = new Esp({
			now: () => this.cpu.cycles,
			at: (t, fn) => this.schedule(t, fn, true),
			drq: (state) => this.scsiDrq(state),
			irq: () => this.dmaCheckInterrupts(),
		});
		this.esp.cyclesPerClock = this.model.clock / 10_000_000;
		// The LANCE reaches memory through DVMA, the top 16 MB of the supervisor's address space.
		this.lance = new Am7990({
			read16: (a) => {
				const w = this.dmaMemRead((0xff000000 | a) >>> 0);
				return a & 2 ? w & 0xffff : w >>> 16;
			},
			write16: (a, d) => {
				if (a & 2) this.dmaMemWrite((0xff000000 | a) >>> 0, d & 0xffff, 0xffff);
				else this.dmaMemWrite((0xff000000 | a) >>> 0, d << 16, 0xffff0000 | 0);
			},
		});
		this.lance.onIrq = () => this.updateIrq();
		opts.scsi?.forEach((t, id) => {
			if (id < 8) this.esp.targets[id] = t;
		});
		const host: SbusHost = {
			now: () => this.cpu.cycles,
			clock: this.model.clock,
			at: (t, fn) => this.schedule(t, fn),
			irq: () => this.updateIrq(),
		};
		opts.sbus?.forEach((card, slot) => {
			if (slot < 3 && card) {
				this.sbus[slot] = card;
				card.attach(host);
			}
		});
		if (opts.keyboard) {
			const kbd = opts.keyboard;
			this.scc0.a.port = { tx: (b) => kbd.receive(b) };
			this.attachSerial(this.scc0.a, kbd);
		}
		if (opts.mouse) this.attachSerial(this.scc0.b, opts.mouse);
		this.audio = new Am79c30(host);
		this.reset();
	}

	/** A device sending to an SCC channel, one character time (1200 baud, 10 bits) a byte. */
	private attachSerial(channel: SccChannel, dev: SerialDevice): void {
		const s = { channel, dev, busy: false, due: 0 };
		this.serial.push(s);
		dev.onQueue = () => this.serialPump(s);
	}

	private serialPump(s: { channel: SccChannel; dev: SerialDevice; busy: boolean; due: number }): void {
		if (s.busy || !s.dev.queue.length) return;
		s.busy = true;
		s.due = this.cpu.cycles + this.model.clock / 120;
		this.schedule(s.due, () => this.serialDeliver(s));
	}

	/** One queued byte arrives, a character time after it was sent. */
	private serialDeliver(s: { channel: SccChannel; dev: SerialDevice; busy: boolean; due: number }): void {
		s.busy = false;
		const q = s.dev.queue;
		if (!q.length) return;
		// With the receiver off the byte is lost, as on the wire; with the FIFO full it waits.
		if (!(s.channel.wr[3]! & 1)) q.shift();
		else if (s.channel.receive(q[0]!)) q.shift();
		if (q.length) this.serialPump(s);
		else s.dev.drained?.();
	}

	/** Plugs the LANCE into a network (the cabinet's adapter): its frames go to port.transmit. */
	plug(port: { transmit(frame: Uint8Array): void }): void {
		this.lance.onTransmit = (f) => port.transmit(f);
	}

	/**
	 * A frame from the network for the LANCE, arriving once it has crossed the wire at 10 Mbit/s
	 * (preamble, CRC and gap included). Never sooner, so a reply sent from inside the LANCE's
	 * transmit waits for it to finish. Frames in flight are not in a snapshot, as a resumed
	 * machine's cable loses them.
	 */
	receiveFrame(frame: Uint8Array): void {
		const bits = (frame.length + 8 + 4 + 12) * 8;
		this.schedule(this.cpu.cycles + Math.ceil((bits * this.model.clock) / 10_000_000), () => this.lance.receive(frame));
	}

	/** Calls fn once the CPU has run to cycle t. */
	schedule(t: number, fn: () => void, disk = false): void {
		this.events.push({ t, fn, disk });
		if (t < this.eventAt) this.eventAt = t;
		if (disk && t < this.diskAt) this.diskAt = t;
		this.cpu.stopBy(t);
	}

	private runEvents(now: number): void {
		this.cpu.forgetIdle();
		while (this.eventAt <= now) {
			let k = 0;
			for (let i = 1; i < this.events.length; i++) if (this.events[i]!.t < this.events[k]!.t) k = i;
			const e = this.events.splice(k, 1)[0]!;
			this.eventAt = this.diskAt = Infinity;
			for (const o of this.events) {
				if (o.t < this.eventAt) this.eventAt = o.t;
				if (o.disk && o.t < this.diskAt) this.diskAt = o.t;
			}
			e.fn();
		}
	}

	reset(): void {
		this.cpu.reset();
		this.context = 0;
		this.segBase = 0;
		this.systemEnable = 0;
		this.boot = true;
		this.cpu.inertAsi = null;
		this.buserr.fill(0);
		this.segmap.fill(0);
		this.pte.fill(0);
		this.flushTlb();
		this.parityErr = 0;
		this.memErr = 0;
		this.asyncIrq = false;
		this.badParity.clear();
		this.parityHeld = false;
		this.cacheHeld = false;
		this.irqReg = 0;
		this.auxio = 0xc0;
		this.timerCount.fill(0);
		this.timerLimit.fill(0);
		this.dmaCtrl = 0;
		this.dmaAddr = 0;
		this.dmaCount = 0;
		this.dmaPack = 0;
		this.dmaTcRead = false;
		this.dmaIrq = false;
		this.events = [];
		this.eventAt = this.diskAt = Infinity;
		this.esp.reset();
		this.lance.reset();
		this.scc0.reset();
		this.scc1.reset();
		this.fdc.reset();
		for (const card of this.sbus) card?.reset();
		this.audio.reset();
		for (const s of this.serial) s.busy = false;
		for (const s of this.serial) this.serialPump(s);
		this.nextTick = this.cpu.cycles + this.cyclesPerTick;
		this.updateIrq();
	}

	/** Runs for the given number of CPU cycles, or until the CPU stops in error mode or is held idle (`idleBudget`). */
	run(cycles: number): void {
		const cpu = this.cpu;
		const end = cpu.cycles + cycles;
		while (cpu.cycles < end && !cpu.errorMode && !this.idleHeld) {
			const k = this.ticksUntilLimit();
			const timerStop = this.nextTick + (k - 1) * this.cyclesPerTick;
			const stop = Math.min(end, timerStop, this.sccEvent, this.eventAt);
			if (cpu.cycles < stop) cpu.run(stop);
			const t = cpu.cycles;
			if (t >= this.eventAt) this.runEvents(t);
			if (t >= this.nextTick) {
				const n = Math.min(k, (((t - this.nextTick) / this.cyclesPerTick) | 0) + 1);
				this.advanceTicks(n);
				this.nextTick += n * this.cyclesPerTick;
			}
			if (t >= this.sccEvent) {
				this.sccEvent = Infinity;
				this.scc0.tick(t);
				this.scc1.tick(t);
				this.sccEvent = Math.min(this.scc0.nextEvent(), this.scc1.nextEvent());
			}
		}
	}

	/**
	 * Cycles the idle skip may still jump, Infinity for no limit. The page refills it from the wall
	 * clock, so idle time passes at the wall clock's pace: the window system's key repeat and double
	 * clicks, timed by the machine's clock, still work, and an idle machine costs the host little.
	 * Waiting for the disk is not charged to it: the emulated disk answers as soon as it is asked.
	 */
	idleBudget = Infinity;
	/** The idle skip had no budget left, and the run stopped in the idle loop. */
	idleHeld = false;

	private idleSkip(now: number): number {
		const gap = this.idleGap(now);
		if (gap <= 0) return 0;
		if (this.diskAt !== Infinity) return gap;
		if (this.idleBudget <= 0) {
			this.idleHeld = this.cpu.holdIdle = true;
			return 0;
		}
		const n = gap < this.idleBudget ? gap : this.idleBudget;
		this.idleBudget -= n;
		return n;
	}

	/** Cycles from now until the next timer limit, serial event or scheduled device event. */
	private idleGap(now: number): number {
		const k = this.ticksUntilLimit();
		let stop = this.nextTick + (k - 1) * this.cyclesPerTick;
		if (this.sccEvent < stop) stop = this.sccEvent;
		if (this.eventAt < stop) stop = this.eventAt;
		const gap = stop - now;
		return gap > 0 ? gap : 0;
	}

	/** Microsecond ticks until a counter matches its limit. An unaligned counter is one tick. */
	private ticksUntilLimit(): number {
		let n = 0x200000;
		for (let i = 0; i < 2; i++) {
			const low = this.timerCount[i]! & 0x7fffffff;
			const lim = this.timerLimit[i]! & 0x7fffffff;
			let diff = (lim - low) & 0x7fffffff;
			if (diff === 0) diff = 0x80000000;
			if ((diff & 1023) !== 0) return 1;
			const k = diff >>> 10;
			if (k < n) n = k;
		}
		return n;
	}

	/**
	 * Brings the counters up to the cycle the CPU is at, for a program reading or writing them
	 * part way through a run, short of a limit, which `run` stops for.
	 */
	private catchUp(): void {
		const now = this.cpu.cycles;
		if (now < this.nextTick) return;
		const n = Math.min(this.ticksUntilLimit() - 1, (((now - this.nextTick) / this.cyclesPerTick) | 0) + 1);
		if (n <= 0) return;
		this.advanceTicks(n);
		this.nextTick += n * this.cyclesPerTick;
	}

	/** Advances both counters by n microseconds. A counter that reaches its limit interrupts. */
	private advanceTicks(n: number): void {
		let changed = false;
		for (let i = 0; i < 2; i++) {
			const lim = this.timerLimit[i]! & 0x7fffffff;
			const low = this.timerCount[i]! & 0x7fffffff;
			let diff = (lim - low) & 0x7fffffff;
			if (diff === 0) diff = 0x80000000;
			if ((diff & 1023) === 0 && n >= diff >>> 10) {
				const rest = n - (diff >>> 10);
				this.timerCount[i] = ((0x80000000 | 1024) + (rest << 10)) | 0;
				this.timerLimit[i]! |= 0x80000000;
				changed = true;
			} else {
				const c = (this.timerCount[i]! + (n << 10)) | 0;
				this.timerCount[i] = c;
				if ((c & 0x7fffffff) === lim) {
					this.timerCount[i] = 0x80000000 | 1024;
					this.timerLimit[i]! |= 0x80000000;
					changed = true;
				}
			}
		}
		if (changed) this.updateIrq();
	}

	/** The CPU's interrupt level from the interrupt register, the timers and the devices. */
	updateIrq(): void {
		let lines = 0;
		const r = this.irqReg;
		if (r & 1) {
			if (r & 0x80 && (this.timerCount[1]! | this.timerLimit[1]!) < 0) lines |= 1 << 14;
			if (r & 0x20 && (this.timerCount[0]! | this.timerLimit[0]!) < 0) lines |= 1 << 10;
			if (r & 0x08) lines |= 1 << 6;
			if (r & 0x04) lines |= 1 << 4;
			if (r & 0x02) lines |= 1 << 1;
			if (this.scc0.irq || this.scc1.irq) lines |= 1 << 12;
			if (this.asyncIrq) lines |= 1 << 15;
		}
		if (this.fdc.irq) lines |= 1 << 11;
		if (this.dmaIrq) lines |= 1 << 3;
		if (this.lance.irq) lines |= 1 << 5;
		if (this.audio.irq) lines |= 1 << 13;
		for (const card of this.sbus) if (card?.irq) lines |= 1 << SBUS_TO_CPU[card.level]!;
		this.cpu.irl = lines ? 31 - Math.clz32(lines) : 0;
	}

	// ---- The CPU's view: address spaces by ASI ----

	read(asi: number, addr: number, mask: number): number {
		switch (asi) {
			case 8:
			case 9:
			case 10:
			case 11:
				return this.mmuRead(asi, addr >>> 2, mask);
			case 2:
				return this.systemRead(addr, mask);
			case 3: {
				const s = this.segmap[this.segBase + ((addr >>> 18) & 0xfff)]!;
				return mask === (0xffff0000 | 0) ? s << 16 : mask === (0xff000000 | 0) ? s << 24 : mask === -1 ? s : 0;
			}
			case 4:
				return this.pte[this.pmeg(addr >>> 2)]!;
		}
		return 0;
	}

	write(asi: number, addr: number, data: number, mask: number): void {
		switch (asi) {
			case 8:
			case 9:
			case 10:
			case 11:
				return this.mmuWrite(asi, addr >>> 2, data, mask);
			case 2:
				return this.systemWrite(addr, data, mask);
			case 5:
			case 6:
			case 7:
			case 0xc:
			case 0xd:
			case 0xe:
			case 0xf:
				if (this.boot) this.cacheFlush(asi, addr >>> 2);
				return;
			case 3: {
				const s = mask === (0xffff0000 | 0) ? (data >>> 16) & 0xff : mask === (0xff000000 | 0) ? (data >>> 24) & 0xff : mask === -1 ? data & 0xff : 0;
				this.segmap[this.segBase + ((addr >>> 18) & 0xfff)] = s;
				this.flushTlb();
				return;
			}
			case 4: {
				// Bits 23..16 of an entry are not stored.
				const i = this.pmeg(addr >>> 2);
				this.pte[i] = ((this.pte[i]! & ~mask) | (data & mask)) & (0xff00ffff | 0);
				this.flushTlb();
				return;
			}
		}
		// ASIs 5 to 7 and 0xc to 0xf are the cache flushes; the cache is not emulated.
	}

	/** Drops every cached translation. A segment or page map store, and a reset, call this. */
	private flushTlb(): void {
		this.tlbCtx.fill(0);
		this.cpu.clearFetch();
	}

	/** Remembers a RAM page so the next access in it skips the walk. The whole page has to sit in RAM. */
	private cacheRam(asi: number, word: number, pte: number): void {
		if (this.parityHeld || this.cacheHeld) return;
		const pageP = (pte & 0xffff) << 10;
		if ((pageP | 0x3ff) >= this.ramWords) return;
		const set = (pageP >>> 22) & 3;
		const base = this.ramSetBase[set]! + (pageP & this.ramSetMask[set]!);
		const vpn = word >>> 10;
		const slot = vpn & TLB_MASK;
		this.tlbCtx[slot] = this.context + 1;
		this.tlbVpn[slot] = vpn;
		this.tlbBase[slot] = base;
		this.tlbPerm[slot] = (pte & PTE_WRITE ? TLB_WRITE : 0) | (pte & PTE_SYSTEM ? TLB_SYSTEM : 0) | (pte & PTE_MODIFIED ? TLB_DIRTY : 0);
		if (asi < 10) this.rememberFetch(vpn, base, asi);
		else this.rememberData(vpn, base, asi, (pte & PTE_WRITE) !== 0 && (pte & PTE_MODIFIED) !== 0);
	}

	/** The CPU's data cache: the next load or store in this page skips the walk. */
	private rememberData(vpn: number, base: number, asi: number, write: boolean): void {
		const cpu = this.cpu;
		const slot = vpn & 63;
		cpu.dataTag[slot] = vpn | ((asi & 1) << 20);
		cpu.dataBase[slot] = base;
		cpu.dataWrite[slot] = write ? 1 : 0;
		cpu.dataRam = this.ram;
	}

	/** A whole page of frame-buffer pixels, so the next store in it skips the walk. */
	private rememberFrame(asi: number, word: number, pa: number, write: boolean): void {
		if (pa < 0x0a000000) return;
		const card = this.sbus[(pa - 0x0a000000) >>> 25];
		const frame = card?.framePage?.((pa & 0x1ffffff) & ~0xfff);
		if (!frame) return;
		const cpu = this.cpu;
		// One card's memory at a time: pages remembered for another card's are forgotten.
		if (cpu.fbVram !== frame.vram) cpu.fbTag.fill(-1);
		const vpn = word >>> 10;
		const slot = vpn & 31;
		cpu.fbTag[slot] = vpn | ((asi & 1) << 20);
		cpu.fbBase[slot] = frame.index;
		cpu.fbWrite[slot] = write ? 1 : 0;
		cpu.fbVram = frame.vram;
		cpu.fbDirty = frame.dirty;
		cpu.fbStride = frame.stride;
	}

	/** The instruction fetch uses this page until the supervisor bit or the context changes. */
	private rememberFetch(vpn: number, base: number, asi: number): void {
		const cpu = this.cpu;
		const tag = vpn | ((asi & 1) << 20);
		const slot = tag & 15;
		cpu.fetchTag[slot] = tag;
		cpu.fetchBase[slot] = base;
		cpu.fetchRam = this.ram;
	}

	// Inspection, for the page's panels: nothing here sets an accessed bit, fills a page cache or
	// touches a device.

	/** The page table entry for a virtual address in a context. */
	pteAt(va: number, ctx = this.context): number {
		const seg = this.segmap[(ctx & this.model.ctxMask) * 4096 + ((va >>> 18) & 0xfff)]! & this.model.pmegMask;
		return this.pte[(seg << 6) | ((va >>> 12) & 0x3f)]!;
	}

	/** The word at a physical address in RAM, or null past it. */
	peekPhysical(pa: number): number | null {
		const p = pa >>> 2;
		if (p >= this.ramWords) return null;
		const set = (p >>> 22) & 3;
		return this.ram[this.ramSetBase[set]! + (p & this.ramSetMask[set]!)]!;
	}

	/**
	 * The word at a virtual address in a context, or null where neither RAM nor the boot PROM is
	 * mapped there. In the boot state the supervisor's instructions come from the PROM, so
	 * `fetch` reads it whatever the address.
	 */
	peek(va: number, ctx = this.context, fetch = false): number | null {
		if (fetch && this.boot) return this.rom[(va >>> 2) & 0x1ffff]!;
		if (va >>> 0 >= 0x20000000 && va >>> 0 < 0xe0000000) return null;
		const pte = this.pteAt(va, ctx);
		if (!(pte & PTE_VALID)) return null;
		const pa = ((pte & 0xffff) * 4096 + (va & 0xfff)) >>> 0;
		const type = (pte >>> 26) & 3;
		if (type === 0) return this.peekPhysical(pa);
		if (type === 1 && pa < 0x80000) return this.rom[(pa >>> 2) & 0x1ffff]!;
		return null;
	}

	/**
	 * What a context maps: each run of pages contiguous in virtual and physical memory with the
	 * same entry bits, as its first address, physical page frame, page count and the entry.
	 */
	mapOf(ctx = this.context): { va: number; pa: number; pages: number; pte: number }[] {
		const runs: { va: number; pa: number; pages: number; pte: number }[] = [];
		const base = (ctx & this.model.ctxMask) * 4096;
		const flags = PTE_VALID | PTE_WRITE | PTE_SYSTEM | PTE_NOCACHE | (3 << 26);
		for (let s = 0; s < 4096; s++) {
			const seg = this.segmap[base + s]! & this.model.pmegMask;
			for (let pg = 0; pg < 64; pg++) {
				const pte = this.pte[(seg << 6) | pg]!;
				if (!(pte & PTE_VALID)) continue;
				const va = (((s << 18) | (pg << 12)) << 2) >> 2;
				const last = runs[runs.length - 1];
				if (last && ((last.pte ^ pte) & flags) === 0 && last.va + last.pages * 4096 === va && (last.pte & 0xffff) + last.pages === (pte & 0xffff)) last.pages++;
				else runs.push({ va, pa: pte & 0xffff, pages: 1, pte });
			}
		}
		return runs;
	}

	/** The page map index for a word address in the current context. */
	private pmeg(word: number): number {
		const seg = this.segmap[this.segBase + ((word >>> 16) & 0xfff)]! & this.model.pmegMask;
		return (seg << 6) | ((word >>> 10) & 0x3f);
	}

	/** The memory error register's byte lanes an access touches: 1 for the byte at offset 0 to 8 for offset 3. */
	private static parityLanes(mask: number): number {
		return (mask & 0xff000000 ? 1 : 0) | (mask & 0xff0000 ? 2 : 0) | (mask & 0xff00 ? 4 : 0) | (mask & 0xff ? 8 : 0);
	}

	/** Holds RAM out of the page caches while the test bit is set or a word has bad parity. */
	private holdParity(): void {
		const held = (this.parityErr & 0x20) !== 0 || this.badParity.size > 0;
		if (held && !this.parityHeld) this.flushTlb();
		this.parityHeld = held;
	}

	private holdCache(): void {
		const held = this.boot && (this.systemEnable & ENA_CACHE) !== 0;
		if (held && !this.cacheHeld) this.flushTlb();
		this.cacheHeld = held;
		this.cpu.inertAsi = this.boot ? null : this.inert;
	}

	/**
	 * A flush invalidates the line at the address, or with the hardware's help (ASIs 5 to 7) every line
	 * of the 4K block: by context the current context's user lines, by segment or page those of that
	 * segment or page that are the supervisor's or the current context's, and unconditionally (0xf) all.
	 */
	private cacheFlush(asi: number, word: number): void {
		const n = this.model.cacheLine;
		const block = asi <= 7 || asi === 0xf;
		const first = (word & 0x3fff) & (block ? -1024 : -n);
		const last = block ? first + 1024 : first + n;
		const ctx = this.context & this.model.ctxMask;
		const va = ((word >>> 14) & 0x3fff) << 2;
		const kind = asi <= 7 ? asi + 7 : asi;
		for (let line = first; line < last; line += n) {
			const tag = this.cacheTags[line]!;
			if (!(tag & 0x80000)) continue;
			const mine = ((tag >>> 22) & 0xf) === ctx;
			let hit: boolean;
			if (kind === 0xe) hit = !(tag & 0x100000) && mine;
			else if (kind === 0xf) hit = true;
			else hit = ((tag & 0x100000) !== 0 || mine) && ((tag ^ va) & (kind === 0xc ? 0xfff0 : 0xfffc)) === 0;
			if (hit) this.cacheTags[line] = tag & ~0x80000;
		}
	}

	/** The tag a line of this word gets on a miss: the context, the page's write and supervisor bits, valid, and the address above the cache. */
	private cacheTag(word: number, pte: number): number {
		return ((this.context & this.model.ctxMask) << 22) | (pte & PTE_WRITE ? 0x200000 : 0) | (pte & PTE_SYSTEM ? 0x100000 : 0) | 0x80000 | (((word >>> 14) & 0x3fff) << 2);
	}

	/** Whether the line holding this word is valid for its address, in this context unless it is the supervisor's. */
	private cacheHit(word: number): boolean {
		const tag = this.cacheTags[(word & 0x3fff) & -this.model.cacheLine]!;
		if (!(tag & 0x80000) || (tag & 0xfffc) !== (((word >>> 14) & 0x3fff) << 2)) return false;
		return (tag & 0x100000) !== 0 || ((tag >>> 22) & 0xf) === (this.context & this.model.ctxMask);
	}

	/** A write goes through to memory, and into the line on a hit; on a miss the line is no longer valid. */
	private cacheWrite(word: number, data: number, mask: number): void {
		const i = word & 0x3fff;
		if (this.cacheHit(word)) this.cacheData[i] = (this.cacheData[i]! & ~mask) | (data & mask);
		else this.cacheTags[i & -this.model.cacheLine]! &= ~0x80000;
	}

	/** A read miss in cacheable RAM: the whole line from RAM, and its tag. */
	private cacheFill(word: number, pte: number): void {
		const n = this.model.cacheLine;
		const line = (word & 0x3fff) & -n;
		const p = ((pte & 0xffff) << 10) | (word & 0x3ff & -n);
		const set = (p >>> 22) & 3;
		const at = this.ramSetBase[set]! + (p & this.ramSetMask[set]!);
		for (let k = 0; k < n; k++) this.cacheData[line + k] = this.ram[at + k]!;
		this.cacheTags[line] = this.cacheTag(word, pte);
	}

	/** The low bits of the synchronous error address that MAME records for a partial access. */
	private static laneBits(mask: number): number {
		if (mask === 0x0000ffff || mask === 0x0000ff00) return 2;
		if (mask === 0x00ff0000) return 1;
		if (mask === 0x000000ff) return 3;
		return 0;
	}

	private mmuRead(asi: number, word: number, mask: number): number {
		if (asi === 9 && this.boot) {
			this.cpu.cycles += this.model.promWait;
			return this.rom[word & 0x1ffff]!;
		}
		if (this.cacheHeld && asi >= 10 && this.cacheHit(word)) return this.cacheData[word & 0x3fff]!;
		const vpn = word >>> 10;
		const slot = vpn & TLB_MASK;
		if (this.tlbCtx[slot] === this.context + 1 && this.tlbVpn[slot] === vpn) {
			const perm = this.tlbPerm[slot]!;
			if (!((perm & TLB_SYSTEM) && (asi & 1) === 0)) {
				const base = this.tlbBase[slot]!;
				if (asi < 10) this.rememberFetch(vpn, base, asi);
				else this.rememberData(vpn, base, asi, (perm & TLB_WRITE) !== 0 && (perm & TLB_DIRTY) !== 0);
				return this.ram[base + (word & 0x3ff)]!;
			}
		}
		const i = this.pmeg(word);
		const pte = this.pte[i]!;
		if (pte >= 0) {
			this.cpu.mae = true;
			this.buserr[0] = (this.buserr[0]! | 0x80) & ~0x8000;
			this.buserr[1] = (word << 2) | Sun4c.laneBits(mask);
			return 0;
		}
		if (pte & PTE_SYSTEM && (asi === 8 || asi === 10)) {
			this.cpu.mae = true;
			this.buserr[0] = (this.buserr[0]! | 0x40) & ~0x8000;
			this.buserr[1] = word << 2;
			return 0;
		}
		if ((pte & PTE_ACCESSED) === 0) this.pte[i] = pte | PTE_ACCESSED;
		const p = ((pte & 0xffff) << 10) | (word & 0x3ff);
		switch ((pte >>> 26) & 3) {
			case 0:
				if (p < this.ramWords) {
					const set = (p >>> 22) & 3;
					const at = this.ramSetBase[set]! + (p & this.ramSetMask[set]!);
					if (this.parityHeld && this.parityErr & 0x10) {
						const bad = (this.badParity.get(at) ?? 0) & Sun4c.parityLanes(mask);
						if (bad) {
							this.parityErr = (this.parityErr & 0x3f) | (this.parityErr & 0x80 ? 0x40 : 0) | 0x80 | bad;
							this.buserr[0] = 0x08;
							this.buserr[1] = (word << 2) | Sun4c.laneBits(mask);
							this.cpu.mae = true;
							if (this.cacheHeld && asi >= 10 && !(pte & PTE_NOCACHE)) this.cacheFill(word, pte);
							return 0;
						}
					}
					if (this.cacheHeld && asi >= 10 && !(pte & PTE_NOCACHE)) this.cacheFill(word, pte);
					this.cacheRam(asi, word, pte | PTE_ACCESSED);
					return this.ram[at]!;
				}
				if (p >= 0x1000000 && p < 0x4000000) {
					this.buserr[0] = 0x20;
					this.buserr[1] = 0x04000000 + (p << 2);
					this.cpu.mae = true;
				}
				return -1;
			case 1: {
				this.type1Va = word;
				const pa = p << 2;
				const v = this.type1Read(pa, mask);
				if (!this.cpu.mae && asi >= 10) this.rememberFrame(asi, word, pa, (pte & PTE_WRITE) !== 0 && (pte & PTE_MODIFIED) !== 0);
				return v;
			}
		}
		this.cpu.mae = true;
		this.buserr[0] = 0x20;
		this.buserr[1] = word << 2;
		return 0;
	}

	private mmuWrite(asi: number, word: number, data: number, mask: number): void {
		const vpn = word >>> 10;
		const slot = vpn & TLB_MASK;
		if (this.tlbCtx[slot] === this.context + 1 && this.tlbVpn[slot] === vpn) {
			const perm = this.tlbPerm[slot]!;
			if ((perm & TLB_WRITE) && (perm & TLB_DIRTY) && !((perm & TLB_SYSTEM) && (asi & 1) === 0)) {
				const base = this.tlbBase[slot]!;
				if (asi >= 10) this.rememberData(vpn, base, asi, true);
				const k = base + (word & 0x3ff);
				this.ram[k] = (this.ram[k]! & ~mask) | (data & mask);
				return;
			}
		}
		const i = this.pmeg(word);
		const pte = this.pte[i]!;
		if (pte >= 0) {
			this.cpu.mae = true;
			this.buserr[0]! |= 0x8080;
			this.buserr[1] = (word << 2) | Sun4c.laneBits(mask);
			return;
		}
		if (!(pte & PTE_WRITE) || (pte & PTE_SYSTEM && (asi === 8 || asi === 10))) {
			this.cpu.mae = true;
			this.buserr[0]! |= 0x8040;
			this.buserr[1] = word << 2;
			return;
		}
		if ((pte & (PTE_ACCESSED | PTE_MODIFIED)) !== (PTE_ACCESSED | PTE_MODIFIED)) this.pte[i] = pte | PTE_ACCESSED | PTE_MODIFIED;
		const p = ((pte & 0xffff) << 10) | (word & 0x3ff);
		switch ((pte >>> 26) & 3) {
			case 0:
				if (p < this.ramWords) {
					const set = (p >>> 22) & 3;
					const k = this.ramSetBase[set]! + (p & this.ramSetMask[set]!);
					this.ram[k] = (this.ram[k]! & ~mask) | (data & mask);
					if (this.parityHeld) {
						const lanes = Sun4c.parityLanes(mask);
						const bad = this.parityErr & 0x20 ? (this.badParity.get(k) ?? 0) | lanes : (this.badParity.get(k) ?? 0) & ~lanes;
						if (bad) this.badParity.set(k, bad);
						else this.badParity.delete(k);
						this.holdParity();
					}
					if (this.cacheHeld && asi >= 10 && !(pte & PTE_NOCACHE)) this.cacheWrite(word, data, mask);
					this.cacheRam(asi, word, pte | PTE_ACCESSED | PTE_MODIFIED);
				} else if (p >= 0x1000000 && p < 0x4000000) {
					this.buserr[0] = 0x8020;
					this.buserr[1] = 0x04000000 + (p << 2);
					this.cpu.mae = true;
				}
				return;
			case 1: {
				this.type1Va = word;
				const pa = p << 2;
				this.type1Write(pa, data, mask);
				if (!this.cpu.mae && asi >= 10) this.rememberFrame(asi, word, pa, true);
				return;
			}
		}
		this.cpu.mae = true;
		this.buserr[0] = 0x8020;
		this.buserr[1] = word << 2;
	}

	// ---- ASI 2: system space ----

	private systemRead(addr: number, mask: number): number {
		const word = addr >>> 2;
		switch (addr >>> 28) {
			case 3:
				return this.context << (mask === 0x00ff0000 ? 16 : 24);
			case 4:
				return this.systemEnable << 24;
			case 6: {
				const v = this.buserr[word & 15]!;
				this.buserr[word & 15] = 0;
				return v;
			}
			case 8:
				return this.cacheTags[(word & 0x3fff) & -this.model.cacheLine]!;
			case 9:
				return this.cacheData[word & 0x3fff]!;
			case 15: {
				// The boot UART: ttya's SCC, directly. Word 0 is channel B, 1 is A.
				const w = word & 3;
				if (w > 1) return -1;
				const base = w === 1 ? 4 : 0;
				return mask === (0xff000000 | 0) ? this.scc1.read(base) << 24 : this.scc1.read(base | 2) << 8;
			}
		}
		return 0;
	}

	private systemWrite(addr: number, data: number, mask: number): void {
		const word = addr >>> 2;
		switch (addr >>> 28) {
			case 3:
				this.context = (data >>> 24) & 0xff;
				this.segBase = (this.context & this.model.ctxMask) * 4096;
				this.cpu.clearFetch();
				return;
			case 4:
				this.systemEnable = (data >>> 24) & 0xff;
				this.boot = !(this.systemEnable & ENA_NOTBOOT);
				this.cpu.clearFetch();
				if (this.systemEnable & ENA_RESET) {
					this.resets++;
					this.systemEnable = 0;
					this.boot = true;
					this.cpu.resetPending = true;
				}
				this.holdCache();
				return;
			case 6: {
				const w = word & 15;
				if (w === 0) this.buserr[0] = (data & 0xff) | 0x8000;
				else if (w === 1) this.buserr[1] = data;
				else if (w === 2) this.buserr[2] = data & this.model.aerMask;
				else if (w === 3) this.buserr[3] = this.model.aevaSignExtend ? (data & 0x3fffffff) | ((data & 0x20000000) << 1) | ((data & 0x20000000) << 2) : data;
				else if ((w === 4 || w === 5) && this.model.aedWritable) this.buserr[w] = data;
				return;
			}
			case 8:
				this.cacheTags[(word & 0x3fff) & -this.model.cacheLine] = data & 0x03f8fffc;
				return;
			case 9:
				this.cacheData[word & 0x3fff] = (this.cacheData[word & 0x3fff]! & ~mask) | (data & mask) | this.model.cacheDataSet;
				return;
			case 15: {
				const w = word & 3;
				if (w > 1) return;
				const base = w === 1 ? 4 : 0;
				if (mask === (0xff000000 | 0)) this.scc1.write(base, (data >>> 24) & 0xff);
				else this.scc1.write(base | 2, (data >>> 8) & 0xff);
				return;
			}
		}
	}

	// ---- Type 1 space: the on-board I/O ----

	/** Reads byte lanes from an 8-bit device that decodes every byte address. */
	private bytes(mask: number, read: (lane: number) => number): number {
		let v = 0;
		for (let lane = 0; lane < 4; lane++) if (mask & LANE_MASK[lane]!) v |= (read(lane) & 0xff) << LANE_SHIFT[lane]!;
		return v;
	}

	private writeBytes(data: number, mask: number, write: (lane: number, b: number) => void): void {
		for (let lane = 0; lane < 4; lane++) if (mask & LANE_MASK[lane]!) write(lane, (data >>> LANE_SHIFT[lane]!) & 0xff);
	}

	/** Called on every type 1 access, for tracing: write is false for reads, data is the value read or written. */
	onIo: ((write: boolean, pa: number, data: number, mask: number) => void) | null = null;

	type1Read(pa: number, mask: number): number {
		if (this.onIo) {
			const v = this.type1ReadDecode(pa, mask);
			this.onIo(false, pa, v, mask);
			return v;
		}
		return this.type1ReadDecode(pa, mask);
	}

	type1Write(pa: number, data: number, mask: number): void {
		this.onIo?.(true, pa, data, mask);
		this.type1WriteDecode(pa, data, mask);
	}

	private type1ReadDecode(pa: number, mask: number): number {
		switch (pa >>> 24) {
			case 0x00:
			case 0x01: {
				if (pa & 0xfffff0) break;
				const scc = pa >>> 24 ? this.scc1 : this.scc0;
				const base = pa & 0xc;
				let v = 0;
				if (mask & LANE_MASK[0]!) v |= scc.read(base) << 24;
				if (mask & LANE_MASK[2]!) v |= scc.read(base | 2) << 8;
				return v;
			}
			case 0x02:
				if (pa & 0xfff800) break;
				return this.bytes(mask, (lane) => this.nvramRead((pa & 0x7fc) | lane));
			case 0x03: {
				const t = (pa >>> 3) & 1;
				this.catchUp();
				if (pa & 4) {
					const v = this.timerLimit[t]!;
					this.timerCount[t]! &= 0x7fffffff;
					this.timerLimit[t]! &= 0x7fffffff;
					this.updateIrq();
					return v;
				}
				return this.timerCount[t]!;
			}
			case 0x04:
				if (pa & 0xfffff8) break;
				if (pa & 4) return this.memErr;
				{
					const v = this.parityErr;
					this.parityErr &= ~0xcf;
					return v;
				}
			case 0x05:
				if (pa & 0xfffffc) break;
				return this.bytes(mask, () => this.irqReg);
			case 0x06:
				if (pa & 0xf80000) break;
				this.cpu.cycles += this.model.promWait;
				return this.rom[(pa >>> 2) & 0x1ffff]!;
			case 0x07:
				if (pa >= 0x07201000 && pa < 0x07201020) return this.bytes(mask, (lane) => this.audio.read((pa & 0x1f) + lane));
				if ((pa & 0xfffff8) === 0x200000) return this.bytes(mask, (lane) => this.fdcRead((pa & 4) | lane));
				if ((pa & 0xfffffc) === 0x400000) return mask & 0xff ? this.auxio : 0;
				break;
			case 0x08:
				if (pa === 0x08000000) return 0xfe810101 | 0;
				if ((pa & 0xfffff0) === 0x400000) {
					switch ((pa >>> 2) & 3) {
						case 0: return this.dmaCtrlRead();
						case 1: return this.dmaAddr;
						case 2: return this.dmaCount;
					}
				}
				if (pa >= 0x08800000 && pa < 0x08800030) return mask & LANE_MASK[0]! ? this.espRead((pa >>> 2) & 15) << 24 : 0;
				if ((pa & 0xfffffc) === 0xc00000) {
					let v = 0;
					if (mask & 0xffff0000) v |= this.lance.read(0) << 16;
					if (mask & 0xffff) v |= this.lance.read(1);
					return v;
				}
				break;
		}
		if (pa >= 0x0a000000) {
			// SBus slots 1 to 3; an empty one times out.
			const card = this.sbus[(pa - 0x0a000000) >>> 25];
			if (card) return card.read(pa & 0x1ffffff, mask);
			this.cpu.mae = true;
			return 0;
		}
		this.buserr[2] = 0x20;
		this.buserr[3] = this.type1Va << 2;
		return 0;
	}

	private type1WriteDecode(pa: number, data: number, mask: number): void {
		switch (pa >>> 24) {
			case 0x00:
			case 0x01: {
				if (pa & 0xfffff0) break;
				const scc = pa >>> 24 ? this.scc1 : this.scc0;
				const base = pa & 0xc;
				if (mask & LANE_MASK[0]!) scc.write(base, (data >>> 24) & 0xff);
				if (mask & LANE_MASK[2]!) scc.write(base | 2, (data >>> 8) & 0xff);
				return;
			}
			case 0x02:
				if (pa & 0xfff800) break;
				return this.writeBytes(data, mask, (lane, b) => this.nvramWrite((pa & 0x7fc) | lane, b));
			case 0x03: {
				const t = (pa >>> 3) & 1;
				this.catchUp();
				if (pa & 4) {
					this.timerLimit[t] = (this.timerLimit[t]! & ~mask) | (data & mask);
					this.timerCount[t] = 1 << 10;
				} else this.timerCount[t] = (this.timerCount[t]! & ~mask) | (data & mask);
				this.cpu.stopBy(this.nextTick + (this.ticksUntilLimit() - 1) * this.cyclesPerTick);
				this.updateIrq();
				return;
			}
			case 0x04:
				if (pa & 0xfffff8) break;
				if (pa & 4) this.memErr = (this.memErr & ~mask) | (data & mask);
				else {
					this.parityErr = (this.parityErr & ~mask) | (data & mask);
					this.holdParity();
				}
				return;
			case 0x05:
				if (pa & 0xfffffc) break;
				this.writeBytes(data, mask, (_lane, b) => {
					this.irqReg = b;
					if (!(b & 1)) this.asyncIrq = false;
				});
				this.updateIrq();
				return;
			case 0x06:
				if (pa & 0xf80000) break;
				return;
			case 0x07:
				if (pa >= 0x07201000 && pa < 0x07201020) return this.writeBytes(data, mask, (lane, b) => this.audio.write((pa & 0x1f) + lane, b));
				if ((pa & 0xfffff8) === 0x200000) return this.writeBytes(data, mask, (lane, b) => this.fdcWrite((pa & 4) | lane, b));
				if ((pa & 0xfffffc) === 0x400000) {
					if (mask & 0xff) this.auxioWrite(data & 0xff);
					return;
				}
				break;
			case 0x08:
				if ((pa & 0xfffff0) === 0x400000) {
					switch ((pa >>> 2) & 3) {
						case 0: return this.dmaCtrlWrite(data, mask);
						case 1: this.dmaAddr = (this.dmaAddr & ~mask) | (data & mask); return;
						case 2: this.dmaCount = (this.dmaCount & ~mask) | (data & mask); return;
					}
				}
				if (pa >= 0x08800000 && pa < 0x08800030) {
					if (mask & LANE_MASK[0]!) this.espWrite((pa >>> 2) & 15, (data >>> 24) & 0xff);
					return;
				}
				if ((pa & 0xfffffc) === 0xc00000) {
					if (mask & 0xffff0000) this.lance.write(0, (data >>> 16) & 0xffff);
					if (mask & 0xffff) this.lance.write(1, data & 0xffff);
					return;
				}
				break;
		}
		if (pa >= 0x0a000000) {
			const card = this.sbus[(pa - 0x0a000000) >>> 25];
			if (card) card.write(pa & 0x1ffffff, data, mask);
			else this.cpu.mae = true;
			return;
		}
		this.buserr[2] = 0x120;
		this.buserr[3] = this.type1Va << 2;
		if (this.model.asyncErrorIrq) {
			this.asyncIrq = true;
			this.updateIrq();
		}
	}

	private auxioWrite(v: number): void {
		this.auxio = (this.auxio & 0xf0) | (v & 0x0f);
		// Drive select with no disk: report the disk changed (none inserted).
		if (this.auxio & 0x08) this.auxio |= 0x10;
		else this.auxio &= ~0x30;
	}

	// ---- The M48T02: 2 KB of NVRAM with the IDPROM in the 32 bytes before the clock, and the clock in the last 8 ----

	/**
	 * A blank IDPROM reads as format 0xff, serial 16777215, Ethernet ff:ff:ff:ff:ff:ff and hostid
	 * ffffffff, and the PROM says the IDPROM contents are invalid. A SPARCstation 1's is format 1,
	 * type 0x51, Ethernet 8:0:20:0:0:1 and hostid 51000001; an SS2's is type 0x55 and hostid
	 * 55000001. One that already has format 1 and a type this model's PROM takes is left as it was;
	 * another model's, an SS1's NVRAM in an SS2, is written for this one.
	 */
	repairIdprom(): void {
		const at = 0x7d8;
		const type = this.model.machineTypes[0]!;
		if (this.nvram[at] === 0x01 && this.model.machineTypes.includes(this.nvram[at + 1]!)) return;
		const date = Math.floor(Date.UTC(1992, 0, 1) / 1000);
		const body = [
			0x01, type, 0x08, 0x00, 0x20, 0x00, 0x00, 0x01,
			(date >>> 24) & 0xff, (date >>> 16) & 0xff, (date >>> 8) & 0xff, date & 0xff,
			0x00, 0x00, 0x01,
		];
		let sum = 0;
		for (const b of body) sum ^= b;
		body.push(sum);
		for (let i = 0; i < body.length; i++) this.nvram[at + i] = body[i]!;
	}

	/** Sets the time of day to `unix` seconds since 1970, and writes it into the clock registers. */
	setTime(unix: number): void {
		this.clockBase = Math.floor(unix) - Math.floor(this.cpu.cycles / this.model.clock);
		this.clockToRam();
	}

	private now(): number {
		return this.clockBase + Math.floor(this.cpu.cycles / this.model.clock);
	}

	/** Copies the running clock into the registers, unless the read or write bit holds them. */
	private clockToRam(): void {
		if (this.nvram[0x7f8]! & 0xc0) return;
		const d = new Date(this.now() * 1000);
		const n = this.nvram;
		n[0x7f9] = (n[0x7f9]! & 0x80) | bcd(d.getUTCSeconds());
		n[0x7fa] = bcd(d.getUTCMinutes());
		n[0x7fb] = bcd(d.getUTCHours());
		n[0x7fc] = (n[0x7fc]! & 0xf8) | (d.getUTCDay() + 1);
		n[0x7fd] = bcd(d.getUTCDate());
		n[0x7fe] = bcd(d.getUTCMonth() + 1);
		n[0x7ff] = bcd((d.getUTCFullYear() - YEAR0) % 100);
	}

	private nvramRead(i: number): number {
		if (i >= 0x7f9) this.clockToRam();
		return this.nvram[i]!;
	}

	private nvramWrite(i: number, b: number): void {
		if (i === 0x7f8) {
			const old = this.nvram[0x7f8]!;
			if (old & 0x80 && !(b & 0x80)) {
				// The write bit falls: the clock takes the registers' time.
				const n = this.nvram;
				const year = YEAR0 + unbcd(n[0x7ff]!);
				const t = Date.UTC(year, unbcd(n[0x7fe]! & 0x1f) - 1, unbcd(n[0x7fd]! & 0x3f), unbcd(n[0x7fb]! & 0x3f), unbcd(n[0x7fa]! & 0x7f), unbcd(n[0x7f9]! & 0x7f));
				this.clockBase = Math.floor(t / 1000) - Math.floor(this.cpu.cycles / this.model.clock);
			}
			// The registers follow the clock until the read or write bit holds them, at the time it is set.
			if (!(old & 0xc0) && b & 0xc0) this.clockToRam();
			this.nvram[0x7f8] = b;
			return;
		}
		this.nvram[i] = b;
	}

	// ---- The floppy controller ----

	private fdcRead(reg: number): number {
		return this.fdc.read(reg);
	}

	private fdcWrite(reg: number, b: number): void {
		this.fdc.write(reg, b);
	}

	// ---- The DMA engine for the ESP, after MAME's sun4.cpp ----

	private dmaCheckInterrupts(): void {
		const tc = !!(this.dmaCtrl & DMA_TC) && !this.dmaTcRead;
		this.dmaCtrl &= ~DMA_INT_PEND;
		if (tc || this.esp.irq) this.dmaCtrl |= DMA_INT_PEND;
		const irq = !!(this.dmaCtrl & (DMA_INT_PEND | DMA_ERR_PEND)) && !!(this.dmaCtrl & DMA_INT_EN);
		if (irq !== this.dmaIrq) {
			this.dmaIrq = irq;
			this.updateIrq();
		}
	}

	/** A word of memory as the DMA engine sees it: through the MMU, as supervisor data, in the current context. */
	private dmaMemRead(addr: number): number {
		const mae = this.cpu.mae;
		const v = this.mmuRead(11, addr >>> 2, -1);
		this.cpu.mae = mae;
		return v;
	}

	private dmaMemWrite(addr: number, data: number, mask: number): void {
		const mae = this.cpu.mae;
		this.mmuWrite(11, addr >>> 2, data, mask);
		this.cpu.mae = mae;
	}

	private dmaTransfer(): void {
		if (this.dmaBusy) return;
		this.dmaBusy = true;
		if (this.dmaCtrl & DMA_WRITE) {
			let pack = (this.dmaCtrl & DMA_PACK_CNT) >>> 2;
			while (this.dmaCtrl & DMA_REQ_PEND) {
				this.dmaPack |= this.esp.dmaRead() << ((3 - pack) * 8);
				if (this.dmaCtrl & DMA_EN_CNT) this.dmaCount = (this.dmaCount - 1) | 0;
				if (++pack === 4) {
					this.dmaMemWrite(this.dmaAddr, this.dmaPack, -1);
					pack = 0;
					this.dmaPack = 0;
					this.dmaAddr = (this.dmaAddr + 4) | 0;
				}
			}
			this.dmaCtrl = (this.dmaCtrl & ~DMA_PACK_CNT) | (pack << 2);
		} else {
			let word = 0;
			let cached = false;
			while (this.dmaCtrl & DMA_REQ_PEND) {
				if (!cached) {
					word = this.dmaMemRead(this.dmaAddr);
					cached = true;
				}
				this.esp.dmaWrite((word >>> ((3 - (this.dmaAddr & 3)) * 8)) & 0xff);
				if ((this.dmaAddr & 3) === 3) cached = false;
				this.dmaAddr = (this.dmaAddr + 1) | 0;
				if (this.dmaCtrl & DMA_EN_CNT) this.dmaCount = (this.dmaCount - 1) | 0;
			}
		}
		this.dmaBusy = false;
		if (this.dmaCount === 0 && this.dmaCtrl & DMA_EN_CNT) {
			this.dmaCtrl |= DMA_TC;
			this.dmaTcRead = false;
			this.dmaCheckInterrupts();
		}
	}

	private scsiDrq(state: boolean): void {
		this.dmaCtrl &= ~DMA_REQ_PEND;
		if (state) {
			this.dmaCtrl |= DMA_REQ_PEND;
			if (this.dmaCtrl & DMA_EN_DMA) this.dmaTransfer();
		}
	}

	private dmaCtrlRead(): number {
		if (this.dmaCtrl & DMA_TC) {
			this.dmaTcRead = true;
			this.dmaCheckInterrupts();
		}
		return (this.dmaCtrl & ~(DMA_WRITE_ONLY | DMA_BYTE_ADDR)) | DMA_DEV_ID;
	}

	private dmaCtrlWrite(data: number, mask: number): void {
		const m = mask & DMA_READ_WRITE;
		this.dmaCtrl = (this.dmaCtrl & ~m) | (data & m);
		if (data & DMA_RESET) {
			this.dmaCtrl &= ~(DMA_ERR_PEND | DMA_PACK_CNT | DMA_INT_EN | DMA_FLUSH | DMA_DRAIN | DMA_WRITE | DMA_EN_DMA | DMA_REQ_PEND | DMA_EN_CNT | DMA_TC);
		} else if (data & DMA_FLUSH) {
			this.dmaCtrl &= ~(DMA_PACK_CNT | DMA_ERR_PEND | DMA_TC);
			this.dmaCheckInterrupts();
		} else if (data & DMA_DRAIN) {
			this.dmaCtrl &= ~DMA_DRAIN;
			const pack = (this.dmaCtrl & DMA_PACK_CNT) >>> 2;
			for (let i = 0; i < pack; i++) {
				this.dmaMemWrite(this.dmaAddr, this.dmaPack, LANE_MASK[i]!);
				this.dmaAddr = (this.dmaAddr + 1) | 0;
			}
			this.dmaPack = 0;
			this.dmaCtrl &= ~DMA_PACK_CNT;
		}
		if (data & DMA_EN_DMA && this.dmaCtrl & DMA_REQ_PEND) {
			this.dmaTransfer();
			this.esp.dmaMoved();
		}
		this.dmaCheckInterrupts();
	}

	/** The board's registers, for a snapshot. RAM, the maps and the NVRAM are copied separately. */
	boardState(): BoardState {
		return {
			clockBase: this.clockBase, context: this.context, segBase: this.segBase, systemEnable: this.systemEnable,
			boot: this.boot, parityErr: this.parityErr, memErr: this.memErr, asyncIrq: this.asyncIrq, irqReg: this.irqReg, auxio: this.auxio,
			timerCount: [...this.timerCount], timerLimit: [...this.timerLimit], dmaCtrl: this.dmaCtrl, dmaAddr: this.dmaAddr,
			dmaCount: this.dmaCount, dmaPack: this.dmaPack, dmaTcRead: this.dmaTcRead, dmaIrq: this.dmaIrq,
			nextTick: this.nextTick, type1Va: this.type1Va, resets: this.resets,
			serial: this.serial.map((s) => ({ busy: s.busy, due: s.due })),
			audio: this.audio.state(),
		};
	}

	/** Puts back what `boardState` saved. The caller rearms the event queue afterwards. */
	setBoardState(s: BoardState): void {
		if (s.serial.length !== this.serial.length) throw new Error(`the snapshot has ${s.serial.length} serial devices, this machine has ${this.serial.length}`);
		this.clockBase = s.clockBase;
		this.context = s.context;
		this.segBase = s.segBase;
		this.systemEnable = s.systemEnable;
		this.boot = s.boot;
		this.cacheHeld = false;
		this.holdCache();
		this.parityErr = s.parityErr;
		this.memErr = s.memErr;
		this.asyncIrq = s.asyncIrq ?? false;
		this.irqReg = s.irqReg;
		this.auxio = s.auxio;
		this.timerCount.set(s.timerCount);
		this.timerLimit.set(s.timerLimit);
		this.dmaCtrl = s.dmaCtrl;
		this.dmaAddr = s.dmaAddr;
		this.flushTlb();
		this.dmaCount = s.dmaCount;
		this.dmaPack = s.dmaPack;
		this.dmaTcRead = s.dmaTcRead;
		this.dmaIrq = s.dmaIrq;
		this.nextTick = s.nextTick;
		this.type1Va = s.type1Va;
		this.resets = s.resets;
		this.serial.forEach((slot, i) => {
			slot.busy = s.serial[i]!.busy;
			slot.due = s.serial[i]!.due;
		});
		// The snapshots from before the chip was saved were all taken with SunOS up.
		if (s.audio) this.audio.setState(s.audio);
		else this.audio.attached();
	}

	/** The keyboard and mouse attached to the keyboard SCC, if this machine has them. */
	attached(): { keyboard: SunKeyboard | null; mouse: SunMouse | null } {
		let keyboard: SunKeyboard | null = null;
		let mouse: SunMouse | null = null;
		for (const s of this.serial) {
			if (s.dev instanceof SunKeyboard) keyboard = s.dev;
			if (s.dev instanceof SunMouse) mouse = s.dev;
		}
		return { keyboard, mouse };
	}

	/**
	 * Drops every scheduled event and rearms the ones a snapshot kept: the frame buffers' retrace,
	 * the serial bytes in flight, and the ESP's timer.
	 */
	rearm(): void {
		this.events = [];
		this.eventAt = this.diskAt = Infinity;
		for (const card of this.sbus) card?.resume?.();
		this.audio.rearm();
		for (const s of this.serial) if (s.busy) this.schedule(s.due, () => this.serialDeliver(s));
		this.esp.rearm();
		this.sccEvent = Math.min(this.scc0.nextEvent(), this.scc1.nextEvent());
		this.updateIrq();
	}

	private espRead(reg: number): number {
		return this.esp.read(reg);
	}

	private espWrite(reg: number, b: number): void {
		this.esp.write(reg, b);
	}
}
