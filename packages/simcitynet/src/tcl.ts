import { Listeners, type Port } from "./port.js";

/**
 * SimCity's Tcl on a byte port, the client half of SimCityNet's protocol, whose other half is
 * simcitynet.tcl in SimCity, on the connection SimCity dials to Titan (WWSFF
 * packages/cabinet/VIRTUAL-NETWORK.md, "SimCity without serial lines"). One line carries these,
 * tagged:
 *
 * - the console (`c`), which a person types on: `console` is a line that a terminal plugs into,
 *   where SimCity answers as a Tcl shell does, with a prompt when a command is done and another
 *   while it is not yet whole;
 * - the interface (`u`), for programs such as the angels, Snap! and the link: `eval` sends a
 *   command and gives a promise of its result. `traffic` is a line that shows each request and
 *   answer on it, both ways, for a terminal kept closed until someone wants to see;
 * - events (`e`), what SimCity tells as it happens, such as its messages, to `onEvent`;
 * - files, for a request: `b ID N` from SimCity, then N bytes of a file it sends. A file to
 *   SimCity, `call`'s `upload`, goes on a connection of its own, which SimCityPort answers with
 *   `upload`: Tcl 6's strings end at a NUL.
 *
 * Text of several lines goes in parts, and so does a line longer than `part`. Control
 * characters are sent as `?`.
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

export type CallOpts = {
	timeoutMs?: number;
	/** The bytes for the command's SCNReceiveFile. */
	upload?: Uint8Array;
};

export type CallResult = { result: string; bytes: Uint8Array | null };

type Pending = {
	lines: string[];
	bytes: Uint8Array | null;
	upload: Uint8Array | null;
	resolve: (r: CallResult) => void;
	reject: (e: Error) => void;
	timer: ReturnType<typeof setTimeout> | null;
};

/** Text that goes on a line as it is: control characters, and what is not one byte, as `?`. */
export function lineSafe(text: string): string {
	return text.replace(/[^\t\x20-\x7e\xa0-\xff]/g, "?");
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
	readonly console: Port;
	readonly traffic: Port;
	private readonly consoleOut = new Listeners();
	private readonly trafficOut = new Listeners();
	private readonly pending = new Map<string, Pending>();
	private readonly events = new Set<(kind: string, text: string) => void>();
	private readonly unread: () => void;
	private next = 1;
	private readonly part: number;
	private readonly timeoutMs: number;
	private readonly prompt: string;
	private readonly more: string;
	/** What has come and is not yet a whole line, or the rest of a file. */
	private buf = "";
	private file: { id: string; left: number; chunks: string[]; size: number } | null = null;
	private typedPart = "";

	constructor(
		private readonly port: Port,
		opts: SimCityTclOpts = {},
	) {
		this.part = opts.part ?? 4000;
		this.timeoutMs = opts.timeoutMs ?? 60_000;
		this.prompt = opts.prompt ?? "% ";
		this.more = opts.more ?? "> ";
		this.unread = port.read((text) => this.take(text));
		this.console = {
			write: (text) => {
				this.typedPart += text;
				let nl;
				while ((nl = this.typedPart.indexOf("\n")) >= 0) {
					const line = this.typedPart.slice(0, nl).replace(/\r$/, "");
					this.typedPart = this.typedPart.slice(nl + 1);
					this.send(partsOf("c", "", line, this.part));
				}
			},
			read: (fn) => this.consoleOut.add(fn),
		};
		this.traffic = { write: () => {}, read: (fn) => this.trafficOut.add(fn) };
	}

	/** Runs `command` in SimCity's Tcl, at the top level; the result, or an Error with Tcl's message. */
	async eval(command: string, timeoutMs = this.timeoutMs): Promise<string> {
		return (await this.call(command, { timeoutMs })).result;
	}

	/** Runs `command`; its result, and the bytes of a file it sent. With `upload`, its SCNReceiveFile gets those bytes. */
	call(command: string, opts: CallOpts = {}): Promise<CallResult> {
		const id = String(this.next++);
		const timeoutMs = opts.timeoutMs ?? this.timeoutMs;
		return new Promise((resolve, reject) => {
			const timer = timeoutMs
				? setTimeout(() => {
						this.trafficOut.hear(`! ${id} no answer in ${Math.round(timeoutMs / 1000)} s\n`);
						this.finish(id, new Error("SimCity did not answer: is it connected to Titan (simcitynet.tcl's SCNDial)?"));
					}, timeoutMs)
				: null;
			this.pending.set(id, { lines: [], bytes: null, upload: opts.upload ?? null, resolve, reject, timer });
			const parts = partsOf("u", id, command, this.part);
			for (const p of parts) this.trafficOut.hear(`> ${p}\n`);
			this.send(parts);
		});
	}

	/** Sends a line with no answer to it, `join player1:0`, shown in the traffic as a request is. */
	tell(line: string): void {
		this.trafficOut.hear(`> ${line}\n`);
		this.send([line]);
	}

	/** Requests still waiting for an answer. */
	get waiting(): number {
		return this.pending.size;
	}

	/** What SimCity tells as it happens, "e KIND TEXT" on the line: a message is ("message", text). Returns the function that stops listening. */
	onEvent(fn: (kind: string, text: string) => void): () => void {
		this.events.add(fn);
		return () => this.events.delete(fn);
	}

	/** Stops listening, and fails what is waiting. */
	close(): void {
		this.unread();
		for (const id of [...this.pending.keys()]) this.finish(id, new Error(`request ${id}: the line closed`));
	}

	/**
	 * The SimCity at the other end went, or another took the line: what was half heard is dropped,
	 * and what waits for its answer fails. The line itself stays, for the next.
	 */
	hungUp(why = "SimCity hung up"): void {
		this.buf = "";
		this.file = null;
		for (const id of [...this.pending.keys()]) this.finish(id, new Error(`request ${id}: ${why}`));
	}

	/** The bytes request `id` came with, once, if there are `n` of them: SimCity's `r PID ID N`. */
	upload(id: string, n: number): Uint8Array | null {
		const p = this.pending.get(id);
		if (!p?.upload || p.upload.length !== n) return null;
		const bytes = p.upload;
		p.upload = null;
		this.trafficOut.hear(`> ${n} bytes\n`);
		return bytes;
	}

	private send(lines: string[]): void {
		this.port.write(lines.map((l) => `${l}\n`).join(""));
	}

	private finish(id: string, error: Error | null): void {
		const p = this.pending.get(id);
		if (!p) return;
		this.pending.delete(id);
		if (p.timer) clearTimeout(p.timer);
		if (this.file?.id === id) this.file = null;
		if (error) p.reject(error);
		else p.resolve({ result: p.lines.join("\n"), bytes: p.bytes });
	}

	private take(text: string): void {
		this.buf += text;
		for (;;) {
			const f = this.file;
			if (f) {
				const n = Math.min(f.left, this.buf.length);
				if (n) {
					f.chunks.push(this.buf.slice(0, n));
					this.buf = this.buf.slice(n);
					f.left -= n;
				}
				if (f.left) return;
				this.file = null;
				const s = f.chunks.join("");
				const bytes = new Uint8Array(s.length);
				for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i) & 0xff;
				const p = this.pending.get(f.id);
				if (p) p.bytes = bytes;
				this.trafficOut.hear(`< ${f.size} bytes\n`);
				continue;
			}
			const nl = this.buf.indexOf("\n");
			if (nl < 0) return;
			const line = this.buf.slice(0, nl).replace(/\r$/, "");
			this.buf = this.buf.slice(nl + 1);
			this.hear(line);
		}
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
				this.finish(id, how === "ok" ? null : new Error(p.lines.join("\n") || "error"));
				return;
			}
			case "b": {
				this.trafficOut.hear(`< ${line}\n`);
				const [id, n] = word(rest);
				const size = Number(n);
				if (Number.isInteger(size) && size > 0) this.file = { id, left: size, chunks: [], size };
				return;
			}
			case "e": {
				this.trafficOut.hear(`< ${line}\n`);
				const [kind, text] = word(rest);
				for (const fn of [...this.events]) fn(kind, text);
				return;
			}
			case "k":
				// SimCity's keep-alive: it is there only to be reset on a connection nobody holds.
				return;
			default:
				this.trafficOut.hear(`< ${line}\n`);
		}
	}
}

/** The first word and the rest after one space. */
function word(s: string): [string, string] {
	const sp = s.indexOf(" ");
	return sp < 0 ? [s, ""] : [s.slice(0, sp), s.slice(sp + 1)];
}
