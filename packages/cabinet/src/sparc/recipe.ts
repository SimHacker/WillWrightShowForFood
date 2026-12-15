import { parse } from "yaml";
import { type Picture } from "../angel/png.js";
import { mismatch } from "../angel/angel.js";
import { SS1, type Sun4c } from "./sun4c.js";
import { Bwtwo, BW2_WIDTH, BW2_HEIGHT } from "./bwtwo.js";
import { Cgthree } from "./cgthree.js";
import { CONTROL, SHIFT, TYPE5_CODES, keyForChar, type SunKeyboard, type SunMouse } from "./sunkbd.js";

/**
 * Snapshot recipes (sparcstation/RECIPES.md): a YAML script of inputs and waits that a
 * SPARCstation plays, from power on or from a snapshot, to make that snapshot again, to test the
 * machine on the way, and to time it. Time is the machine's, so a recipe plays the same at any
 * speed, headless under Node (scripts/sparc-recipe.mjs) or on the page.
 *
 * A recipe's steps are expanded into ops first (`expandRecipe`): its own definitions and its
 * includes' are called like the built-in steps, with their parameters filled in. A RecipePlayer
 * then plays the ops on a machine, one poll after each slice the host runs.
 */

/** Emulated seconds are counted in SPARCstation 1 cycles on either model, as sparc-prom.mjs counts them. */
export const SECOND = SS1.clock;

export type Point = [x: number, y: number];
export type Rect = [x: number, y: number, w: number, h: number];

export interface RecipeMachine {
	model?: "ss1" | "ss2";
	ram?: number;
	rom?: string;
	nvram?: string;
	/** The frame buffers, one an SBus slot from 1; the first is the console. */
	fb?: string | string[];
	/** A Type 5 keyboard and a mouse. */
	kbd?: boolean;
	/** Disk images by SCSI target, relative to the work directory. */
	disks?: Record<string, string>;
	/** The machine's clock at the start: "now", or a date, so the screen's clock is the same each run. */
	clock?: string;
}

export interface Definition {
	about?: string;
	params?: string[];
	steps: Step[];
}

export type Step = string | Record<string, unknown>;

export interface RecipeSpec {
	recipe: string;
	about?: string;
	machine?: RecipeMachine;
	/** "boot", from power on, or a snapshot zip relative to the work directory. */
	from?: "boot" | { snapshot: string };
	/** Libraries of definitions, relative to the recipe. */
	include?: string[];
	define?: Record<string, Definition>;
	/** Emulated seconds a wait may take unless it says; 600 by default. */
	within?: number;
	/**
	 * A directory, relative to the recipe, whose files every machine's router serves by TFTP
	 * (bin/fetch in the guest): a change tried in a resumed snapshot, without making a disk.
	 */
	serve?: string;
	steps: Step[];
}

export type Wait =
	| { kind: "for"; seconds: number }
	| { kind: "until"; seconds: number }
	| { kind: "console"; text: string; port: "a" | "b" }
	| { kind: "see"; png: string; screen: number; at: Point | null; rect: Rect | null; tolerance: number; channel: number; gone: boolean }
	| { kind: "stable"; seconds: number; screen: number };

export type Op = { where: string } & (
	| { op: "keys"; text: string }
	| { op: "serial"; text: string; port: "a" | "b" }
	| { op: "move"; dx: number; dy: number; fast: boolean }
	| { op: "home" }
	| { op: "point"; at: Point | "found"; offset: Point; screen: number | null }
	| { op: "button"; button: number; down: boolean }
	| { op: "wait"; until: Wait; within: number }
	| { op: "shot"; name: string; screen: number | null; rect: Rect | null }
	| { op: "check"; screen: number; rect: Rect; hash: string | null }
	| { op: "mark"; label: string; checkpoint: boolean }
	| { op: "save"; name: string }
	| { op: "say"; text: string }
);

export function parseRecipe(text: string): RecipeSpec {
	const spec = parse(text) as RecipeSpec;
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

/** A pointing step's screen, for a machine whose screens make one desktop (RecipeHost.desktop). */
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
	if (w.console !== undefined) {
		const port = w.port === undefined ? "a" : w.port;
		if (port !== "a" && port !== "b") throw new Error(`${where}: port is a or b`);
		return { where, op: "wait", until: { kind: "console", text: stringOf(w.console, where, "console"), port }, within: limit };
	}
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
 * The ops of a recipe, its steps expanded with its definitions and those of its libraries (the
 * recipe's own win). Throws on an unknown step, a missing parameter, or a definition calling
 * itself too deep.
 */
export function expandRecipe(spec: RecipeSpec, libraries: RecipeSpec[] = []): Op[] {
	const defs: Record<string, Definition> = {};
	for (const lib of libraries) Object.assign(defs, lib.define ?? {});
	Object.assign(defs, spec.define ?? {});
	const within = spec.within ?? 600;
	const out: Op[] = [];

	const expand = (steps: Step[], bind: Record<string, unknown>, path: string, depth: number): void => {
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
					out.push({ where, op: "serial", text: stringOf(typeof arg === "string" ? arg : o.text, where, "serial"), port: o.port === "b" ? "b" : "a" });
					return;
				case "wait":
					out.push(waitOf(arg, within, where));
					return;
				case "at":
					out.push({ where, op: "wait", until: { kind: "until", seconds: numberOf(arg, where, "at") }, within });
					return;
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
				case "say":
					out.push({ where, op: "say", text: stringOf(arg, where, "say") });
					return;
				case "repeat": {
					const times = numberOf(o.times, where, "times");
					if (!Array.isArray(o.steps)) throw new Error(`${where}: repeat needs steps`);
					for (let k = 0; k < times; k++) expand(o.steps as Step[], { ...bind, n: k + 1 }, `${where} repeat ${k + 1}`, depth + 1);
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
			expand(def.steps, { ...bind, ...args }, `${where} ${name}`, depth + 1);
		});
	};
	expand(spec.steps, {}, "steps", 0);
	return out;
}

/** The PNGs a recipe's waits look for. */
export const templatesOf = (ops: Op[]): string[] => [...new Set(ops.flatMap((o) => (o.op === "wait" && o.until.kind === "see" ? [o.until.png] : [])))];

/** The ops after a mark, to play on from its checkpoint; -1 when there is no such mark. */
export function afterMark(ops: Op[], label: string): number {
	const i = ops.findIndex((o) => o.op === "mark" && o.label === label);
	return i < 0 ? -1 : i + 1;
}

/** A screen as an RGBA picture, the bwtwo's ones black. */
export function screenPicture(fb: Bwtwo | Cgthree): Picture {
	const data = new Uint8Array(BW2_WIDTH * BW2_HEIGHT * 4);
	if (fb instanceof Cgthree) {
		const c = fb.dac.colors;
		for (let p = 0, o = 0; p < BW2_WIDTH * BW2_HEIGHT; p++, o += 4) {
			const k = fb.vram[p]! * 3;
			data[o] = c[k]!;
			data[o + 1] = c[k + 1]!;
			data[o + 2] = c[k + 2]!;
			data[o + 3] = 255;
		}
	} else {
		for (let p = 0, o = 0; p < BW2_WIDTH * BW2_HEIGHT; p++, o += 4) {
			const v = (fb.vram[p >>> 5]! >>> (31 - (p & 31))) & 1 ? 0 : 255;
			data[o] = data[o + 1] = data[o + 2] = v;
			data[o + 3] = 255;
		}
	}
	return { width: BW2_WIDTH, height: BW2_HEIGHT, data };
}

/** FNV-1a of a rectangle's red, green and blue, as 8 hex digits: what a check compares. */
export function rectHash(p: Picture, [x0, y0, w, h]: Rect): string {
	let hash = 0x811c9dc5;
	for (let y = y0; y < y0 + h; y++)
		for (let x = x0; x < x0 + w; x++) {
			const o = (y * p.width + x) * 4;
			for (let c = 0; c < 3; c++) hash = Math.imul(hash ^ (p.data[o + c] ?? 0), 0x01000193);
		}
	return (hash >>> 0).toString(16).padStart(8, "0");
}

/** FNV-1a of a frame buffer's memory, to see whether it changed. */
function vramHash(fb: Bwtwo | Cgthree): number {
	let hash = 0x811c9dc5;
	const v = fb.vram;
	for (let i = 0; i < v.length; i++) hash = Math.imul(hash ^ v[i]!, 0x01000193);
	return hash >>> 0;
}

/** A template's opaque pixels as x, y, color, in the order an exact search tries them. */
interface Prepared {
	x: Int32Array;
	y: Int32Array;
	rgb: Int32Array;
}

const prepared = new WeakMap<Picture, Prepared>();

/**
 * The opaque pixels, ordered so a wrong place fails soonest: first a few of the rarer color
 * spread over the template, then the commoner color's, then the rest in rows.
 */
function prepare(image: Picture): Prepared {
	const had = prepared.get(image);
	if (had) return had;
	const all: [number, number, number][] = [];
	const count = new Map<number, number>();
	for (let y = 0; y < image.height; y++)
		for (let x = 0; x < image.width; x++) {
			const t = (y * image.width + x) * 4;
			if (image.data[t + 3]! < 128) continue;
			const c = (image.data[t]! << 16) | (image.data[t + 1]! << 8) | image.data[t + 2]!;
			all.push([x, y, c]);
			count.set(c, (count.get(c) ?? 0) + 1);
		}
	const rare = all.filter((p) => count.get(p[2])! * 2 <= all.length);
	const common = all.filter((p) => count.get(p[2])! * 2 > all.length);
	const spread = (ps: typeof all, n: number) => (ps.length <= n ? ps : Array.from({ length: n }, (_, k) => ps[Math.floor((k * ps.length) / n)]!));
	const first = [...spread(rare, 8), ...spread(common, 8)];
	const seen = new Set(first);
	const order = [...first, ...all.filter((p) => !seen.has(p))];
	const p = { x: Int32Array.from(order, (q) => q[0]), y: Int32Array.from(order, (q) => q[1]), rgb: Int32Array.from(order, (q) => q[2]) };
	prepared.set(image, p);
	return p;
}

/**
 * Where a template is on the screen, searched within `rect` (the whole screen by default): the
 * top left corner of the first place it matches, or null. An exact search stops at a place's
 * first wrong pixel; with a tolerance or a channel the angels' `mismatch` judges each place.
 */
export function findPicture(screen: Picture, image: Picture, rect: Rect | null, tolerance = 0, channel = 0): Point | null {
	const [rx, ry, rw, rh] = rect ?? [0, 0, screen.width, screen.height];
	const { x: px, y: py, rgb } = prepare(image);
	if (!rgb.length) return null;
	const d = screen.data;
	const sw = screen.width;
	const exact = !tolerance && !channel;
	const look = { image, at: [0, 0] as Point, channel };
	for (let y = ry; y + image.height <= Math.min(screen.height, ry + rh); y++)
		for (let x = rx; x + image.width <= Math.min(sw, rx + rw); x++) {
			if (exact) {
				let k = 0;
				for (; k < rgb.length; k++) {
					const s = ((y + py[k]!) * sw + x + px[k]!) * 4;
					if (((d[s]! << 16) | (d[s + 1]! << 8) | d[s + 2]!) !== rgb[k]) break;
				}
				if (k === rgb.length) return [x, y];
				continue;
			}
			look.at = [x, y];
			if (mismatch(screen, look, tolerance) <= tolerance) return [x, y];
		}
	return null;
}

export interface RecipeHost {
	m: Sun4c;
	keyboard: SunKeyboard | null;
	mouse: SunMouse | null;
	/** The frame buffers by slot, screen 1 first. */
	screens: (Bwtwo | Cgthree)[];
	/**
	 * The screens, by number, that one window system runs on side by side, left to right, as
	 * OpenWindows on both cgthrees: the cursor goes off one's right edge onto the next's left and
	 * stops at the outer edges. With it a pointing step's point is on its `screen`, the first of
	 * these unless it says, and `home` pushes to the top right corner of the last.
	 */
	desktop?: number[];
	/** The PNGs the waits look for, decoded (`templatesOf`). */
	templates: Map<string, Picture>;
	/** What ttya, or ttyb, has printed so far. */
	console?: (port?: "a" | "b") => string;
	/** Text for ttya's receiver, or ttyb's; {break} is a BREAK. */
	serial?: (text: string, port: "a" | "b") => void;
	/** Writes a screen, or every screen with no number, whole or a rectangle of it. */
	shot?: (name: string, screen: number | null, rect: Rect | null) => void | Promise<void>;
	/** Saves a snapshot of the machine under that name. */
	save?: (name: string) => void | Promise<void>;
	say?: (text: string) => void;
	log?: (text: string) => void;
	/** Wall clock in milliseconds. */
	now?: () => number;
}

/** A stretch of the run between marks: emulated seconds since power on, and wall milliseconds. */
export interface Lap {
	label: string;
	from: number;
	to: number;
	wall: number;
}

/** How often, in emulated seconds, a wait looks at the screen. */
const LOOK_EVERY = 0.25;

/**
 * Plays ops on a machine. The host runs the machine in slices and calls `poll` after each; when
 * `pending` is set (a shot or a save writing), it waits for it before running on.
 */
export class RecipePlayer {
	state: "playing" | "done" | "failed" = "playing";
	error = "";
	pending: Promise<void> | null = null;
	/** Where the last `see` found its picture: its centre, for `click: found`. */
	found: Point | null = null;
	/** The screen the last `see` looked at. */
	private foundScreen = 1;
	readonly laps: Lap[] = [];
	/** Hashes of checks written without one, to paste into the recipe. */
	readonly learned: { where: string; hash: string }[] = [];
	private at: number;
	private started = false;
	private deadline = 0;
	private waitEnd = 0;
	private nextLook = 0;
	private lastVram = -1;
	private stableSince = 0;
	private consoleFrom = { a: 0, b: 0 };
	private pointer: Point | null = null;
	private keyEvents: [code: number, down: boolean][] = [];
	private nextKey = 0;
	private mouseSteps: (["move", number, number, number] | ["down" | "up", number] | ["settle"])[] = [];
	private nextMouse = 0;
	private armed = new Set<number>();
	private lap: { label: string; from: number; wall: number };
	private readonly now: () => number;

	constructor(
		private readonly host: RecipeHost,
		readonly ops: Op[],
		from = 0,
	) {
		this.at = from;
		this.now = host.now ?? (() => Date.now());
		this.lap = { label: from ? `after ${(ops[from - 1] as { label?: string }).label ?? from}` : "start", from: this.seconds, wall: this.now() };
	}

	get seconds(): number {
		return this.host.m.cpu.cycles / SECOND;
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
			this.at++;
			this.started = false;
			if (this.pending || this.keyEvents.length || this.mouseSteps.length) return;
		}
	}

	private fail(op: Op, why: string): false {
		this.state = "failed";
		this.error = `${op.where}: ${why}`;
		this.closeLap();
		return false;
	}

	private closeLap(): void {
		this.laps.push({ label: this.lap.label, from: this.lap.from, to: this.seconds, wall: this.now() - this.lap.wall });
		this.lap = { label: "", from: this.seconds, wall: this.now() };
	}

	/** A wake at t, so a machine idling does not run past it. */
	private arm(t: number): void {
		const cycle = Math.ceil(t);
		if (this.armed.has(cycle) || cycle <= this.host.m.cpu.cycles) return;
		if (this.armed.size > 64) this.armed.clear();
		this.armed.add(cycle);
		this.host.m.schedule(cycle, () => {});
	}

	private start(op: Op): void {
		const cycles = this.host.m.cpu.cycles;
		if (op.op !== "wait") return;
		this.deadline = cycles + op.within * SECOND;
		this.nextLook = cycles;
		this.lastVram = -1;
		this.stableSince = cycles;
		const w = op.until;
		if (w.kind === "for") this.waitEnd = cycles + w.seconds * SECOND;
		if (w.kind === "until") this.waitEnd = w.seconds * SECOND;
	}

	private screen(n: number, op: Op): Bwtwo | Cgthree | null {
		const fb = this.host.screens[n - 1];
		if (!fb) this.fail(op, `there is no screen ${n}`);
		return fb ?? null;
	}

	/** Whether the screen changed since the wait last looked; a wait for a picture looks only then. */
	private changed(fb: Bwtwo | Cgthree): boolean {
		const v = vramHash(fb);
		if (v === this.lastVram) return false;
		this.lastVram = v;
		return true;
	}

	/** Plays an op; true when it is done. */
	private play(op: Op): boolean {
		const h = this.host;
		const cycles = h.m.cpu.cycles;
		switch (op.op) {
			case "keys":
				if (!h.keyboard) return this.fail(op, "this machine has no keyboard (machine: kbd: true)");
				this.typeKeys(op.text);
				return true;
			case "serial":
				h.serial?.(op.text, op.port);
				return true;
			case "home":
				this.home();
				return true;
			case "move":
				this.queueMove(op.dx, op.dy, op.fast ? 4 : 1);
				if (this.pointer) this.pointer = [this.pointer[0] + op.dx, this.pointer[1] + op.dy];
				return true;
			case "point": {
				const base = op.at === "found" ? this.found : op.at;
				if (!base) return this.fail(op, "point at found, but no see has found anything");
				const left = this.desktopLeft(op.screen ?? (op.at === "found" ? this.foundScreen : null));
				if (left === null) return this.fail(op, `screen ${op.screen} is not one of the desktop's (machine: desktop)`);
				const to: Point = [left + base[0] + op.offset[0], base[1] + op.offset[1]];
				const from = this.pointer ?? this.home();
				this.queueMove(to[0] - from[0], to[1] - from[1], 1);
				this.pointer = to;
				return true;
			}
			case "button":
				if (!h.mouse) return this.fail(op, "this machine has no mouse (machine: kbd: true)");
				this.mouseSteps.push([op.down ? "down" : "up", op.button]);
				return true;
			case "shot": {
				const r = h.shot?.(op.name, op.screen, op.rect);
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
				const r = h.save?.(op.op === "mark" ? `@${op.label}` : op.name);
				if (r) this.pending = r.then(() => void (this.pending = null));
				return true;
			}
			case "say":
				h.say?.(op.text);
				return true;
			case "check": {
				const fb = this.screen(op.screen, op);
				if (!fb) return false;
				const hash = rectHash(screenPicture(fb), op.rect);
				if (op.hash === null) {
					this.learned.push({ where: op.where, hash });
					h.log?.(`${op.where}: hash ${hash}`);
					return true;
				}
				if (hash !== op.hash) return this.fail(op, `screen ${op.screen} ${JSON.stringify(op.rect)} has hash ${hash}, not ${op.hash}`);
				return true;
			}
			case "wait":
				return this.waitDone(op, op.until, cycles);
		}
	}

	private waitDone(op: Op & { op: "wait" }, w: Wait, cycles: number): boolean {
		if (w.kind === "for" || w.kind === "until") {
			if (cycles >= this.waitEnd) return true;
			this.arm(this.waitEnd);
			return false;
		}
		if (w.kind === "console") {
			const text = this.host.console?.(w.port) ?? "";
			const k = text.indexOf(w.text, this.consoleFrom[w.port]);
			if (k >= 0) {
				this.consoleFrom[w.port] = k + w.text.length;
				return true;
			}
		} else if (cycles >= this.nextLook) {
			this.nextLook = cycles + LOOK_EVERY * SECOND;
			const fb = this.screen(w.screen, op);
			if (!fb) return false;
			if (w.kind === "stable") {
				const v = vramHash(fb);
				if (v !== this.lastVram) {
					this.lastVram = v;
					this.stableSince = cycles;
				} else if (cycles - this.stableSince >= w.seconds * SECOND) return true;
			} else if (this.changed(fb)) {
				const image = this.host.templates.get(w.png);
				if (!image) return this.fail(op, `the template ${w.png} is not loaded`);
				const screen = screenPicture(fb);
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
		if (cycles >= this.deadline) {
			const what = w.kind === "console" ? `"${w.text}" on tty${w.port}` : w.kind === "stable" ? `screen ${w.screen} still for ${w.seconds} s` : `${w.gone ? "the end of" : ""} ${w.png} on screen ${w.screen}`;
			return this.fail(op, `waited ${op.within} emulated s for ${what.trim()}`);
		}
		this.arm(Math.min(this.nextLook, this.deadline));
		return false;
	}

	/**
	 * Keys for text: {stop-a} is L1-A, {Name} the key with that KeyboardEvent.code, {A+B} B typed
	 * with A held (as {MetaLeft+KeyX}), and \r \n as typed. Braces around anything else are typed
	 * as they are, so Tcl's {list} and C's {x} survive.
	 */
	private typeKeys(text: string): void {
		const ev = this.keyEvents;
		for (const part of text.replace(/\\r/g, "\r").replace(/\\n/g, "\n").split(/(\{[A-Za-z0-9+-]+\})/)) {
			const codes = /^\{\w+(\+\w+)*\}$/.test(part) ? part.slice(1, -1).split("+").map((n) => TYPE5_CODES[n]) : [];
			const code = codes.length === 1 ? codes[0] : undefined;
			if (part === "{stop-a}") ev.push([0x01, true], [0x4d, true], [0x4d, false], [0x01, false]);
			else if (codes.length > 1 && codes.every((c) => c !== undefined)) {
				const held = codes.slice(0, -1) as number[];
				const last = codes[codes.length - 1] as number;
				for (const c of held) ev.push([c, true]);
				ev.push([last, true], [last, false]);
				for (const c of held.reverse()) ev.push([c, false]);
			} else if (code !== undefined) ev.push([code, true], [code, false]);
			else
				for (const ch of part) {
					const k = keyForChar(ch);
					if (!k) continue;
					if (k.shift) ev.push([SHIFT, true]);
					if (k.control) ev.push([CONTROL, true]);
					ev.push([k.code, true], [k.code, false]);
					if (k.control) ev.push([CONTROL, false]);
					if (k.shift) ev.push([SHIFT, false]);
				}
		}
	}

	/**
	 * Sends the cursor to a corner it stops in, and believes it there: the top left one, or with a
	 * desktop the top right corner of its last screen, pushing twice past the width of all of them
	 * (every screen here is 1152 wide): after a resume OpenWindows on two screens dropped most of
	 * the first push, 6,000 pixels of 6,600, and none of the second. Then it waits for the mouse
	 * to send all of it, since a step that went out first would cancel some of what the edge stops.
	 */
	private home(): Point {
		const d = this.host.desktop;
		if (!d?.length) {
			this.queueMove(-2000, -2000, 4);
			this.pointer = [0, 0];
		} else {
			const width = d.length * BW2_WIDTH;
			for (let k = 0; k < 2; k++) this.queueMove(width * 2 + 2000, -3000, 16);
			this.pointer = [width - 1, 0];
		}
		this.mouseSteps.push(["settle"]);
		return this.pointer;
	}

	/** Where a screen's left edge is on the desktop: 0 without one; null for a screen not on it. */
	private desktopLeft(screen: number | null): number | null {
		const d = this.host.desktop;
		if (!d?.length) return 0;
		const i = screen === null ? 0 : d.indexOf(screen);
		if (i < 0) return null;
		return i * BW2_WIDTH;
	}

	/** A move split into steps of `px` pixels, a step each 8 ms (10 ms for fast ones). */
	private queueMove(dx: number, dy: number, px: number): void {
		const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / px));
		let x = 0;
		let y = 0;
		for (let k = 1; k <= n; k++) {
			const nx = Math.round((dx * k) / n);
			const ny = Math.round((dy * k) / n);
			this.mouseSteps.push(["move", nx - x, ny - y, px]);
			x = nx;
			y = ny;
		}
	}

	/** Feeds queued keys and mouse steps at their pace; true while some are left. */
	private pumpInputs(): boolean {
		const { m, keyboard, mouse } = this.host;
		const cycles = m.cpu.cycles;
		if (this.mouseSteps.length && mouse && cycles >= this.nextMouse) {
			const s = this.mouseSteps[0]!;
			if (s[0] === "settle") {
				if (!mouse.moving) this.mouseSteps.shift();
				this.nextMouse = cycles + SECOND * 0.01;
			} else {
				this.mouseSteps.shift();
				if (s[0] === "move") mouse.move(s[1], s[2]);
				else mouse.button(s[1], s[0] === "down");
				this.nextMouse = cycles + SECOND * (s[0] !== "move" ? 0.1 : s[3] > 1 ? 0.01 : 0.008);
			}
		}
		if (this.mouseSteps.length) this.arm(Math.max(this.nextMouse, cycles + 1));
		if (this.keyEvents.length && keyboard) {
			if (keyboard.queue.length) this.arm(cycles + SECOND * 0.01);
			else if (cycles >= this.nextKey) {
				const [code, down] = this.keyEvents.shift()!;
				if (down) keyboard.keyDown(code);
				else keyboard.keyUp(code);
				this.nextKey = cycles + SECOND * 0.015;
			}
			if (this.keyEvents.length) this.arm(this.nextKey);
		}
		return this.keyEvents.length > 0 || this.mouseSteps.length > 0;
	}
}
