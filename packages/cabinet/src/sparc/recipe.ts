import type { SimCityPort } from "@wwsff/simcitynet";
import type { TitanConsole } from "../net/titan-console.js";
import { type Picture } from "../angel/png.js";
import { findPicture, rectHash, type Point, type Rect } from "../angel/picture.js";
import type { KeyDriver, MachineAdapter, PointerDriver, Port, Screen } from "../stream/machine.js";
import { ProgramPlayer, afterMark, expandProgram, parseProgram, templatesOf, type Definition, type Lap, type Op, type ProgramSpec, type Step, type Wait } from "../stream/program.js";
import { SS1, type Sun4c } from "./sun4c.js";
import { Bwtwo, BW2_WIDTH, BW2_HEIGHT } from "./bwtwo.js";
import { Cgthree } from "./cgthree.js";
import { CONTROL, SHIFT, TYPE5_CODES, keyForChar, type SunKeyboard, type SunMouse } from "./sunkbd.js";

/**
 * Snapshot recipes (sparcstation/RECIPES.md): a program (src/stream/program.ts) that a
 * SPARCstation plays, from power on or from a snapshot, to make that snapshot again, to test the
 * machine on the way, and to time it, headless under Node (scripts/sparc-recipe.mjs) or on the
 * page. This file is the SPARCstation's machine adapter: its clock in cycles, its frame buffers
 * as screens, ttya and ttyb as ports, and its Type 5 keyboard and mouse driven at their pace.
 */

export { afterMark, findPicture, rectHash, templatesOf, type Definition, type Lap, type Op, type Point, type Rect, type Step, type Wait };

/** Emulated seconds are counted in SPARCstation 1 cycles on either model, as sparc-prom.mjs counts them. */
export const SECOND = SS1.clock;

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
	/**
	 * A CD-ROM drive (cdrom.ts): an ISO image in the work directory, on target 6 as Sun put it,
	 * or `{ target, image }`, with `image` left out for an empty drive. SunOS sees sr0 and mounts
	 * it with `mount -r -t hsfs /dev/sr0 /cdrom`.
	 */
	cdrom?: string | { target?: number; image?: string };
	/** The machine's clock at the start: "now", or a date, so the screen's clock is the same each run. */
	clock?: string;
}

export interface RecipeSpec extends ProgramSpec {
	machine?: RecipeMachine;
	/** "boot", from power on, or a snapshot zip relative to the work directory. */
	from?: "boot" | { snapshot: string };
	/**
	 * A directory, relative to the recipe, whose files every machine's router serves by TFTP
	 * (bin/fetch in the guest): a change tried in a resumed snapshot, without making a disk.
	 */
	serve?: string;
	/**
	 * Which of Titan's ports answer; all do unless set false. `simcity: false` leaves 7777 closed,
	 * for a recipe that saves a running SimCity: one saved after it has called carries that call
	 * into every resume, where nobody is on the other end, and never calls the page's Titan.
	 */
	titan?: { simcity?: boolean };
}

export const parseRecipe = (text: string): RecipeSpec => parseProgram<RecipeSpec>(text);

export const expandRecipe = (spec: RecipeSpec, libraries: RecipeSpec[] = []): Op[] => expandProgram(spec, libraries);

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

/** FNV-1a of a frame buffer's memory, to see whether it changed. */
function vramHash(fb: Bwtwo | Cgthree): number {
	let hash = 0x811c9dc5;
	const v = fb.vram;
	for (let i = 0; i < v.length; i++) hash = Math.imul(hash ^ v[i]!, 0x01000193);
	return hash >>> 0;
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
	/** Titan on the machine's network: the device and port `titan` (TitanConsole). */
	titan?: TitanConsole;
	/** The port the machine's SimCitys dial, Titan's 7777: the port `simcity`, what they say, and lines to SimCity for X11. */
	simcities?: SimCityPort;
	/**
	 * The room the machine's fleet is in: `event: [room, leave, P]` takes player P's trunks down, as closing their tab does;
	 * `event: [room, quiet]` has the adapter acknowledge what this machine sends a player who left (Adapter.quiet).
	 */
	room?: { leave: (player: number) => void; quiet: () => void };
	/**
	 * The CD-ROM drive: `event: [cdrom, insert, IMAGE]` puts in another disc, an ISO in the work
	 * directory; `event: [cdrom, eject]` takes it out. The next command reads the change.
	 */
	cdrom?: { insert: (image: string) => void; eject: () => void };
}

/** Wakes at cycles, once each, so a machine idling does not run past them. */
function waker(m: Sun4c): (t: number) => void {
	const armed = new Set<number>();
	return (t) => {
		const cycle = Math.ceil(t);
		if (armed.has(cycle) || cycle <= m.cpu.cycles) return;
		if (armed.size > 64) armed.clear();
		armed.add(cycle);
		m.schedule(cycle, () => {});
	};
}

/**
 * Keys for text: {stop-a} is L1-A, {Name} the key with that KeyboardEvent.code, {A+B} B typed
 * with A held (as {MetaLeft+KeyX}), and \r \n as typed. Braces around anything else are typed
 * as they are, so Tcl's {list} and C's {x} survive. One key every 15 ms, when the keyboard has
 * sent the last.
 */
export class SunKeys implements KeyDriver {
	private events: [code: number, down: boolean][] = [];
	private next = 0;
	constructor(
		private readonly m: Sun4c,
		private readonly keyboard: SunKeyboard,
		private readonly wake: (t: number) => void,
	) {}

	type(text: string): void {
		const ev = this.events;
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

	/** A key code, down or up, as a `sun-type5` event would send it. */
	key(code: number, down: boolean): void {
		this.events.push([code, down]);
	}

	busy(): boolean {
		return this.events.length > 0;
	}

	pump(): void {
		if (!this.events.length) return;
		const cycles = this.m.cpu.cycles;
		if (this.keyboard.queue.length) this.wake(cycles + SECOND * 0.01);
		else if (cycles >= this.next) {
			const [code, down] = this.events.shift()!;
			if (down) this.keyboard.keyDown(code);
			else this.keyboard.keyUp(code);
			this.next = cycles + SECOND * 0.015;
		}
		if (this.events.length) this.wake(this.next);
	}
}

/** The Sun mouse moved in steps: a step each 8 ms, 10 ms for fast ones; a button each 100 ms. */
export class SunPointer implements PointerDriver {
	private steps: (["move", number, number, number] | ["down" | "up", number] | ["settle"])[] = [];
	private next = 0;
	constructor(
		private readonly m: Sun4c,
		private readonly mouse: SunMouse,
		private readonly wake: (t: number) => void,
	) {}

	move(dx: number, dy: number, px: number): void {
		const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / px));
		let x = 0;
		let y = 0;
		for (let k = 1; k <= n; k++) {
			const nx = Math.round((dx * k) / n);
			const ny = Math.round((dy * k) / n);
			this.steps.push(["move", nx - x, ny - y, px]);
			x = nx;
			y = ny;
		}
	}

	button(n: number, down: boolean): void {
		this.steps.push([down ? "down" : "up", n]);
	}

	/**
	 * Sends the cursor to a corner it stops in, and believes it there: the top left one, or with a
	 * desktop the top right corner of its last screen, pushing twice past the width of all of them:
	 * after a resume OpenWindows on two screens dropped most of the first push, 6,000 pixels of
	 * 6,600, and none of the second, and NeWS 1.1 just started kept 432 of the first 2,000. Then
	 * it waits for the mouse to send all of it, since a step that went out first would cancel some
	 * of what the edge stops.
	 */
	home(width: number | null): Point {
		let at: Point;
		if (width === null) {
			for (let k = 0; k < 2; k++) this.move(-2000, -2000, 4);
			at = [0, 0];
		} else {
			for (let k = 0; k < 2; k++) this.move(width * 2 + 2000, -3000, 16);
			at = [width - 1, 0];
		}
		this.steps.push(["settle"]);
		return at;
	}

	busy(): boolean {
		return this.steps.length > 0;
	}

	pump(): void {
		const cycles = this.m.cpu.cycles;
		if (this.steps.length && cycles >= this.next) {
			const s = this.steps[0]!;
			if (s[0] === "settle") {
				if (!this.mouse.moving) this.steps.shift();
				this.next = cycles + SECOND * 0.01;
			} else {
				this.steps.shift();
				if (s[0] === "move") this.mouse.move(s[1], s[2]);
				else this.mouse.button(s[1], s[0] === "down");
				this.next = cycles + SECOND * (s[0] !== "move" ? 0.1 : s[3] > 1 ? 0.01 : 0.008);
			}
		}
		if (this.steps.length) this.wake(Math.max(this.next, cycles + 1));
	}
}

/** A frame buffer as a program's screen. */
export const sunScreen = (fb: Bwtwo | Cgthree): Screen => ({ width: BW2_WIDTH, height: BW2_HEIGHT, picture: () => screenPicture(fb), stamp: () => vramHash(fb) });

/** The SPARCstation as a program's machine. */
export function sunAdapter(host: RecipeHost): MachineAdapter {
	const { m } = host;
	const wake = waker(m);
	const keys = host.keyboard ? new SunKeys(m, host.keyboard, wake) : null;
	const pointer = host.mouse ? new SunPointer(m, host.mouse, wake) : null;
	const port = (p: "a" | "b"): Port => ({ text: () => host.console?.(p) ?? "", send: (t) => host.serial?.(t, p) });
	return {
		name: "the SPARCstation",
		now: () => m.cpu.cycles,
		hz: SECOND,
		wake,
		screens: host.screens.map(sunScreen),
		...(host.desktop ? { desktop: host.desktop } : {}),
		templates: host.templates,
		ports: { a: port("a"), b: port("b"), ...(host.titan ? { titan: { text: () => host.titan!.text(), send: (t: string) => host.titan!.send(t) } } : {}), ...(host.simcities ? { simcity: { text: () => host.simcities!.text(), send: (t: string) => host.simcities!.line("x11").write(t) } } : {}) },
		defaultPort: "a",
		keys,
		pointer,
		devices: {
			...(keys ? { kbd: { event: (kind, args) => (kind === "text" ? keys.type(String(args[0])) : (kind === "down" || kind === "up") && keys.key(Number(args[0]), kind === "down")) } } : {}),
			...(host.titan ? { titan: { event: (kind: string, args: (string | number)[]) => host.titan!.event(kind, args) } } : {}),
			...(host.simcities ? { simcity: simcityDevice(host.simcities) } : {}),
			...(host.cdrom ? { cdrom: { event: (kind: string, args: (string | number)[]) => (kind === "insert" ? host.cdrom!.insert(String(args[0])) : kind === "eject" && host.cdrom!.eject()) } } : {}),
			...(host.room ? { room: { event: (kind: string, args: (string | number)[]) => (kind === "leave" ? host.room!.leave(Number(args[0])) : kind === "quiet" && host.room!.quiet()) } } : {}),
			...(pointer ? { mouse: { event: (kind, args) => (kind === "move" ? pointer.move(Number(args[0]), Number(args[1]), 1) : kind === "button" && pointer.button(Number(args[0]), !!Number(args[1]))) } } : {}),
		},
		...(host.shot ? { shot: host.shot } : {}),
		...(host.save ? { save: host.save } : {}),
		...(host.say ? { say: host.say } : {}),
		...(host.log ? { log: host.log } : {}),
		...(host.now ? { wall: host.now } : {}),
	};
}

/**
 * SimCity for X11 as a recipe's device, through the port it dials, with what happens noted in
 * the port's text:
 *
 *   event: [simcity, save]         SimCity saves the city and sends it: "saved N bytes"
 *   event: [simcity, load, NAME]   sends the city saved last back, as NAME: "loaded NAME"
 */
function simcityDevice(port: SimCityPort): { event: (kind: string, args: (string | number)[]) => void } {
	let saved: Uint8Array | null = null;
	const failed = (e: Error) => port.note(`simcity error: ${e.message}`);
	return {
		event: (kind, args) => {
			const city = port.city("x11");
			if (kind === "save")
				city.save().then((bytes) => {
					saved = bytes;
					port.note(`saved ${bytes.length} bytes`);
				}, failed);
			else if (kind === "load") {
				if (!saved) return port.note("simcity error: nothing saved to load");
				city.load(saved, String(args[0] ?? "city")).then((name) => port.note(`loaded ${name}`), failed);
			} else port.note(`simcity: no ${kind}`);
		},
	};
}

/** A program played on a SPARCstation, as `sparc-recipe.mjs` and the page drive it. */
export class RecipePlayer extends ProgramPlayer {
	constructor(host: RecipeHost, ops: Op[], from = 0) {
		super(sunAdapter(host), ops, from);
	}
}
