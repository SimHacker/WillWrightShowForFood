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
 *   $0583  what the game is doing: 0 the title, 1 setting up, 2 the city
 *   $059C  the setup screen showing: 2 is a name being typed
 *   $06DE  which name: 0 the city's, 1 the favorite word
 *   $06D2  $06D3  the hand's column (0–11) and row (0–3) on the grid
 *   $0102  a window open over the city (the strip's menus, the budget, a message)
 *   $00A1  $00A2  that window's cursor, its hand drawn from it (sprite 4, the strip's hand
 *                 staying on the tab as sprites 0 to 3)
 *   $00BA  $00BB  in the city, the hand's x and y + 1 on the screen, and $004F, $0050 where it is drawn
 *
 * The hand's place on the screen ($06CC, $06CE) the game works out from those every frame.
 */

/** What the game is doing: 0 the title and its menu, 1 setting up a city, 2 the city itself. */
export const GAME_STATE = 0x583;
export const IN_CITY = 2;
export const SETUP_SCREEN = 0x59c;
/** In the city, the hand's place: where it is ($BA, $BB is y + 1) and where it is drawn ($4F, $50). */
export const CITY_HAND_X = 0xba;
export const CITY_HAND_Y = 0xbb;
export const CITY_HAND_DRAWN_X = 0x4f;
export const CITY_HAND_DRAWN_Y = 0x50;
/**
 * Is the hand on the screen the city's own? In the city with nothing open over it, sprite 0 is
 * drawn where $4F and $50 say, within a few pixels (on the map it sits 3 left and 4 up); a window with a hand of its own (the budget, a message) puts
 * sprite 0 somewhere else, and then the city's hand is not to be poked.
 * @param {Uint8Array} ram @param {Uint8Array} oam
 */
export function cityHandShown(ram, oam) {
	if (ram[WINDOW_OPEN]) return false;
	return Math.abs((oam[3] ?? 0) - (ram[CITY_HAND_DRAWN_X] ?? 0)) <= 6 && Math.abs((oam[0] ?? 0) - (ram[CITY_HAND_DRAWN_Y] ?? 0)) <= 6;
}

/** The city's map starts this far from the screen's left edge; the tool panel is to its left. */
export const MAP_LEFT = 56;
/** A window open over the city (the strip's menus, the budget, a message): its hand moves with the pad only. */
export const WINDOW_OPEN = 0x102;
/** The power plant chooser's choice: 0 coal, 1 nuclear. Any direction toggles it; A takes it. */
export const POWER_TYPE = 0xc8;
/** That window's own cursor, which its hand (sprite 4) is drawn from, a pixel lower. */
export const WINDOW_HAND_X = 0xa1;
export const WINDOW_HAND_Y = 0xa2;
export const MAP_TOP = 56;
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
		// A frame with the hand there, three with A down, five let go: about six letters a second,
		// quick enough to keep up with typing and slow enough to watch it peck them out.
		this.private_hold = 3;
		this.private_gap = 5;
		return 0;
	}
}

/**
 * Clicking a button on the screen presses it. SimCity's hand is sprite 0 on every screen, the
 * title menu, the setup screens and the game, so the angel steers it there with the pad, a tap at
 * a time, watching where it goes, and presses A when it arrives. A direction that doesn't move it
 * (a menu that only goes up and down) is given up on, so it ends on the nearest option there is.
 */
export class Steer {
	/** Where the hand is going, in screen pixels, or null. @type {{ x: number, y: number } | null} */
	target = null;
	step = 0;
	hold = 0;
	gap = 0;
	/** @type {number} */
	pressing = 0;
	stuck = { x: false, y: false };
	last = { x: 0, y: 0 };
	/** Where the hand was before the last tap, how far from the target it was then, and whether the next tap is the one going back. */
	before = { x: 0, y: 0 };
	back = 0;
	/** The direction tapped last, as pad bits. */
	dir = 0;

	/**
	 * Straight there: the hand's place written into RAM, then A, two frames later, once the game has
	 * drawn it there. For where the game keeps the hand's place as a place (the city).
	 * @param {number} x @param {number} y @param {(addr: number, value: number) => void} poke
	 */
	jump(x, y, poke, { press = true } = {}) {
		this.go(x, y);
		this.noPress = !press;
		const t = /** @type {{ x: number, y: number }} */ (this.target);
		// On the map the game works out the tile under the hand only when the pad moves it: the
		// hand goes one tile short, and one tap right puts it there, the tile with it.
		this.nudge = t.x >= MAP_LEFT && t.y >= MAP_TOP;
		const hx = Math.max(0, Math.min(255, Math.round(t.x) - (this.nudge ? 8 : 0)));
		const hy = Math.max(0, Math.min(238, Math.round(t.y)));
		poke(CITY_HAND_X, hx);
		poke(CITY_HAND_Y, hy + 1);
		poke(CITY_HAND_DRAWN_X, hx);
		poke(CITY_HAND_DRAWN_Y, hy);
		this.pressing = 1;
		this.dir = 0x01;
		this.gap = 2;
		this.hold = 0;
		this.armedPress = true;
	}
	armedPress = false;
	/** A jump that only places the hand, with no A after it. */
	noPress = false;
	/** The last tap is being tried again, held longer. */
	longTap = false;
	/** The tap right that follows a jump onto the map, and A after it. */
	nudge = false;
	afterNudge = false;

	/**
	 * Press buttons once, after `wait` frames: A on a window's item, B to close it.
	 * @param {number} bits @param {number} [wait]
	 */
	press(bits, wait = 2) {
		this.go(0, 0);
		this.pressing = 1;
		this.dir = bits;
		this.gap = wait;
		this.hold = 0;
		this.armedPress = true;
		this.nudge = false;
		this.check = false;
	}
	/** Whether a jump's arrival is to be checked (not for a window's cursor, which is not sprite 0). */
	check = true;

	/** @param {number} x @param {number} y */
	go(x, y) {
		this.check = true;
		this.noPress = false;
		this.armedPress = false;
		this.nudge = this.afterNudge = false;
		// The hand's sprite is placed by its top left, near its fingertip.
		this.target = { x: x - 2, y: y - 2 };
		this.step = 0;
		this.hold = this.gap = this.pressing = 0;
		this.stuck = { x: false, y: false };
		this.dir = 0;
		this.back = 0;
	}

	get busy() {
		return this.target !== null;
	}

	/** Between frames: the buttons to hold, or -1 when not steering. @param {Uint8Array} oam */
	frame(oam) {
		const t = this.target;
		if (!t) return -1;
		if (this.armedPress) {
			// After the jump: wait for the game to draw the hand there, a tap right onto the map's
			// tile if it is one, then A.
			if (this.gap > 0) return this.gap--, 0;
			// Did the hand go there? A window over the city (the budget, a message) has a hand of
			// its own that the poke doesn't move: then steer it there with the pad instead, and
			// press only once it arrives, so a click never presses whatever the hand was pointing at.
			const t = this.target;
			const off = this.nudge ? 8 : 0;
			if (this.check && t && (Math.abs((oam[3] ?? 0) - (t.x - off)) > 12 || Math.abs((oam[0] ?? 0) + 1 - t.y) > 12)) {
				const target = { x: t.x + 2, y: t.y + 2 };
				this.go(target.x, target.y);
				return 0;
			}
			if (this.nudge) {
				this.nudge = false;
				this.hold = 2;
				this.gap = 6;
				this.dir = 0x80;
				this.armedPress = false;
				this.pressing = 0;
				this.afterNudge = true;
				return 0;
			}
			this.armedPress = false;
			if (this.noPress) return (this.target = null), 0;
			this.hold = 3;
			this.gap = 3;
			return 0;
		}
		if (this.hold > 0) return this.hold--, this.dir;
		if (this.gap > 0) return this.gap--, 0;
		if (this.afterNudge) {
			this.afterNudge = false;
			if (this.noPress) return (this.target = null), 0;
			this.pressing = 1;
			this.dir = 0x01;
			this.hold = 3;
			this.gap = 3;
			return 0;
		}
		if (this.pressing) {
			this.target = null;
			return 0;
		}
		const hx = oam[3] ?? 0;
		const hy = (oam[0] ?? 0) + 1;
		const dx = t.x - hx;
		const dy = t.y - hy;
		// The last tap: did it move the hand along its axis at all, and did it carry it past the
		// target? A hand that jumps between buttons (a yes or no) can't land on the click, so past
		// it the axis is done, on whichever side was nearer: one tap back if the side before was.
		// A tap too short to register (a window reads the pad more slowly) is tried again, held longer,
		// before the direction is given up.
		if (this.dir & 0xf0 && hx === this.last.x && hy === this.last.y && !this.longTap) {
			this.longTap = true;
			this.hold = 6;
			this.gap = 4;
			return 0;
		}
		this.longTap = false;
		if (this.dir & 0xc0) {
			const was = t.x - this.last.x;
			if (hx === this.last.x) this.stuck.x = true;
			else if (Math.sign(dx) !== Math.sign(was) && dx !== 0) {
				this.stuck.x = true;
				if (Math.abs(was) < Math.abs(dx) && !this.back) return (this.back = 1), (this.dir = this.dir ^ 0xc0), (this.hold = 2), (this.gap = 3), (this.last = { x: hx, y: hy }), 0;
			}
		}
		if (this.dir & 0x30) {
			const was = t.y - this.last.y;
			if (hy === this.last.y) this.stuck.y = true;
			else if (Math.sign(dy) !== Math.sign(was) && dy !== 0) {
				this.stuck.y = true;
				if (Math.abs(was) < Math.abs(dy) && !this.back) return (this.back = 1), (this.dir = this.dir ^ 0x30), (this.hold = 2), (this.gap = 3), (this.last = { x: hx, y: hy }), 0;
			}
		}
		this.back = 0;
		this.last = { x: hx, y: hy };
		const needX = !this.stuck.x && Math.abs(dx) > 5;
		const needY = !this.stuck.y && Math.abs(dy) > 5;
		if ((!needX && !needY) || ++this.step > 60) {
			// There, or as near as it goes: A.
			this.pressing = 1;
			this.dir = 0x01;
			this.hold = 3;
			this.gap = 3;
			return 0;
		}
		// Right 0x80, Left 0x40, Down 0x20, Up 0x10 in the order the pad shifts them out.
		this.dir = needY && (!needX || Math.abs(dy) >= Math.abs(dx)) ? (dy > 0 ? 0x20 : 0x10) : dx > 0 ? 0x80 : 0x40;
		this.hold = 2;
		this.gap = 3;
		return 0;
	}
}

/**
 * The tool panel on the city screen: fourteen icons in two columns, each 16 pixels square, as the
 * game shows them (their names are the game's own, from the line under the funds when chosen).
 */
const col = (c) => 24 + c * 16;
const row = (r) => 72 + r * 16;
export const TOOLS = {
	bulldoze: { label: 'Bulldoze', about: 'Bull Doze Area, $1', x: col(0), y: row(0) },
	roads: { label: 'Roads', about: 'Build Roads, $10', x: col(1), y: row(0) },
	power: { label: 'Power line', about: 'Build Power Line, $5', x: col(0), y: row(1) },
	transit: { label: 'Mass transit', about: 'Build Mass Transit, $20', x: col(1), y: row(1) },
	park: { label: 'Park', about: 'Build Park, $10', x: col(0), y: row(2) },
	residential: { label: 'Residential', about: 'Zone Residential, $100', x: col(1), y: row(2) },
	commercial: { label: 'Commercial', about: 'Zone Commercial, $100', x: col(0), y: row(3) },
	industrial: { label: 'Industrial', about: 'Zone Industrial, $100', x: col(1), y: row(3) },
	police: { label: 'Police', about: 'Build Police Dept, $500', x: col(0), y: row(4) },
	fire: { label: 'Fire', about: 'Build Fire Dept, $500', x: col(1), y: row(4) },
	stadium: { label: 'Stadium', about: 'Build Stadium, $3000', x: col(0), y: row(5) },
	plant: { label: 'Power plant', about: 'Build Power Plant, $3000', x: col(1), y: row(5) },
	seaport: { label: 'Seaport', about: 'Build SeaPort, $5000', x: col(0), y: row(6) }
};

/** Names worth typing on the name screens: the SimCity cities, and some of their own. */
export const NAMES = {
	/** The scenarios' cities, and some famous ones. The game takes ten letters. */
	cities: ['DULLSVILLE', 'SAN FRAN', 'HAMBURG', 'BERN', 'TOKYO', 'DETROIT', 'BOSTON', 'RIO', 'BERKELEY', 'OAKLAND', 'AMSTERDAM', 'KYOTO'],
	/** The city files that come with Micropolis, by their names. */
	library: ['KOBE', 'YOKOHAMA', 'KOWLOON', 'KAMAKURA', 'SENRI', 'HAIGHT', 'DEADWOOD', 'FINNIGAN', 'JOFFBURG', 'BLUEBIRD', 'HAPPY ISLE', 'WETCITY'],
	/** First names: Will Wright, Jeff Braun of Maxis, Shigeru Miyamoto, Soyo Oka, Fred Haslam of Maxis; and Don, Cassidy and Parker. */
	people: ['WILL', 'JEFF', 'SHIGERU', 'SOYO', 'FRED', 'DON', 'CASSIDY', 'PARKER'],
	own: ['SIMCITY', 'MICROPOLIS']
};

/**
 * Favorite words, eight kinds of eight, for the second name screen: the word names your sister
 * city. Only what the game's grid has: letters, digits, space and : , . - , ten at most.
 */
export const WORDS = [
	{ label: 'Cheats', about: 'Words that did something, in one Sim game or another', words: ['FUND', 'ROSEBUD', 'MOTHERLODE', 'KLAPAUCIUS', 'KACHING', 'PORNTIPS', 'I AM GOD', 'XYZZY'] },
	{ label: 'Sim games', about: 'The rest of the family', words: ['SIMEARTH', 'SIMANT', 'SIMLIFE', 'SIMTOWER', 'SIMFARM', 'SIMCOPTER', 'THE SIMS', 'SPORE'] },
	{ label: 'Maxis', about: 'Llamas, splines and Simlish', words: ['LLAMA', 'RETICULATE', 'SPLINES', 'SIMOLEONS', 'SUL SUL', 'DAG DAG', 'PLUMBOB', 'SIMLISH'] },
	{ label: 'Disasters', about: 'What the city has coming', words: ['GODZILLA', 'TORNADO', 'FLOOD', 'MELTDOWN', 'EARTHQUAKE', 'FIRE', 'UFO', 'MONSTER'] },
	{ label: 'Hacker words', about: 'From the old machines and their games', words: ['FOOBAR', 'KLUDGE', 'CRUFT', 'GRONK', 'FROTZ', 'PLUGH', 'ZORK', 'QUUX'] },
	{ label: 'Food', about: 'A city has to eat', words: ['PIZZA', 'PIE', 'TACO', 'SUSHI', 'BAGEL', 'NOODLES', 'DUMPLING', 'CUPCAKE'] },
	{ label: 'Critters', about: 'Bleps and sploots', words: ['BLEP', 'SPLOOT', 'KITTEN', 'WOMBAT', 'NARWHAL', 'PLATYPUS', 'CAPYBARA', 'AXOLOTL'] },
	{ label: 'People', about: 'First names: SimCity’s makers, and more', words: ['WILL', 'JEFF', 'SHIGERU', 'SOYO', 'FRED', 'DON', 'CASSIDY', 'PARKER'] }
];

/**
 * The strip of controls over the tool panel, and the menu each opens, with where its items are, as
 * the game draws them: a choice is two clicks, the strip's icon and then the item.
 */
const STRIP_Y = 46;
export const CONTROLS = [
	{ label: 'Speed', x: 20, items: [['Fast', 44, 98], ['Medium', 92, 98], ['Slow', 44, 140], ['Pause', 92, 140]] },
	{ label: 'Options', x: 36, items: [['Auto-bulldozer', 60, 98], ['Auto-budget', 107, 98], ['Auto-goto', 60, 142], ['Music', 107, 142]] },
	{ label: 'Disasters', x: 52, items: [['Fire', 75, 98], ['Flood', 108, 98], ['Air crash', 140, 98], ['Tornado', 75, 140], ['Earthquake', 108, 140], ['Monster', 140, 140]] },
	{ label: 'Windows', x: 68, items: [['Maps', 92, 98], ['Evaluation', 124, 98], ['Graphs', 156, 98], ['Budget', 92, 140], ['Overview', 124, 140], ['History', 156, 140]] },
	{ label: 'Game', x: 84, items: [['Save city', 115, 97], ['Load city', 156, 97], ['Go to menu', 115, 142], ['Quit', 156, 142]] },
	{ label: 'Dr. Wright', x: 100, items: [] }
].map((c) => ({ ...c, y: STRIP_Y }));
