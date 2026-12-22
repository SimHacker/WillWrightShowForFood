/**
 * Engelbart's five-key chord keyset, with the mouse's three buttons as its shifts. The codes are
 * from the card SRI gave its users, "Mouse Buttons and Keyset Patterns", ARC 29988, 1 December 1978.
 * https://www.righto.com/2025/03/mother-of-all-demos-usb-keyset-interface.html has a photograph.
 *
 * A chord is a five-bit number, the leftmost key 16 and the rightmost 1: a is 1, z is 26.
 */

/** Mouse buttons as bits, left to right as the card draws them. */
export const LEFT = 4;
export const MIDDLE = 2;
export const RIGHT = 1;

/** The keys, left to right, by the bit each adds to the chord. */
export const KEYS = [16, 8, 4, 2, 1] as const;

export type Command = "CD" | "BC" | "OK" | "BW" | "RC" | "ESC";

/** What a chord means. */
export type Stroke =
	| { kind: "text"; text: string }
	/** A mouse button or two with no keys: Command Delete, Backspace Character, OK, Backspace Word, Replace Character, Escape. */
	| { kind: "command"; command: Command }
	/** A viewspec: how much of a document NLS shows, one letter each. Only NLS reads these. */
	| { kind: "viewspec"; text: string }
	/** Jump to the marker with this name. Only NLS reads these. */
	| { kind: "marker"; text: string }
	| { kind: "none" };

const LOWER = "abcdefghijklmnopqrstuvwxyz,.;? ";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ<>:\\\t";
/** The card's up arrow and left arrow are ASCII 136 and 137, which print as ^ and _ today. */
const FIGURES = "!\"#$%&'()@+-*/^0123456789=[]_\x1b\r";

const ALONE: Partial<Record<number, Command>> = {
	[MIDDLE]: "CD",
	[LEFT]: "BC",
	[RIGHT]: "OK",
	[LEFT | MIDDLE]: "BW",
	[MIDDLE | RIGHT]: "RC",
	[LEFT | RIGHT]: "ESC",
};

/** The stroke for a chord of keys, 0 to 31, struck with these mouse buttons held. */
export function decode(keys: number, buttons = 0): Stroke {
	if (!keys) {
		const command = ALONE[buttons];
		return command ? { kind: "command", command } : { kind: "none" };
	}
	const at = (keys & 31) - 1;
	switch (buttons) {
		case 0:
			return { kind: "text", text: LOWER[at]! };
		case MIDDLE:
			return { kind: "text", text: UPPER[at]! };
		case LEFT:
			return { kind: "text", text: FIGURES[at]! };
		case MIDDLE | RIGHT:
			return { kind: "text", text: String.fromCharCode(LOWER.charCodeAt(at) & 31) };
		case LEFT | MIDDLE:
			return { kind: "viewspec", text: LOWER[at]! };
		case LEFT | MIDDLE | RIGHT:
			return { kind: "viewspec", text: UPPER[at]! };
		case LEFT | RIGHT:
			return { kind: "marker", text: LOWER[at]! };
		default:
			return { kind: "none" };
	}
}

/** The chord that types a character, if one does. */
export function chordFor(char: string): { keys: number; buttons: number } | undefined {
	for (const [table, buttons] of [
		[LOWER, 0],
		[UPPER, MIDDLE],
		[FIGURES, LEFT],
	] as const) {
		const at = table.indexOf(char);
		if (at >= 0) return { keys: at + 1, buttons };
	}
	return undefined;
}

const NAMES: Record<string, string> = { " ": "SP", "\t": "TAB", "\x1b": "ESC", "\r": "RET", "^": "↑", _: "←" };

/** A stroke in a few letters, as the card prints it. */
export function strokeName(s: Stroke): string {
	switch (s.kind) {
		case "text": {
			const c = s.text.charCodeAt(0);
			return NAMES[s.text] ?? (c < 32 ? `^${String.fromCharCode(c + 64)}` : s.text);
		}
		case "command":
			return s.command;
		case "viewspec":
			return `view ${NAMES[s.text] ?? s.text}`;
		case "marker":
			return `mark ${NAMES[s.text] ?? s.text}`;
		default:
			return "";
	}
}

/**
 * The switches of both devices, read together. Keys and buttons add to the chord as they go down,
 * in any order, and it is struck when the last key comes up, so a chord can be felt for. Buttons
 * held on through several chords shift each of them. Buttons pressed and released with no keys are
 * a command.
 */
export class Chorder {
	/** Down now. */
	keys = 0;
	buttons = 0;
	#keys = 0;
	#buttons = 0;
	/** These buttons have shifted a chord, so letting them go is not a command. */
	#spent = false;

	constructor(readonly struck: (stroke: Stroke, keys: number, buttons: number) => void) {}

	/** What letting go now would send. */
	get pending(): Stroke {
		if (!this.#keys && this.#spent) return { kind: "none" };
		return decode(this.#keys, this.#buttons);
	}

	key(bit: number, down: boolean): void {
		if (down) {
			this.keys |= bit;
			this.#keys |= bit;
			this.#buttons |= this.buttons;
			return;
		}
		if (!(this.keys & bit)) return;
		this.keys &= ~bit;
		if (this.keys) return;
		const [keys, buttons] = [this.#keys, this.#buttons];
		this.#keys = 0;
		this.#buttons = this.buttons;
		this.#spent = this.buttons !== 0;
		this.struck(decode(keys, buttons), keys, buttons);
	}

	button(bit: number, down: boolean): void {
		if (down) {
			if (!this.buttons && !this.keys) {
				this.#spent = false;
				this.#buttons = 0;
			}
			this.buttons |= bit;
			this.#buttons |= bit;
			return;
		}
		if (!(this.buttons & bit)) return;
		this.buttons &= ~bit;
		if (this.buttons || this.keys) return;
		const [buttons, spent] = [this.#buttons, this.#spent];
		this.#buttons = 0;
		this.#spent = false;
		if (!spent) this.struck(decode(0, buttons), 0, buttons);
	}

	/** Everything up, nothing sent: the hands have left. */
	release(): void {
		this.keys = this.buttons = this.#keys = this.#buttons = 0;
		this.#spent = false;
	}
}
