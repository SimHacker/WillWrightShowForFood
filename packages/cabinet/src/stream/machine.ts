import type { Picture } from "../angel/png.js";
import type { Point, Rect } from "../angel/picture.js";
import type { Bindings } from "@micropolis/stream";

/**
 * What a program needs of a machine, whichever it is: a clock, screens to look at, ports to
 * read and write, a keyboard and a pointer to drive at the machine's own pace, and devices to
 * send events to. One adapter per machine (the SPARCstation's is in sparc/recipe.ts); the
 * program player, the expect engine and the stream player are the same for all.
 */

export interface Screen {
	readonly width: number;
	readonly height: number;
	/** The screen as RGBA. */
	picture(): Picture;
	/** A number that changes when the screen does, cheaper than a picture: a hash of its memory. */
	stamp(): number;
}

/** A character line in and out: a serial port, a console, a teletype. */
export interface Port {
	/** Everything it has printed so far. */
	text(): string;
	/** Characters to its receiver; `{break}` is a BREAK where the port has one. */
	send?(text: string): void;
}

/**
 * Types text at the keyboard's pace. `pump` feeds what is due and asks for a wake when more is
 * queued; `busy` says whether any is, without feeding.
 */
export interface KeyDriver {
	type(text: string): void;
	pump(): void;
	busy(): boolean;
}

/** Moves a relative pointer at its pace: steps of `px` pixels, buttons, and a corner it stops in. */
export interface PointerDriver {
	move(dx: number, dy: number, px: number): void;
	button(n: number, down: boolean): void;
	/** Pushes to a corner it stops in, and says where the cursor now is, on a desktop `width` wide or on one screen. */
	home(width: number | null): Point;
	pump(): void;
	busy(): boolean;
}

export interface MachineAdapter {
	readonly name: string;
	/** Machine time in ticks, and ticks a second. */
	now(): number;
	readonly hz: number;
	/** Be polled again by tick `t`, so a machine idling does not run past it. */
	wake(t: number): void;
	/** By number from 1. */
	screens: Screen[];
	/** Screens one window system runs on side by side, left to right. */
	desktop?: number[];
	/** The pictures that `see` waits look for, by name. */
	templates: Map<string, Picture>;
	ports: Record<string, Port>;
	/** The port a step means when it names none. */
	defaultPort?: string;
	keys?: KeyDriver | null;
	pointer?: PointerDriver | null;
	/** Devices by name, for `event` steps and streams. */
	devices?: Bindings;
	shot?: (name: string, screen: number | null, rect: Rect | null) => void | Promise<void>;
	save?: (name: string) => void | Promise<void>;
	say?: (text: string) => void;
	log?: (text: string) => void;
	/** Wall clock in milliseconds, for laps. */
	wall?: () => number;
}
