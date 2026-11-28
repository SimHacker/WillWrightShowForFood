/**
 * A display for ITS's software terminal type, %TNSFW (`:tctyp software`, `imlac`, `timlac`):
 * ITS sends the codes in its output buffer, printing characters and the %TD display commands of
 * SYSTEM; BITS, and the terminal keeps the screen. It is the screen half of a SUPDUP terminal,
 * here on the console line.
 *
 * On a 7-bit line (SYSDOC; ITSTTY, K/1) codes 0-176 come as they are, and a code above 176 comes
 * as 177 then the code less 176; the arguments of %TDMOV, %TDMV0 and %TDMV1 have 1 added, so no
 * 0 is sent. Codes of 200 and up arriving whole, on an 8-bit line, are read the same way.
 * Lines that leave the top of the screen, by scrolling or by a clear, are kept in `saved`.
 */

export const TD = {
	MOV: 0o200,
	MV1: 0o201,
	EOF: 0o202,
	EOL: 0o203,
	DLF: 0o204,
	CRL: 0o207,
	NOP: 0o210,
	BS: 0o211,
	LF: 0o212,
	RCR: 0o213,
	ORS: 0o214,
	QOT: 0o215,
	FS: 0o216,
	MV0: 0o217,
	CLR: 0o220,
	BEL: 0o221,
	INI: 0o222,
	ILP: 0o223,
	DLP: 0o224,
	ICP: 0o225,
	DCP: 0o226,
	BOW: 0o227,
	RST: 0o230,
	RSU: 0o232,
	RSD: 0o233,
} as const;

/** How many argument bytes follow each code that has them. */
const ARGS: Readonly<Record<number, number>> = {
	[TD.MOV]: 4,
	[TD.MV1]: 2,
	[TD.MV0]: 2,
	[TD.QOT]: 1,
	[TD.ILP]: 1,
	[TD.DLP]: 1,
	[TD.ICP]: 1,
	[TD.DCP]: 1,
	[TD.RSU]: 2,
	[TD.RSD]: 2,
	0o247: 1,
	0o250: 3,
	0o251: 3,
	0o252: 2,
	0o253: 2,
};
/** The codes whose arguments come with 1 added. */
const PLUS_ONE = new Set<number>([TD.MOV, TD.MV1, TD.MV0]);
const BLANK = " ";

export type DisplayOpts = {
	cols?: number;
	rows?: number;
	/** Lines a %TDCRL on the bottom line scrolls the screen by: ITS's TTYROL for the terminal. */
	roll?: number;
	/** Most lines kept in `saved`. */
	keep?: number;
	/** What the terminal sends back to ITS: its cursor after a %TDORS, as ^\ ^P v h. */
	reply?: (keys: string) => void;
};

export class ItsDisplay {
	readonly cols: number;
	readonly rows: number;
	roll: number;
	readonly keep: number;
	row = 0;
	col = 0;
	/** Characters drawn now go in inverse video (%TDBOW until %TDRST). */
	inverse = false;
	/** The screen, a row of characters each, and which cells are inverse. */
	cells: string[][] = [];
	marks: boolean[][] = [];
	/** Lines gone off the top, oldest first. */
	saved: string[] = [];
	bells = 0;
	private readonly reply: ((keys: string) => void) | undefined;
	private escaped = false;
	private code = 0;
	private args: number[] = [];
	private want = 0;

	constructor(opts: DisplayOpts = {}) {
		this.cols = opts.cols ?? 80;
		this.rows = opts.rows ?? 24;
		this.roll = Math.max(1, opts.roll ?? 1);
		this.keep = opts.keep ?? 2000;
		this.reply = opts.reply;
		this.clear();
	}

	/** Empty the screen and home the cursor; what was on it is not saved. */
	clear(): void {
		this.cells = Array.from({ length: this.rows }, () => this.blankRow());
		this.marks = Array.from({ length: this.rows }, () => this.plainRow());
		this.row = 0;
		this.col = 0;
	}

	/**
	 * Take what the line delivers, a character code each. Returns the text a reader would hear:
	 * the characters drawn, with a space for each move to another place.
	 */
	feed(codes: Iterable<number>): string {
		let said = "";
		for (const raw of codes) said += this.byte(raw & 0o377);
		return said;
	}

	private byte(b: number): string {
		if (this.want > 0) {
			this.args.push(b);
			if (--this.want === 0) return this.command(this.code, this.args);
			return "";
		}
		if (this.escaped) {
			this.escaped = false;
			return this.start(b + 0o176);
		}
		if (b === 0o177) {
			this.escaped = true;
			return "";
		}
		if (b >= 0o200) return this.start(b);
		return this.char(b);
	}

	private start(code: number): string {
		if (code === 0o177) return "";
		const n = ARGS[code] ?? 0;
		if (n === 0) return this.command(code, []);
		this.code = code;
		this.args = [];
		this.want = n;
		return "";
	}

	/** A character as the line sends it: printing ones drawn, the few controls a line can carry. */
	private char(c: number): string {
		if (c >= 0o40 && c < 0o177) {
			this.put(String.fromCharCode(c));
			return String.fromCharCode(c);
		}
		switch (c) {
			case 0o7:
				this.bells++;
				return "";
			case 0o10:
				this.col = Math.max(0, this.col - 1);
				return "";
			case 0o11:
				this.col = Math.min(this.cols - 1, (Math.floor(this.col / 8) + 1) * 8);
				return " ";
			case 0o12:
				this.down();
				return " ";
			case 0o15:
				this.col = 0;
				return "";
			default:
				return "";
		}
	}

	private command(code: number, raw: number[]): string {
		const a = PLUS_ONE.has(code) ? raw.map((n) => Math.max(0, n - 1)) : raw;
		const n = a[0] ?? 0;
		switch (code) {
			case TD.MOV:
				return this.move(a[2] ?? 0, a[3] ?? 0);
			case TD.MV1:
			case TD.MV0:
				return this.move(a[0] ?? 0, a[1] ?? 0);
			case TD.EOF:
				this.clearLine(this.row, this.col);
				for (let r = this.row + 1; r < this.rows; r++) this.clearLine(r, 0);
				return "";
			case TD.EOL:
				this.clearLine(this.row, this.col);
				return "";
			case TD.DLF:
				if (this.col < this.cols) this.setCell(this.row, this.col, BLANK, false);
				return "";
			case TD.CRL:
				this.col = 0;
				if (this.row < this.rows - 1) this.row++;
				else this.rollUp();
				this.clearLine(this.row, 0);
				return " ";
			case TD.BS:
				this.col = Math.max(0, this.col - 1);
				return "";
			case TD.LF:
				this.down();
				return " ";
			case TD.RCR:
				this.col = 0;
				return "";
			case TD.ORS:
				this.reply?.(`\x1c\x10${String.fromCharCode(this.row)}${String.fromCharCode(Math.min(this.col, this.cols - 1))}`);
				return "";
			case TD.QOT:
				this.put(String.fromCharCode(n & 0o177));
				return "";
			case TD.FS:
				this.col = Math.min(this.cols, this.col + 1);
				return "";
			case TD.CLR:
				this.save(this.screenLines());
				this.clear();
				return " ";
			case TD.BEL:
				this.bells++;
				return "";
			case TD.INI:
				this.inverse = false;
				this.clear();
				return "";
			case TD.ILP:
				this.shiftDown(this.row, this.rows - this.row, n);
				return "";
			case TD.DLP:
				this.shiftUp(this.row, this.rows - this.row, n);
				return "";
			case TD.ICP:
				this.insertChars(n);
				return "";
			case TD.DCP:
				this.deleteChars(n);
				return "";
			case TD.BOW:
				this.inverse = true;
				return "";
			case TD.RST:
				this.inverse = false;
				return "";
			case TD.RSU:
				if (n && a[1]) this.shiftUp(this.row, Math.min(n, this.rows - this.row), a[1]);
				return "";
			case TD.RSD:
				if (n && a[1]) this.shiftDown(this.row, Math.min(n, this.rows - this.row), a[1]);
				return "";
			default:
				return "";
		}
	}

	private move(v: number, h: number): string {
		const moved = v !== this.row || h !== this.col;
		this.row = Math.min(this.rows - 1, v);
		this.col = Math.min(this.cols, h);
		return moved ? " " : "";
	}

	private put(ch: string): void {
		if (this.col >= this.cols) return;
		this.setCell(this.row, this.col, ch, this.inverse);
		this.col++;
	}

	private setCell(r: number, c: number, ch: string, inverse: boolean): void {
		this.cells[r]![c] = ch;
		this.marks[r]![c] = inverse;
	}

	private clearLine(r: number, from: number): void {
		for (let c = from; c < this.cols; c++) this.setCell(r, c, BLANK, false);
	}

	/** Down a line, scrolling the screen up one at the bottom. */
	private down(): void {
		if (this.row < this.rows - 1) this.row++;
		else this.shiftUp(0, this.rows, 1);
	}

	/** A new line from the bottom one: the screen rolls up `roll` lines, the cursor on the first new one. */
	private rollUp(): void {
		const by = Math.min(this.roll, this.rows);
		this.shiftUp(0, this.rows, by);
		this.row = this.rows - by;
	}

	/** Lines `from` to `from + size` move up `by`; blank lines come in at the bottom of the region. */
	private shiftUp(from: number, size: number, by: number): void {
		by = Math.min(by, size);
		const gone = this.cells.splice(from, by);
		this.marks.splice(from, by);
		if (from === 0) this.save(gone.map((r) => r.join("").trimEnd()));
		const at = from + size - by;
		this.cells.splice(at, 0, ...Array.from({ length: by }, () => this.blankRow()));
		this.marks.splice(at, 0, ...Array.from({ length: by }, () => this.plainRow()));
	}

	/** Lines `from` to `from + size` move down `by`; blank lines come in at the top of the region. */
	private shiftDown(from: number, size: number, by: number): void {
		by = Math.min(by, size);
		this.cells.splice(from + size - by, by);
		this.marks.splice(from + size - by, by);
		this.cells.splice(from, 0, ...Array.from({ length: by }, () => this.blankRow()));
		this.marks.splice(from, 0, ...Array.from({ length: by }, () => this.plainRow()));
	}

	private insertChars(n: number): void {
		const row = this.cells[this.row]!;
		const mark = this.marks[this.row]!;
		row.splice(this.col, 0, ...Array<string>(n).fill(BLANK));
		mark.splice(this.col, 0, ...Array<boolean>(n).fill(false));
		row.length = this.cols;
		mark.length = this.cols;
	}

	private deleteChars(n: number): void {
		const row = this.cells[this.row]!;
		const mark = this.marks[this.row]!;
		row.splice(this.col, n);
		mark.splice(this.col, n);
		while (row.length < this.cols) row.push(BLANK);
		while (mark.length < this.cols) mark.push(false);
	}

	private save(lines: string[]): void {
		let end = lines.length;
		while (end > 0 && !lines[end - 1]) end--;
		if (!end) return;
		this.saved.push(...lines.slice(0, end));
		if (this.saved.length > this.keep) this.saved.splice(0, this.saved.length - this.keep);
	}

	private blankRow(): string[] {
		return Array<string>(this.cols).fill(BLANK);
	}

	private plainRow(): boolean[] {
		return Array<boolean>(this.cols).fill(false);
	}

	/** The screen as lines of text, trailing spaces trimmed. */
	screenLines(): string[] {
		return this.cells.map((r) => r.join("").trimEnd());
	}
}
