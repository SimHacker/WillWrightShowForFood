// The Sun Type 5 keyboard and the Sun mouse, as MAME's HLE devices (bus/sunkbd/hlekbd.cpp and
// bus/sunmouse/hlemouse.cpp) behave on the wire. Both talk to the keyboard SCC at 1200 baud: the
// keyboard on channel A in both directions, the mouse on channel B, sending only. The board takes
// bytes from `queue` one character time apart.

export interface SerialDevice {
	/** Bytes waiting to go to the host. */
	readonly queue: number[];
	/** Called when bytes are added to an empty queue. */
	onQueue: () => void;
	/** Called when the host has taken the last queued byte. */
	drained?(): void;
}

const CMD_RESET = 0x01;
const CMD_BELL_ON = 0x02;
const CMD_BELL_OFF = 0x03;
const CMD_CLICK_ON = 0x0a;
const CMD_CLICK_OFF = 0x0b;
const CMD_LED = 0x0e;
const CMD_LAYOUT = 0x0f;

export class SunKeyboard implements SerialDevice {
	readonly queue: number[] = [];
	onQueue: () => void = () => {};
	/** The identification byte after a self test: 4 for Types 4 and 5. */
	ident = 0x04;
	/** The layout switches as the layout response reports them: 0x21 is the Type 5 U.S.A. layout. */
	layout = 0x21;
	leds = 0;
	bell = false;
	click = false;
	private down = new Set<number>();
	private ledNext = false;

	/** Power-on: the self-test response. */
	reset(): void {
		this.down.clear();
		this.ledNext = false;
		this.click = false;
		this.bell = false;
		this.send(0xff, this.ident, 0x7f);
	}

	/** A byte from the host. */
	receive(byte: number): void {
		if (this.ledNext) {
			this.leds = byte & 0x1f;
			this.ledNext = false;
			return;
		}
		switch (byte) {
			case CMD_RESET: return this.reset();
			case CMD_BELL_ON: this.bell = true; return;
			case CMD_BELL_OFF: this.bell = false; return;
			case CMD_CLICK_ON: this.click = true; return;
			case CMD_CLICK_OFF: this.click = false; return;
			case CMD_LED: this.ledNext = true; return;
			case CMD_LAYOUT: return this.send(0xfe, this.layout & 0x3f);
		}
	}

	keyDown(code: number): void {
		if (this.down.has(code)) return;
		this.down.add(code);
		this.send(code & 0x7f);
	}

	keyUp(code: number): void {
		if (!this.down.delete(code)) return;
		this.send(0x80 | (code & 0x7f));
		if (!this.down.size) this.send(0x7f);
	}

	/** Releases every key held, as on losing focus. */
	allUp(): void {
		for (const code of [...this.down]) this.keyUp(code);
	}

	/** The queue and the keys held, for a snapshot. */
	state(): KeyboardState {
		return {
			queue: [...this.queue], ident: this.ident, layout: this.layout, leds: this.leds,
			bell: this.bell, click: this.click, down: [...this.down], ledNext: this.ledNext,
		};
	}

	/** Puts back what `state` saved. Does not tell the host the queue changed. */
	setState(s: KeyboardState): void {
		this.queue.splice(0, this.queue.length, ...s.queue);
		this.ident = s.ident;
		this.layout = s.layout;
		this.leds = s.leds;
		this.bell = s.bell;
		this.click = s.click;
		this.down = new Set(s.down);
		this.ledNext = s.ledNext;
	}

	private send(...bytes: number[]): void {
		const was = this.queue.length;
		this.queue.push(...bytes);
		if (!was) this.onQueue();
	}
}

/** What `SunKeyboard.state` saves. */
export interface KeyboardState {
	queue: number[];
	ident: number;
	layout: number;
	leds: number;
	bell: boolean;
	click: boolean;
	down: number[];
	ledNext: boolean;
}

/** What `SunMouse.state` saves. */
export interface MouseState {
	queue: number[];
	buttons: number;
	sent: number;
	dx: number;
	dy: number;
}

/** The Mouse Systems five-byte packets of the Sun mouse: buttons, then two pairs of deltas. */
export class SunMouse implements SerialDevice {
	readonly queue: number[] = [];
	onQueue: () => void = () => {};
	/** Left, middle, right: bits 2, 1, 0, set while pressed. */
	private buttons = 0;
	private sent = 0;
	private dx = 0;
	private dy = 0;

	/** Motion in screen pixels, y down. */
	move(dx: number, dy: number): void {
		this.dx += dx;
		this.dy -= dy;
		this.kick();
	}

	/** Button 0 is left, 1 middle, 2 right. */
	button(n: number, down: boolean): void {
		const bit = 4 >> n;
		this.buttons = down ? this.buttons | bit : this.buttons & ~bit;
		this.kick();
	}

	drained(): void {
		this.kick();
	}

	private take(axis: "dx" | "dy"): number {
		const v = Math.max(-127, Math.min(127, this[axis]));
		this[axis] -= v;
		return v & 0xff;
	}

	/** The queue and the motion still to send, for a snapshot. */
	state(): MouseState {
		return { queue: [...this.queue], buttons: this.buttons, sent: this.sent, dx: this.dx, dy: this.dy };
	}

	/** Puts back what `state` saved. */
	setState(s: MouseState): void {
		this.queue.splice(0, this.queue.length, ...s.queue);
		this.buttons = s.buttons;
		this.sent = s.sent;
		this.dx = s.dx;
		this.dy = s.dy;
	}

	/** Motion or a packet still to go. */
	get moving(): boolean {
		return this.queue.length > 0 || this.dx !== 0 || this.dy !== 0;
	}

	/**
	 * SunOS 4.1.3 under OpenWindows moves the cursor by the first delta pair of a packet and not
	 * the second: 200 pixels in one packet, sent as 127 and 73, moved it 127. So all the motion
	 * goes in the first pair, and what is over 127 waits for the next packet.
	 */
	private kick(): void {
		if (this.queue.length || (!this.dx && !this.dy && this.buttons === this.sent)) return;
		this.sent = this.buttons;
		const x1 = this.take("dx");
		const y1 = this.take("dy");
		this.queue.push(0x80 | (~this.buttons & 7), x1, y1, 0, 0);
		this.onQueue();
	}
}

/** Type 5 scan codes by KeyboardEvent.code. */
export const TYPE5_CODES: Record<string, number> = {
	Escape: 0x1d, F1: 0x05, F2: 0x06, F3: 0x08, F4: 0x0a, F5: 0x0c, F6: 0x0e, F7: 0x10, F8: 0x11,
	F9: 0x12, F10: 0x07, F11: 0x09, F12: 0x0b, PrintScreen: 0x16, ScrollLock: 0x17, Pause: 0x15,
	Backquote: 0x2a, Digit1: 0x1e, Digit2: 0x1f, Digit3: 0x20, Digit4: 0x21, Digit5: 0x22,
	Digit6: 0x23, Digit7: 0x24, Digit8: 0x25, Digit9: 0x26, Digit0: 0x27, Minus: 0x28, Equal: 0x29,
	// Host Delete. The browser reports that key as Backspace. SunOS erases with DEL, scan code 0x42.
	Backspace: 0x42, Tab: 0x35, KeyQ: 0x36, KeyW: 0x37, KeyE: 0x38, KeyR: 0x39, KeyT: 0x3a,
	KeyY: 0x3b, KeyU: 0x3c, KeyI: 0x3d, KeyO: 0x3e, KeyP: 0x3f, BracketLeft: 0x40,
	BracketRight: 0x41, Backslash: 0x58, CapsLock: 0x77, KeyA: 0x4d, KeyS: 0x4e, KeyD: 0x4f,
	KeyF: 0x50, KeyG: 0x51, KeyH: 0x52, KeyJ: 0x53, KeyK: 0x54, KeyL: 0x55, Semicolon: 0x56,
	Quote: 0x57, Enter: 0x59, ShiftLeft: 0x63, KeyZ: 0x64, KeyX: 0x65, KeyC: 0x66, KeyV: 0x67,
	KeyB: 0x68, KeyN: 0x69, KeyM: 0x6a, Comma: 0x6b, Period: 0x6c, Slash: 0x6d, ShiftRight: 0x6e,
	ControlLeft: 0x4c, ControlRight: 0x4c, AltLeft: 0x13, MetaLeft: 0x78, Space: 0x79,
	MetaRight: 0x7a, AltRight: 0x0d, ContextMenu: 0x43, Insert: 0x2c, Home: 0x34, PageUp: 0x60,
	Delete: 0x42, End: 0x4a, PageDown: 0x7b, ArrowUp: 0x14, ArrowLeft: 0x18, ArrowDown: 0x1b,
	ArrowRight: 0x1c, NumLock: 0x62, NumpadDivide: 0x2e, NumpadMultiply: 0x2f,
	NumpadSubtract: 0x47, Numpad7: 0x44, Numpad8: 0x45, Numpad9: 0x46, NumpadAdd: 0x7d,
	Numpad4: 0x5b, Numpad5: 0x5c, Numpad6: 0x5d, Numpad1: 0x70, Numpad2: 0x71, Numpad3: 0x72,
	NumpadEnter: 0x5a, Numpad0: 0x5e, NumpadDecimal: 0x32,
	// The left function keys, Stop to Cut, and Help.
	Stop: 0x01, Again: 0x03, Props: 0x19, Undo: 0x1a, Front: 0x31, Copy: 0x33, Open: 0x48,
	Paste: 0x49, Find: 0x5f, Cut: 0x61, Help: 0x76,
};

export const SHIFT = 0x63;
export const CONTROL = 0x4c;

const UNSHIFTED = "`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./";
const SHIFTED = '~!@#$%^&*()_+QWERTYUIOP{}|ASDFGHJKL:"ZXCVBNM<>?';
const ROW_CODES = [
	0x2a, 0x1e, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x29,
	0x36, 0x37, 0x38, 0x39, 0x3a, 0x3b, 0x3c, 0x3d, 0x3e, 0x3f, 0x40, 0x41, 0x58,
	0x4d, 0x4e, 0x4f, 0x50, 0x51, 0x52, 0x53, 0x54, 0x55, 0x56, 0x57,
	0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x6b, 0x6c, 0x6d,
];

/**
 * The keys to press for a character of text: the scan code and whether it needs Shift or Control.
 * Null for characters the keyboard has no key for.
 */
export function keyForChar(ch: string): { code: number; shift: boolean; control: boolean } | null {
	if (ch === " ") return { code: 0x79, shift: false, control: false };
	if (ch === "\r" || ch === "\n") return { code: 0x59, shift: false, control: false };
	if (ch === "\t") return { code: 0x35, shift: false, control: false };
	if (ch === "\b") return { code: 0x2b, shift: false, control: false };
	if (ch === "\x7f") return { code: 0x42, shift: false, control: false };
	if (ch === "\x1b") return { code: 0x1d, shift: false, control: false };
	let i = UNSHIFTED.indexOf(ch);
	if (i >= 0) return { code: ROW_CODES[i]!, shift: false, control: false };
	i = SHIFTED.indexOf(ch);
	if (i >= 0) return { code: ROW_CODES[i]!, shift: true, control: false };
	const c = ch.charCodeAt(0);
	if (c >= 1 && c <= 26) return { code: ROW_CODES[UNSHIFTED.indexOf(String.fromCharCode(c + 96))]!, shift: false, control: true };
	return null;
}
