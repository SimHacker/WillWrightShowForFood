import { SimCityCity } from "./city.js";
import { Listeners, type Port } from "./port.js";
import { SimCityTcl, type SimCityTclOpts } from "./tcl.js";

/**
 * The port SimCitys dial, Titan's 7777 (WWSFF packages/cabinet/VIRTUAL-NETWORK.md, "SimCity
 * without serial lines"). Each connection says first what it is:
 *
 * - `h KIND HOST PID`: a SimCity calling in, `h x11 tumtum 261`; the rest of the connection is
 *   SimCityNet's protocol, carried to the line of its kind;
 * - `r PID ID N`: a file for request ID of that SimCity, which gets the N bytes the request came
 *   with, and then the end.
 *
 * Each kind has one line and one SimCityTcl, made when first asked for and kept while SimCitys
 * of that kind come and go: the latest to call in has the line, and what is written while none
 * is there waits for the next. When the one with the line goes or another takes it, requests
 * it had not answered fail, and its half-said line is dropped.
 */

/** A connection as Titan's TCP gives it: a byte port that closes, and the address at the other end. */
export interface Call extends Port {
	closed(fn: (why?: string) => void): void;
	close(): void;
	readonly remote: string;
}

export type Caller = { kind: string; host: string; pid: string; remote: string; call: Call };

type Kind = { out: Listeners; waiting: string[]; tcl: SimCityTcl | null; city: SimCityCity | null };

export class SimCityPort {
	private readonly callers: Caller[] = [];
	private readonly kinds = new Map<string, Kind>();
	private readonly changed = new Set<() => void>();
	private said = "";

	constructor(private readonly opts: SimCityTclOpts = {}) {}

	/** A new connection to the port. */
	take(call: Call): void {
		let first = "";
		const off = call.read((text) => {
			first += text;
			const nl = first.indexOf("\n");
			if (nl < 0) return;
			off();
			const line = first.slice(0, nl).replace(/\r$/, "");
			const rest = first.slice(nl + 1);
			this.said += `${line}\n`;
			const [tag, ...words] = line.split(" ");
			if (tag === "h" && words.length >= 3) this.answer(call, words[0] as string, words[1] as string, words[2] as string, rest);
			else if (tag === "r" && words.length === 3) this.file(call, words[0] as string, words[1] as string, Number(words[2]));
			else call.close();
		});
	}

	/** The line to the latest SimCity of `kind` to call in. */
	line(kind = "x11"): Port {
		const k = this.kind(kind);
		return {
			write: (text) => {
				const c = this.latest(kind);
				if (c) c.call.write(text);
				else k.waiting.push(text);
			},
			read: (fn) => k.out.add(fn),
		};
	}

	tcl(kind = "x11"): SimCityTcl {
		const k = this.kind(kind);
		k.tcl ??= new SimCityTcl(this.line(kind), this.opts);
		return k.tcl;
	}

	city(kind = "x11"): SimCityCity {
		const k = this.kind(kind);
		k.city ??= new SimCityCity(this.tcl(kind));
		return k.city;
	}

	/** The SimCitys connected now, the first to call in first. */
	get list(): readonly Caller[] {
		return this.callers;
	}

	/** Calls `fn` when a SimCity calls in or goes; returns the function that stops it. */
	onChange(fn: () => void): () => void {
		this.changed.add(fn);
		return () => this.changed.delete(fn);
	}

	/** What the SimCitys have said on the port, every connection's lines together, for a recipe's waits. */
	text(): string {
		return this.said;
	}

	/** Adds a line to the port's text: what a recipe did with it. */
	note(line: string): void {
		this.said += `${line}\n`;
	}

	private kind(kind: string): Kind {
		let k = this.kinds.get(kind);
		if (!k) this.kinds.set(kind, (k = { out: new Listeners(), waiting: [], tcl: null, city: null }));
		return k;
	}

	private latest(kind: string): Caller | undefined {
		for (let i = this.callers.length - 1; i >= 0; i--) if (this.callers[i]?.kind === kind) return this.callers[i];
		return undefined;
	}

	private answer(call: Call, kind: string, host: string, pid: string, rest: string): void {
		const caller = { kind, host, pid, remote: call.remote, call };
		const k = this.kind(kind);
		const before = this.latest(kind);
		this.callers.push(caller);
		if (before) k.tcl?.hungUp(`${kind} ${before.pid} gave the line to ${pid}`);
		const hear = (text: string) => {
			this.said += text;
			if (this.latest(kind) === caller) k.out.hear(text);
		};
		call.read(hear);
		call.closed(() => {
			const had = this.latest(kind) === caller;
			this.callers.splice(this.callers.indexOf(caller), 1);
			if (had) k.tcl?.hungUp(`${kind} ${pid} hung up`);
			this.tell();
		});
		this.tell();
		hear(rest);
		for (const text of k.waiting.splice(0)) call.write(text);
	}

	private file(call: Call, pid: string, id: string, n: number): void {
		const host = addressOf(call.remote);
		const caller = this.callers.find((c) => c.pid === pid && addressOf(c.remote) === host);
		const bytes = caller ? this.kinds.get(caller.kind)?.tcl?.upload(id, n) : null;
		if (bytes) {
			let s = "";
			for (const b of bytes) s += String.fromCharCode(b);
			call.write(s);
		}
		call.close();
	}

	private tell(): void {
		for (const fn of [...this.changed]) fn();
	}
}

/** An address without its port: `192.168.60.2:1031` is `192.168.60.2`. */
const addressOf = (remote: string) => remote.replace(/:\d+$/, "");
