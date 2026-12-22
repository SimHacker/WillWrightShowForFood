/**
 * What plugs the mouse and keyset into a machine. The devices know nothing of machines: a machine
 * gives this file its port, saying how it takes characters and motion.
 */
import type { Keyboard } from "../input/devices.js";
import type { Command, Stroke } from "./keyset.js";
import { LEFT, MIDDLE, RIGHT } from "./keyset.js";

export interface Port {
	/** The machine or the program, for people. */
	name: string;
	/** Characters, as its keyboard would send them. */
	type?: (text: string) => void;
	/** It has no lower case, so letters go as capitals. */
	capitals?: boolean;
	/** What its programs take for the card's commands. Missing ones use COMMANDS. */
	commands?: Partial<Record<Command, string>>;
	/** Relative motion in its own pixels, y down. */
	move?: (dx: number, dy: number) => void;
	/** Its pixels for a whole turn from stop to stop of the mouse's wheels. */
	span?: { x: number; y: number };
	/** Where the two potentiometers are, 0 to 1, y away from the hand: for a machine with paddles. */
	aim?: (x: number, y: number) => void;
	/** Its mouse buttons, or a pen's tip: 0 left, 1 middle, 2 right. */
	button?: (n: number, down: boolean) => void;
}

/** The commands as most programs take them: delete, delete a word, delete the line, done. */
export const COMMANDS: Record<Command, string> = {
	BC: "\x7f",
	BW: "\x17",
	CD: "\x15",
	OK: "\r",
	RC: "",
	ESC: "\x1b",
};

/** The characters a stroke sends to a port: none for what only NLS reads. */
export function textFor(stroke: Stroke, port: Port): string {
	if (stroke.kind === "command") return port.commands?.[stroke.command] ?? COMMANDS[stroke.command];
	if (stroke.kind !== "text") return "";
	return port.capitals ? stroke.text.toUpperCase() : stroke.text;
}

/** Potentiometer motion in a port's pixels. The part of a pixel left over goes with the next move. */
export class Carry {
	#x = 0;
	#y = 0;

	take(dx: number, dy: number, span: { x: number; y: number }): { dx: number; dy: number } {
		this.#x += dx * span.x;
		this.#y -= dy * span.y;
		const out = { dx: Math.trunc(this.#x), dy: Math.trunc(this.#y) };
		this.#x -= out.dx;
		this.#y -= out.dy;
		return out;
	}
}

/** A button's number on a port, from its bit on the mouse. */
export const buttonNumber = (bit: number): number => (bit === LEFT ? 0 : bit === MIDDLE ? 1 : bit === RIGHT ? 2 : -1);

const NAMED: Record<string, string> = { "\r": "Enter", "\t": "Tab", "\x1b": "Escape", "\x7f": "Delete", "\b": "Backspace", " ": "Space" };

/** The keys of a keyboard, down and up, that type some text. A character it has no key for is left out. */
export function strikes(kb: Keyboard, text: string): { code: number; down: boolean }[] {
	const out: { code: number; down: boolean }[] = [];
	const tap = (code: number, ...held: (number | undefined)[]) => {
		const mods = held.filter((c) => c !== undefined);
		for (const c of mods) out.push({ code: c, down: true });
		out.push({ code, down: true }, { code, down: false });
		for (const c of mods.reverse()) out.push({ code: c, down: false });
	};
	const keys = Object.values(kb.keys).filter((k) => k.role === "character");
	const shift = kb.keys["ShiftLeft"]?.code;
	for (const ch of text) {
		const named = kb.keys[NAMED[ch] ?? ""] ?? (ch === "\x7f" ? kb.keys["Backspace"] : undefined);
		if (named) {
			tap(named.code);
			continue;
		}
		const at = ch.charCodeAt(0);
		if (at < 32) {
			const key = keys.find((k) => k.legend === String.fromCharCode(at + 64));
			if (key) tap(key.code, kb.keys["ControlLeft"]?.code);
			continue;
		}
		const letter = /[a-z]/i.test(ch);
		const plain = keys.find((k) => k.legend === (letter ? ch.toUpperCase() : ch));
		const shifted = keys.find((k) => k.shifted === ch);
		if (plain) tap(plain.code, letter && ch !== ch.toLowerCase() ? shift : undefined);
		else if (shifted) tap(shifted.code, shift);
	}
	return out;
}
