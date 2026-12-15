// Korz slots on the SPARC interpreter (SPARCSTATION.md, "Korz slots on the interpreter"). The
// interpreter takes the slot specs a sea takes (SlotSpec in korz.ts) and runs the selectors it
// knows: `exec` before the instruction at an address, `trap` when a trap is taken. A spec with no
// `run` is data, for a CLI or a JSON file: `do: "stop"`, `"emit"` or `"count"`.
//
// Nothing installed costs nothing: the interpreter has no test for slots anywhere. Installing the
// first slot in the process wraps Sparc's `step` and `trap` on the prototype, and the board's
// `rememberFetch`, the one place a page enters the fetch cache; removing the last puts the
// originals back. A page with an exec slot is kept out of the fetch cache, so the run loop's fast
// path hands every instruction on it to step(), and the wrapper looks the address up first.
//
// A stop halts the CPU the way error mode does, which every run loop already obeys: errorMode is
// set with errorTT -1 (`slotStopped`), and `resume` clears it. A trap's return is caught at the
// instruction after the trap, by a passing exec point guarded by the context and stack pointer.

import type { Coord, GuardSpec, Layer, Run } from "../korz/korz.js";
import type { Sparc } from "./cpu.js";

export type SparcSelector = "exec" | "trap";

/** What a slot's `run` gets. */
export interface SparcSlotContext {
	readonly selector: SparcSelector;
	readonly by: string;
	readonly cpu: Sparc;
	readonly pc: number;
	readonly npc: number;
	/** The MMU context. */
	readonly ctx: number;
	/** 1 in supervisor mode. At a trap, the mode it was taken from. */
	readonly s: number;
	/** The trap type; -1 at exec. */
	readonly tt: number;
	readonly g1: number;
	readonly cycles: number;
	/** %o0..%o5 of the current window; at a trap, the window that trapped. */
	arg(i: number): number;
	/** Stops the machine before the instruction (exec) or at the trap vector (trap). */
	stop(reason?: string): void;
	emit(kind: string, ...args: unknown[]): void;
	/** At a trap: runs fn when it returns to the instruction after it, in this context, with this stack pointer. */
	onReturn(fn: (r: SparcReturn) => void): void;
}

/** A trap's return, as a system call's caller sees it: %o0, %o1 and the carry, which SunOS sets on an error. */
export interface SparcReturn {
	readonly cpu: Sparc;
	readonly pc: number;
	readonly ctx: number;
	readonly o0: number;
	readonly o1: number;
	readonly carry: boolean;
	readonly cycles: number;
}

/** A Korz slot spec as the SPARC takes it: `run` for code, or `do` for data. */
export interface SparcSlotSpec {
	readonly selector: string;
	readonly guard?: GuardSpec | Readonly<Record<string, unknown>>;
	readonly layer?: Layer;
	readonly by: string;
	readonly run?: Run<SparcSlotContext>;
	readonly do?: "stop" | "emit" | "count";
	readonly doc?: string;
	readonly emit?: unknown;
}

export interface SparcEvent {
	readonly by: string;
	readonly selector: SparcSelector;
	readonly kind: string;
	readonly args: readonly unknown[];
	readonly pc: number;
	readonly ctx: number;
	readonly cycles: number;
}

export interface SparcSlotInfo {
	by: string;
	selector: SparcSelector;
	layer: Layer;
	guard: Record<string, unknown>;
	do: string | null;
	doc: string;
	count: number;
	error: string | null;
}

export interface SparcStop {
	by: string;
	reason: string;
	pc: number;
	ctx: number;
	cycles: number;
}

const DIMS: Record<SparcSelector, readonly string[]> = {
	exec: ["pc", "ctx", "s"],
	trap: ["tt", "g1", "ctx", "s", "pc"],
};
/** More pages than this in one exec guard is a mistake, and would leave the fetch cache empty. */
const MAX_PAGES = 1024;
const MAX_RETURNS = 256;

type Guard = Record<string, Coord | readonly Coord[]>;

interface Installed {
	spec: SparcSlotSpec;
	selector: SparcSelector;
	layer: Layer;
	guard: Guard;
	key: string;
	count: number;
	error: string | null;
}

interface Pending {
	pc: number;
	ctx: number;
	sp: number;
	fn: (r: SparcReturn) => void;
	slot: Installed;
}

/** A coordinate from JSON: numbers as they are, "0x2290" and "8848" as numbers. */
function coord(v: unknown, where: string): Coord | readonly Coord[] {
	if (Array.isArray(v)) return v.map((x) => coord(x, where) as Coord);
	if (typeof v === "number" && Number.isFinite(v)) return v >>> 0;
	if (typeof v === "string" && /^(0x[0-9a-f]+|\d+)$/i.test(v.trim())) return Number(v.trim()) >>> 0;
	if (v && typeof v === "object") {
		const o = v as Record<string, unknown>;
		if ("mask" in o && "match" in o) return { mask: Number(o.mask) >>> 0, match: Number(o.match) >>> 0 };
		if ("start" in o && "length" in o) return { start: Number(o.start) >>> 0, length: Number(o.length) >>> 0 };
	}
	throw new Error(`${where}: ${JSON.stringify(v)} is not an address, a list, {mask, match} or {start, length}`);
}

function has(c: Coord | readonly Coord[], v: number): boolean {
	if (Array.isArray(c)) return c.some((x) => has(x as Coord, v));
	const one = c as Coord;
	const u = v >>> 0;
	if (typeof one === "number") return one === u;
	if (typeof one === "string") return false;
	if ("mask" in one) return ((u & one.mask) >>> 0) === one.match;
	return u >= one.start && u - one.start < one.length;
}

/** The addresses an exec guard names, which the slot table is keyed by. */
function addresses(c: Coord | readonly Coord[] | undefined): number[] {
	if (c == null) throw new Error("an exec slot needs a pc in its guard");
	if (Array.isArray(c)) return c.flatMap((x) => addresses(x as Coord));
	if (typeof c === "number") return [(c & ~3) >>> 0];
	if (typeof c === "object" && "start" in c) {
		if (c.length > MAX_PAGES * 4096) throw new Error(`exec span of ${c.length} bytes is more than ${MAX_PAGES} pages`);
		const out: number[] = [];
		for (let a = (c.start & ~3) >>> 0; a < c.start + c.length; a += 4) out.push(a >>> 0);
		return out;
	}
	throw new Error("an exec guard's pc is an address, a list or a span");
}

export class SparcSlots {
	private slots: Installed[] = [];
	private execAt = new Map<number, Installed[]>();
	private execPages = new Set<number>();
	private traps: Installed[] = [];
	private returns: Pending[] = [];
	private returnPages = new Map<number, number>();
	private listeners = new Set<(e: SparcEvent) => void>();
	private skip = -1;
	/** Why the machine stopped, until `resume`. */
	stopped: SparcStop | null = null;
	private readonly context: () => number;
	/** Whether the wrappers act for this CPU: true while it has slots or traps waiting to return. */
	active = false;

	constructor(
		readonly cpu: Sparc,
		/** The MMU's current context; the board's `context` when absent. */
		context?: () => number,
	) {
		const bus = cpu.bus as unknown as { context?: number };
		this.context = context ?? (() => bus.context ?? 0);
		const old = slotsOf.get(cpu);
		if (old) old.removeAll();
		slotsOf.set(cpu, this);
	}

	/** Installs a slot. One with the same selector, layer, guard and `by` replaces the old one. */
	install(spec: SparcSlotSpec): void {
		const selector = spec.selector as SparcSelector;
		if (!(selector in DIMS)) throw new Error(`the SPARC knows the selectors ${Object.keys(DIMS).join(" and ")}, not ${spec.selector}`);
		const layer = spec.layer ?? "observe";
		if (layer !== "observe") throw new Error(`the SPARC runs observe slots so far, not ${layer}`);
		if (!spec.by) throw new Error("a slot needs a `by`");
		if (!spec.run && !spec.do) throw new Error("a slot needs a `run` or a `do`");
		if (spec.do && !["stop", "emit", "count"].includes(spec.do)) throw new Error(`do: ${spec.do} is not stop, emit or count`);
		const guard: Guard = {};
		for (const [k, v] of Object.entries(spec.guard ?? {})) {
			if (!DIMS[selector].includes(k)) throw new Error(`${selector} guards on ${DIMS[selector].join(", ")}, not ${k}`);
			guard[k] = coord(v, `guard.${k}`);
		}
		if (selector === "exec") addresses(guard.pc);
		const key = `${selector}|${layer}|${spec.by}|${JSON.stringify(guard)}`;
		const slot: Installed = { spec, selector, layer, guard, key, count: 0, error: null };
		this.slots = this.slots.filter((s) => s.key !== key);
		this.slots.push(slot);
		this.rebuild();
	}

	removeAll(): void {
		this.slots = [];
		this.returns = [];
		this.rebuild();
	}

	/** Removes the slots installed by `by` (and of one selector, if given); returns how many. */
	remove(by: string, selector?: string): number {
		const before = this.slots.length;
		this.slots = this.slots.filter((s) => s.spec.by !== by || (selector != null && s.selector !== selector));
		this.returns = this.returns.filter((p) => this.slots.includes(p.slot));
		this.rebuild();
		return before - this.slots.length;
	}

	list(): SparcSlotInfo[] {
		return this.slots.map((s) => ({
			by: s.spec.by,
			selector: s.selector,
			layer: s.layer,
			guard: s.guard,
			do: s.spec.do ?? null,
			doc: s.spec.doc ?? "",
			count: s.count,
			error: s.error,
		}));
	}

	listen(fn: (e: SparcEvent) => void): () => void {
		this.listeners.add(fn);
		return () => this.listeners.delete(fn);
	}

	/** Lets a stopped machine run on. The slot it stopped at doesn't fire again for that instruction. */
	resume(): void {
		if (!slotStopped(this.cpu)) return;
		this.skip = this.cpu.pc >>> 0;
		this.stopped = null;
		this.cpu.errorMode = false;
		this.cpu.errorTT = 0;
	}

	/** Whether the fetch cache must not hold this virtual page. */
	keepsOut(vpn: number): boolean {
		return this.execPages.has(vpn) || (this.returnPages.get(vpn) ?? 0) > 0;
	}

	/** Before the instruction at pc, from the step wrapper. True when a slot stopped the machine. */
	exec(cpu: Sparc, pc: number): boolean {
		const at = pc >>> 0;
		if (this.skip !== -1) {
			const skip = this.skip;
			this.skip = -1;
			if (skip === at) return false;
		}
		if (this.returns.length !== 0) this.returned(cpu, at);
		const list = this.execAt.get(at);
		if (list === undefined) return slotStopped(cpu);
		const ctx = this.context();
		for (const slot of list) {
			if (slot.error) continue;
			const g = slot.guard;
			if ((g.ctx && !has(g.ctx, ctx)) || (g.s && !has(g.s, cpu.s))) continue;
			this.fire(slot, cpu, ctx, cpu.s, -1);
		}
		return slotStopped(cpu);
	}

	/** When a trap is taken, before the window moves, from trap(). */
	trap(cpu: Sparc, tt: number): void {
		if (this.traps.length === 0) return;
		const ctx = this.context();
		const g1 = cpu.reg(1);
		for (const slot of this.traps) {
			if (slot.error) continue;
			const g = slot.guard;
			if ((g.tt && !has(g.tt, tt)) || (g.g1 && !has(g.g1, g1)) || (g.ctx && !has(g.ctx, ctx)) || (g.s && !has(g.s, cpu.s)) || (g.pc && !has(g.pc, cpu.pc))) continue;
			this.fire(slot, cpu, ctx, cpu.s, tt);
		}
	}

	/** At the instruction after a trap: the trap has returned if the context and stack pointer are the caller's. */
	private returned(cpu: Sparc, at: number): void {
		const ctx = this.context();
		const sp = cpu.reg(14) >>> 0;
		const i = this.returns.findIndex((p) => p.pc === at && p.ctx === ctx && p.sp === sp);
		if (i < 0) return;
		const [p] = this.returns.splice(i, 1);
		this.unmarkReturn(at);
		try {
			p!.fn({ cpu, pc: at, ctx, o0: cpu.reg(8), o1: cpu.reg(9), carry: (cpu.icc & 1) !== 0, cycles: cpu.cycles });
		} catch (e) {
			this.fail(p!.slot, e, at, ctx);
		}
		if (this.returns.length === 0 && this.slots.length === 0) this.setActive(false);
	}

	private markReturn(pc: number): void {
		const vpn = pc >>> 12;
		const n = this.returnPages.get(vpn) ?? 0;
		this.returnPages.set(vpn, n + 1);
		if (n === 0 && !this.execPages.has(vpn)) evict(this.cpu, vpn);
	}

	private unmarkReturn(pc: number): void {
		const vpn = pc >>> 12;
		const n = (this.returnPages.get(vpn) ?? 1) - 1;
		if (n > 0) this.returnPages.set(vpn, n);
		else this.returnPages.delete(vpn);
	}

	private fire(slot: Installed, cpu: Sparc, ctx: number, s: number, tt: number): void {
		slot.count++;
		const by = slot.spec.by;
		const pc = cpu.pc >>> 0;
		const npc = cpu.npc >>> 0;
		const selector = slot.selector;
		const emit = (kind: string, ...args: unknown[]) => {
			const e: SparcEvent = { by, selector, kind, args, pc, ctx, cycles: cpu.cycles };
			for (const fn of this.listeners) fn(e);
		};
		const c: SparcSlotContext = {
			selector,
			by,
			cpu,
			pc,
			npc,
			ctx,
			s,
			tt,
			g1: cpu.reg(1) >>> 0,
			cycles: cpu.cycles,
			arg: (i) => cpu.reg(8 + i) >>> 0,
			stop: (reason = by) => {
				cpu.errorMode = true;
				cpu.errorTT = -1;
				this.stopped = { by, reason, pc, ctx, cycles: cpu.cycles };
				emit("stop", reason);
			},
			emit,
			onReturn: (fn) => {
				if (tt < 0) throw new Error("onReturn is for trap slots");
				if (this.returns.length >= MAX_RETURNS) this.unmarkReturn(this.returns.shift()!.pc);
				this.returns.push({ pc: npc, ctx, sp: cpu.reg(14) >>> 0, fn, slot });
				this.markReturn(npc);
			},
		};
		try {
			if (slot.spec.run) slot.spec.run(c, () => 0);
			else if (slot.spec.do === "stop") c.stop();
			else if (slot.spec.do === "emit") emit(selector, { tt, g1: c.g1, args: [0, 1, 2, 3, 4, 5].map(c.arg) });
		} catch (e) {
			this.fail(slot, e, pc, ctx);
		}
	}

	/** A slot that throws is switched off and says why; the machine runs on. */
	private fail(slot: Installed, e: unknown, pc: number, ctx: number): void {
		slot.error = e instanceof Error ? e.message : String(e);
		const ev: SparcEvent = { by: slot.spec.by, selector: slot.selector, kind: "error", args: [slot.error], pc, ctx, cycles: this.cpu.cycles };
		for (const fn of this.listeners) fn(ev);
	}

	private rebuild(): void {
		this.execAt.clear();
		const pages = new Set<number>();
		this.traps = [];
		for (const slot of this.slots) {
			if (slot.selector === "trap") {
				this.traps.push(slot);
				continue;
			}
			for (const a of addresses(slot.guard.pc)) {
				const list = this.execAt.get(a);
				if (list) list.push(slot);
				else this.execAt.set(a, [slot]);
				pages.add(a >>> 12);
			}
		}
		const added = [...pages].filter((p) => !this.execPages.has(p));
		this.execPages = pages;
		this.returnPages.clear();
		for (const p of this.returns) this.returnPages.set(p.pc >>> 12, (this.returnPages.get(p.pc >>> 12) ?? 0) + 1);
		this.setActive(this.slots.length !== 0 || this.returns.length !== 0);
		for (const p of added) evict(this.cpu, p);
	}

	private setActive(on: boolean): void {
		if (on === this.active) return;
		this.active = on;
		activeCount += on ? 1 : -1;
		if (on) wrap(this.cpu);
		else if (activeCount === 0) unwrap();
	}
}

/** Stopped by a slot, not in real error mode. */
export function slotStopped(cpu: Sparc): boolean {
	return cpu.errorMode && cpu.errorTT === -1;
}

/** The slots of each CPU that has any; the wrappers look the CPU up here. */
const slotsOf = new WeakMap<Sparc, SparcSlots>();
let activeCount = 0;

type Step = (this: Sparc) => void;
type Trap = (this: Sparc, tt: number) => void;
type Remember = (this: { cpu: Sparc }, vpn: number, base: number, asi: number) => void;
interface Saved {
	proto: { step: Step; trap: Trap };
	step: Step;
	trap: Trap;
	board: { rememberFetch: Remember } | null;
	remember: Remember | null;
}
let saved: Saved | null = null;

/** Drops a virtual page from the fetch cache, for either mode. */
function evict(cpu: Sparc, vpn: number): void {
	const slot = vpn & 15;
	if ((cpu.fetchTag[slot]! & 0xfffff) === vpn) cpu.fetchTag[slot] = -1;
}

function wrap(cpu: Sparc): void {
	if (saved) return;
	const proto = Object.getPrototypeOf(cpu) as { step: Step; trap: Trap };
	const step = proto.step;
	const trap = proto.trap;
	const boardProto = Object.getPrototypeOf(cpu.bus) as { rememberFetch?: Remember };
	const remember = typeof boardProto.rememberFetch === "function" ? boardProto.rememberFetch : null;
	saved = { proto, step, trap, board: remember ? (boardProto as { rememberFetch: Remember }) : null, remember };
	proto.step = function (this: Sparc) {
		const k = slotsOf.get(this);
		// step() itself takes a reset, an interrupt or an annulled slot first; only an instruction about to run is looked up.
		if (k !== undefined && k.active && !this.resetPending && !this.annul && !(this.irl && this.et && (this.irl === 15 || this.irl > this.pil))) {
			if (k.exec(this, this.pc)) return;
		}
		step.call(this);
	};
	proto.trap = function (this: Sparc, tt: number) {
		const k = slotsOf.get(this);
		if (k !== undefined && k.active) k.trap(this, tt);
		trap.call(this, tt);
	};
	if (remember && saved.board) {
		saved.board.rememberFetch = function (this: { cpu: Sparc }, vpn: number, base: number, asi: number) {
			const k = slotsOf.get(this.cpu);
			if (k !== undefined && k.active && k.keepsOut(vpn)) return;
			remember.call(this, vpn, base, asi);
		};
	}
}

function unwrap(): void {
	if (!saved) return;
	saved.proto.step = saved.step;
	saved.proto.trap = saved.trap;
	if (saved.board && saved.remember) saved.board.rememberFetch = saved.remember;
	saved = null;
}

/** Whether the interpreter is running unwrapped, as it does with no slots anywhere in the process. */
export function slotsIdle(): boolean {
	return saved === null;
}
