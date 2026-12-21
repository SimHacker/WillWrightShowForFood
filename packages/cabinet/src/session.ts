import type { DemoScript } from "./symelec-demo.js";
import { sinkOf, streamScript, type Arg, type Bindings, type Stream, type StreamEvent } from "./stream/stream.js";

/**
 * A recorded session: everything that reached the machine from outside,
 * stamped with machine cycles since boot. The emulator only advances by
 * cycles, so the same inputs at the same cycles after the same boot replay
 * the same run, at any speed.
 *
 * An event is [cycle, kind, ...args]. Kinds so far:
 *   sw   value                  console AC switches
 *   pen  x y down aperture      light pen, 340 grid; down 1 or 0
 *   tty  code...                teletype keys, 7-bit; the KSR-33 adds the eighth bit
 *   poke addr word...           a deposit from outside the machine (Monitor.poke)
 *   go   pc                     a restart from a halt
 *   page id json                a piece of the page around the machine, whole: all of it at
 *                               cycle 0, then each piece when it changes. It never reaches the
 *                               machine, so a replay runs the same with it or without.
 * A replayer applies the kinds it has handlers for and skips the rest, so
 * a session with new kinds (Tiny Titan messages, say) still plays on an
 * older page.
 *
 * Version 2 is how the PDP-7 page stores them. It is an event stream
 * (EVENT-STREAMS.md) in a shorter form: `streamOfSession` and
 * `sessionOfStream` go between the two, and a replay is the stream player's.
 */
export type SessionEvent = [cycle: number, kind: string, ...args: (number | string)[]];

export interface Session {
	version: 2;
	program: string;
	switches: number;
	events: SessionEvent[];
	cycles: number;
}

export type SessionHandlers = Record<string, (...args: (number | string)[]) => void>;

/** A session kind as a stream's device, its dialect, and that dialect's kind. */
const KINDS: Record<string, [device: string, dialect: string, kind: string]> = {
	sw: ["sw", "pdp7-switches", "set"],
	pen: ["pen0", "type340-pen", "at"],
	tty: ["tty", "ksr33", "key"],
	poke: ["core", "pdp7-core", "poke"],
	go: ["core", "pdp7-core", "go"],
	page: ["page", "page-state", "set"],
};

/** Kinds whose first argument says which of several things they set. */
const KEYED = new Set(["poke", "page"]);

/** A kind with no dialect yet is a device of its own name, with one kind of its own name. */
const asStream = (kind: string): [string, string, string] => KINDS[kind] ?? [kind, kind, kind];

export function streamOfSession(s: Session): Stream {
	const devices: Stream["devices"] = { sw: { dialect: "pdp7-switches" } };
	const events: StreamEvent[] = [[0, "sw", "set", s.switches]];
	for (const [cycle, kind, ...args] of s.events) {
		const [device, dialect, k] = asStream(kind);
		devices[device] ??= { dialect };
		events.push([cycle, device, k, ...args]);
	}
	return { stream: s.program, timebase: PDP7_HZ, machine: "pdp7", devices, events, length: s.cycles };
}

/** The PDP-7's memory cycles a second: 1.75 microseconds each. */
export const PDP7_HZ = 571428;

/** A stream in a PDP-7's timebase as a session; events of devices a session has no kind for are left out. */
export function sessionOfStream(st: Stream): Session {
	const back = new Map(Object.entries(KINDS).map(([kind, [device, , k]]) => [`${device} ${k}`, kind]));
	const events: SessionEvent[] = [];
	let switches = 0;
	for (const [t, device, k, ...args] of st.events) {
		const kind = back.get(`${device} ${k}`) ?? (device === k ? k : null);
		if (kind === "sw" && t === 0 && !events.length) switches = Number(args[0]);
		else if (kind) events.push([t, kind, ...args]);
	}
	return { version: 2, program: st.stream, switches, events, cycles: st.length ?? st.events.at(-1)?.[0] ?? 0 };
}

/** Handlers by session kind as a stream's bindings. */
export function sessionBindings(handlers: SessionHandlers): Bindings {
	const bind: Record<string, Record<string, (...args: Arg[]) => void>> = {};
	for (const [kind, f] of Object.entries(handlers)) {
		const [device, , k] = asStream(kind);
		(bind[device] ??= {})[k] = f;
	}
	return Object.fromEntries(Object.entries(bind).map(([d, kinds]) => [d, sinkOf(kinds)]));
}

export class SessionRecorder {
	private readonly start: number;
	readonly session: Session;

	constructor(program: string, switches: number, now: number) {
		this.start = now;
		this.session = { version: 2, program, switches, events: [], cycles: 0 };
	}

	/** Two events of one kind, for one thing, at one cycle: only the later one ever reached the machine. */
	record(now: number, kind: string, ...args: (number | string)[]): void {
		const at = now - this.start;
		const last = this.session.events.at(-1);
		if (last && last[0] === at && last[1] === kind && (!KEYED.has(kind) || last[2] === args[0])) this.session.events[this.session.events.length - 1] = [at, kind, ...args];
		else this.session.events.push([at, kind, ...args]);
	}

	finish(now: number): Session {
		this.session.cycles = now - this.start;
		return this.session;
	}
}

/** A demo script that plays a session back from a fresh boot. */
export function* replaySession(handlers: SessionHandlers, s: Session, caption: string): DemoScript {
	yield caption;
	yield* streamScript(streamOfSession(s), sessionBindings(handlers));
}

export function isSession(x: unknown): x is Session {
	const s = x as Session;
	return (
		!!s &&
		s.version === 2 &&
		typeof s.program === "string" &&
		Number.isInteger(s.switches) &&
		Number.isInteger(s.cycles) &&
		Array.isArray(s.events) &&
		s.events.every((e) => Array.isArray(e) && Number.isInteger(e[0]) && typeof e[1] === "string")
	);
}
