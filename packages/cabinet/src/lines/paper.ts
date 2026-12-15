/**
 * A terminal's paper, or a glass tty's screen that scrolls like paper: lines, and the column the
 * next character prints at. Carriage return goes back to column 0, so what follows prints over
 * the line; backspace goes back one column; newline feeds a line. A printable character replaces
 * the one at the column. The paper keeps its last `keep` lines. The PDP-7's teletype and the
 * machine room's glass ttys print on it (LINES.md).
 */
export class Paper {
	lines: string[] = [""];
	col = 0;
	/** Bells since the last `takeBells`. */
	bells = 0;
	/** Inside an escape sequence, which a dumb terminal drops: 1 after ESC, 2 inside CSI. */
	private esc = 0;

	/** Lines kept. */
	keep: number;
	/** Drop ANSI escape sequences, meant for smarter terminals. */
	dropEscapes: boolean;
	/** Tab stops: none (a KSR-33's tab prints nothing), every N columns, or at these columns. */
	tabs: false | number | number[];
	/** Line feed returns the carriage too, as Unix's newline; a teletype's only feeds the paper. */
	newline: boolean;
	/** Lines the paper has let go of at the top, since it was made or reset. */
	dropped = 0;

	constructor(opts: PaperOpts = {}) {
		this.keep = opts.keep ?? 2000;
		this.dropEscapes = opts.dropEscapes ?? false;
		this.tabs = opts.tabs ?? false;
		this.newline = opts.newline ?? false;
	}

	/** Puts text in place of the paper, as edited by hand; printing goes on at the end of it. */
	replace(text: string): void {
		this.lines = text.split("\n");
		this.col = this.lines[this.lines.length - 1]!.length;
	}

	reset(): void {
		this.lines = [""];
		this.col = 0;
		this.bells = 0;
		this.esc = 0;
		this.dropped = 0;
	}

	/** One character, as a 7-bit code; false if it printed nothing. */
	apply(code: number): boolean {
		const c = code & 0o177;
		if (this.esc) {
			if (this.esc === 1) this.esc = c === 0o133 ? 2 : 0;
			else if (c >= 0o100 && c <= 0o176) this.esc = 0;
			return false;
		}
		if (c === 0o33 && this.dropEscapes) {
			this.esc = 1;
			return false;
		}
		if (c === 0o15) this.col = 0;
		else if (c === 0o10) this.col = Math.max(0, this.col - 1);
		else if (c === 0o12) {
			this.lines.push("");
			if (this.newline) this.col = 0;
			if (this.lines.length > this.keep) {
				const n = this.lines.length - this.keep;
				this.lines.splice(0, n);
				this.dropped += n;
			}
		} else if (c === 0o11 && this.tabs !== false) {
			const to = this.nextTab();
			if (to < 0) return false;
			while (this.col < to) this.apply(0o40);
		} else if (c === 0o07) {
			this.bells += 1;
			return false;
		} else if (c >= 0o40 && c < 0o177) {
			const i = this.lines.length - 1;
			const line = this.lines[i]!.padEnd(this.col);
			this.lines[i] = line.slice(0, this.col) + String.fromCharCode(c) + line.slice(this.col + 1);
			this.col += 1;
		} else return false;
		return true;
	}

	/** Characters, a string of codes; true if any printed. */
	print(text: string): boolean {
		let any = false;
		for (let i = 0; i < text.length; i++) if (this.apply(text.charCodeAt(i))) any = true;
		return any;
	}

	/** The column of the next tab stop, or -1 past the last. */
	private nextTab(): number {
		const t = this.tabs;
		if (typeof t === "number") return t > 0 ? (Math.floor(this.col / t) + 1) * t : -1;
		if (!t) return -1;
		return t.find((s) => s > this.col) ?? -1;
	}

	takeBells(): number {
		const n = this.bells;
		this.bells = 0;
		return n;
	}

	/** The whole paper as text. */
	get text(): string {
		return this.lines.join("\n");
	}

	/** Where the line being printed is, for text that follows the paper while someone edits a copy. */
	get mark(): PaperMark {
		return { at: this.dropped + this.lines.length - 1, last: this.lines[this.lines.length - 1]! };
	}
}

export type PaperOpts = { keep?: number; dropEscapes?: boolean; tabs?: false | number | number[]; newline?: boolean };

/** The line being printed, by its number since the paper began, and what it said. */
export type PaperMark = { at: number; last: string };

/**
 * A copy of the paper someone is editing, brought up to date with what printed since `mark`:
 * the line that was being printed is replaced by what it is now and the lines after it, if the
 * copy still ends with it as it was; otherwise they go after the copy on a line of their own.
 * The person's edits above are never touched, so a caret or selection there stays put.
 */
export function followPaper(copy: string, mark: PaperMark, paper: Paper): { copy: string; mark: PaperMark } {
	const from = Math.max(0, mark.at - paper.dropped);
	const tail = paper.lines.slice(from).join("\n");
	const next = paper.mark;
	if (copy.endsWith(mark.last)) return { copy: copy.slice(0, copy.length - mark.last.length) + tail, mark: next };
	return { copy: `${copy}\n${tail}`, mark: next };
}
