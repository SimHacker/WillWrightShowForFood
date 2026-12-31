/**
 * The C64's keyboard: 64 keys in an 8 × 8 matrix that CIA 1 scans. The KERNAL drives one
 * column low at a time on port A and reads the rows on port B; a key pressed joins its column
 * to its row. The table is Commodore's, as every C64 reference prints it: KEYS[column][row].
 */
export const KEYS: readonly (readonly string[])[] = [
	["DEL", "RETURN", "RIGHT", "F7", "F1", "F3", "F5", "DOWN"],
	["3", "W", "A", "4", "Z", "S", "E", "LSHIFT"],
	["5", "R", "D", "6", "C", "F", "T", "X"],
	["7", "Y", "G", "8", "B", "H", "U", "V"],
	["9", "I", "J", "0", "M", "K", "O", "N"],
	["+", "P", "L", "-", ".", ":", "@", ","],
	["£", "*", ";", "HOME", "RSHIFT", "=", "UP-ARROW", "/"],
	["1", "LEFT-ARROW", "CTRL", "2", " ", "C=", "Q", "RUNSTOP"],
];

/** Where each key is: [column, row]. */
export const KEY_AT: ReadonlyMap<string, readonly [number, number]> = new Map(KEYS.flatMap((col, c) => col.map((k, r) => [k, [c, r] as const] as const)));

/** The characters a shifted key types. */
const SHIFTED: Record<string, string> = { "!": "1", '"': "2", "#": "3", $: "4", "%": "5", "&": "6", "'": "7", "(": "8", ")": "9", "<": ",", ">": ".", "?": "/", "[": ":", "]": ";" };

/** The keys to hold for a character: the key, and left shift when it needs one. Unknown characters give none. */
export function keysFor(ch: string): string[] {
	if (ch === "\r" || ch === "\n") return ["RETURN"];
	const up = ch.toUpperCase();
	if (KEY_AT.has(up)) return [up];
	const base = SHIFTED[ch];
	return base ? ["LSHIFT", base] : [];
}

export class Keyboard {
	/** The rows each column has pressed: down[column] has bit row set. */
	readonly down = new Uint8Array(8);
	/** Keys waiting to be typed, each held for a few frames and let go for as many. */
	private queue: string[][] = [];
	private holding: string[] | null = null;
	private frames = 0;

	press(key: string): void {
		const at = KEY_AT.get(key);
		if (at) this.down[at[0]]! |= 1 << at[1];
	}

	release(key: string): void {
		const at = KEY_AT.get(key);
		if (at) this.down[at[0]]! &= ~(1 << at[1]);
	}

	/** Port B as the rows read, for the columns port A drives low. Active low. */
	rows(columnsLow: number): number {
		let rows = 0;
		for (let c = 0; c < 8; c++) if (!(columnsLow & (1 << c))) rows |= this.down[c]!;
		return ~rows & 0xff;
	}

	/** Port A as the columns read back, for the rows port B drives low: the matrix works both ways. */
	columns(rowsLow: number): number {
		let cols = 0;
		for (let c = 0; c < 8; c++) if (this.down[c]! & ~rowsLow & 0xff) cols |= 1 << c;
		return ~cols & 0xff;
	}

	/** Type text as a person would: each key held two frames, then two frames up. */
	type(text: string): void {
		for (const ch of text) {
			const k = keysFor(ch);
			if (k.length) this.queue.push(k);
		}
	}

	get typing(): boolean {
		return this.holding !== null || this.queue.length > 0;
	}

	/** Once a frame. */
	frame(): void {
		if (this.frames > 0) {
			this.frames--;
			return;
		}
		if (this.holding) {
			for (const k of this.holding) this.release(k);
			this.holding = null;
			this.frames = 1;
			return;
		}
		const next = this.queue.shift();
		if (!next) return;
		for (const k of next) this.press(k);
		this.holding = next;
		this.frames = 1;
	}
}
