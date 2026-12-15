/**
 * Expect, as Don Libes's Tcl expect does it, for any character stream: a serial port, a Line, a
 * terminal's output. Text accumulates in a buffer; `match` tries patterns in order, the first that
 * matches anywhere wins, and the buffer is consumed through the end of the match. Timeouts are the
 * caller's, in its own time (machine time for a program, the wall clock for a page), so the
 * buffer has no clock.
 */

/** Exact text, a glob (`*`, `?`, `[...]`, unanchored, as expect's), or a regular expression. */
export type Pattern = { exact: string } | { glob: string } | { re: string | RegExp };

export interface Matched {
	/** Which pattern, by its place in the list. */
	index: number;
	/** The text matched, then its groups: expect_out(0,string), (1,string), ... */
	groups: string[];
	/** The buffer before the match. */
	before: string;
}

/** A glob as a regular expression: `*` any run, `?` one character, `[...]` a set, `\x` x itself. */
export function globToRegExp(glob: string): RegExp {
	let re = "";
	for (let i = 0; i < glob.length; i++) {
		const c = glob[i]!;
		if (c === "*") re += "[\\s\\S]*?";
		else if (c === "?") re += "[\\s\\S]";
		else if (c === "\\" && i + 1 < glob.length) re += escape(glob[++i]!);
		else if (c === "[") {
			const end = glob.indexOf("]", i + 2);
			if (end < 0) re += "\\[";
			else {
				const body = glob.slice(i + 1, end);
				re += `[${body.startsWith("!") || body.startsWith("^") ? `^${body.slice(1)}` : body}]`;
				i = end;
			}
		} else re += escape(c);
	}
	return new RegExp(re);
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A pattern from a step's YAML: a string is exact text; `{ glob }`, `{ re }` and `{ exact }` say. */
export function patternOf(v: unknown, where: string): Pattern {
	if (typeof v === "string") return { exact: v };
	if (v && typeof v === "object") {
		const o = v as Record<string, unknown>;
		if (typeof o.exact === "string") return { exact: o.exact };
		if (typeof o.glob === "string") return { glob: o.glob };
		if (typeof o.re === "string") {
			new RegExp(o.re);
			return { re: o.re };
		}
	}
	throw new Error(`${where}: a pattern is text, { glob: ... } or { re: ... }, not ${JSON.stringify(v)}`);
}

/** Where a pattern first matches in text: its start, end and groups, or null. */
export function find(p: Pattern, text: string): { start: number; end: number; groups: string[] } | null {
	if ("exact" in p) {
		const k = text.indexOf(p.exact);
		return k < 0 ? null : { start: k, end: k + p.exact.length, groups: [p.exact] };
	}
	const re = "glob" in p ? globToRegExp(p.glob) : typeof p.re === "string" ? new RegExp(p.re) : new RegExp(p.re.source, p.re.flags.replace("g", ""));
	const m = re.exec(text);
	return m ? { start: m.index, end: m.index + m[0].length, groups: [...m].map((g) => g ?? "") } : null;
}

export class ExpectBuffer {
	private text = "";
	/** Characters already taken from a source that is a whole transcript (`sync`). */
	private seen = 0;
	/** The last match, for a program's `${0}`, `${1}`... */
	last: Matched | null = null;

	/** `max` is expect's match_max: the oldest text goes when the buffer is longer. */
	constructor(readonly max = Infinity) {}

	get buffer(): string {
		return this.text;
	}

	push(text: string): void {
		this.text += text;
		if (this.text.length > this.max) this.text = this.text.slice(this.text.length - this.max);
	}

	/** For a source kept as everything it ever printed: takes what is new since the last call. */
	sync(transcript: string): void {
		if (transcript.length < this.seen) this.seen = 0;
		this.push(transcript.slice(this.seen));
		this.seen = transcript.length;
	}

	/** The first pattern, in order, that matches: the buffer is consumed through its end. */
	match(patterns: Pattern[]): Matched | null {
		for (const [index, p] of patterns.entries()) {
			const f = find(p, this.text);
			if (!f) continue;
			const m = { index, groups: f.groups, before: this.text.slice(0, f.start) };
			this.text = this.text.slice(f.end);
			this.last = m;
			return m;
		}
		return null;
	}

	clear(): void {
		this.text = "";
	}
}

/** `${0}` ... `${9}` in text from the last match, as expect_out; others are left as they are. */
export function fillMatch(text: string, m: Matched | null): string {
	if (!m) return text;
	return text.replace(/\$\{(\d)\}/g, (all, n: string) => m.groups[Number(n)] ?? all);
}

/**
 * Expect over a live source, for a page: `expect(patterns, ms)` resolves with the match, or with
 * null at the timeout. `hear` feeds it; `tick(now)` lets a caller drive timeouts in its own time.
 */
export class Expecter {
	readonly buffer: ExpectBuffer;
	private waiting: { patterns: Pattern[]; deadline: number; done: (m: Matched | null) => void }[] = [];

	constructor(
		private readonly now: () => number = () => Date.now(),
		max = 65536,
	) {
		this.buffer = new ExpectBuffer(max);
	}

	hear(text: string): void {
		this.buffer.push(text);
		this.settle();
	}

	expect(patterns: Pattern[], timeout: number): Promise<Matched | null> {
		return new Promise((done) => {
			this.waiting.push({ patterns, deadline: this.now() + timeout, done });
			this.settle();
		});
	}

	/** Ends the waits whose time is up. */
	tick(): void {
		const t = this.now();
		this.waiting = this.waiting.filter((w) => (t >= w.deadline ? (w.done(null), false) : true));
	}

	private settle(): void {
		while (this.waiting.length) {
			const m = this.buffer.match(this.waiting[0]!.patterns);
			if (!m) return;
			this.waiting.shift()!.done(m);
		}
	}
}
