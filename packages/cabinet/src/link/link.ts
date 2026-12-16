/**
 * The machine link (LINES.md, "One API, wherever the machine runs"): one protocol for everything
 * that talks to a running machine, whether it runs in this process, in a live run beside it, in a
 * browser tab or in someone's page in a room. Only the carrier differs: a Unix socket, a
 * WebSocket, a data channel. Every carrier sends the same JSON messages, one per frame (a line on
 * a socket):
 *
 *   request   {id, op, ...args}
 *   partial   {id, more: ...}            console text as it arrives, a watch's events
 *   last      {id, ok: true, ...}  or  {id, error: "..."}
 *
 * `close {of: id}` ends a request that streams. The host holds no state for a client beyond its
 * open streams: what a client learns, it learns from the machine.
 *
 * A role limits what a client may ask. A local socket is the owner's; a room gives a client the
 * role its token names. The red team tests that limit (VIRTUAL-NETWORK.md).
 */
import type { Setting, SimCity } from "@micropolis/city";
import { ExpectBuffer, patternOf, type Matched, type Pattern } from "../stream/expect.js";

export type Role = "viewer" | "player" | "owner";

export type Request = { id: number | string; op: string; [arg: string]: unknown };
export type Reply = { id: number | string; more?: unknown; ok?: true; error?: string; [field: string]: unknown };

/** A machine as the link sees it. Everything but the ports is optional; a missing one is an error to the client, not a crash. */
export interface LinkMachine {
	readonly name: string;
	/** What it is: sun4c, pdp7, ka10, apple2. */
	readonly kind: string;
	/** Its serial ports and consoles, by name. */
	ports(): string[];
	/** All the text a port has printed since the run began. */
	text(port: string): string;
	/** Characters to a port, as if typed on a terminal on it. */
	write(port: string, text: string): void;
	/** New text on a port as it arrives; returns the function that stops listening. */
	listen(port: string, fn: (text: string) => void): () => void;
	/** Emulated seconds since the machine started. */
	now(): number;
	screens?(): number;
	/** A PNG of a screen (1 up), whole or a rectangle; returns where it was written. */
	shot?(screen: number | null, rect: [number, number, number, number] | null, name: string): Promise<string>;
	type?(text: string): Promise<void>;
	click?(x: number, y: number, screen: number | null, button: number): Promise<void>;
	/** Program steps (src/stream/program.ts): done, or the error, and the log. */
	play?(steps: unknown): Promise<{ ok: boolean; error?: string; log: string[] }>;
	save?(name: string): Promise<string>;
	peek?(addr: number, count: number): (number | null)[];
	ps?(): unknown[] | null;
	stat?(): unknown | null;
	files?(pid: number): unknown[] | null;
	net?(): unknown[] | null;
	/** What is queued in a socket, to be read or sent, as text. */
	queued?(socket: number, which: "rcv" | "snd"): string;
	/** System calls as they return, truss from outside; returns the function that stops tracing. */
	truss?(opts: { pids?: number[] | undefined; calls?: string[] | undefined; fds?: number[] | undefined; bytes?: number | undefined }, out: (call: unknown) => void): () => void;
	/** Events from slots (stops, emits, errors); returns the function that stops listening. */
	watch?(fn: (event: unknown) => void): () => void;
	/** Installs a slot given as data (src/sparc/slots.ts): no code crosses the link. */
	slotAdd?(spec: Record<string, unknown>): void;
	slotList?(): unknown[];
	slotRemove?(by: string): number;
	/** Why a slot stopped it, or null when it runs. */
	stopped?(): unknown | null;
	resume?(): void;
	/** An HTTP request from Titan, to Titan's own web or a server on the guest (`http://titan/`, `http://tumtum/`); any method. */
	http?(method: string, url: string, headers: Record<string, string>, body: Uint8Array): Promise<{ status: number; reason: string; version: string; headers: Record<string, string>; body: Uint8Array }>;
	/** A script run by /bin/sh as root on a guest, by Titan's rsh (`tumtum` when no host is named): its output and exit status. */
	rsh?(host: string, script: string): Promise<{ status: number; output: string }>;
	/** The SimCity the machine runs, through the API every SimCity supports (SimCity for X11 through SimCityNet on a line); null when none. */
	simcity?(): SimCity | null;
}

/** What each role may ask; each role has the ones above it too. Tcl is the owner's: SimCity's Tcl can exec. */
const ALLOWED: Record<Role, string[]> = {
	viewer: ["hello", "ls", "ps", "stat", "files", "net", "queued", "port.read", "port.open", "expect", "shot", "close", "slot.ls", "city", "city.tiles", "city.tile", "city.events"],
	player: ["port.write", "type", "click", "truss", "watch", "http", "city.set", "city.say", "city.save"],
	owner: ["play", "save", "peek", "slot.add", "slot.rm", "resume", "tcl", "rsh", "city.load", "city.tile.set"],
};
const RANK: Role[] = ["viewer", "player", "owner"];

export function mayAsk(role: Role, op: string): boolean {
	for (const r of RANK.slice(0, RANK.indexOf(role) + 1)) if (ALLOWED[r].includes(op)) return true;
	return false;
}

/** One client's connection: its role and the streams it has open. */
export class LinkSession {
	private open = new Map<number | string, () => void>();
	constructor(
		readonly host: LinkHost,
		public role: Role,
		private readonly send: (r: Reply) => void,
	) {}

	reply(r: Reply): void {
		try {
			this.send(r);
		} catch {
			this.end();
		}
	}

	/** Keeps a stream open until `close` or the end of the session. */
	hold(id: number | string, stop: () => void): void {
		this.open.set(id, stop);
	}

	release(id: number | string): boolean {
		const stop = this.open.get(id);
		if (!stop) return false;
		this.open.delete(id);
		stop();
		return true;
	}

	end(): void {
		for (const id of [...this.open.keys()]) this.release(id);
	}

	/** One request: its replies go back through `send`. Never throws. */
	async handle(req: Request): Promise<void> {
		const id = req?.id ?? 0;
		try {
			if (!req || typeof req.op !== "string") throw new Error("a request is {id, op, ...}");
			if (!mayAsk(this.role, req.op)) throw new Error(`${req.op} needs a role above ${this.role}`);
			const done = await this.host.run(this, req);
			if (done !== undefined) this.reply({ id, ok: true, ...done });
		} catch (e) {
			this.reply({ id, error: e instanceof Error ? e.message : String(e) });
		}
	}
}

const str = (v: unknown, what: string): string => {
	if (typeof v !== "string") throw new Error(`${what} is missing`);
	return v;
};
const num = (v: unknown, what: string): number => {
	const n = typeof v === "string" ? Number(v) : v;
	if (typeof n !== "number" || !Number.isFinite(n)) throw new Error(`${what} is not a number`);
	return n;
};

/** The machines one carrier reaches, and the ops on them. */
export class LinkHost {
	readonly machines = new Map<string, LinkMachine>();
	/** Tokens a client may say in hello, and the role each gives. */
	readonly tokens = new Map<string, Role>();

	constructor(machines: LinkMachine[] = []) {
		for (const m of machines) this.machines.set(m.name, m);
	}

	session(role: Role, send: (r: Reply) => void): LinkSession {
		return new LinkSession(this, role, send);
	}

	private machine(name: unknown): LinkMachine {
		if (name == null || name === "") {
			const first = this.machines.values().next().value;
			if (!first) throw new Error("no machine is running here");
			return first;
		}
		const m = this.machines.get(String(name));
		if (!m) throw new Error(`there is no machine ${name}; there are ${[...this.machines.keys()].join(", ")}`);
		return m;
	}

	private port(m: LinkMachine, name: unknown): string {
		const ports = m.ports();
		const p = name == null || name === "" ? ports[0] : String(name);
		if (!p || !ports.includes(p)) throw new Error(`${m.name} has no port ${p}; it has ${ports.join(", ") || "none"}`);
		return p;
	}

	private need<K extends keyof LinkMachine>(m: LinkMachine, k: K): NonNullable<LinkMachine[K]> {
		const f = m[k];
		if (typeof f !== "function") throw new Error(`${m.name} (${m.kind}) can't ${String(k)}`);
		return (f as (...a: unknown[]) => unknown).bind(m) as NonNullable<LinkMachine[K]>;
	}

	/** Returns the last reply's fields, or undefined when the op replies itself (streams, expect). */
	async run(s: LinkSession, q: Request): Promise<Record<string, unknown> | undefined> {
		switch (q.op) {
			case "hello": {
				const asked = typeof q.token === "string" ? this.tokens.get(q.token) : undefined;
				if (q.token !== undefined && !asked) throw new Error("that token is not known here");
				if (asked) s.role = asked;
				return { role: s.role, machines: [...this.machines.keys()] };
			}
			case "ls":
				return {
					machines: [...this.machines.values()].map((m) => ({
						name: m.name,
						kind: m.kind,
						ports: m.ports(),
						screens: m.screens?.() ?? 0,
						seconds: Number(m.now().toFixed(2)),
						can: [...(["shot", "type", "click", "play", "save", "peek", "ps", "stat", "files", "net", "truss", "http", "rsh", "slotAdd"] as const).filter((k) => typeof m[k] === "function").map((k) => (k === "slotAdd" ? "slot" : k)), ...(m.simcity?.() ? ["simcity"] : [])],
						stopped: m.stopped?.() ?? null,
					})),
				};
			case "ps": {
				const m = this.machine(q.machine);
				const procs = this.need(m, "ps")();
				if (!procs) throw new Error(`${m.name}'s kernel can't be read yet`);
				return { machine: m.name, procs };
			}
			case "stat": {
				const m = this.machine(q.machine);
				const stat = this.need(m, "stat")();
				if (!stat) throw new Error(`${m.name}'s kernel can't be read yet`);
				return { machine: m.name, stat };
			}
			case "files": {
				const m = this.machine(q.machine);
				const pid = num(q.pid, "pid");
				const files = this.need(m, "files")(pid);
				if (!files) throw new Error(`process ${pid} is not there, or its u area is swapped out`);
				return { machine: m.name, pid, files };
			}
			case "net": {
				const m = this.machine(q.machine);
				const sockets = this.need(m, "net")();
				if (!sockets) throw new Error(`${m.name}'s kernel can't be read yet`);
				return { machine: m.name, sockets };
			}
			case "queued": {
				const m = this.machine(q.machine);
				const which = q.which === "snd" ? "snd" : "rcv";
				return { machine: m.name, which, text: this.need(m, "queued")(num(q.socket, "socket"), which) };
			}
			case "port.read": {
				const m = this.machine(q.machine);
				const port = this.port(m, q.port);
				const all = m.text(port);
				const since = q.since == null ? 0 : num(q.since, "since");
				return { machine: m.name, port, text: all.slice(since), mark: all.length };
			}
			case "port.write": {
				const m = this.machine(q.machine);
				const port = this.port(m, q.port);
				m.write(port, str(q.text, "text"));
				return { machine: m.name, port };
			}
			case "port.open": {
				const m = this.machine(q.machine);
				const port = this.port(m, q.port);
				if (q.since != null) {
					const back = m.text(port).slice(num(q.since, "since"));
					if (back) s.reply({ id: q.id, more: back });
				}
				s.hold(
					q.id,
					m.listen(port, (text) => s.reply({ id: q.id, more: text })),
				);
				return undefined;
			}
			case "close": {
				const of = q.of as number | string;
				if (!s.release(of)) throw new Error(`nothing open as ${of}`);
				s.reply({ id: of, ok: true, closed: true });
				return {};
			}
			case "expect":
				await this.expect(s, q);
				return undefined;
			case "type": {
				const m = this.machine(q.machine);
				await this.need(m, "type")(str(q.text, "text"));
				return { machine: m.name };
			}
			case "click": {
				const m = this.machine(q.machine);
				await this.need(m, "click")(num(q.x, "x"), num(q.y, "y"), q.screen == null ? null : num(q.screen, "screen"), q.button == null ? 1 : num(q.button, "button"));
				return { machine: m.name };
			}
			case "shot": {
				const m = this.machine(q.machine);
				const rect = Array.isArray(q.rect) && q.rect.length === 4 ? (q.rect.map((v) => num(v, "rect")) as [number, number, number, number]) : null;
				const name = typeof q.name === "string" && /^[\w.-]+$/.test(q.name) ? q.name : `shot-${new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15)}`;
				const where = await this.need(m, "shot")(q.screen == null ? null : num(q.screen, "screen"), rect, name);
				return { machine: m.name, file: where, url: `machine://${m.name}/shot/${name}.png` };
			}
			case "play": {
				const m = this.machine(q.machine);
				const r = await this.need(m, "play")(q.steps);
				if (!r.ok) throw new Error(`${r.error ?? "failed"}\n${r.log.join("\n")}`);
				return { machine: m.name, log: r.log };
			}
			case "save": {
				const m = this.machine(q.machine);
				return { machine: m.name, file: await this.need(m, "save")(str(q.name, "name")) };
			}
			case "http": {
				const m = this.machine(q.machine);
				const latin1 = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join("");
				const body = typeof q.body === "string" ? Uint8Array.from(atob(q.body), (c) => c.charCodeAt(0)) : new Uint8Array(0);
				const headers = q.headers && typeof q.headers === "object" ? Object.fromEntries(Object.entries(q.headers).map(([k, v]) => [k, String(v)])) : {};
				const r = await this.need(m, "http")(str(q.method ?? "GET", "method"), str(q.url, "url"), headers, body);
				return { machine: m.name, status: r.status, reason: r.reason, version: r.version, headers: r.headers, length: r.body.length, body: btoa(latin1(r.body)) };
			}
			case "rsh": {
				const m = this.machine(q.machine);
				const r = await this.need(m, "rsh")(q.host == null ? "tumtum" : str(q.host, "host"), str(q.script, "script"));
				return { machine: m.name, status: r.status, output: r.output };
			}
			case "peek": {
				const m = this.machine(q.machine);
				const count = Math.min(q.count == null ? 1 : num(q.count, "count"), 4096);
				const addr = num(q.addr, "addr") >>> 0;
				return { machine: m.name, addr, words: this.need(m, "peek")(addr, count) };
			}
			case "truss": {
				const m = this.machine(q.machine);
				const list = (v: unknown, what: string) => (v == null ? undefined : (Array.isArray(v) ? v : [v]).map((x) => (what === "calls" ? String(x) : num(x, what))));
				const stop = this.need(m, "truss")(
					{ pids: list(q.pids, "pids") as number[] | undefined, calls: list(q.calls, "calls") as string[] | undefined, fds: list(q.fds, "fds") as number[] | undefined, bytes: q.bytes == null ? undefined : num(q.bytes, "bytes") },
					(call) => s.reply({ id: q.id, more: call }),
				);
				s.hold(q.id, stop);
				return undefined;
			}
			case "watch": {
				const m = this.machine(q.machine);
				s.hold(q.id, this.need(m, "watch")((event) => s.reply({ id: q.id, more: event })));
				return undefined;
			}
			case "slot.add": {
				const m = this.machine(q.machine);
				const spec = q.spec;
				if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw new Error("slot.add needs a spec object");
				this.need(m, "slotAdd")(spec as Record<string, unknown>);
				return { machine: m.name, slots: this.need(m, "slotList")() };
			}
			case "slot.ls": {
				const m = this.machine(q.machine);
				return { machine: m.name, slots: this.need(m, "slotList")(), stopped: m.stopped?.() ?? null };
			}
			case "slot.rm": {
				const m = this.machine(q.machine);
				return { machine: m.name, removed: this.need(m, "slotRemove")(str(q.by, "by")) };
			}
			case "resume": {
				const m = this.machine(q.machine);
				const was = m.stopped?.() ?? null;
				this.need(m, "resume")();
				return { machine: m.name, was };
			}
			case "tcl": {
				const m = this.machine(q.machine);
				const c = this.city(m) as SimCity & { tcl?: (code: string) => Promise<string> };
				if (typeof c.tcl !== "function") throw new Error(`${m.name}'s SimCity (${c.implementation}) has no Tcl`);
				return { machine: m.name, result: await c.tcl(str(q.code, "code")) };
			}
			case "city": {
				const m = this.machine(q.machine);
				return { machine: m.name, city: await this.city(m).state() };
			}
			case "city.tiles": {
				const m = this.machine(q.machine);
				const n = (v: unknown, what: string, d: number) => (v == null ? d : num(v, what));
				const t = await this.city(m).tiles(n(q.x, "x", 0), n(q.y, "y", 0), n(q.w, "w", 120), n(q.h, "h", 100));
				const rows: string[] = [];
				for (let j = 0; j < t.h; j++) rows.push([...t.tiles.subarray(j * t.w, (j + 1) * t.w)].map((v) => v.toString(16).padStart(4, "0")).join(""));
				return { machine: m.name, x: t.x, y: t.y, w: t.w, h: t.h, rows };
			}
			case "city.tile":
			case "city.tile.set": {
				const m = this.machine(q.machine);
				const value = q.op === "city.tile.set" ? num(q.value, "value") : undefined;
				return { machine: m.name, tile: await this.city(m).tile(num(q.x, "x"), num(q.y, "y"), value) };
			}
			case "city.set": {
				const m = this.machine(q.machine);
				const v = q.value;
				if (typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean") throw new Error("value is missing");
				return { machine: m.name, now: await this.city(m).set(str(q.what, "what") as Setting, v) };
			}
			case "city.say": {
				const m = this.machine(q.machine);
				const c = this.city(m);
				if (!c.say) throw new Error(`${m.name}'s SimCity (${c.implementation}) cannot say`);
				await c.say(str(q.text, "text"), typeof q.from === "string" ? q.from : undefined);
				return { machine: m.name };
			}
			case "city.save": {
				const m = this.machine(q.machine);
				const bytes = await this.city(m).save();
				let s = "";
				for (const b of bytes) s += String.fromCharCode(b);
				return { machine: m.name, size: bytes.length, base64: btoa(s) };
			}
			case "city.load": {
				const m = this.machine(q.machine);
				const s = atob(str(q.base64, "base64"));
				const bytes = Uint8Array.from(s, (c) => c.charCodeAt(0));
				return { machine: m.name, name: await this.city(m).load(bytes, typeof q.name === "string" ? q.name : undefined) };
			}
			case "city.events": {
				const m = this.machine(q.machine);
				const c = this.city(m);
				if (!c.events) throw new Error(`${m.name}'s SimCity (${c.implementation}) tells no events`);
				s.hold(
					q.id,
					c.events((kind, text) => s.reply({ id: q.id, more: { kind, text } })),
				);
				return undefined;
			}
			default:
				throw new Error(`no op ${q.op}`);
		}
	}

	private city(m: LinkMachine): SimCity {
		const c = m.simcity?.();
		if (!c) throw new Error(`${m.name} is not running a SimCity the link can reach`);
		return c;
	}

	/**
	 * Waits for the first of some patterns on a port, as Tcl's expect does, and answers with the
	 * pattern's index, the match and its groups, and the text before it. By default only text
	 * that arrives after the request counts; `since` (a mark from port.read) looks back.
	 */
	private async expect(s: LinkSession, q: Request): Promise<void> {
		const m = this.machine(q.machine);
		const port = this.port(m, q.port);
		const list = Array.isArray(q.patterns) ? q.patterns : [q.patterns];
		const patterns: Pattern[] = list.map((p, i) => patternOf(p, `pattern ${i + 1}`));
		const seconds = q.timeout == null ? 30 : num(q.timeout, "timeout");
		const buf = new ExpectBuffer(1 << 20);
		if (q.since != null) buf.push(m.text(port).slice(num(q.since, "since")));
		await new Promise<void>((resolve) => {
			let stop = () => {};
			const finish = (r: Matched | null) => {
				clearTimeout(timer);
				stop();
				s.release(q.id);
				if (r) s.reply({ id: q.id, ok: true, machine: m.name, port, index: r.index, match: r.groups[0], groups: r.groups, before: r.before, mark: m.text(port).length });
				else s.reply({ id: q.id, error: `timed out after ${seconds} s on ${port}`, buffer: buf.buffer.slice(-2000) });
				resolve();
			};
			const timer = setTimeout(() => finish(null), seconds * 1000);
			const check = () => {
				const r = buf.match(patterns);
				if (r) finish(r);
			};
			stop = m.listen(port, (text) => {
				buf.push(text);
				check();
			});
			s.hold(q.id, () => {
				clearTimeout(timer);
				stop();
				resolve();
			});
			check();
		});
	}
}

/** Splits a byte stream into lines of JSON, for a socket carrier. */
export class LineFramer {
	private rest = "";
	constructor(private readonly onMessage: (msg: unknown) => void) {}
	push(chunk: string): void {
		this.rest += chunk;
		let nl: number;
		while ((nl = this.rest.indexOf("\n")) >= 0) {
			const line = this.rest.slice(0, nl).trim();
			this.rest = this.rest.slice(nl + 1);
			if (!line) continue;
			let msg: unknown;
			try {
				msg = JSON.parse(line);
			} catch {
				msg = { id: 0, op: "", bad: line.slice(0, 200) };
			}
			this.onMessage(msg);
		}
	}
}
