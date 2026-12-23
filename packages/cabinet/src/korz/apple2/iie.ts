import { LanguageCard } from "./lang.js";
import { Apple2Plus, type Apple2PlusState } from "./plus.js";
import { CYCLES_PER_FRAME, CYCLES_PER_LINE, VISIBLE_LINES, scanAddress, type ScanMode } from "./scan.js";

/**
 * The Enhanced Apple //e with the extended 80-column card: the ][+ board with a second 64K, the
 * switches that map it, and its own ROM behind the slots. It wants a 65C02 (`wdc65c02`).
 *
 * Writes to `$C000`–`$C00F` set the switches, even off and odd on; `$C011`–`$C01F` read them back
 * in bit 7. `RAMRD` and `RAMWRT` pick the bank for `$0200`–`$BFFF`, and `ALTZP` the one for pages
 * 0 and 1 and the 16K above `$D000`. With `80STORE` on, `PAGE2` stops choosing what is shown and
 * instead picks the bank for text page 1, and for hires page 1 while hires is on, over the other two.
 *
 * `INTCXROM` puts the internal ROM at `$C100`–`$CFFF` in place of the cards. `$C300` is internal
 * unless `SLOTC3ROM` is on, and touching it there brings in the internal `$C800` until `$CFFF`.
 */

export const IIE_ROM_BYTES = 0x4000;

export type IIeSwitches = {
	store80: boolean;
	ramrd: boolean;
	ramwrt: boolean;
	intcxrom: boolean;
	altzp: boolean;
	slotc3rom: boolean;
	col80: boolean;
	altchar: boolean;
	/** Double lo-res and double hi-res, by annunciator 3: `$C05E` on, `$C05F` off. They show with `col80`. */
	dhires: boolean;
	/** The internal `$C800` ROM, brought in by `$C300`. */
	intc8rom: boolean;
};

/** In the order of their addresses, `$C000` up, two each. */
const WRITES = ["store80", "ramrd", "ramwrt", "intcxrom", "altzp", "slotc3rom", "col80", "altchar"] as const;

const off = (): IIeSwitches => ({ store80: false, ramrd: false, ramwrt: false, intcxrom: false, altzp: false, slotc3rom: false, col80: false, altchar: false, dhires: false, intc8rom: false });

export type Apple2eState = Apple2PlusState & { switches: IIeSwitches; keyDown?: boolean };

export class Apple2e extends Apple2Plus {
	/** The auxiliary bank, `$0000`–`$BFFF`. */
	readonly aux = new Uint8Array(0xc000);
	/** The auxiliary bank's 16K above `$D000`. Its switches move with the main one's. */
	readonly auxLanguage = new LanguageCard();
	/** The ROM at `$C000`–`$CFFF`; the first page is never seen. */
	private readonly internal: Uint8Array;
	sw: IIeSwitches = off();
	/** A key is held down now, bit 7 of `$C010`. Shift, Control and the Apple keys don't count. */
	keyDown = false;

	constructor(rom: Uint8Array) {
		if (rom.length !== IIE_ROM_BYTES) throw new Error(`Apple //e ROM is ${rom.length} bytes; the board takes ${IIE_ROM_BYTES}`);
		super(rom.subarray(0x1000));
		this.internal = rom.slice(0, 0x1000);
		this.language = new LanguageCard();
		this.resetSwitches();
	}

	override state(): Apple2eState {
		return { ...super.state(), switches: { ...this.sw }, keyDown: this.keyDown };
	}

	/** `ram` is the main 48K; the caller restores `aux` and the two 16K banks. */
	override setState(s: Apple2eState, ram: Uint8Array): void {
		super.setState(s, ram);
		this.sw = { ...off(), ...s.switches };
		this.keyDown = s.keyDown ?? false;
		this.video.splice(0, this.video.length, { cycle: this.cycles, ...this.mode() });
	}

	override reset(): void {
		this.resetSwitches();
		super.reset();
	}

	/** Reset turns every switch off: main memory, ROM read, bank 2, RAM writable, 40-column text. */
	private resetSwitches(): void {
		this.sw = off();
		this.graphics = this.mixed = this.page2 = this.hires = false;
		for (const bank of [this.language!, this.auxLanguage]) bank.setState({ bank1Selected: false, readRam: false, writing: true, prewrite: false }, bank.bytes());
		this.remap();
	}

	protected override mapping(): number {
		const sw = this.sw;
		const shared = sw.store80 ? 1 + (this.page2 ? 2 : 0) + (this.hires ? 4 : 0) : 0;
		return super.mapping() | (sw.altzp ? 4 : 0) | (sw.ramrd ? 8 : 0) | (shared << 4);
	}

	/** Page 2 is shown only while `80STORE` is off. */
	override mode(): ScanMode {
		return { graphics: this.graphics, mixed: this.mixed, page2: this.page2 && !this.sw.store80, hires: this.hires };
	}

	/** Whether an access below `$C000` goes to the auxiliary bank. */
	private auxAt(addr: number, writing: boolean): boolean {
		const sw = this.sw;
		if (addr < 0x200) return sw.altzp;
		if (sw.store80 && ((addr >= 0x400 && addr < 0x800) || (this.hires && addr >= 0x2000 && addr < 0x4000))) return this.page2;
		return writing ? sw.ramwrt : sw.ramrd;
	}

	/** The byte from the internal ROM when it answers at `$C100`–`$CFFF`, or null when the slots do. */
	private internalAt(addr: number): number | null {
		const sw = this.sw;
		const inside = sw.intcxrom || (addr >= 0xc800 ? sw.intc8rom : addr >= 0xc300 && addr < 0xc400 && !sw.slotc3rom);
		return inside ? this.internal[addr - 0xc000]! : null;
	}

	override read(addr: number): number {
		addr &= 0xffff;
		if (addr >= 0xc000 && addr < 0xd000) return super.read(addr);
		this.advance();
		if (addr < 0xc000) return this.drive((this.auxAt(addr, false) ? this.aux : this.ram)[addr]!);
		return this.drive((this.sw.altzp ? this.auxLanguage : this.language!).ramAt(addr) ?? this.rom[addr - 0xd000]!);
	}

	override write(addr: number, value: number): void {
		addr &= 0xffff;
		if (addr >= 0xc000 && addr < 0xd000) {
			super.write(addr, value);
			return;
		}
		this.advance();
		this.floating = value & 0xff;
		if (this.compiled[addr]) this.epoch += 1;
		if (addr < 0xc000) (this.auxAt(addr, true) ? this.aux : this.ram)[addr] = this.floating;
		else (this.sw.altzp ? this.auxLanguage : this.language!).store(addr, this.floating);
	}

	override peek(addr: number): number {
		addr &= 0xffff;
		if (addr < 0xc000) return (this.auxAt(addr, false) ? this.aux : this.ram)[addr]!;
		if (addr >= 0xd000) return (this.sw.altzp ? this.auxLanguage : this.language!).ramAt(addr) ?? this.rom[addr - 0xd000]!;
		if (addr >= 0xc100) return this.internalAt(addr) ?? super.peek(addr);
		return super.peek(addr);
	}

	protected override tick(): number {
		const addr = scanAddress(this.cycles, this.mode(), 0);
		this.advance();
		return this.ram[addr] ?? 0;
	}

	protected override readSwitch(a: number, scanned: number): number {
		if (a < 0x10) return this.drive(this.key);
		if (a === 0x10) {
			const code = this.key & 0x7f;
			this.touch(a);
			return this.drive(code | (this.keyDown ? 0x80 : 0));
		}
		if (a < 0x20) return this.drive((this.key & 0x7f) | (this.status(a) ? 0x80 : 0));
		if (a === 0x7f) return this.drive((scanned & 0x7f) | (this.sw.dhires ? 0x80 : 0));
		return super.readSwitch(a, scanned);
	}

	protected override writeSwitch(a: number): void {
		if (a < 0x10) {
			this.sw[WRITES[a >> 1]!] = (a & 1) !== 0;
			this.remap();
			this.noteVideo();
			return;
		}
		super.writeSwitch(a);
	}

	/** `$C011`–`$C01F`. */
	private status(a: number): boolean {
		const sw = this.sw;
		switch (a) {
			case 0x11: return !this.language!.bank1Selected;
			case 0x12: return this.language!.readRam;
			case 0x13: return sw.ramrd;
			case 0x14: return sw.ramwrt;
			case 0x15: return sw.intcxrom;
			case 0x16: return sw.altzp;
			case 0x17: return sw.slotc3rom;
			case 0x18: return sw.store80;
			// Low during vertical blanking.
			case 0x19: return this.cycles % CYCLES_PER_FRAME < VISIBLE_LINES * CYCLES_PER_LINE;
			case 0x1a: return !this.graphics;
			case 0x1b: return this.mixed;
			case 0x1c: return this.page2;
			case 0x1d: return this.hires;
			case 0x1e: return sw.altchar;
			default: return sw.col80;
		}
	}

	protected override touch(a: number): void {
		if (a === 0x5e) this.sw.dhires = true;
		else if (a === 0x5f) this.sw.dhires = false;
		else if (a >= 0x80 && a <= 0x8f) this.auxLanguage.touch(a);
		super.touch(a);
		if (a >= 0x54 && a <= 0x57) this.remap();
	}

	protected override readSlot(addr: number, scanned: number): number {
		const byte = this.internalAt(addr);
		this.internalTouched(addr);
		if (byte === null) return super.readSlot(addr, scanned);
		if (addr === 0xcfff) this.expansion = 0;
		return this.drive(byte);
	}

	protected override writeIo(addr: number): void {
		if (addr >= 0xc100) {
			const inside = this.internalAt(addr) !== null;
			this.internalTouched(addr);
			if (inside) {
				if (addr === 0xcfff) this.expansion = 0;
				return;
			}
		}
		super.writeIo(addr);
	}

	private internalTouched(addr: number): void {
		if (addr === 0xcfff) this.sw.intc8rom = false;
		else if (addr >= 0xc300 && addr < 0xc400 && !this.sw.slotc3rom) this.sw.intc8rom = true;
	}
}
