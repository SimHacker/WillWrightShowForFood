/**
 * Input devices as data (INPUT-PROFILES.md, "Devices"): keyboards with their keys and layout,
 * pointers with their buttons and wheels, and the other devices a machine or a person has. The
 * same description drives the emulator's side of the device and the page's picture of it.
 */
import { isMap, type Library, type Spec } from "./library.js";

export type KeyRole = "character" | "modifier" | "lock" | "function" | "command" | "edit" | "keypad" | "control" | "system";

export interface Key {
	id: string;
	/** What is printed on the cap. */
	legend: string;
	/** With Shift, for a key that prints two characters. */
	shifted?: string;
	/** What the device sends for it: a scan code, a character code, a key number. */
	code: number;
	role: KeyRole;
	/** On a page's picture of the keyboard, the key stays down until the next key. */
	sticky?: boolean;
	/** A light on the key, by its bit in the device's light register. */
	light?: number;
	about?: string;
}

/** A key placed on a keyboard's grid: column and row from 1, width and height in the layout's units. */
export interface PlacedKey extends Key {
	col: number;
	row: number;
	w: number;
	h: number;
}

export interface Keyboard extends Spec {
	id: string;
	kind: "keyboard";
	name?: string;
	keys: Record<string, Key>;
	/** Rows of `Id`, `Id/w`, `Id/wxh` and `gap/w`; widths in `unit`s, 4 to a key unless said. */
	rows?: string[][];
	/** Rows that a picture leaves a line of space above, by index. */
	breaks?: number[];
}

export interface Button {
	id: string;
	/** Its number on the device: the Sun mouse's 0 to 2, the browser's MouseEvent.button. */
	n: number;
	legend?: string;
	about?: string;
}

export interface Pointer extends Spec {
	id: string;
	kind: "pointer";
	name?: string;
	/** relative (a mouse), absolute (a pen, a tablet, a touch), or both. */
	motion?: "relative" | "absolute";
	buttons: Record<string, Button>;
	wheels?: Record<string, { axis: "x" | "y" | "zoom"; notched?: boolean; about?: string }>;
	gestures?: string[];
}

export type Device = Keyboard | Pointer | (Spec & { id: string; kind: string });

/** A device by id with its ancestors merged in, each key and button given its id. */
export function device(lib: Library, id: string): Device {
	const spec = lib.resolve(id);
	const kind = String(spec.kind ?? "");
	if (kind === "keyboard") {
		const keys: Record<string, Key> = {};
		for (const [k, v] of Object.entries(isMap(spec.keys) ? spec.keys : {})) if (isMap(v)) keys[k] = { ...(v as unknown as Key), id: k };
		return { ...spec, id, kind, keys } as Keyboard;
	}
	if (kind === "pointer") {
		const buttons: Record<string, Button> = {};
		for (const [k, v] of Object.entries(isMap(spec.buttons) ? spec.buttons : {})) if (isMap(v)) buttons[k] = { ...(v as unknown as Button), id: k };
		return { ...spec, id, kind, buttons } as Pointer;
	}
	return { ...spec, id, kind };
}

export const isKeyboard = (d: Device | undefined): d is Keyboard => d?.kind === "keyboard";
export const isPointer = (d: Device | undefined): d is Pointer => d?.kind === "pointer";

/** One item of a layout row: `KeyA`, `Tab/6`, `NumpadAdd/4x2`, `gap/2`. */
export function parseItem(item: string): { id: string; w: number; h: number } {
	const m = /^([^/]+)(?:\/(\d+)(?:x(\d+))?)?$/.exec(item.trim());
	if (!m) throw new Error(`bad layout item ${item}`);
	return { id: m[1]!, w: m[2] ? Number(m[2]) : 4, h: m[3] ? Number(m[3]) : 1 };
}

/**
 * The keyboard's keys on a grid, for a picture of it. Row r is grid row r + 1, plus one for each
 * break above it. A layout item naming no key is reported, not drawn.
 */
export function layout(kb: Keyboard): { keys: PlacedKey[]; problems: string[] } {
	const keys: PlacedKey[] = [];
	const problems: string[] = [];
	const breaks = new Set(kb.breaks ?? []);
	let gridRow = 1;
	(kb.rows ?? []).forEach((row, r) => {
		if (r > 0) gridRow += breaks.has(r) ? 2 : 1;
		let col = 1;
		for (const item of row) {
			const { id, w, h } = parseItem(item);
			if (id !== "gap") {
				const key = kb.keys[id];
				if (key) keys.push({ ...key, col, row: gridRow, w, h });
				else problems.push(`${kb.id}: the layout names ${id}, which is not one of its keys`);
			}
			col += w;
		}
	});
	return { keys, problems };
}

/** The key that sends `code`. */
export function keyByCode(kb: Keyboard, code: number): Key | undefined {
	return Object.values(kb.keys).find((k) => k.code === code);
}
