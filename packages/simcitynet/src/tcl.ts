import { Listeners, type Port } from "./port.js";

/**
 * SimCity's Tcl on a byte port, the client half of SimCityNet's protocol, whose other half is
 * simcitynet.tcl in SimCity on the guest's ttyb (WWSFF packages/cabinet/LINES.md, "SimCity's
 * console"). One line carries these, tagged:
 *
 * - the console (`c`), which a person types on: `console` is a line that a terminal plugs into,
 *   where SimCity answers as a Tcl shell does, with a prompt when a command is done and another
 *   while it is not yet whole;
 * - the interface (`u`), for programs such as the angels, Snap! and the link: `eval` sends a
 *   command and gives a promise of its result. `traffic` is a line that shows each request and
 *   answer on it, both ways, for a terminal kept closed until someone wants to see;
 * - events (`e`), what SimCity tells as it happens, such as its messages, to `onEvent`;
 * - files, both ways, for a request: `b ID N` from SimCity, then N bytes of a file it sends;
 *   `r ID N` from SimCity, asking for the N bytes `call`'s `upload` holds. The line is raw, 8
 *   bits, for those bytes alone, and this side sends nothing
 *   else until an upload is done.
 *
 * The guest's tty keeps 255 characters of a line, so long text goes in parts of `part`, and it
 * is 7 bits with the control characters its line discipline acts on, so those are sent as `?`.
 * Its text comes with even parity in the eighth bit, which is dropped here.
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

const seven = (s: string) => s.replace(/[\x80-\xff]/g, (c) => String.fromCharCode(c.charCodeAt(0) & 0x7f));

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
	/** The request whose upload the line waits for, and what waits to be sent after it. */
	private holding: string | null = null;
	private held: { text: string; id: string; upload: boolean }[] = [];
	private typedPart = "";

	constructor(
		private readonly port: Port,
		opts: SimCityTclOpts = {},
	) {
		this.part = opts.part ?? 200;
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
						this.finish(id, new Error("SimCity did not answer: is simcitynet.tcl's console running on ttyb?"));
					}, timeoutMs)
				: null;
			this.pending.set(id, { lines: [], bytes: null, upload: opts.upload ?? null, resolve, reject, timer });
			const parts = partsOf("u", id, command, this.part);
			for (const p of parts) this.trafficOut.hear(`> ${p}\n`);
			this.send(parts, id, !!opts.upload);
		});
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

	/** Lines to the guest, or held while an upload is under way; a request with an upload holds what follows it. */
	private send(lines: string[], id = "", upload = false): void {
		const text = lines.map((l) => `${l}\n`).join("");
		if (this.holding) this.held.push({ text, id, upload });
		else {
			this.port.write(text);
			if (upload) this.holding = id;
		}
	}

	private release(id: string): void {
		if (this.holding !== id) return;
		this.holding = null;
		while (this.held.length && !this.holding) {
			const h = this.held.shift() as (typeof this.held)[number];
			this.port.write(h.text);
			if (h.upload) this.holding = h.id;
		}
	}

	private finish(id: string, error: Error | null): void {
		const p = this.pending.get(id);
		if (!p) return;
		this.pending.delete(id);
		if (p.timer) clearTimeout(p.timer);
		this.held = this.held.filter((h) => h.id !== id);
		this.release(id);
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
			const line = seven(this.buf.slice(0, nl)).replace(/\r$/, "");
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
			case "r": {
				this.trafficOut.hear(`< ${line}\n`);
				const [id, n] = word(rest);
				const p = this.pending.get(id);
				if (!p?.upload || Number(n) !== p.upload.length) return;
				let s = "";
				for (const b of p.upload) s += String.fromCharCode(b);
				this.port.write(s);
				this.trafficOut.hear(`> ${p.upload.length} bytes\n`);
				p.upload = null;
				this.release(id);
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
}

/** The first word and the rest after one space. */
function word(s: string): [string, string] {
	const sp = s.indexOf(" ");
	return sp < 0 ? [s, ""] : [s.slice(0, sp), s.slice(sp + 1)];
}
