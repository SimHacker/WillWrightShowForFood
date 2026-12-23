import type { Bus } from "../../m6502/m6502.js";
import { LanguageCard, type RamCard } from "./lang.js";
import { scanAddress, type ScanMode } from "./scan.js";

/**
 * The Apple ][+ motherboard, for the switch 6502 in `src/m6502`. Forty-eight kilobytes of RAM,
 * the twelve kilobytes of ROM at `$D000` (Applesoft, then the Autostart Monitor), and the `$C0`
 * page. Text and hires are that RAM. Every bus access is one cycle, and the video scanner's
 * address on that cycle is `scanAddress`. A read that nothing drives returns the byte at that
 * address: the speaker, the graphics switches, an empty slot, an empty `$C800`. The keyboard
 * drives the whole byte. The paddle and button inputs drive bit 7 and leave the scanner's
 * byte in the other bits.
 *
 * A cartridge plugs into expansion slots 1–7. Its ROM page is `$Cn00`, its switches are
 * `$C0n0`, and a read of its page selects its `$C800`–`$CFFF` ROM until `$CFFF`. The language
 * card can keep registers in its page instead, hold the IRQ line down, and ask to be called at a
 * cycle (`due`, `event`), which is how the Mockingboard's timers run. The language
 * card is `installLanguageCard`: slot 0's `$C080`, banking its own RAM over `$D000`.
 *
 * The cabinet adds a panel no Apple had: `$C041`–`$C04F`, fifteen bytes of bits that both the
 * program and the person can flip, extended annunciators that need no slot. A read drives the
 * byte and changes nothing; a write latches the data bus. `$C040` stays the game port's strobe.
 *
 * The ROM is the caller's. microM8's `apple2-plus` profile is the oracle, read at `$D000`.
 */

/** A card in an expansion slot. `null` from a switch means the card does not drive the bus. */
export type Card = {
	rom?: Uint8Array;
	/** `$C800`–`$CFFF` while this slot is selected. */
	expansion?: Uint8Array;
	/** RAM in the `$C800` space, offset from `$C800`. Null leaves the byte to `expansion`. No side effects: `peek` calls it. */
	expansionRead?(offset: number): number | null;
	expansionWrite?(offset: number, value: number): void;
	readSwitch?(offset: number, cycles: number): number | null;
	writeSwitch?(offset: number, value: number, cycles: number): void;
	/** The `$Cn00` page of a card with registers there. Null from a read leaves the byte to `rom`. */
	readPage?(offset: number, cycles: number): number | null;
	writePage?(offset: number, value: number, cycles: number): void;
	/** The IRQ line, held down while true. Read after an access to the card and after `event`. */
	irq?: boolean;
	/** The bus cycle the card next wants `event` at, or Infinity. Asked when `irq` is. */
	due?(): number;
	event?(cycles: number): void;
	/** The slot's RESET line. */
	reset?(): void;
	/** The 6502 must stop after each instruction in this card's `$Cn00` page. See `Bus.single`; one card at a time. */
	single?: boolean;
};

/** What the board pulls when a card asks for an interrupt: the 6502. */
export type Interruptible = { irq: boolean };

export type VideoEvent = ScanMode & { cycle: number };

export type Apple2PlusState = ScanMode & {
	key: number;
	speaker: number;
	speakerClicks: number;
	tape: number;
	annunciators: number;
	floating: number;
	cycles: number;
	expansion: number;
	panel: number[];
	buttons?: number;
	paddles?: number[];
	paddleEnds?: number[];
};

/** One count of the Monitor's `PREAD` loop, and what its first look at the paddle allows for. */
const PADDLE_CYCLES = 11;
const PADDLE_LEAD = 5;

const ROM_BYTES = 0x3000;
/** The panel's first address and its length: `$C041`–`$C04F`, 120 bits. */
export const PANEL_BASE = 0xc041;
export const PANEL_BYTES = 15;

/**
 * A URL's `poke`: hex address, colon, hex bytes stored from there up, several separated by
 * commas, as `c041:5e008f19,0300:a9`. A `$` before the address is allowed. Pieces that are not
 * that shape are left out.
 */
export function parsePokes(text: string): { addr: number; bytes: Uint8Array }[] {
	const out: { addr: number; bytes: Uint8Array }[] = [];
	for (const piece of text.split(",")) {
		const m = /^\s*\$?([0-9a-f]{1,4})\s*:\s*((?:[0-9a-f]{2})+)\s*$/i.exec(piece);
		if (m) out.push({ addr: parseInt(m[1]!, 16), bytes: Uint8Array.from(m[2]!.match(/../g)!, (h) => parseInt(h, 16)) });
	}
	return out;
}

export class Apple2Plus implements Bus {
	readonly ram = new Uint8Array(0xc000);
	readonly rom: Uint8Array;
	/** See `Bus`: where the compiler took opcodes from, and a count of changes there. */
	readonly compiled = new Uint8Array(0x10000);
	epoch = 0;
	single = 0;
	/** Which memory answers, as `mapping` had it last. */
	private mapped = 0;
	/** Bit 7 set while a key is waiting. */
	key = 0;
	graphics = false;
	mixed = false;
	page2 = false;
	hires = false;
	/** The speaker's phase, flipped by every access to `$C030`. */
	speaker = 0;
	speakerClicks = 0;
	/** Cycles of those flips, drained by the page when it builds samples. */
	private speakerLog: number[] = [];
	/** The cassette output's phase, flipped by every access to `$C020`, as SAVE writes a tape. */
	tape = 0;
	/** Cycles of those flips, drained like the speaker's. */
	private tapeLog: number[] = [];
	/**
	 * The cassette input: the level on the tape at a cycle, 0 or 1, read as bit 7 of `$C060`
	 * (LOAD's input). Null, nothing is plugged in and the bit reads 0.
	 */
	tapeIn: ((cycle: number) => number) | null = null;
	/** Annunciators 0–3 in bits 0–3. */
	annunciators = 0;
	/** The game port's pushbuttons 0–2 in bits 0–2, read at `$C061`–`$C063`. The //e's Apple keys are 0 and 1. */
	buttons = 0;
	/** Where paddles 0–3 are turned, 0 to 255, what `PDL` gives. A stick at rest is in the middle. */
	readonly paddles = [127, 127, 127, 127];
	/** The cycle each paddle's one-shot goes low again. `$C070` starts those that have finished. */
	private paddleEnds = [0, 0, 0, 0];
	/** The panel's bytes, `$C041` first. Bit `n` is byte `n >> 3`, bit `n & 7`. */
	readonly panel = new Uint8Array(PANEL_BYTES);
	/** The last byte a device or a memory actually drove. */
	floating = 0;
	/** Bus cycles since power-on. Cycle 0 is the first blanking cycle of scan line 0. */
	cycles = 0;
	/** The slot whose `$C800` ROM is mapped, or 0 when none is. */
	expansion = 0;
	/** One entry each time text, mixed, page 2 or hires changes, including power-on. */
	readonly video: VideoEvent[] = [{ cycle: 0, graphics: false, mixed: false, page2: false, hires: false }];
	/** The language card, once `installLanguageCard` has put it in slot 0. */
	language: LanguageCard | null = null;
	private cpu: Interruptible | null = null;
	/** The first cycle any card asked for. One compare a cycle, so cards with nothing due cost no more. */
	private due = Infinity;
	protected readonly cards: (Card | null)[] = [null, null, null, null, null, null, null, null];

	constructor(rom: Uint8Array) {
		if (rom.length !== ROM_BYTES) throw new Error(`Apple ][+ ROM is ${rom.length} bytes; the board takes ${ROM_BYTES}`);
		this.rom = rom.slice();
	}

	/** The soft switches and the latches; `ram` is saved beside it. The cards save themselves. */
	state(): Apple2PlusState {
		const { key, graphics, mixed, page2, hires, speaker, speakerClicks, tape, annunciators, floating, cycles, expansion } = this;
		return { key, graphics, mixed, page2, hires, speaker, speakerClicks, tape, annunciators, floating, cycles, expansion, panel: [...this.panel], buttons: this.buttons, paddles: [...this.paddles], paddleEnds: [...this.paddleEnds] };
	}

	/** Back to a saved moment: the speaker's and the tape's flips not yet taken are dropped, and the video log starts again there. */
	setState(s: Apple2PlusState, ram: Uint8Array): void {
		if (ram.length !== this.ram.length) throw new Error(`the saved RAM is ${ram.length} bytes; the board has ${this.ram.length}`);
		this.ram.set(ram);
		this.epoch += 1;
		({ key: this.key, graphics: this.graphics, mixed: this.mixed, page2: this.page2, hires: this.hires, speaker: this.speaker } = s);
		({ speakerClicks: this.speakerClicks, tape: this.tape, annunciators: this.annunciators, floating: this.floating, cycles: this.cycles, expansion: this.expansion } = s);
		this.panel.set(s.panel.slice(0, PANEL_BYTES));
		this.buttons = s.buttons ?? 0;
		for (let n = 0; n < 4; n++) {
			this.paddles[n] = s.paddles?.[n] ?? 127;
			this.paddleEnds[n] = s.paddleEnds?.[n] ?? 0;
		}
		this.speakerLog = [];
		this.tapeLog = [];
		this.video.splice(0, this.video.length, { cycle: this.cycles, ...this.mode() });
	}

	/** The RAM card in slot 0, Apple's 16K or a bigger one. Reads come from the motherboard ROM until a switch says otherwise. */
	installLanguageCard(card?: RamCard): LanguageCard {
		return (this.language = new LanguageCard(card));
	}

	/** Plug a cartridge into expansion slot `slot` (1–7), or pass null to pull it. */
	plug(slot: number, card: Card | null): void {
		if (slot < 1 || slot > 7) throw new Error(`expansion slot ${slot} is not 1–7`);
		this.cards[slot] = card;
		if (!card && this.expansion === slot) this.expansion = 0;
		const alone = this.cards.findIndex((c) => c?.single);
		this.single = alone > 0 ? 0xc0 | alone : 0;
		this.settle();
	}

	/** What a card's DMA stores: `write`, taking no bus cycle and leaving the last byte driven alone. */
	deposit(addr: number, value: number): void {
		const { cycles, due, floating } = this;
		if (addr >= 0xc000 && addr < 0xd000) return;
		this.due = Infinity;
		this.write(addr, value);
		this.cycles = cycles;
		this.due = due;
		this.floating = floating;
	}

	/** Join the slots' IRQ line to the 6502. */
	wire(cpu: Interruptible): void {
		this.cpu = cpu;
		this.settle();
	}

	/** The RESET line to the slots. The 6502 has its own `reset`. */
	reset(): void {
		for (const card of this.cards) card?.reset?.();
		this.settle();
	}

	/** Read every card's IRQ line and next event again, after one of them may have changed. */
	settle(): void {
		let due = Infinity;
		let irq = false;
		for (const card of this.cards) {
			if (!card) continue;
			if (card.irq) irq = true;
			if (card.due) due = Math.min(due, card.due());
		}
		this.due = due;
		if (this.cpu) this.cpu.irq = irq;
	}

	private events(): void {
		for (const card of this.cards) if (card?.due && card.event && card.due() <= this.cycles) card.event(this.cycles);
		this.settle();
	}

	/** The person flips panel bit `n`, 0–119. */
	flip(n: number): void {
		if (n < 0 || n >= PANEL_BYTES * 8) return;
		this.panel[n >> 3]! ^= 1 << (n & 7);
	}

	/** The speaker flips since the last call, in cycle order. */
	takeSpeaker(): number[] {
		const log = this.speakerLog;
		this.speakerLog = [];
		return log;
	}

	/** The cassette output's flips since the last call, in cycle order. */
	takeTape(): number[] {
		const log = this.tapeLog;
		this.tapeLog = [];
		return log;
	}

	mode(): ScanMode {
		return { graphics: this.graphics, mixed: this.mixed, page2: this.page2, hires: this.hires };
	}

	/** A key from the keyboard, 7 bits. The strobe sets until `$C010`. */
	press(code: number): void {
		this.key = (code & 0x7f) | 0x80;
	}

	read(addr: number): number {
		addr &= 0xffff;
		if (addr >= 0xc000 && addr < 0xd000) return this.readIo(addr, this.tick());
		this.advance();
		if (addr < 0xc000) return this.drive(this.ram[addr] ?? 0);
		const banked = this.language?.ramAt(addr);
		if (banked !== undefined && banked !== null) return this.drive(banked);
		return this.drive(this.rom[addr - 0xd000] ?? 0);
	}

	write(addr: number, value: number): void {
		addr &= 0xffff;
		this.advance();
		this.floating = value & 0xff;
		if (this.compiled[addr]) this.epoch += 1;
		if (addr < 0xc000) this.ram[addr] = this.floating;
		else if (addr < 0xd000) this.writeIo(addr);
		else this.language?.store(addr, this.floating);
	}

	/**
	 * Store a byte with no bus cycle, as a URL's `poke` does: main RAM below `$C000` and the
	 * panel. Anywhere else, false and nothing changes.
	 */
	poke(addr: number, value: number): boolean {
		addr &= 0xffff;
		if (this.compiled[addr]) this.epoch += 1;
		if (addr < 0xc000) this.ram[addr] = value & 0xff;
		else if (addr >= PANEL_BASE && addr < PANEL_BASE + PANEL_BYTES) this.panel[addr - PANEL_BASE] = value & 0xff;
		else return false;
		return true;
	}

	/** The byte at `addr` with no bus cycle. The compiler reads opcodes through this. */
	peek(addr: number): number {
		addr &= 0xffff;
		if (addr < 0xc000) return this.ram[addr] ?? 0;
		if (addr >= 0xd000) {
			const banked = this.language?.ramAt(addr);
			if (banked !== undefined && banked !== null) return banked;
			return this.rom[addr - 0xd000] ?? 0;
		}
		if (addr >= PANEL_BASE && addr < PANEL_BASE + PANEL_BYTES) return this.panel[addr - PANEL_BASE]!;
		if (addr >= 0xc100 && addr <= 0xc7ff) {
			const rom = this.cards[(addr >> 8) & 7]?.rom;
			return rom ? rom[addr & 0xff] ?? 0 : 0;
		}
		if (addr >= 0xc800 && addr <= 0xcfff && this.expansion) {
			const card = this.cards[this.expansion];
			const offset = addr - 0xc800;
			const ram = card?.expansionRead?.(offset);
			if (ram !== undefined && ram !== null) return ram;
			const rom = card?.expansion;
			if (rom && offset < rom.length) return rom[offset] ?? 0;
		}
		return 0;
	}

	/** Text page 1 or 2, 1024 bytes, still in `ram`. */
	textPage(): Uint8Array {
		const base = this.page2 ? 0x800 : 0x400;
		return this.ram.subarray(base, base + 0x400);
	}

	/**
	 * One cycle, and the scanner's byte: what an undriven read sees, from the mode before this access.
	 * Only `$C0xx`–`$CFxx` can leave the bus undriven, so memory takes `advance` alone.
	 */
	protected tick(): number {
		const addr = scanAddress(this.cycles, this.mode());
		this.advance();
		return addr < this.ram.length ? this.ram[addr]! : 0;
	}

	protected advance(): void {
		this.cycles += 1;
		if (this.cycles >= this.due) this.events();
	}

	protected readIo(addr: number, scanned: number): number {
		const page = addr >> 8;
		if (page === 0xc0) return this.readSwitch(addr & 0xff, scanned);
		return this.readSlot(addr, scanned);
	}

	protected writeIo(addr: number): void {
		const page = addr >> 8;
		if (page === 0xc0) this.writeSwitch(addr & 0xff);
		else if (addr === 0xcfff) this.expansion = 0;
		else if (addr >= 0xc800) {
			if (this.expansion) this.cards[this.expansion]?.expansionWrite?.(addr - 0xc800, this.floating);
		} else this.writeSlot(addr);
	}

	protected readSwitch(a: number, scanned: number): number {
		this.touch(a);
		if (a < 0x20) return this.drive(this.key);
		if (a >= 0x41 && a <= 0x4f) return this.drive(this.panel[a - 0x41]!);
		if ((a === 0x60 || a === 0x68) && this.tapeIn) return this.drive((scanned & 0x7f) | (this.tapeIn(this.cycles) ? 0x80 : 0));
		if (a >= 0x60 && a < 0x70) return this.drive((scanned & 0x7f) | (this.gameport(a & 7) ? 0x80 : 0));
		if (a >= 0x80) {
			const slot = (a >> 4) & 7;
			const driven = slot >= 1 ? this.cards[slot]?.readSwitch?.(a & 0xf, this.cycles) : null;
			if (driven !== undefined && driven !== null) return this.drive(driven);
		}
		return this.drive(scanned);
	}

	/** Input 1–3 is a pushbutton; 4–7 a paddle's one-shot, high until its time is up. */
	protected gameport(n: number): boolean {
		return n >= 4 ? this.cycles < this.paddleEnds[n - 4]! : n > 0 && ((this.buttons >> (n - 1)) & 1) === 1;
	}

	/** Start the one-shots, each for as long as its paddle is turned. One still running goes on. */
	private strobePaddles(): void {
		for (let n = 0; n < 4; n++) if (this.cycles >= this.paddleEnds[n]!) this.paddleEnds[n] = this.cycles + this.paddles[n]! * PADDLE_CYCLES + PADDLE_LEAD;
	}

	protected writeSwitch(a: number): void {
		this.touch(a, this.floating);
		if (a >= 0x41 && a <= 0x4f) this.panel[a - 0x41] = this.floating;
		if (a < 0x80) return;
		const slot = (a >> 4) & 7;
		if (slot >= 1) this.cards[slot]?.writeSwitch?.(a & 0xf, this.floating, this.cycles);
	}

	protected readSlot(addr: number, scanned: number): number {
		const page = addr >> 8;
		if (page >= 0xc1 && page <= 0xc7) {
			this.expansion = page & 7;
			const card = this.cards[page & 7];
			if (card?.readPage) {
				const byte = card.readPage(addr & 0xff, this.cycles);
				this.settle();
				if (byte !== null) return this.drive(byte);
			}
			const rom = card?.rom;
			if (rom) return this.drive(rom[addr & 0xff] ?? 0);
			return this.drive(scanned);
		}
		if (addr === 0xcfff) {
			const byte = this.expansionByte(0x7ff, scanned);
			this.expansion = 0;
			return byte;
		}
		return this.expansionByte(addr - 0xc800, scanned);
	}

	protected writeSlot(addr: number): void {
		const page = addr >> 8;
		if (page < 0xc1 || page > 0xc7) return;
		this.expansion = page & 7;
		const card = this.cards[page & 7];
		if (!card?.writePage) return;
		card.writePage(addr & 0xff, this.floating, this.cycles);
		this.settle();
	}

	protected expansionByte(offset: number, scanned: number): number {
		const card = this.expansion ? this.cards[this.expansion] : undefined;
		const ram = card?.expansionRead?.(offset);
		if (ram !== undefined && ram !== null) return this.drive(ram);
		const rom = card?.expansion;
		if (!rom || offset >= rom.length) return this.drive(scanned);
		return this.drive(rom[offset] ?? 0);
	}

	/** What an access does, whether or not the switch drives the bus. */
	protected touch(a: number, written?: number): void {
		if (a >= 0x10 && a < 0x20) this.key &= 0x7f;
		else if (a >= 0x20 && a < 0x30) {
			this.tape ^= 1;
			this.tapeLog.push(this.cycles);
		} else if (a >= 0x30 && a < 0x40) {
			this.speaker ^= 1;
			this.speakerClicks += 1;
			this.speakerLog.push(this.cycles);
		} else if (a === 0x50) this.graphics = true;
		else if (a === 0x51) this.graphics = false;
		else if (a === 0x52) this.mixed = false;
		else if (a === 0x53) this.mixed = true;
		else if (a === 0x54) this.page2 = false;
		else if (a === 0x55) this.page2 = true;
		else if (a === 0x56) this.hires = false;
		else if (a === 0x57) this.hires = true;
		else if (a >= 0x58 && a <= 0x5f) {
			const bit = 1 << ((a - 0x58) >> 1);
			this.annunciators = a & 1 ? this.annunciators | bit : this.annunciators & ~bit;
		} else if (a >= 0x70 && a < 0x80) this.strobePaddles();
		else if (a >= 0x80 && a <= 0x8f) {
			this.language?.touch(a, written);
			this.remap();
		}
		this.noteVideo();
	}

	/** The banks a read below `$C000` or above `$CFFF` comes from, as a number. */
	protected mapping(): number {
		const card = this.language;
		return card?.readRam ? (card.bank1Selected ? 2 : 1) | (card.bank << 8) : 0;
	}

	/** After a switch that may have changed the banks. */
	protected remap(): void {
		const now = this.mapping();
		if (now === this.mapped) return;
		this.mapped = now;
		this.epoch += 1;
	}

	protected noteVideo(): void {
		const last = this.video[this.video.length - 1]!;
		const now = this.mode();
		if (last.graphics === now.graphics && last.mixed === now.mixed && last.page2 === now.page2 && last.hires === now.hires) return;
		this.video.push({ cycle: this.cycles - 1, ...now });
	}

	protected drive(value: number): number {
		this.floating = value & 0xff;
		return this.floating;
	}
}
