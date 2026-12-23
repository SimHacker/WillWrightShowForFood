import { parse } from "yaml";
import { findPicture, mismatch, rectHash, type Point, type Rect } from "../angel/picture.js";
import { ExpectBuffer, fillMatch, patternOf, type Matched, type Pattern } from "./expect.js";
import type { MachineAdapter, Screen } from "./machine.js";
import type { Arg } from "@micropolis/stream";

/**
 * Programs (EVENT-STREAMS.md, sparcstation/RECIPES.md): YAML steps of inputs, waits and control
 * that any machine plays through its adapter. Time is the machine's, so a program plays the same
 * at any speed. `expandProgram` turns the steps into ops, calling definitions with their
 * parameters filled in; a ProgramPlayer plays the ops, one poll after each slice the host runs.
 *
 * Expect's control is here too: `expect` waits on a port for the first of several patterns and
 * plays that case's steps, `again` waits once more (exp_continue), `timeout` says what to do
 * when none came. The cases compile to ops with jumps, so a program stays a list of ops and a
 * mark still resumes it.
 */

export interface Definition {
	about?: string;
	params?: string[];
	steps: Step[];
}

export type Step = string | Record<string, unknown>;

export interface ProgramSpec {
	recipe: string;
	about?: string;
	/** Libraries of definitions, relative to the program. */
	include?: string[];
	define?: Record<string, Definition>;
	/** Seconds a wait may take unless it says; 600 by default. */
	within?: number;
	steps: Step[];
}

export type Wait =
	| { kind: "for"; seconds: number }
	| { kind: "until"; seconds: number }
	| { kind: "console"; text: string; port: string | null }
	| { kind: "see"; png: string; screen: number; at: Point | null; rect: Rect | null; tolerance: number; channel: number; gone: boolean }
	| { kind: "stable"; seconds: number; screen: number };

/** An expect's case: where to go when its pattern matches. */
export interface Case {
	pattern: Pattern;
	to: number;
}

export type Op = { where: string } & (
	| { op: "keys"; text: string }
	| { op: "serial"; text: string; port: string | null }
	| { op: "move"; dx: number; dy: number; fast: boolean }
	| { op: "home" }
	| { op: "point"; at: Point | "found"; offset: Point; screen: number | null }
	| { op: "button"; button: number; down: boolean }
	| { op: "wait"; until: Wait; within: number }
	| { op: "expect"; port: string | null; cases: Case[]; within: number; timeout: number | null }
	| { op: "jump"; to: number }
	| { op: "event"; device: string; kind: string; args: Arg[] }
	| { op: "shot"; name: string; screen: number | null; rect: Rect | null }
	| { op: "check"; screen: number; rect: Rect; hash: string | null }
	| { op: "mark"; label: string; checkpoint: boolean }
	| { op: "save"; name: string }
	| { op: "picture"; name: string }
	| { op: "say"; text: string }
);

export function parseProgram<S extends ProgramSpec = ProgramSpec>(text: string): S {
	const spec = parse(text) as S;
	if (!spec || typeof spec.recipe !== "string" || !Array.isArray(spec.steps)) throw new Error("a recipe needs a name (recipe:) and steps");
	return spec;
}

const BUTTONS: Record<string, number> = { left: 0, middle: 1, right: 2 };

function buttonOf(v: unknown, where: string): number {
	if (v === undefined || v === null) return 0;
	if (typeof v === "number" && v >= 0 && v <= 2) return v;
	if (typeof v === "string" && v in BUTTONS) return BUTTONS[v]!;
	throw new Error(`${where}: a button is left, middle or right, not ${JSON.stringify(v)}`);
}

function pointOf(v: unknown, where: string): Point | "found" {
	if (v === "found") return "found";
	if (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number")) return [v[0] as number, v[1] as number];
	throw new Error(`${where}: a point is [x, y] or found, not ${JSON.stringify(v)}`);
}

function rectOf(v: unknown, where: string): Rect {
	if (Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === "number")) return [v[0] as number, v[1] as number, v[2] as number, v[3] as number];
	throw new Error(`${where}: a rectangle is [x, y, w, h], not ${JSON.stringify(v)}`);
}

/** A pointing step's screen, for a machine whose screens make one desktop (MachineAdapter.desktop). */
function screenOf(o: Record<string, unknown>, where: string): number | null {
	return o.screen === undefined ? null : numberOf(o.screen, where, "screen");
}

function numberOf(v: unknown, where: string, what: string): number {
	if (typeof v === "number" && Number.isFinite(v)) return v;
	throw new Error(`${where}: ${what} should be a number, not ${JSON.stringify(v)}`);
}

function stringOf(v: unknown, where: string, what: string): string {
	if (typeof v === "string") return v;
	if (typeof v === "number") return String(v);
	throw new Error(`${where}: ${what} should be a string, not ${JSON.stringify(v)}`);
}

function portOf(v: unknown, where: string): string | null {
	return v === undefined || v === null ? null : stringOf(v, where, "port");
}

/** `${name}` in strings, deep; a string that is only `${name}` becomes the value itself, so a parameter can be a point. */
function fill(v: unknown, bind: Record<string, unknown>): unknown {
	if (typeof v === "string") {
		const whole = /^\$\{([\w-]+)\}$/.exec(v);
		if (whole && whole[1]! in bind) return bind[whole[1]!];
		return v.replace(/\$\{([\w-]+)\}/g, (all, name: string) => (name in bind ? String(bind[name]) : all));
	}
	if (Array.isArray(v)) return v.map((x) => fill(x, bind));
	if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, bind)]));
	return v;
}

/** The step's name and argument: a bare string is a call with no argument; `note` is a comment beside it. */
function stepParts(step: Step, where: string): [string, unknown] {
	if (typeof step === "string") return [step, undefined];
	const keys = Object.keys(step).filter((k) => k !== "note");
	if (keys.length !== 1) throw new Error(`${where}: a step has one name, not ${keys.length ? keys.join(", ") : "none"}`);
	return [keys[0]!, step[keys[0]!]];
}

function waitOf(arg: unknown, within: number, where: string): Op {
	if (typeof arg === "number") return { where, op: "wait", until: { kind: "for", seconds: arg }, within };
	if (!arg || typeof arg !== "object") throw new Error(`${where}: wait takes seconds or a condition`);
	const w = arg as Record<string, unknown>;
	const limit = w.within === undefined ? within : numberOf(w.within, where, "within");
	const screen = w.screen === undefined ? 1 : numberOf(w.screen, where, "screen");
	if (w.for !== undefined) return { where, op: "wait", until: { kind: "for", seconds: numberOf(w.for, where, "for") }, within: limit };
	if (w.until !== undefined) return { where, op: "wait", until: { kind: "until", seconds: numberOf(w.until, where, "until") }, within: limit };
	if (w.console !== undefined) return { where, op: "wait", until: { kind: "console", text: stringOf(w.console, where, "console"), port: portOf(w.port, where) }, within: limit };
	if (w.stable !== undefined) return { where, op: "wait", until: { kind: "stable", seconds: numberOf(w.stable, where, "stable"), screen }, within: limit };
	const see = w.see ?? w.gone;
	if (see !== undefined)
		return {
			where,
			op: "wait",
			until: {
				kind: "see",
				png: stringOf(see, where, "see"),
				screen,
				at: w.at === undefined ? null : (pointOf(w.at, where) as Point),
				rect: w.in === undefined ? null : rectOf(w.in, where),
				tolerance: w.tolerance === undefined ? 0 : numberOf(w.tolerance, where, "tolerance"),
				channel: w.channel === undefined ? 0 : numberOf(w.channel, where, "channel"),
				gone: w.gone !== undefined,
			},
			within: limit,
		};
	throw new Error(`${where}: wait for what? for, until, console, see, gone or stable`);
}

/**
 * The ops of a program, its steps expanded with its definitions and those of its libraries (the
 * program's own win). Throws on an unknown step, a missing parameter, or a definition calling
 * itself too deep.
 */
export function expandProgram(spec: ProgramSpec, libraries: ProgramSpec[] = []): Op[] {
	const defs: Record<string, Definition> = {};
	for (const lib of libraries) Object.assign(defs, lib.define ?? {});
	Object.assign(defs, spec.define ?? {});
	const within = spec.within ?? 600;
	const out: Op[] = [];

	/** `again` is the index of the expect whose case is being expanded, for `again` to go back to. */
	const expand = (steps: Step[], bind: Record<string, unknown>, path: string, depth: number, again: number | null): void => {
		if (depth > 20) throw new Error(`${path}: definitions nested more than 20 deep`);
		steps.forEach((raw, i) => {
			const where = `${path}[${i + 1}]`;
			const [name, arg0] = stepParts(raw, where);
			const arg = fill(arg0, bind);
			const o = (arg && typeof arg === "object" && !Array.isArray(arg) ? arg : {}) as Record<string, unknown>;
			switch (name) {
				case "type":
					out.push({ where, op: "keys", text: stringOf(arg, where, "type") });
					return;
				case "serial":
				case "send":
					out.push({ where, op: "serial", text: stringOf(typeof arg === "string" ? arg : o.text, where, name), port: portOf(o.port, where) });
					return;
				case "wait":
					out.push(waitOf(arg, within, where));
					return;
				case "at":
					out.push({ where, op: "wait", until: { kind: "until", seconds: numberOf(arg, where, "at") }, within });
					return;
				case "expect":
					expectOf(arg, o, where, bind, depth);
					return;
				case "again":
					if (again === null) throw new Error(`${where}: again is only for an expect's case`);
					out.push({ where, op: "jump", to: again });
					return;
				case "event": {
					const list = Array.isArray(arg) ? arg : [o.device, o.kind, ...(Array.isArray(o.args) ? o.args : [])];
					const [device, kind, ...args] = list;
					out.push({ where, op: "event", device: stringOf(device, where, "device"), kind: stringOf(kind, where, "kind"), args: args.map((a) => (typeof a === "number" ? a : stringOf(a, where, "an argument"))) });
					return;
				}
				case "home":
					out.push({ where, op: "home" });
					return;
				case "move": {
					const by = Array.isArray(arg) ? arg : o.by;
					const [dx, dy] = pointOf(by, where) as Point;
					out.push({ where, op: "move", dx, dy, fast: o.fast === true });
					return;
				}
				case "point":
					out.push({ where, op: "point", at: pointOf(Array.isArray(arg) || arg === "found" ? arg : o.at, where), offset: o.offset === undefined ? [0, 0] : (pointOf(o.offset, where) as Point), screen: screenOf(o, where) });
					return;
				case "click": {
					const plain = typeof arg === "string" && arg !== "found" ? arg : arg === undefined || typeof arg === "number" ? arg : undefined;
					const at = Array.isArray(arg) || arg === "found" ? arg : o.at;
					if (at !== undefined) out.push({ where, op: "point", at: pointOf(at, where), offset: o.offset === undefined ? [0, 0] : (pointOf(o.offset, where) as Point), screen: screenOf(o, where) });
					const button = buttonOf(plain ?? o.button, where);
					for (let k = o.twice ? 2 : 1; k > 0; k--) out.push({ where, op: "button", button, down: true }, { where, op: "button", button, down: false });
					return;
				}
				case "press":
				case "release":
					out.push({ where, op: "button", button: buttonOf(arg, where), down: name === "press" });
					return;
				case "drag": {
					const button = buttonOf(o.button, where);
					const from = pointOf(o.from, where);
					const to = pointOf(o.to, where) as Point;
					const screen = screenOf(o, where);
					out.push({ where, op: "point", at: from, offset: [0, 0], screen }, { where, op: "button", button, down: true });
					out.push({ where, op: "point", at: to, offset: [0, 0], screen }, { where, op: "button", button, down: false });
					return;
				}
				case "shot":
					out.push({
						where,
						op: "shot",
						name: stringOf(typeof arg === "string" ? arg : o.name, where, "shot"),
						screen: o.screen === undefined ? null : numberOf(o.screen, where, "screen"),
						rect: o.rect === undefined ? null : rectOf(o.rect, where),
					});
					return;
				case "check":
					out.push({ where, op: "check", screen: o.screen === undefined ? 1 : numberOf(o.screen, where, "screen"), rect: rectOf(o.rect, where), hash: o.hash === undefined ? null : stringOf(o.hash, where, "hash") });
					return;
				case "mark":
					out.push({ where, op: "mark", label: stringOf(typeof arg === "string" ? arg : o.label, where, "mark"), checkpoint: o.checkpoint === true });
					return;
				case "save":
					out.push({ where, op: "save", name: stringOf(arg, where, "save") });
					return;
				case "picture":
					out.push({ where, op: "picture", name: stringOf(arg, where, "picture") });
					return;
				case "say":
					out.push({ where, op: "say", text: stringOf(arg, where, "say") });
					return;
				case "repeat": {
					const times = numberOf(o.times, where, "times");
					if (!Array.isArray(o.steps)) throw new Error(`${where}: repeat needs steps`);
					for (let k = 0; k < times; k++) expand(o.steps as Step[], { ...bind, n: k + 1 }, `${where} repeat ${k + 1}`, depth + 1, again);
					return;
				}
			}
			const def = defs[name];
			if (!def) throw new Error(`${where}: no step or definition called ${name}`);
			const params = def.params ?? [];
			const args: Record<string, unknown> = {};
			if (arg === undefined) {
				/* no arguments */
			} else if (Array.isArray(arg) && params.length > 1) params.forEach((p, k) => (args[p] = arg[k]));
			else if (arg && typeof arg === "object" && !Array.isArray(arg) && params.some((p) => p in (arg as object))) Object.assign(args, arg);
			else if (params.length) args[params[0]!] = arg;
			for (const p of params) if (!(p in args)) throw new Error(`${where}: ${name} needs ${p}`);
			expand(def.steps, { ...bind, ...args }, `${where} ${name}`, depth + 1, again);
		});
	};

	/**
	 * `expect: text` waits for text; `expect: { port, within, cases: [{ match, steps }], timeout }`
	 * plays the first case to match. Laid out as: the expect, each case's steps ending in a jump to
	 * the end, the timeout's steps, the end.
	 */
	const expectOf = (arg: unknown, o: Record<string, unknown>, where: string, bind: Record<string, unknown>, depth: number): void => {
		const cases = typeof arg === "string" ? [{ match: arg }] : Array.isArray(o.cases) ? (o.cases as Record<string, unknown>[]) : o.match !== undefined ? [{ match: o.match, steps: o.steps }] : null;
		if (!cases?.length) throw new Error(`${where}: expect needs text, a match, or cases`);
		const at = out.length;
		const op: Op & { op: "expect" } = {
			where,
			op: "expect",
			port: portOf(o.port, where),
			cases: [],
			within: o.within === undefined ? within : numberOf(o.within, where, "within"),
			timeout: null,
		};
		out.push(op);
		const ends: (Op & { op: "jump" })[] = [];
		cases.forEach((c, k) => {
			const to = out.length;
			op.cases.push({ pattern: patternOf(c.match, `${where} case ${k + 1}`), to });
			const steps = c.steps === undefined ? [] : (c.steps as Step[]);
			if (!Array.isArray(steps)) throw new Error(`${where} case ${k + 1}: steps should be a list`);
			expand(steps, bind, `${where} case ${k + 1}`, depth + 1, at);
			const end: Op & { op: "jump" } = { where, op: "jump", to: -1 };
			ends.push(end);
			out.push(end);
		});
		if (o.timeout !== undefined) {
			if (!Array.isArray(o.timeout)) throw new Error(`${where}: timeout should be a list of steps`);
			op.timeout = out.length;
			expand(o.timeout as Step[], bind, `${where} timeout`, depth + 1, at);
		}
		for (const e of ends) e.to = out.length;
	};

	expand(spec.steps, {}, "steps", 0, null);
	return out;
}

/** The PNGs a program's waits look for. */
export const templatesOf = (ops: Op[]): string[] => [...new Set(ops.flatMap((o) => (o.op === "wait" && o.until.kind === "see" ? [o.until.png] : [])))];

/** The ops after a mark, to play on from its checkpoint; -1 when there is no such mark. */
export function afterMark(ops: Op[], label: string): number {
	const i = ops.findIndex((o) => o.op === "mark" && o.label === label);
	return i < 0 ? -1 : i + 1;
}

/** A stretch of the run between marks: seconds of machine time since it started, and wall milliseconds. */
export interface Lap {
	label: string;
	from: number;
	to: number;
	wall: number;
}

/** How often, in seconds of machine time, a wait looks at the screen. */
const LOOK_EVERY = 0.25;

/**
 * Plays ops on a machine through its adapter. The host runs the machine in slices and calls
 * `poll` after each; when `pending` is set (a shot or a save writing), it waits for it before
 * running on.
 */
export class ProgramPlayer {
	state: "playing" | "done" | "failed" = "playing";
	error = "";
	pending: Promise<void> | null = null;
	/** Where the last `see` found its picture: its centre, for `click: found`. */
	found: Point | null = null;
	/** The last expect's match, for `${0}`..`${9}` in what is typed, sent and said. */
	matched: Matched | null = null;
	private foundScreen = 1;
	readonly laps: Lap[] = [];
	/** Hashes of checks written without one, to paste into the program. */
	readonly learned: { where: string; hash: string }[] = [];
	private at: number;
	private jumpTo: number | null = null;
	private started = false;
	private deadline = 0;
	private waitEnd = 0;
	private nextLook = 0;
	private lastStamp = -1;
	private stableSince = 0;
	private readonly heard = new Map<string, ExpectBuffer>();
	private pointer: Point | null = null;
	private lap: { label: string; from: number; wall: number };
	private readonly wall: () => number;

	constructor(
		readonly machine: MachineAdapter,
		readonly ops: Op[],
		from = 0,
	) {
		this.at = from;
		this.wall = machine.wall ?? (() => Date.now());
		this.lap = { label: from ? `after ${(ops[from - 1] as { label?: string }).label ?? from}` : "start", from: this.seconds, wall: this.wall() };
	}

	get seconds(): number {
		return this.machine.now() / this.machine.hz;
	}

	/** The op being played, for a progress line. */
	get current(): Op | undefined {
		return this.ops[this.at];
	}

	/** Called by the host after every slice. */
	poll(): void {
		if (this.state !== "playing" || this.pending) return;
		if (this.pumpInputs()) return;
		for (;;) {
			const op = this.ops[this.at];
			if (!op) {
				this.closeLap();
				this.state = "done";
				return;
			}
			if (!this.started) {
				this.started = true;
				this.start(op);
			}
			if (this.state !== "playing" || !this.play(op)) return;
			this.at = this.jumpTo ?? this.at + 1;
			this.jumpTo = null;
			this.started = false;
			if (this.pending || this.inputsQueued()) return;
		}
	}

	private fail(op: Op, why: string): false {
		this.state = "failed";
		this.error = `${op.where}: ${why}`;
		this.closeLap();
		return false;
	}

	private closeLap(): void {
		this.laps.push({ label: this.lap.label, from: this.lap.from, to: this.seconds, wall: this.wall() - this.lap.wall });
		this.lap = { label: "", from: this.seconds, wall: this.wall() };
	}

	private start(op: Op): void {
		const now = this.machine.now();
		const hz = this.machine.hz;
		if (op.op !== "wait" && op.op !== "expect") return;
		this.deadline = now + op.within * hz;
		if (op.op !== "wait") return;
		this.nextLook = now;
		this.lastStamp = -1;
		this.stableSince = now;
		const w = op.until;
		if (w.kind === "for") this.waitEnd = now + w.seconds * hz;
		if (w.kind === "until") this.waitEnd = w.seconds * hz;
	}

	private screen(n: number, op: Op): Screen | null {
		const s = this.machine.screens[n - 1];
		if (!s) this.fail(op, `there is no screen ${n}`);
		return s ?? null;
	}

	private portName(port: string | null): string {
		return port ?? this.machine.defaultPort ?? Object.keys(this.machine.ports)[0] ?? "a";
	}

	/** What a port has printed that no wait has taken yet. */
	private hear(port: string): ExpectBuffer | null {
		const p = this.machine.ports[port];
		if (!p) return null;
		let b = this.heard.get(port);
		if (!b) this.heard.set(port, (b = new ExpectBuffer()));
		b.sync(p.text());
		return b;
	}

	private filled(text: string): string {
		return fillMatch(text, this.matched);
	}

	/** Plays an op; true when it is done. */
	private play(op: Op): boolean {
		const m = this.machine;
		const now = m.now();
		switch (op.op) {
			case "keys":
				if (!m.keys) return this.fail(op, `${m.name} has no keyboard`);
				m.keys.type(this.filled(op.text));
				return true;
			case "serial":
				m.ports[this.portName(op.port)]?.send?.(this.filled(op.text));
				return true;
			case "event": {
				const sink = m.devices?.[op.device];
				if (!sink) return this.fail(op, `${m.name} has no device ${op.device}`);
				sink.event(op.kind, op.args.map((a) => (typeof a === "string" ? this.filled(a) : a)));
				return true;
			}
			case "home":
				if (!m.pointer) return this.fail(op, `${m.name} has no pointer`);
				this.home();
				return true;
			case "move":
				if (!m.pointer) return this.fail(op, `${m.name} has no pointer`);
				m.pointer.move(op.dx, op.dy, op.fast ? 4 : 1);
				if (this.pointer) this.pointer = [this.pointer[0] + op.dx, this.pointer[1] + op.dy];
				return true;
			case "point": {
				if (!m.pointer) return this.fail(op, `${m.name} has no pointer`);
				const base = op.at === "found" ? this.found : op.at;
				if (!base) return this.fail(op, "point at found, but no see has found anything");
				const left = this.desktopLeft(op.screen ?? (op.at === "found" ? this.foundScreen : null));
				if (left === null) return this.fail(op, `screen ${op.screen} is not one of the desktop's (machine: desktop)`);
				const to: Point = [left + base[0] + op.offset[0], base[1] + op.offset[1]];
				const from = this.pointer ?? this.home();
				m.pointer.move(to[0] - from[0], to[1] - from[1], 1);
				this.pointer = to;
				return true;
			}
			case "button":
				if (!m.pointer) return this.fail(op, `${m.name} has no mouse`);
				m.pointer.button(op.button, op.down);
				return true;
			case "jump":
				this.jumpTo = op.to;
				return true;
			case "shot":
			case "picture": {
				const r = op.op === "shot" ? m.shot?.(op.name, op.screen, op.rect) : m.shot?.(`${op.name}.picture`, null, null);
				if (r) this.pending = r.then(() => void (this.pending = null));
				return true;
			}
			case "save":
			case "mark": {
				if (op.op === "mark") {
					this.closeLap();
					this.lap.label = op.label;
					if (!op.checkpoint) return true;
				}
				const r = m.save?.(op.op === "mark" ? `@${op.label}` : op.name);
				if (r) this.pending = r.then(() => void (this.pending = null));
				return true;
			}
			case "say":
				m.say?.(this.filled(op.text));
				return true;
			case "check": {
				const s = this.screen(op.screen, op);
				if (!s) return false;
				const hash = rectHash(s.picture(), op.rect);
				if (op.hash === null) {
					this.learned.push({ where: op.where, hash });
					m.log?.(`${op.where}: hash ${hash}`);
					return true;
				}
				if (hash !== op.hash) return this.fail(op, `screen ${op.screen} ${JSON.stringify(op.rect)} has hash ${hash}, not ${op.hash}`);
				return true;
			}
			case "expect":
				return this.expectDone(op, now);
			case "wait":
				return this.waitDone(op, op.until, now);
		}
	}

	private expectDone(op: Op & { op: "expect" }, now: number): boolean {
		const port = this.portName(op.port);
		const heard = this.hear(port);
		if (!heard) return this.fail(op, `${this.machine.name} has no port ${port}`);
		const got = heard.match(op.cases.map((c) => c.pattern));
		if (got) {
			this.matched = got;
			this.jumpTo = op.cases[got.index]!.to;
			return true;
		}
		if (now >= this.deadline) {
			if (op.timeout !== null) {
				this.jumpTo = op.timeout;
				return true;
			}
			return this.fail(op, `waited ${op.within} s on port ${port} for ${op.cases.map((c) => JSON.stringify(c.pattern)).join(" or ")}`);
		}
		this.machine.wake(this.deadline);
		return false;
	}

	private waitDone(op: Op & { op: "wait" }, w: Wait, now: number): boolean {
		const hz = this.machine.hz;
		if (w.kind === "for" || w.kind === "until") {
			if (now >= this.waitEnd) return true;
			this.machine.wake(this.waitEnd);
			return false;
		}
		if (w.kind === "console") {
			const heard = this.hear(this.portName(w.port));
			const got = heard?.match([{ exact: w.text }]);
			if (got) {
				this.matched = got;
				return true;
			}
		} else if (now >= this.nextLook) {
			this.nextLook = now + LOOK_EVERY * hz;
			const s = this.screen(w.screen, op);
			if (!s) return false;
			if (w.kind === "stable") {
				const v = s.stamp();
				if (v !== this.lastStamp) {
					this.lastStamp = v;
					this.stableSince = now;
				} else if (now - this.stableSince >= w.seconds * hz) return true;
			} else if (this.changed(s)) {
				const image = this.machine.templates.get(w.png);
				if (!image) return this.fail(op, `the template ${w.png} is not loaded`);
				const screen = s.picture();
				let where: Point | null = null;
				if (w.at) where = mismatch(screen, { image, at: w.at, channel: w.channel }, w.tolerance) <= w.tolerance ? w.at : null;
				else where = findPicture(screen, image, w.rect, w.tolerance, w.channel);
				if (where && !w.gone) {
					this.found = [where[0] + (image.width >> 1), where[1] + (image.height >> 1)];
					this.foundScreen = w.screen;
					return true;
				}
				if (!where && w.gone) return true;
			}
		}
		if (now >= this.deadline) {
			const what = w.kind === "console" ? `"${w.text}" on port ${this.portName(w.port)}` : w.kind === "stable" ? `screen ${w.screen} still for ${w.seconds} s` : `${w.gone ? "the end of" : ""} ${w.png} on screen ${w.screen}`;
			return this.fail(op, `waited ${op.within} s for ${what.trim()}`);
		}
		this.machine.wake(Math.min(this.nextLook, this.deadline));
		return false;
	}

	/** Whether the screen changed since the wait last looked; a wait for a picture looks only then. */
	private changed(s: Screen): boolean {
		const v = s.stamp();
		if (v === this.lastStamp) return false;
		this.lastStamp = v;
		return true;
	}

	private desktopWidths(): number[] | null {
		const d = this.machine.desktop;
		if (!d?.length) return null;
		return d.map((n) => this.machine.screens[n - 1]?.width ?? 0);
	}

	private home(): Point {
		const widths = this.desktopWidths();
		this.pointer = this.machine.pointer!.home(widths ? widths.reduce((a, b) => a + b, 0) : null);
		return this.pointer;
	}

	/** Where a screen's left edge is on the desktop: 0 without one; null for a screen not on it. */
	private desktopLeft(screen: number | null): number | null {
		const d = this.machine.desktop;
		const widths = this.desktopWidths();
		if (!d?.length || !widths) return 0;
		const i = screen === null ? 0 : d.indexOf(screen);
		if (i < 0) return null;
		return widths.slice(0, i).reduce((a, b) => a + b, 0);
	}

	private inputsQueued(): boolean {
		return !!(this.machine.pointer?.busy() || this.machine.keys?.busy());
	}

	/** Feeds queued keys and pointer steps at their pace; true while some are left. */
	private pumpInputs(): boolean {
		this.machine.pointer?.pump();
		this.machine.keys?.pump();
		return this.inputsQueued();
	}
}
