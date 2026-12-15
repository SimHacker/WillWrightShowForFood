import type { Line } from "./line.js";
import { Paper } from "./paper.js";

/**
 * A terminal in the machine room: a paper, a keyboard, and between the keyboard and the line
 * the parts of a kernel's tty driver that are better done in the page (LINES.md): the line
 * discipline. Cooked, a line is edited here (erase, kill, word erase, reprint) and sent with
 * Return, so the person sees and speaks a whole line before the machine does; raw, each key
 * goes at once. Echo prints what is typed on the paper, for a machine that does not echo.
 *
 * Everything that happens is an event: the keys, the lines sent, what the machine printed. A
 * voice reads them (the person's lines in one voice, the machine's in another), the event
 * journal records them for playback, and an angel can watch and type.
 *
 * Each kind of terminal is a subclass, set up for its hardware, with its own assistance: the
 * control keys worth a button, example lines to try, and what its prompts ask for.
 */
export type Discipline = {
	/** Cooked: edited here, a line at a time. Raw: every key at once. */
	mode: "cooked" | "raw";
	/** Print what is typed (local copy, half duplex); off when the machine echoes. */
	echo: boolean;
	/** What Return sends. */
	eol: string;
	/** Typed and pasted text goes in upper case, as on a KSR-33. */
	upcase: boolean;
	/** Cooked: erase a character, the line, a word; reprint the line. */
	erase: string;
	kill: string;
	werase: string;
	reprint: string;
	/** Cooked: keys sent at once, with what is typed so far left alone (interrupt, quit, suspend, flow). */
	immediate: string;
	/** Cooked: end of file, which sends what is typed with no Return. */
	eof: string;
};

/** What a terminal offers beside its paper. */
export type Assist = {
	/** Control keys worth a button: the key, its character, and what it does here. */
	controls: { key: string; ch: string; does: string }[];
	/** Lines to try, each with what it does, sent when chosen (or put in the line to edit first). */
	examples: { text: string; does: string }[];
};

/** A prompt the paper ends with, and what it asks for. */
export type Prompt = { kind: string; ask: string; secret?: boolean };

export type TtyEvent =
	| { kind: "key"; text: string }
	| { kind: "line"; text: string }
	| { kind: "sent"; text: string }
	| { kind: "heard"; text: string }
	| { kind: "bell" };

const CTRL = (c: string) => String.fromCharCode(c.charCodeAt(0) & 0o37);

export const COOKED: Discipline = {
	mode: "cooked",
	echo: false,
	eol: "\r",
	upcase: false,
	erase: "\x7f\b",
	kill: CTRL("U"),
	werase: CTRL("W"),
	reprint: CTRL("R"),
	immediate: CTRL("C") + CTRL("\\") + CTRL("Z") + CTRL("S") + CTRL("Q"),
	eof: CTRL("D"),
};

export class Tty {
	/** What the terminal is, for the panel's title. */
	readonly kind: string = "Glass tty";
	disc: Discipline;
	readonly paper: Paper;
	/** The line being typed, cooked. */
	typing = "";
	private readonly fns = new Set<(e: TtyEvent) => void>();
	private line: Line | null = null;
	private unread: (() => void) | null = null;

	constructor(disc: Partial<Discipline> = {}, paper: Paper = new Paper({ dropEscapes: true, tabs: 8, newline: true })) {
		this.disc = { ...COOKED, ...disc };
		this.paper = paper;
	}

	/** Listens to every event; returns the function that stops it. */
	on(fn: (e: TtyEvent) => void): () => void {
		this.fns.add(fn);
		return () => this.fns.delete(fn);
	}

	protected emit(e: TtyEvent): void {
		for (const fn of [...this.fns]) {
			try {
				fn(e);
			} catch (err) {
				console.error(err);
			}
		}
	}

	/** Plugs into a line, unplugging from the last. */
	plug(line: Line | null): void {
		this.unread?.();
		this.unread = null;
		this.line = line;
		if (line) this.unread = line.read((text) => this.receive(text));
	}

	/** Characters from the machine, onto the paper. */
	receive(text: string): void {
		this.paper.print(text);
		this.emit({ kind: "heard", text });
		if (this.paper.takeBells()) this.emit({ kind: "bell" });
	}

	protected send(text: string): void {
		if (!text) return;
		this.line?.write(text);
		this.emit({ kind: "sent", text });
	}

	private copy(text: string): void {
		if (this.disc.echo) this.paper.print(text);
	}

	/** A key, as the character it makes (Return is "\r"). */
	key(ch: string): void {
		const d = this.disc;
		const c = d.upcase ? ch.toUpperCase() : ch;
		this.emit({ kind: "key", text: c });
		if (d.mode === "raw") {
			const out = c === "\r" || c === "\n" ? d.eol : c;
			this.copy(c === "\r" || c === "\n" ? "\r\n" : c);
			this.send(out);
			return;
		}
		if (c === "\r" || c === "\n") return this.enter();
		if (d.erase.includes(c)) this.typing = this.typing.slice(0, -1);
		else if (c === d.kill) this.typing = "";
		else if (c === d.werase) this.typing = this.typing.replace(/\S+\s*$/, "");
		else if (c === d.reprint) return;
		else if (c === d.eof) {
			const t = this.typing;
			this.typing = "";
			this.copy(t);
			this.send(t || c);
		} else if (d.immediate.includes(c)) this.send(c);
		else if (c >= " " || c === "\t") this.typing += c;
	}

	/** Return, cooked: the line typed goes, with the end of line. */
	enter(): void {
		const t = this.typing;
		this.typing = "";
		this.copy(`${t}\r\n`);
		this.emit({ kind: "line", text: t });
		this.send(t + this.disc.eol);
	}

	/** A whole line, as typed and Return: from a field, a paste, dictation, an example, an angel. */
	typeLine(text: string): void {
		for (const part of text.split(/\r\n|\r|\n/)) {
			if (this.disc.mode === "raw") {
				for (const ch of part) this.key(ch);
				this.key("\r");
			} else {
				this.typing = this.disc.upcase ? part.toUpperCase() : part;
				this.enter();
			}
		}
	}

	/** Control keys and examples for this terminal. */
	assist(): Assist {
		return {
			controls: [
				{ key: "Ctrl-C", ch: CTRL("C"), does: "interrupt" },
				{ key: "Ctrl-D", ch: CTRL("D"), does: "end of file" },
			],
			examples: [],
		};
	}

	/** What the last line of the paper asks for, if it is a prompt this terminal knows. */
	prompt(): Prompt | null {
		const last = this.paper.lines[this.paper.lines.length - 1] ?? "";
		if (/(^|\s)login:\s*$/i.test(last)) return { kind: "login", ask: "your user name" };
		if (/password:\s*$/i.test(last)) return { kind: "password", ask: "the password", secret: true };
		return null;
	}
}

/** A terminal to watch a line on, typing nothing: an adaptor's traffic, a port someone else uses. */
export class Monitor extends Tty {
	override readonly kind = "Monitor";
	override assist(): Assist {
		return { controls: [], examples: [] };
	}
}

/** The PDP-7's KSR-33: upper case, half duplex (it prints what you type), raw, no tabs. */
export class Ksr33 extends Tty {
	override readonly kind = "Teletype KSR-33";
	constructor(disc: Partial<Discipline> = {}) {
		super({ mode: "raw", echo: true, upcase: true, eol: "\r", ...disc }, new Paper());
	}
	override assist(): Assist {
		return { controls: [{ key: "Ctrl-C", ch: CTRL("C"), does: "the program's own interrupt, if it has one" }], examples: [] };
	}
}

/**
 * A glass tty on a Sun's serial port, ttya or ttyb, with SunOS's own tty driver on the other end:
 * it echoes, so this terminal does not; lines are edited here and go with Return.
 */
export class SunSerialTty extends Tty {
	override readonly kind = "Glass tty";
	constructor(disc: Partial<Discipline> = {}) {
		super({ mode: "cooked", echo: false, eol: "\r", ...disc });
	}
	override assist(): Assist {
		return {
			controls: [
				{ key: "Ctrl-C", ch: CTRL("C"), does: "interrupt the program" },
				{ key: "Ctrl-D", ch: CTRL("D"), does: "end of file: log out of a shell" },
				{ key: "Ctrl-Z", ch: CTRL("Z"), does: "stop the program; fg starts it again" },
				{ key: "Ctrl-\\", ch: CTRL("\\"), does: "quit, with a core dump" },
				{ key: "Ctrl-S", ch: CTRL("S"), does: "stop the output" },
				{ key: "Ctrl-Q", ch: CTRL("Q"), does: "start the output again" },
			],
			examples: [
				{ text: "who", does: "who is logged in" },
				{ text: "ps ax", does: "every process" },
				{ text: "ls -l", does: "the files here" },
				{ text: "uptime", does: "how long since boot, and the load" },
			],
		};
	}
}
