/**
 * The 16K language card, the RAM card that sits in slot 0. `$E000`–`$FFFF` is one 12K bank.
 * `$D000`–`$DFFF` is two 4K banks: bank 2 on `$C080`, bank 1 on `$C088`. `$C084`–`$C087` repeat
 * `$C080`–`$C083`, and `$C08C`–`$C08F` repeat `$C088`–`$C08B`.
 *
 * An odd switch reads the ROM when its low bits are `01` and the RAM when they are `11`. Writing
 * turns on at the second odd access and stays on until an even switch. The fetches of those two
 * instructions are not accesses to the card, so they leave the first one standing. Power-up here
 * is read the motherboard ROM, write protected, bank 2: a ][+ still boots Applesoft.
 *
 * Bigger RAM cards are several of these 16K cards, one showing at a time, and differ in how a
 * program picks one:
 *
 * - `apple`: one bank, and nothing to pick.
 * - `saturn`: up to 8 banks, 128K. With address bit 2 set the switches above aren't repeated;
 *   `$C084`–`$C087` pick banks 0–3 and `$C08C`–`$C08F` banks 4–7, read or written.
 * - `legend`: up to 256 banks, 4 megabytes. Writing a number to `$C084` picks that bank, and
 *   `$C085`–`$C087` and `$C08C`–`$C08F` do nothing (Legend RAM Card Operation Manual, 12-4).
 *   The biggest one Legend sold, the S'Card, had 64 banks, a megabyte.
 *
 * Picking a bank leaves the switches as they were. A number past the last bank wraps around.
 */
export type RamCard = { banks: number; select: "apple" | "saturn" | "legend" };
export type LanguageState = { bank1Selected: boolean; readRam: boolean; writing: boolean; prewrite: boolean; select?: RamCard["select"]; banks?: number; bank?: number; kept?: number[] };

const BANK = 0x4000;
const MOST = { apple: 1, saturn: 8, legend: 256 };

export class LanguageCard {
	/** Every bank, 16K each: bank 1, bank 2, then `$E000`–`$FFFF`. */
	private readonly ram: Uint8Array;
	/** The bank showing, as its three pieces of `ram`. */
	bank1!: Uint8Array;
	bank2!: Uint8Array;
	high!: Uint8Array;
	bank = 0;
	/** `$D000` is bank 1 (`$C088`). Bank 2 (`$C080`) is the one a cold start reads. */
	bank1Selected = false;
	/** Reads of `$D000`–`$FFFF` come from this card. */
	readRam = false;
	/** Writes of `$D000`–`$FFFF` store here. */
	writing = false;
	private prewrite = false;

	constructor(readonly card: RamCard = { banks: 1, select: "apple" }) {
		const { banks, select } = card;
		if (!(banks >= 1 && banks <= MOST[select]) || banks & (banks - 1)) throw new Error(`a RAM card of ${banks} banks; ${select} takes a power of two up to ${MOST[select]}`);
		this.ram = new Uint8Array(banks * BANK);
		this.pick(0);
	}

	private pick(bank: number): void {
		this.bank = bank & (this.card.banks - 1);
		const at = this.bank * BANK;
		this.bank1 = this.ram.subarray(at, at + 0x1000);
		this.bank2 = this.ram.subarray(at + 0x1000, at + 0x2000);
		this.high = this.ram.subarray(at + 0x2000, at + BANK);
	}

	/** The banks with anything in them, and the first always: what a snapshot keeps. */
	private used(): number[] {
		const out: number[] = [];
		for (let n = 0; n < this.card.banks; n++) if (!n || this.ram.subarray(n * BANK, (n + 1) * BANK).some((b) => b !== 0)) out.push(n);
		return out;
	}

	/** The switches; `bytes()` is the RAM beside them. */
	state(): LanguageState {
		const s = { bank1Selected: this.bank1Selected, readRam: this.readRam, writing: this.writing, prewrite: this.prewrite };
		return this.card.banks === 1 ? s : { ...s, ...this.card, bank: this.bank, kept: this.used() };
	}

	/** The banks in use, one after another. */
	bytes(): Uint8Array {
		const used = this.used();
		const out = new Uint8Array(used.length * BANK);
		used.forEach((n, i) => out.set(this.ram.subarray(n * BANK, (n + 1) * BANK), i * BANK));
		return out;
	}

	/** A state from a smaller card goes into a bigger one. */
	setState(s: LanguageState, bytes: Uint8Array): void {
		const kept = s.kept ?? [0];
		if (bytes.length !== kept.length * BANK) throw new Error(`the saved RAM card is ${bytes.length} bytes; it has ${kept.length * 16}K`);
		if (kept.some((n) => n >= this.card.banks)) throw new Error(`the saved RAM card has ${s.banks} banks; this one has ${this.card.banks}`);
		this.ram.fill(0);
		kept.forEach((n, i) => this.ram.set(bytes.subarray(i * BANK, (i + 1) * BANK), n * BANK));
		this.pick(s.bank ?? 0);
		this.bank1Selected = s.bank1Selected;
		this.readRam = s.readRam;
		this.writing = s.writing;
		this.prewrite = s.prewrite;
	}

	/** `$C080`–`$C08F`, and the byte when it's a write. The card does not drive the data bus. */
	touch(a: number, written?: number): void {
		if (a & 4 && this.card.select !== "apple") {
			if (this.card.select === "saturn") this.pick((a & 3) | ((a & 8) >> 1));
			else if ((a & 0xf) === 4 && written !== undefined) this.pick(written);
			return;
		}
		const o = a & 0x0b;
		const odd = (o & 1) !== 0;
		this.readRam = (o & 1) === ((o >> 1) & 1);
		this.bank1Selected = (o & 8) !== 0;
		if (odd) {
			if (this.prewrite) this.writing = true;
			this.prewrite = true;
		} else {
			this.prewrite = false;
			this.writing = false;
		}
	}

	/** The card's byte, or null when the motherboard ROM is the one being read. */
	ramAt(addr: number): number | null {
		if (!this.readRam || addr < 0xd000) return null;
		if (addr < 0xe000) return (this.bank1Selected ? this.bank1 : this.bank2)[addr - 0xd000] ?? 0;
		return this.high[addr - 0xe000] ?? 0;
	}

	/** Store `value` when writing is on. The motherboard ROM is never written. */
	store(addr: number, value: number): void {
		if (!this.writing || addr < 0xd000) return;
		value &= 0xff;
		if (addr < 0xe000) (this.bank1Selected ? this.bank1 : this.bank2)[addr - 0xd000] = value;
		else this.high[addr - 0xe000] = value;
	}
}
