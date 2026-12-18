import type { Device, Iot, IotReply } from "../bus.js";
import type { Trace } from "../trace.js";

/**
 * The telemeter: one PDP-7 watching another run (LISTING-WALK.md, "The light and the heat").
 *
 * The watched machine is a whole cabinet of its own, with its own core, display and pen. This
 * device, on the watching machine's bus, advances it and reports what it does: every instruction
 * it executes is counted against its address, and every Nth one is put in a queue as a sample.
 * The watcher's program (watch.fs) reads the samples and draws them on its own 340, a point for
 * each in the place its address has on a map of the watched program, so the code that runs
 * most is the code the beam visits most and the phosphor holds brightest.
 *
 * The map is a palace of rooms: the watched core cut at its labels into pieces of a few hundred
 * words, each a rectangle of cells on the tube with its first label for a name. `palace` makes a
 * first one in address order; a better one, by what calls what, is the same table with other
 * numbers in it. The device serves the table and gives each sample as a room and an offset in
 * it, since which room an address is in is the source map's knowledge; where that is on the
 * tube the watcher works out itself.
 *
 * Time: the watched machine runs `rate` of its cycles for every 64 of the watcher's, so 64 is
 * the two in step, 1 is the watched machine at 1/64 speed, and 0 holds it still.
 *
 * Cabinet extension on a free device code, 53. Pulses are grouped by bits 060 like the 340's;
 * the CPU's own bit 010 clears AC first:
 *
 *   705301 WSF  skip if a sample is waiting       705312 WRS  read the oldest sample, and drop it
 *   705304 WLR  load the rate from AC
 *   705321 WSR  skip while the watched machine runs (it has not halted)
 *   705324 WRW  rewind the room table             705332 WRT  read the table's next word
 *   705344 WLA  load the address latch from AC    705352 WRC  read the latched address's count
 *   705364 WLM  load the mode: AC<17> sample executions, AC<16> sample writes,
 *               AC<0:15> one sample in that many (0 leaves it as it is)
 *
 * A sample is one word: bit 0 set for a write to core, clear for an instruction executed; then
 * five bits of room and twelve of offset within it. The count is the executions of one address
 * since power on, held at 377777 once it gets there.
 *
 * The room table, as WRT reads it: the number of rooms, then for each its x and y on the tube
 * (the top left cell), how many cells wide and how many rows, and its name as two words of 342
 * character codes ending in the 342's escape, to go into a display list as they are.
 */

export type Room = {
	name: string;
	/** First address, and how many words. */
	base: number;
	length: number;
	/** The top left cell on the tube, 340 units, y up. */
	x: number;
	y: number;
	cols: number;
	rows: number;
};

/** Units between cells, and the cells across a room: 18 by 7 is 126, one vector word a side. */
export const WATCH_PITCH = 7;
export const WATCH_COLS = 18;
/** A sample's fields hold this many rooms, and this many words in one. */
export const WATCH_MAX_ROOMS = 32;
export const WATCH_MAX_ROWS = 18;

export const SAMPLE_WRITE = 0o400000;
export const sampleRoom = (s: number): number => (s >> 12) & 0o37;
export const sampleOffset = (s: number): number => s & 0o7777;

export type PalaceOpts = {
	/** Words of core to map, from 0. */
	words: number;
	/** About how many rooms to cut it into, at most 32. */
	rooms?: number;
};

/**
 * A first palace: core in address order, cut at labels into rooms of about equal size, laid in
 * rows across the tube from the top. A room starts at the first label at or after the size
 * aimed for, or the last one before it, or where it would overflow, and is named for the first
 * label in it, or for its address in octal.
 */
export function palace(symbols: readonly { name: string; addr: number }[], opts: PalaceOpts): Room[] {
	const want = Math.min(opts.rooms ?? 28, WATCH_MAX_ROOMS);
	const most = WATCH_COLS * WATCH_MAX_ROWS;
	const aim = Math.min(most, Math.ceil(opts.words / want));
	if (aim * WATCH_MAX_ROOMS < opts.words) throw new Error(`${opts.words} words do not fit ${WATCH_MAX_ROOMS} rooms of ${most}`);
	const labels = [...symbols].filter((s) => s.addr >= 0 && s.addr < opts.words).sort((a, b) => a.addr - b.addr);
	const cuts: number[] = [0];
	while ((cuts.at(-1) as number) + aim < opts.words) {
		const from = cuts.at(-1) as number;
		// Rooms left must still hold what is left, so a cut may not run past this.
		const left = WATCH_MAX_ROOMS - cuts.length;
		const earliest = Math.max(from + 1, opts.words - left * most);
		const target = Math.max(earliest, from + aim - Math.floor(aim / 8));
		// The first label from the size aimed for, else the last one before it, else no label.
		const label =
			labels.find((s) => s.addr >= target && s.addr <= from + most) ??
			[...labels].reverse().find((s) => s.addr >= Math.max(earliest, from + aim / 2) && s.addr < target);
		cuts.push(label ? label.addr : Math.min(from + aim, from + most));
	}
	const perShelf = 7;
	const stride = WATCH_PITCH * WATCH_COLS + 18;
	const shelf = WATCH_PITCH * WATCH_MAX_ROWS + 34;
	return cuts.map((base, i) => {
		const length = (cuts[i + 1] ?? opts.words) - base;
		const first = labels.find((s) => s.addr >= base && s.addr < base + length);
		return {
			name: (first?.name ?? base.toString(8)).toUpperCase().slice(0, 5),
			base,
			length,
			x: 14 + (i % perShelf) * stride,
			y: 1000 - Math.floor(i / perShelf) * shelf,
			cols: WATCH_COLS,
			rows: Math.ceil(length / WATCH_COLS),
		};
	});
}

/** A character as the Type 342 has it: upper case, six bits. */
const code342 = (c: number): number => {
	let k = c > 96 ? c - 32 : c;
	if (k > 63) k -= 64;
	return k & 0o77;
};

/** A name of up to five characters as two words of 342 codes, the 342's escape (037) after the last. */
export function name342(name: string): [number, number] {
	const codes = [...name.slice(0, 5)].map((c) => code342(c.charCodeAt(0)));
	codes.push(0o37);
	while (codes.length < 6) codes.push(0);
	const word = (i: number) => ((codes[i] as number) << 12) | ((codes[i + 1] as number) << 6) | (codes[i + 2] as number);
	return [word(0), word(3)];
}

/** The room table as WRT reads it. */
export function roomTable(rooms: readonly Room[]): number[] {
	return [rooms.length, ...rooms.flatMap((r) => [r.x, r.y, r.cols, r.rows, ...name342(r.name)])];
}

/** Where a sample is on the tube: the cell's own point. */
export function placeOf(rooms: readonly Room[], sample: number): [x: number, y: number] | null {
	const r = rooms[sampleRoom(sample)];
	if (!r) return null;
	const off = sampleOffset(sample);
	return [r.x + (off % r.cols) * WATCH_PITCH, r.y - Math.floor(off / r.cols) * WATCH_PITCH];
}

export type TelemeterOpts = {
	rooms: readonly Room[];
	/** Words of watched core the counts cover. */
	words: number;
	/** Run the watched machine this many of its cycles. */
	advance: (cycles: number) => void;
	halted?: () => boolean;
	/** Watched cycles for every 64 of the watcher's, to start with. */
	rate?: number;
	/** One sample in this many, to start with. */
	every?: number;
};

const QUEUE = 256;
const COUNT_MAX = 0o377777;
const MODE_EXEC = 1;
const MODE_WRITE = 2;

export class Telemeter implements Device {
	readonly name = "telemeter";
	readonly iots = [0o53];
	readonly rooms: readonly Room[];
	/** Executions of each watched address. */
	readonly counts: Uint32Array;
	rate: number;
	every: number;
	mode = MODE_EXEC;
	/** Samples the queue was too full to take. */
	dropped = 0;

	private readonly advance: (cycles: number) => void;
	private readonly halted: () => boolean;
	private readonly roomOf: Uint8Array;
	private readonly table: number[];
	private readonly queue = new Uint32Array(QUEUE);
	private head = 0;
	private held = 0;
	private owed = 0;
	private untilExec: number;
	private untilWrite: number;
	private tablePos = 0;
	private latch = 0;

	constructor(opts: TelemeterOpts) {
		if (opts.rooms.length > WATCH_MAX_ROOMS) throw new Error(`a sample names one of ${WATCH_MAX_ROOMS} rooms; ${opts.rooms.length} given`);
		this.rooms = opts.rooms;
		this.advance = opts.advance;
		this.halted = opts.halted ?? (() => false);
		this.rate = opts.rate ?? 64;
		this.every = Math.max(1, opts.every ?? 16);
		this.untilExec = this.every;
		this.untilWrite = this.every;
		this.counts = new Uint32Array(opts.words);
		this.roomOf = new Uint8Array(opts.words).fill(255);
		opts.rooms.forEach((r, i) => {
			if (r.length > 0o10000) throw new Error(`room ${r.name} is ${r.length} words; a sample's offset holds 4096`);
			this.roomOf.fill(i, r.base, Math.min(opts.words, r.base + r.length));
		});
		this.table = roomTable(opts.rooms);
	}

	/** The watched CPU executed the instruction at `pc`. */
	executed(pc: number): void {
		if (pc < this.counts.length) this.counts[pc] = (this.counts[pc] as number) + 1;
		if ((this.mode & MODE_EXEC) === 0) return;
		this.untilExec -= 1;
		if (this.untilExec > 0) return;
		this.untilExec = this.every;
		this.sample(pc, 0);
	}

	/** The watched CPU is writing core at `addr`. */
	wrote(addr: number): void {
		if ((this.mode & MODE_WRITE) === 0) return;
		this.untilWrite -= 1;
		if (this.untilWrite > 0) return;
		this.untilWrite = this.every;
		this.sample(addr, SAMPLE_WRITE);
	}

	private sample(addr: number, flag: number): void {
		const room = this.roomOf[addr];
		if (room === undefined || room === 255) return;
		if (this.held === QUEUE) {
			// Full: the oldest goes, so what is read is always the latest stretch.
			this.head = (this.head + 1) % QUEUE;
			this.held -= 1;
			this.dropped += 1;
		}
		this.queue[(this.head + this.held) % QUEUE] = flag | (room << 12) | (addr - (this.rooms[room] as Room).base);
		this.held += 1;
	}

	/** Samples waiting to be read. */
	get waiting(): number {
		return this.held;
	}

	iot(req: Iot): IotReply {
		const sub = req.pulse & 0o60;
		const clear = (req.pulse & 0o10) !== 0;
		let ac = req.ac;
		let skip = false;
		const read = (v: number) => {
			ac = (clear ? 0 : ac) | v;
		};
		if (sub === 0o00) {
			if (req.pulse & 0o1) skip = this.held > 0;
			if (req.pulse & 0o2) {
				read(this.held > 0 ? (this.queue[this.head] as number) : 0);
				if (this.held > 0) {
					this.head = (this.head + 1) % QUEUE;
					this.held -= 1;
				}
			}
			if (req.pulse & 0o4) this.rate = ac & 0o377777;
		} else if (sub === 0o20) {
			if (req.pulse & 0o1) skip = !this.halted();
			if (req.pulse & 0o2) {
				read(this.table[this.tablePos] ?? 0);
				this.tablePos += 1;
			}
			if (req.pulse & 0o4) this.tablePos = 0;
		} else if (sub === 0o40) {
			if (req.pulse & 0o4) this.latch = ac & 0o17777;
			if (req.pulse & 0o2) read(Math.min(COUNT_MAX, this.counts[this.latch] ?? 0));
		} else if (req.pulse & 0o4) {
			this.mode = ac & 3;
			const n = (ac >> 2) & 0o177777;
			if (n > 0) this.every = n;
		}
		return { ac, skip };
	}

	/** The watched machine is brought up to date at least this often, whether or not anyone reads. */
	nextEvent(lead: number): number {
		return Math.min(lead, 2048);
	}

	tick(cycles = 1): void {
		this.owed += (cycles * this.rate) / 64;
		const n = Math.floor(this.owed);
		if (n <= 0) return;
		this.owed -= n;
		this.advance(n);
	}

	reset(): void {
		this.head = 0;
		this.held = 0;
		this.tablePos = 0;
	}
}

/** What `watch` needs of the watched CPU: the plain PDP-7's instruction trace and write watch. */
export type Watchable = {
	trace: Trace | null;
	watchWrites?: (before: ((addr: number) => void) | null) => void;
};

/** Wire a watched PDP-7 to a telemeter: every fetch and every core write is reported. */
export function watch(cpu: Watchable, tele: Telemeter): void {
	// The CPU calls `record` on every fetch; the telemeter is all that listens, and keeps no ring.
	cpu.trace = { record: (pc: number) => tele.executed(pc) } as unknown as Trace;
	cpu.watchWrites?.((addr) => tele.wrote(addr));
}
