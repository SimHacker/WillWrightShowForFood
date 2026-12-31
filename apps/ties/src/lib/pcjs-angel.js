// Screen angels for the IBM PC (apps/ties/PCJS.md): programs that watch PCjs's screen, as the
// Apple's screen angel watches the Apple's, and do for you what a program asks, saying what they
// are doing. They read the screen from PCjs's canvas in the page's own frame, and type by sending
// the frame's textarea the key events PCjs's keyboard reads (KeyboardX86's onKeyActive and its
// keypress handler), so PCjs itself is unchanged.
//
// SimCity's angel answers its copy protection question. The question is a white box with a red
// border: "Enter NAME of city" or "Enter population of city", then "Page:" and three little
// squares with black quarters for the page, the row and the column of the Red Sheet. Inside that
// box the only black pixels are the squares, so the angel finds them, reads their quarters, looks
// the city up in the Red Sheet (static/pcjs/simcity-red-sheet.json), and types the answer.

/**
 * Type a string into the PC: keydown, keypress and keyup for each character, as a person would.
 * `\r` is Enter.
 * @param {Window} win the PCjs frame's window @param {string} text
 */
export async function typeInto(win, text) {
	const area = win.document.querySelector('.pcjs-overlay');
	if (!area) return;
	/** @param {string} type @param {Record<string, number | string>} props */
	const send = (type, props) => {
		const e = new win.KeyboardEvent(type, { bubbles: true, cancelable: true, key: String(props.key) });
		for (const [k, v] of Object.entries(props)) if (k !== 'key') Object.defineProperty(e, k, { get: () => v });
		area.dispatchEvent(e);
	};
	for (const ch of text) {
		const enter = ch === '\r';
		const code = enter ? 13 : ch.toUpperCase().charCodeAt(0);
		const charCode = enter ? 13 : ch.charCodeAt(0);
		const key = enter ? 'Enter' : ch;
		send('keydown', { key, keyCode: code, which: code, charCode: 0 });
		send('keypress', { key, keyCode: charCode, which: charCode, charCode });
		await new Promise((r) => setTimeout(r, 40));
		send('keyup', { key, keyCode: code, which: code, charCode: 0 });
		await new Promise((r) => setTimeout(r, 60));
	}
}

/**
 * Red or light red, and not SimCity's brown land (168, 84, 0), which is as red as it is green.
 * @param {Uint8ClampedArray} d @param {number} i
 */
const isRed = (d, i) => d[i] > 140 && d[i] - d[i + 1] > 110 && d[i] - d[i + 2] > 110;
/** @param {Uint8ClampedArray} d @param {number} i */
const isWhite = (d, i) => d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200;
/** @param {Uint8ClampedArray} d @param {number} i */
const isBlack = (d, i) => d[i] < 50 && d[i + 1] < 50 && d[i + 2] < 50;

/**
 * SimCity's copy protection question, if it is on the screen: what it asks for, and its page, row
 * and column as SimCity draws them, each the quarters of a square drawn black (top left, top
 * right, bottom left, bottom right).
 * @param {HTMLCanvasElement} canvas PCjs's screen
 * @returns {{ asks: 'name' | 'population', marks: number[][] } | null}
 */
export function readSimCityQuestion(canvas) {
	const g = canvas.getContext('2d', { willReadFrequently: true });
	if (!g) return null;
	const W = canvas.width;
	const H = canvas.height;
	const d = g.getImageData(0, 0, W, H).data;
	const px = (/** @type {number} */ x, /** @type {number} */ y) => (y * W + x) * 4;
	// The box's top border: a row with a long run of red, white just below it. EGA's 640 pixels fill
	// the canvas, so the box, 28 characters wide, is about 35 % of its width.
	for (let y = 0; y < H - 40; y += 2) {
		let run = 0;
		for (let x = 0; x < W; x++) {
			if (isRed(d, px(x, y))) {
				run++;
				continue;
			}
			if (run > W * 0.25 && run < W * 0.5) {
				const left = x - run;
				const right = x - 1;
				const box = checkBox(d, px, left, right, y, H);
				if (box) return box;
			}
			run = 0;
		}
	}
	return null;
}

/**
 * Inside a red-topped box: the three squares, and how long the first line of red text is.
 * @param {Uint8ClampedArray} d @param {(x: number, y: number) => number} px
 * @param {number} left @param {number} right @param {number} top @param {number} H
 */
function checkBox(d, px, left, right, top, H) {
	// Under the border, mostly white.
	const inside = top + Math.round((right - left) * 0.06);
	let white = 0;
	for (let x = left + 20; x < right - 20; x += 4) if (isWhite(d, px(x, inside))) white++;
	if (white < ((right - left - 40) / 4) * 0.6) return null;
	// Its bottom: the next row down whose middle is red again.
	let bottom = inside;
	while (bottom < H - 1 && !isRed(d, px((left + right) >> 1, bottom))) bottom++;
	if (bottom - top < (right - left) * 0.25) return null;
	const x0 = left + 12;
	const x1 = right - 12;
	// The black pixels, by column: three groups, one for each square.
	/** @type {{ x0: number, x1: number, y0: number, y1: number }[]} */
	const groups = [];
	for (let x = x0; x < x1; x++) {
		let y0 = -1;
		let y1 = -1;
		for (let y = top + 8; y < bottom - 4; y++) {
			if (isBlack(d, px(x, y))) {
				if (y0 < 0) y0 = y;
				y1 = y;
			}
		}
		if (y0 < 0) continue;
		const last = groups[groups.length - 1];
		if (last && x - last.x1 <= 3) {
			last.x1 = x;
			last.y0 = Math.min(last.y0, y0);
			last.y1 = Math.max(last.y1, y1);
		} else groups.push({ x0: x, x1: x, y0, y1 });
	}
	const squares = groups.filter((s) => s.x1 - s.x0 > 8 && s.y1 - s.y0 > 8);
	if (squares.length !== 3) return null;
	const marks = squares.map((s) => {
		const at = (/** @type {number} */ fx, /** @type {number} */ fy) => isBlack(d, px(Math.round(s.x0 + (s.x1 - s.x0) * fx), Math.round(s.y0 + (s.y1 - s.y0) * fy)));
		return [at(0.3, 0.3), at(0.7, 0.3), at(0.3, 0.7), at(0.7, 0.7)].map(Number);
	});
	// The first line of text: red, above the squares. "Enter NAME of city" is 18 characters,
	// "Enter population of city" 24, in a box 28 wide.
	const textBottom = Math.min(...squares.map((s) => s.y0)) - 4;
	let tx0 = Infinity;
	let tx1 = -Infinity;
	for (let y = inside + 4; y < textBottom; y++)
		for (let x = x0; x < x1; x++)
			if (isRed(d, px(x, y))) {
				tx0 = Math.min(tx0, x);
				tx1 = Math.max(tx1, x);
			}
	if (!Number.isFinite(tx0)) return null;
	const asks = (tx1 - tx0) / (right - left) > 0.75 ? 'population' : 'name';
	return { asks, marks };
}

/**
 * A number from its square: the glyph table gives each number's black quarters.
 * @param {number[]} mark @param {number[][]} glyphs @returns {number} 1 to 12, or 0 if unknown
 */
export const numberOf = (mark, glyphs) => glyphs.findIndex((g) => g.every((v, i) => v === mark[i])) + 1;

/** @param {Uint8ClampedArray} d @param {number} i */
const isBlue = (d, i) => d[i] < 60 && d[i + 1] < 60 && d[i + 2] > 180;
/** The light blue of SimCity's buttons. @param {Uint8ClampedArray} d @param {number} i */
const isButton = (d, i) => d[i] < 110 && d[i + 1] > 140 && d[i + 1] < 190 && d[i + 2] > 220;

/**
 * SimCity's answer to a right answer, if it is on the screen: a white box with a blue border,
 * "Congratulations, you passed." in red, and a light blue Continue button below it.
 * @param {HTMLCanvasElement} canvas PCjs's screen
 * @returns {{ x: number, y: number } | null} the button's middle, as a fraction of the screen
 */
export function readSimCityPassed(canvas) {
	const g = canvas.getContext('2d', { willReadFrequently: true });
	if (!g) return null;
	const W = canvas.width;
	const H = canvas.height;
	const d = g.getImageData(0, 0, W, H).data;
	const px = (/** @type {number} */ x, /** @type {number} */ y) => (y * W + x) * 4;
	for (let y = 0; y < H - 40; y += 2) {
		let run = 0;
		for (let x = 0; x < W; x++) {
			if (isBlue(d, px(x, y))) {
				run++;
				continue;
			}
			if (run > W * 0.25 && run < W * 0.55) {
				const left = x - run;
				const right = x - 1;
				const found = passedBox(d, px, left, right, y, H);
				if (found) return { x: found.x / W, y: found.y / H };
			}
			run = 0;
		}
	}
	return null;
}

/**
 * Inside a blue-topped box: mostly white, red text, then a light blue button.
 * @param {Uint8ClampedArray} d @param {(x: number, y: number) => number} px
 * @param {number} left @param {number} right @param {number} top @param {number} H
 */
function passedBox(d, px, left, right, top, H) {
	const inside = top + Math.round((right - left) * 0.06);
	let white = 0;
	for (let x = left + 20; x < right - 20; x += 4) if (isWhite(d, px(x, inside))) white++;
	if (white < ((right - left - 40) / 4) * 0.6) return null;
	const bottom = Math.min(H - 1, top + Math.round((right - left) * 0.6));
	let red = 0;
	let n = 0;
	let bx = 0;
	let by = 0;
	for (let y = inside; y < bottom; y += 2)
		for (let x = left + 8; x < right - 8; x += 2) {
			const i = px(x, y);
			if (isRed(d, i)) red++;
			else if (isButton(d, i)) {
				n++;
				bx += x;
				by += y;
			}
		}
	if (red < 200 || n < 100) return null;
	return { x: bx / n, y: by / n };
}
