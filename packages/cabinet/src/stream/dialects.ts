import type { Arg, Sink, Stream } from "./stream.js";

/**
 * Dialects (EVENT-STREAMS.md): each device's own short vocabulary of kinds and arguments, in its
 * own units. There is no universal keyboard: a translator between two dialects is written when
 * someone wants one, and a patchbay wires a source of one dialect to a device of another.
 */

export interface KindSpec {
	/** The arguments' names, in order; a name ending in `?` may be left off, one ending in `...` takes the rest. */
	args: string[];
	/** A level, not an edge: two at one tick, and only the later reached the machine. */
	level?: boolean;
	about?: string;
}

export type Made = [kind: string, ...args: Arg[]];

export interface Dialect {
	name: string;
	about: string;
	kinds: Record<string, KindSpec>;
	/** The universal `text` kind in this dialect's own events; what it cannot type it leaves out. */
	text?: (text: string) => Made[];
}

/** Kinds any stream may carry for any device. */
export const CONTROL_KINDS = new Set(["mark", "say", "shot", "snapshot"]);

const dialects = new Map<string, Dialect>();

export function defineDialect(d: Dialect): Dialect {
	dialects.set(d.name, d);
	return d;
}

export const dialectOf = (name: string): Dialect | undefined => dialects.get(name);
export const dialectNames = (): string[] => [...dialects.keys()];

/** Whether a device's kind is a level, for a Recorder. */
export const isLevel = (dialect: string | undefined, kind: string): boolean => !!(dialect && dialects.get(dialect)?.kinds[kind]?.level);

/** A dialect's events for text: its own expansion, or `text` itself when the dialect takes it whole. */
export function textEvents(dialect: string, text: string): Made[] {
	const d = dialects.get(dialect);
	if (d?.text) return d.text(text);
	return d?.kinds.text ? [["text", text]] : [];
}

/** What is wrong with a stream: unknown devices, unknown kinds, wrong counts of arguments. */
export function check(s: Stream): string[] {
	const out: string[] = [];
	for (const [name, decl] of Object.entries(s.devices)) if (!dialects.has(decl.dialect)) out.push(`${name}: no dialect ${decl.dialect}`);
	s.events.forEach(([t, device, kind, ...args], i) => {
		const where = `event ${i + 1} (t ${t})`;
		const decl = s.devices[device];
		if (!decl) return void out.push(`${where}: no device ${device} in the header`);
		if (CONTROL_KINDS.has(kind) || kind === "text") return;
		const spec = dialects.get(decl.dialect)?.kinds[kind];
		if (!spec) return void (dialects.has(decl.dialect) && out.push(`${where}: ${decl.dialect} has no kind ${kind}`));
		const rest = spec.args.at(-1)?.endsWith("...");
		const need = spec.args.filter((a) => !a.endsWith("?") && !a.endsWith("...")).length;
		const most = rest ? Infinity : spec.args.length;
		if (args.length < need || args.length > most) out.push(`${where}: ${decl.dialect} ${kind} takes ${spec.args.join(" ")}, not ${args.length} arguments`);
	});
	return out;
}

/** Characters as 7-bit codes, newline as carriage return, upper case where the terminal has no lower. */
function asciiKeys(text: string, kind: string, upper: boolean, bit8 = 0): Made[] {
	const out: Made[] = [];
	for (const ch of (upper ? text.toUpperCase() : text).replace(/\n/g, "\r")) {
		const c = ch.charCodeAt(0);
		if (c < 128) out.push([kind, c | bit8]);
	}
	return out;
}

defineDialect({
	name: "type340-pen",
	about: "A DEC 340 light pen: positions in the 340's 1024 by 1024 grid.",
	kinds: {
		at: { args: ["x", "y", "down", "aperture?"], level: true },
		aperture: { args: ["n"], level: true },
		color: { args: ["rgb"], level: true, about: "the page's color for this pen, #rrggbb" },
	},
});

defineDialect({
	name: "ksr33",
	about: "A Teletype KSR-33: 7-bit codes, upper case only; the machine's interface adds the eighth bit.",
	kinds: { key: { args: ["code..."] }, text: { args: ["text"] } },
	text: (t) => asciiKeys(t, "key", true),
});

for (const name of ["pdp7-switches", "ka10-switches"])
	defineDialect({ name, about: "A console's switch register.", kinds: { set: { args: ["word"], level: true } } });

defineDialect({
	name: "pdp7-core",
	about: "Deposits from outside the PDP-7, and a start; bound to that machine.",
	kinds: { poke: { args: ["addr", "word..."] }, go: { args: ["pc"] } },
});

defineDialect({
	name: "sun-type5",
	about: "A Sun Type 5 keyboard: its key codes, down and up; text through keyForChar at the adapter.",
	kinds: { down: { args: ["code"] }, up: { args: ["code"] }, text: { args: ["text"] } },
});

defineDialect({
	name: "sun-mouse",
	about: "A Sun mouse: relative moves and buttons 0 to 2, left to right.",
	kinds: { move: { args: ["dx", "dy"] }, button: { args: ["n", "down"] } },
});

defineDialect({
	name: "serial",
	about: "A serial line: characters, and a BREAK.",
	kinds: { text: { args: ["text"] }, break: { args: [] } },
});

defineDialect({
	name: "apple2-keyboard",
	about: "An Apple ][ keyboard: the byte $C000 shows, high bit set, upper case on the ][ and ][+.",
	kinds: { key: { args: ["byte"] }, text: { args: ["text"] } },
	text: (t) => asciiKeys(t, "key", true, 0x80),
});

defineDialect({
	name: "page-state",
	about: "The page around the machine, a piece at a time, whole, as JSON. It never reaches the machine.",
	kinds: { set: { args: ["id", "json"] } },
});

defineDialect({
	name: "apple2-board",
	about: "The Apple ][ beyond its keyboard: RESET, the cabinet's panel at $C041 (a bit flipped, or all 15 bytes), and a disk put in a drive, 0 or 1: its name, the file beside the recording that is its image, 1 if write-protected, and the hardware it asks for.",
	kinds: { reset: { args: [] }, flip: { args: ["bit"] }, panel: { args: ["byte..."], level: true }, insert: { args: ["drive", "name", "file", "protect", "profile"] } },
});

defineDialect({
	name: "ka10-its",
	about: "The TK10's lines, 0 to 15, plugged in or out and typed on; and what the page writes in ITS's own tables: that a console is typed on now, and where the system job logs.",
	kinds: { line: { args: ["line", "on"] }, text: { args: ["line", "text"] }, present: { args: ["tty"] }, log: { args: ["tty"] } },
});

defineDialect({
	name: "web-pointer",
	about: "A page's pointer, as the browser tells it: places in CSS pixels, Shift, Ctrl, Alt and Meta as bits 0 to 3 of mods, a wheel's time in milliseconds, a pinch's scale, and the size of the window it is in.",
	kinds: {
		down: { args: ["x", "y", "mods", "type"] },
		move: { args: ["x", "y", "mods", "type"] },
		up: { args: ["x", "y", "mods", "type"] },
		wheel: { args: ["dx", "dy", "mods", "ms"] },
		pinch: { args: ["scale", "first", "mods"] },
		size: { args: ["w", "h"], level: true },
	},
});

defineDialect({
	name: "web-keys",
	about: "A page's keyboard, as the browser tells it: the key's meaning, the key itself, and Shift, Ctrl, Alt and Meta as bits 0 to 3.",
	kinds: { down: { args: ["key", "code", "mods"] }, up: { args: ["key", "code", "mods"] }, blur: { args: [] } },
});

defineDialect({
	name: "sketchpad",
	about: "Alex Warth's Sketchpad beyond its pen and keys: a command from the page's menus, its arguments as JSON with #n for the nth thing in the drawing; how many rounds the solver had time for in a frame that ran out of it; and how many milliseconds had gone by.",
	kinds: { do: { args: ["name", "json"] }, budget: { args: ["rounds"] }, at: { args: ["ms"], level: true } },
});

defineDialect({
	name: "apple2-gameport",
	about: "The Apple ][ game port: paddles 0 to 3 at 0 to 255, buttons 0 to 2.",
	kinds: { paddle: { args: ["n", "value"], level: true }, button: { args: ["n", "down"], level: true } },
});

defineDialect({
	name: "datahand",
	about: "A hand: MediaPipe's 21 landmarks, x y z each, with handedness.",
	kinds: { frame: { args: ["hand", "points..."], level: true } },
});

/**
 * A translator from one dialect to another. `make` returns a fresh translation with its own
 * state (a key held, a pen's last place), taking each event to any number of events.
 */
export interface Translator {
	from: string;
	to: string;
	about: string;
	make(): (kind: string, args: Arg[]) => Made[];
}

const translators = new Map<string, Translator>();
const key = (from: string, to: string) => `${from}>${to}`;

export function defineTranslator(t: Translator): Translator {
	translators.set(key(t.from, t.to), t);
	return t;
}

export const translatorOf = (from: string, to: string): Translator | undefined => translators.get(key(from, to));

/** One event in `from` as events in `to`: `text` through the target's own expansion, the rest by a translator. */
export function translation(from: string, to: string): (kind: string, args: Arg[]) => Made[] {
	if (from === to) return (kind, args) => [[kind, ...args]];
	const t = translators.get(key(from, to))?.make();
	return (kind, args) => {
		if (CONTROL_KINDS.has(kind)) return [[kind, ...args]];
		if (kind === "text" && !t) return textEvents(to, String(args[0] ?? ""));
		return t ? t(kind, args) : [];
	};
}

const chars = (codes: Arg[]): string => String.fromCharCode(...codes.map((c) => Number(c) & 0x7f));

defineTranslator({
	from: "ksr33",
	to: "serial",
	about: "A teletype's keys as characters on a line.",
	make: () => (kind, args) => (kind === "key" ? [["text", chars(args)]] : kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "serial",
	to: "ksr33",
	about: "A line's characters as teletype keys.",
	make: () => (kind, args) => (kind === "text" ? textEvents("ksr33", String(args[0])) : []),
});

defineTranslator({
	from: "apple2-keyboard",
	to: "serial",
	about: "Apple ][ key bytes as characters.",
	make: () => (kind, args) => (kind === "key" ? [["text", chars(args)]] : kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "serial",
	to: "apple2-keyboard",
	about: "A line's characters as Apple ][ keys.",
	make: () => (kind, args) => (kind === "text" ? textEvents("apple2-keyboard", String(args[0])) : []),
});

defineTranslator({
	from: "serial",
	to: "sun-type5",
	about: "A line's characters typed on a Sun keyboard.",
	make: () => (kind, args) => (kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "ksr33",
	to: "sun-type5",
	about: "A teletype's keys typed on a Sun keyboard.",
	make: () => (kind, args) => (kind === "key" ? [["text", chars(args)]] : kind === "text" ? [["text", String(args[0])]] : []),
});

defineTranslator({
	from: "sun-mouse",
	to: "type340-pen",
	about: "A Sun mouse as a 340 light pen: moves walk the pen over the grid, the left button holds it down.",
	make: () => {
		let x = 512;
		let y = 512;
		let down = 0;
		const clamp = (v: number) => Math.max(0, Math.min(1023, v));
		return (kind, args) => {
			if (kind === "move") {
				x = clamp(x + Number(args[0]));
				y = clamp(y - Number(args[1]));
			} else if (kind === "button" && Number(args[0]) === 0) down = Number(args[1]) ? 1 : 0;
			else return [];
			return [["at", x, y, down]];
		};
	},
});

/**
 * Wires sources to devices through translators: a live mouse to a pen, another player's
 * keyboard to this machine's, a serial line to a teletype. `connect` returns the sink the source
 * sends to; `listen` taps everything that passes, to record it or show it.
 */
export class Patchbay {
	private taps: ((device: string, kind: string, args: Arg[]) => void)[] = [];

	connect(from: string, to: { name: string; dialect: string; sink: Sink }): Sink {
		const go = translation(from, to.dialect);
		return {
			event: (kind, args) => {
				for (const [k, ...a] of go(kind, args)) {
					for (const tap of this.taps) tap(to.name, k, a);
					to.sink.event(k, a);
				}
			},
		};
	}

	listen(tap: (device: string, kind: string, args: Arg[]) => void): () => void {
		this.taps.push(tap);
		return () => void (this.taps = this.taps.filter((t) => t !== tap));
	}
}
