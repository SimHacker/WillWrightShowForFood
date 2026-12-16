import { type Line, LineSplitter, Listeners } from "./line.js";
import { type Assist, type Discipline, type Prompt, Tty } from "./tty.js";

/**
 * SimCity's Tcl on a line, the adaptor between the page and simcitynet.tcl's service on the
 * SPARCstation's ttyb (LINES.md, "SimCity's console"). One line carries two channels, tagged:
 *
 * - the console (`c`), which a person types on: `console` is a line that a terminal plugs into,
 *   where SimCity answers as a Tcl shell does, with a prompt when a command is done and another
 *   while it is not yet whole;
 * - the interface (`u`), which the page's own code, its guides and Snap! use: `eval` sends a
 *   command and gives a promise of its result. `traffic` is a line that shows each request and
 *   answer on it, both ways, for a terminal kept closed until someone wants to see;
 * - events (`e`), what SimCity tells as it happens, such as its messages, to `onEvent`.
 *
 * The guest's tty keeps 255 characters of a line, so long text goes in parts of `part`, and it
 * is 7 bits with the control characters its line discipline acts on, so those are sent as `?`.
 */
export type SimCityTclOpts = {
	/** The most characters of text in one line sent. */
	part?: number;
	/** How long `eval` waits for an answer, in ms; 0 for ever. */
	timeoutMs?: number;
	/** The console's prompts: a command done, and one not whole yet. */
	prompt?: string;
	more?: string;
};

type Pending = {
	lines: string[];
	resolve: (result: string) => void;
	reject: (e: Error) => void;
	timer: ReturnType<typeof setTimeout> | null;
};

/** Text the guest's line discipline passes through as it is: printable ASCII and tab. */
export function lineSafe(text: string): string {
	return text.replace(/[^\t\x20-\x7e]/g, "?");
}

/** `text` in pieces of at most `n`, and one empty piece for empty text. */
function pieces(text: string, n: number): string[] {
	const out: string[] = [];
	for (let i = 0; i < text.length; i += n) out.push(text.slice(i, i + n));
	return out.length ? out : [""];
}

/**
 * The lines that carry `text` on a channel: `${tag}-` for a part, `${tag}+` for a part that ends
 * a line of the text, `${tag}` for the last. `id` goes after the tag when there is one.
 */
export function partsOf(tag: string, id: string, text: string, part: number): string[] {
	const out: string[] = [];
	const lines = text.replace(/\r\n?/g, "\n").split("\n").map(lineSafe);
	const head = (t: string) => (id ? `${t} ${id} ` : `${t} `);
	lines.forEach((line, i) => {
		const ps = pieces(line, part);
		ps.forEach((p, j) => {
			const t = j < ps.length - 1 ? `${tag}-` : i < lines.length - 1 ? `${tag}+` : tag;
			out.push(head(t) + p);
		});
	});
	return out;
}

export class SimCityTcl {
	readonly console: Line;
	readonly traffic: Line;
	private readonly consoleOut = new Listeners();
	private readonly trafficOut = new Listeners();
	private readonly pending = new Map<string, Pending>();
	private readonly typed: LineSplitter;
	private readonly unread: () => void;
	private next = 1;
	private readonly part: number;
	private readonly timeoutMs: number;
	private readonly prompt: string;
	private readonly more: string;

	constructor(
		private readonly port: Line,
		opts: SimCityTclOpts = {},
	) {
		this.part = opts.part ?? 200;
		this.timeoutMs = opts.timeoutMs ?? 60_000;
		this.prompt = opts.prompt ?? "% ";
		this.more = opts.more ?? "> ";
		const heard = new LineSplitter((line) => this.hear(line));
		this.unread = port.read((text) => heard.push(text));
		this.typed = new LineSplitter((line) => this.send(partsOf("c", "", line, this.part)));
		this.console = { write: (text) => this.typed.push(text), read: (fn) => this.consoleOut.add(fn) };
		this.traffic = { write: () => {}, read: (fn) => this.trafficOut.add(fn) };
	}

	/** Runs `command` in SimCity's Tcl, at the top level; the result, or an Error with Tcl's message. */
	eval(command: string, timeoutMs = this.timeoutMs): Promise<string> {
		const id = String(this.next++);
		return new Promise((resolve, reject) => {
			const timer = timeoutMs
				? setTimeout(() => {
						this.pending.delete(id);
						this.trafficOut.hear(`! ${id} no answer in ${Math.round(timeoutMs / 1000)} s\n`);
						reject(new Error("SimCity did not answer: is simcitynet.tcl's console running on ttyb?"));
					}, timeoutMs)
				: null;
			this.pending.set(id, { lines: [], resolve, reject, timer });
			const parts = partsOf("u", id, command, this.part);
			for (const p of parts) this.trafficOut.hear(`> ${p}\n`);
			this.send(parts);
		});
	}

	/** Requests still waiting for an answer. */
	get waiting(): number {
		return this.pending.size;
	}

	/** Stops listening, and fails what is waiting. */
	close(): void {
		this.unread();
		for (const [id, p] of this.pending) {
			if (p.timer) clearTimeout(p.timer);
			p.reject(new Error(`request ${id}: the line closed`));
		}
		this.pending.clear();
	}

	private send(lines: string[]): void {
		this.port.write(lines.map((l) => `${l}\n`).join(""));
	}

	private hear(line: string): void {
		const [tag, rest] = word(line);
		switch (tag) {
			case "c":
				this.consoleOut.hear(`${rest}\n`);
				return;
			case "c.":
				this.consoleOut.hear(rest === "more" ? this.more : this.prompt);
				return;
			case "u": {
				this.trafficOut.hear(`< ${line}\n`);
				const [id, text] = word(rest);
				this.pending.get(id)?.lines.push(text);
				return;
			}
			case "u.": {
				this.trafficOut.hear(`< ${line}\n`);
				const [id, how] = word(rest);
				const p = this.pending.get(id);
				if (!p) return;
				this.pending.delete(id);
				if (p.timer) clearTimeout(p.timer);
				const result = p.lines.join("\n");
				if (how === "ok") p.resolve(result);
				else p.reject(new Error(result || "error"));
				return;
			}
			case "e": {
				this.trafficOut.hear(`< ${line}\n`);
				const [kind, text] = word(rest);
				for (const fn of [...this.events]) fn(kind, text);
				return;
			}
			default:
				this.trafficOut.hear(`< ${line}\n`);
		}
	}

	private readonly events = new Set<(kind: string, text: string) => void>();

	/** What SimCity tells as it happens, "e KIND TEXT" on the line: a message is ("message", text). Returns the function that stops listening. */
	onEvent(fn: (kind: string, text: string) => void): () => void {
		this.events.add(fn);
		return () => this.events.delete(fn);
	}
}

/**
 * The terminal for SimCity's console: lines edited here and printed as typed, since the console
 * does not echo, and Tcl to try.
 */
export class SimCityConsoleTty extends Tty {
	override readonly kind = "SimCity's Tcl console";
	constructor(disc: Partial<Discipline> = {}) {
		super({ mode: "cooked", echo: true, eol: "\n", immediate: "", eof: "", ...disc });
	}
	override assist(): Assist {
		return {
			controls: [],
			examples: [
				{ text: "sim Funds 1000000", does: "a million dollars" },
				{ text: "sim TaxRate 0", does: "no taxes" },
				{ text: "sim Disasters 0", does: "no disasters" },
				{ text: "sim Speed 7", does: "the fastest the simulation runs" },
				{ text: "sim Year", does: "the year" },
				{ text: "sim Tile 60 50", does: "the tile at column 60, row 50" },
				{ text: "melt", does: "the heat automaton: the city melts (oops stops it)" },
				{ text: "eco", does: "Don's eco automaton: Brian's Brain and anti-life (oops stops it)" },
				{ text: "oops", does: "stops the automaton" },
				{ text: "sim MakeMonster", does: "a monster" },
				{ text: "info procs UI*", does: "the interface's procedures" },
			],
		};
	}
	override prompt(): Prompt | null {
		const last = this.paper.lines[this.paper.lines.length - 1] ?? "";
		if (last === "% ") return { kind: "tcl", ask: "a Tcl command" };
		if (last === "> ") return { kind: "more", ask: "the rest of the command" };
		return null;
	}
}

/** The first word and the rest after one space. */
function word(s: string): [string, string] {
	const sp = s.indexOf(" ");
	return sp < 0 ? [s, ""] : [s.slice(0, sp), s.slice(sp + 1)];
}
