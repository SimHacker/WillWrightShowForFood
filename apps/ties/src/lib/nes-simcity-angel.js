/**
 * NES SimCity's screen angel: it types for you on the game's own keyboards. When the game asks
 * for your city's name or your favorite word, it puts up its grid of letters and a hand you steer
 * with the pad, a letter at a time. The angel gives you a text field instead: each character typed
 * there it finds on the grid, puts the hand straight on it, and presses A; Backspace is the grid's
 * arrow key and Return its END.
 *
 * What it reads and writes, from the game's RAM, as recovered from the program
 * (packages/cabinet/cartridges/simcity-nes/disassembly) and checked on the running prototype:
 *
 *   $059C  the setup screen showing: 2 is a name being typed
 *   $06DE  which name: 0 the city's, 1 the favorite word
 *   $06D2  $06D3  the hand's column (0–11) and row (0–3) on the grid
 *
 * The hand's place on the screen ($06CC, $06CE) the game works out from those every frame.
 */

export const SETUP_SCREEN = 0x59c;
export const NAME_SCREEN = 2;
export const WHICH_NAME = 0x6de;
export const HAND_COLUMN = 0x6d2;
export const HAND_ROW = 0x6d3;

/** The grid, as the game's own table has it: a character, or a key's name. */
const GRID = [
	['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'BACK', 'CLEAR'],
	['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', null, ' '],
	['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ':', null, null],
	['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '-', null, 'END']
];
/** Where each key is: [column, row]. */
const AT = new Map(GRID.flatMap((row, r) => row.map((k, c) => /** @type {[string | null, [number, number]]} */ ([k, [c, r]])).filter(([k]) => k)));

/** The prompt for the name being asked. @param {number} which */
export const promptFor = (which) => (which === 1 ? 'Your favorite word (it names your sister city)' : "Your city's name");

/** A key the grid has for a typed character, or null. @param {string} ch */
export function keyFor(ch) {
	const k = ch === '\b' ? 'BACK' : ch === '\n' || ch === '\r' ? 'END' : ch.toUpperCase();
	return AT.has(k) ? k : null;
}

/**
 * The key under a point of the screen (256 × 240), or null: the keys are 16 pixels apart from (31,
 * 132), and END and the space bar are double width at the right.
 * @param {number} x @param {number} y
 */
export function keyAt(x, y) {
	const c = Math.floor((x - 30) / 16);
	const r = Math.floor((y - 132) / 16);
	if (c < 0 || c > 11 || r < 0 || r > 3) return null;
	if (c >= 10 && r >= 2) return 'END';
	if (c >= 10 && r === 1) return ' ';
	return GRID[r]?.[c] ?? null;
}

export class NameAngel {
	/** Keys to press, in order. @type {string[]} */
	queue = [];
	/** The press under way: the frames left holding A, then the frames left let go. */
	private_hold = 0;
	private_gap = 0;

	/** @param {Uint8Array} ram The NES's 2K of RAM. */
	asking(ram) {
		return ram[SETUP_SCREEN] === NAME_SCREEN;
	}

	/** @param {Uint8Array} ram */
	which(ram) {
		return ram[WHICH_NAME] ?? 0;
	}

	/** @param {string} text */
	type(text) {
		for (const ch of text) {
			const k = keyFor(ch);
			if (k) this.queue.push(k);
		}
	}

	/** A key itself, by its name on the grid. @param {string} k */
	press(k) {
		if (AT.has(k)) this.queue.push(k);
	}

	get busy() {
		return this.queue.length > 0 || this.private_hold > 0 || this.private_gap > 0;
	}

	/**
	 * Between frames: the buttons the angel holds this frame, or -1 to leave the controller alone.
	 * `poke` writes the hand's place on the grid before A goes down.
	 * @param {Uint8Array} ram @param {(addr: number, value: number) => void} poke
	 */
	frame(ram, poke) {
		if (!this.asking(ram)) {
			this.queue = [];
			this.private_hold = this.private_gap = 0;
			return -1;
		}
		if (this.private_hold > 0) {
			this.private_hold--;
			return 0x01;
		}
		if (this.private_gap > 0) {
			this.private_gap--;
			return 0;
		}
		const k = this.queue.shift();
		if (!k) return -1;
		const [c, r] = /** @type {[number, number]} */ (AT.get(k));
		poke(HAND_COLUMN, c);
		poke(HAND_ROW, r);
		// A frame with the hand there, three with A down, three let go: the game reads a press once.
		this.private_hold = 3;
		this.private_gap = 3;
		return 0;
	}
}
