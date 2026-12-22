// The page's pointer as the Sun mouse, in the worker (sparc-worker.js), and the OpenWindows
// cursor found in the cgthree's memory. Tested against the machine by scripts/sparc-pointer-check.mjs.
//
// The Sun mouse is relative. With pointer lock the browser's motion goes to it as it comes.
// Without, the page sends where the browser's cursor is, and the pointer keeps where it believes
// the Sun cursor is and sends the difference. The first time, it pushes the cursor into the
// top-left corner, where it stops at 0, 0, and goes from there. This is exact while the window
// system moves the cursor a pixel for a pixel, which OpenWindows does after `xset m 1 1`.
//
// The cursor seen on the screen counts once the mouse and the cursor have both been still for a
// tenth of a second of machine time, and only from a frame that changed nothing but the cursor.
// Each picture of the cursor (CursorWatch) has its own hot spot: where the last motion left it
// tells how far the hot spot is from the picture's corner, a pixel for the Open Look arrow, the
// fingertip for HyperLook's hand. A cursor that jumps more than 48 pixels any other time, as
// after a click, was moved by a program, as Open Look moves it onto a menu or a default button: a warp. The
// belief takes the new place, the page lights its pointer-lock button, and the cursor stays where
// the program put it until the browser's cursor moves.
//
// A button waits until the motion before it has gone out, so a click lands where the cursor is
// drawn, and each change of the buttons goes in a packet of its own, so a quick click is not lost.

export const WIDTH = 1152;
export const HEIGHT = 900;
/** Seconds of machine time the mouse must be quiet before the screen is believed. */
const SETTLE = 0.1;

const clampY = (/** @type {number} */ y) => Math.max(0, Math.min(HEIGHT - 1, Math.round(y)));

export class Pointer {
	/**
	 * @param {{ move(dx: number, dy: number): void, button(n: number, down: boolean): void, readonly moving: boolean }} mouse
	 * @param {() => number} now machine time in seconds
	 */
	constructor(mouse, now) {
		this.mouse = mouse;
		this.now = now;
		/** Where the Sun cursor's hot spot is believed to be once the mouse has sent everything. @type {{ x: number, y: number } | null} */
		this.est = null;
		/** Where the browser's cursor is, without pointer lock. @type {{ x: number, y: number } | null} */
		this.target = null;
		this.homing = false;
		/** @type {{ n: number, down: boolean }[]} */
		this.buttons = [];
		/** What waits for the motion and the buttons before it to go out: keys pressed at the anchor. @type {(() => void)[]} */
		this.later = [];
		/** When the mouse last finished sending; null while it is sending. @type {number | null} */
		this.quietSince = 0;
		/** When the mouse last finished sending motion, as against buttons. */
		this.movedAt = 0;
		this.moving = false;
		/** The motion sent since the cursor was last seen, so what moved the same way can be known for it. */
		this.since = { x: 0, y: 0 };
		/** The newest cursor seen, not yet weighed. @type {{ x: number, y: number, at: number, clean: boolean, picture: number } | null} */
		this.seen = null;
		/** From each picture's corner, plus a pixel, to its hot spot. @type {Map<number, { x: number, y: number }>} */
		this.hotSpots = new Map();
		/** The last hot spot measured, waiting for another to agree. @type {{ x: number, y: number, picture: number } | null} */
		this.lastSpot = null;
		/** The desktop's width: a screen's, or with OpenWindows on screens side by side all of theirs, x running on from one into the next. */
		this.width = WIDTH;
	}

	/** @param {number} x */
	clampX(x) {
		return Math.max(0, Math.min(this.width - 1, Math.round(x)));
	}

	/** @param {number} dx @param {number} dy */
	send(dx, dy) {
		if (!dx && !dy) return;
		this.mouse.move(dx, dy);
		this.since.x += dx;
		this.since.y += dy;
		this.quietSince = null;
		this.moving = true;
	}

	/**
	 * Without pointer lock: the browser's cursor is at x, y in frame-buffer pixels. `from`, where
	 * the page knows the Sun cursor to be, as at an edge it was pushed against, corrects the belief
	 * first. `over` is how much further to push toward an outer edge of the desktop, where the
	 * cursor stops, so it lands there even if the belief was off.
	 * @param {number} x @param {number} y @param {{ from?: { x: number, y: number }, over?: number }} [how]
	 */
	moveTo(x, y, { from, over = 0 } = {}) {
		this.target = { x: this.clampX(x), y: clampY(y) };
		if (from && this.est) this.est = { x: this.clampX(from.x), y: clampY(from.y) };
		if (this.homing) return;
		if (!this.est) {
			this.homing = true;
			this.send(-(this.width + 100), -(HEIGHT + 100));
			return;
		}
		this.send(this.target.x - this.est.x + over, this.target.y - this.est.y);
		this.est = { ...this.target };
	}

	/** With pointer lock: motion. */
	moveBy(/** @type {number} */ dx, /** @type {number} */ dy) {
		this.target = null;
		dx = Math.round(dx);
		dy = Math.round(dy);
		this.send(dx, dy);
		if (this.est) this.est = { x: this.clampX(this.est.x + dx), y: clampY(this.est.y + dy) };
	}

	/** @param {number} n @param {boolean} down */
	button(n, down) {
		this.buttons.push({ n, down });
		this.pump();
	}

	/** The cursor as CursorWatch found it: a pixel in from its picture's corner. */
	saw(/** @type {number} */ x, /** @type {number} */ y, clean = false, picture = 0) {
		this.seen = { x, y, at: this.now(), clean, picture };
		this.since = { x: 0, y: 0 };
	}

	/** A sighting as the hot spot's place, by what is known of its picture. @param {{ x: number, y: number, picture: number }} at */
	hot(at) {
		const k = this.hotSpots.get(at.picture) ?? { x: 0, y: 0 };
		return { x: at.x + k.x, y: at.y + k.y };
	}

	/**
	 * Called often: finishes the push into the corner, lets the next button go, and weighs what
	 * the screen shows. Returns 'warp' when a program moved the cursor.
	 * @returns {'warp' | null}
	 */
	pump() {
		if (this.mouse.moving) {
			this.quietSince = null;
			return null;
		}
		const now = this.now();
		if (this.quietSince === null) this.quietSince = now;
		if (this.moving) {
			this.moving = false;
			this.movedAt = now;
		}
		if (this.homing) {
			this.homing = false;
			this.est = { x: 0, y: 0 };
			if (this.target) this.moveTo(this.target.x, this.target.y);
			return null;
		}
		const b = this.buttons.shift();
		if (b) {
			this.mouse.button(b.n, b.down);
			this.quietSince = null;
			return null;
		}
		if (this.later.length) {
			const due = this.later;
			this.later = [];
			for (const f of due) f();
		}
		if (!this.seen || now - this.quietSince < SETTLE || now - this.seen.at < SETTLE) return null;
		const seen = this.seen;
		this.seen = null;
		if (!this.est) {
			this.est = { x: seen.x, y: seen.y };
			return null;
		}
		if (!seen.clean) return null;
		if (seen.at <= this.movedAt + SETTLE) {
			// The watch sometimes takes something drawn near the cursor for it, so a hot spot
			// counts once two sightings agree.
			const k = { x: this.est.x - seen.x, y: this.est.y - seen.y };
			const last = this.lastSpot;
			this.lastSpot = { ...k, picture: seen.picture };
			if (Math.abs(k.x) > 24 || Math.abs(k.y) > 24) return null;
			if (last && last.picture === seen.picture && Math.abs(last.x - k.x) <= 1 && Math.abs(last.y - k.y) <= 1) this.hotSpots.set(seen.picture, k);
			return null;
		}
		const k = this.hotSpots.get(seen.picture) ?? { x: 0, y: 0 };
		const x = this.clampX(seen.x + k.x);
		const y = clampY(seen.y + k.y);
		if (Math.hypot(x - this.est.x, y - this.est.y) <= 48) return null;
		this.est = { x, y };
		return 'warp';
	}
}

/**
 * Could motion `sent` have moved the cursor by dx, dy: no further each way than was sent, give or
 * take where a picture's hot spot is in it. Less is possible: edges stop it, and a busy Sun drops some.
 * @param {number} dx @param {number} dy @param {{ x: number, y: number }} sent
 */
const within = (dx, dy, sent) => {
	const SLACK = 14;
	return dx >= Math.min(0, sent.x) - SLACK && dx <= Math.max(0, sent.x) + SLACK && dy >= Math.min(0, sent.y) - SLACK && dy <= Math.max(0, sent.y) + SLACK;
};

/** @typedef {{ x0: number, y0: number, x1: number, y1: number, n: number }} Patch x1 past the end, y1 the last row */

/**
 * Finds the cursor OpenWindows draws, by comparing the rows the machine wrote with a copy kept
 * from the last look. The window system draws the cursor into the frame buffer itself, so a move
 * changes two small patches, where it was, put back, and where it is, or one patch for a short
 * move. The first time, a lone small patch within 24 pixels of where the pointer believes the
 * cursor is, is the cursor, and the pixels it changed are its picture. After that the cursor is
 * where that picture is found in what changed, which places it exactly in one patch or two and
 * keeps text and pictures being drawn from passing for it. A frame that changed nothing but the
 * cursor's old and new places is clean. When the picture is found nowhere and the frame has the
 * old place and one small patch elsewhere, the cursor changed shape, and that patch is the new
 * picture. The hot spot of the Open Look arrow is a pixel in from the corner of its picture.
 */
export class CursorWatch {
	constructor() {
		/** @type {Uint8Array | null} */
		this.copy = null;
		/** The rows changed this frame, as they were before it. @type {Uint8Array} */
		this.before = new Uint8Array(WIDTH * HEIGHT);
		/** The hot spot where the cursor was last found. @type {{ x: number, y: number } | null} */
		this.at = null;
		/** The cursor's picture: offsets from its corner, and the pixel there. */
		this.dx = new Int16Array(0);
		this.dy = new Int16Array(0);
		this.v = new Uint8Array(0);
		this.w = 18;
		this.h = 18;
		/** The cursor has left the place it was last found, and has not been found since. */
		this.lost = false;
		/** Counts the pictures learned, so the pointer can keep each one's hot spot. */
		this.picture = 0;
		/** The pixels changed this frame, a run at a time: row, first x, end x. */
		this.runs = /** @type {number[]} */ ([]);
	}

	/** Takes the pixels changed inside p as the cursor's picture. @param {Uint8Array} vram @param {Patch} p */
	learn(vram, p) {
		const dx = [];
		const dy = [];
		const v = [];
		for (let i = 0; i < this.runs.length; i += 3) {
			const y = this.runs[i];
			if (y < p.y0 || y > p.y1) continue;
			for (let x = Math.max(p.x0, this.runs[i + 1]); x < Math.min(p.x1, this.runs[i + 2]); x++) {
				dx.push(x - p.x0);
				dy.push(y - p.y0);
				v.push(vram[y * WIDTH + x]);
			}
		}
		this.dx = Int16Array.from(dx);
		this.dy = Int16Array.from(dy);
		this.v = Uint8Array.from(v);
		this.w = p.x1 - p.x0;
		this.h = p.y1 - p.y0 + 1;
	}

	/**
	 * The corner where the picture best fits in or around p, all but `loose` of its pixels the same.
	 * @param {Uint8Array} vram @param {Patch} p @param {number} loose
	 */
	find(vram, p, loose, not = { x: -999, y: -999 }) {
		const n = this.v.length;
		if (!n) return null;
		let best = null;
		let bestMiss = Math.floor(n * loose) + 1;
		for (let y = Math.max(0, p.y0 - this.h); y <= Math.min(HEIGHT - 1, p.y1); y++)
			for (let x = Math.max(0, p.x0 - this.w); x < Math.min(WIDTH, p.x1); x++) {
				if (x === not.x && y === not.y) continue;
				const miss = this.misses(vram, x, y, bestMiss);
				if (miss < bestMiss) {
					bestMiss = miss;
					best = { x, y };
				}
			}
		return best;
	}

	/**
	 * Did what was in patch a move to patch b: the pixels b shows now are the ones a showed before
	 * this frame, in more than one color, and b is from a the way the mouse was sent.
	 * @param {Uint8Array} vram @param {Patch} a @param {Patch} b @param {{ x: number, y: number }} since
	 */
	moved(vram, a, b, since) {
		if ((b.x0 - a.x0) * since.x + (b.y0 - a.y0) * since.y <= 0 || !within(b.x0 - a.x0, b.y0 - a.y0, since)) return false;
		for (let oy = -2; oy <= 2; oy++)
			for (let ox = -2; ox <= 2; ox++) {
				let n = 0;
				let same = 0;
				const colors = new Set();
				for (let i = 0; i < this.runs.length; i += 3) {
					const y = this.runs[i];
					const ay = y - b.y0 + a.y0 + oy;
					if (y < b.y0 || y > b.y1 || ay < 0 || ay >= HEIGHT || ay < a.y0 || ay > a.y1) continue;
					for (let x = Math.max(b.x0, this.runs[i + 1]); x < Math.min(b.x1, this.runs[i + 2]); x++) {
						const ax = x - b.x0 + a.x0 + ox;
						if (ax < a.x0 || ax >= a.x1) continue;
						const v = vram[y * WIDTH + x];
						n++;
						if (this.before[ay * WIDTH + ax] === v) same++;
						colors.add(v);
					}
				}
				if (n >= 40 && colors.size > 1 && same >= n * 0.9) return true;
			}
		return false;
	}

	/** How many of the picture's pixels differ with its corner at x, y, counting up to `upTo`. */
	misses(/** @type {Uint8Array} */ vram, /** @type {number} */ x, /** @type {number} */ y, upTo = Infinity) {
		let miss = 0;
		for (let i = 0; i < this.v.length && miss < upTo; i++) {
			const px = x + this.dx[i];
			const py = y + this.dy[i];
			if (px >= WIDTH || py >= HEIGHT || vram[py * WIDTH + px] !== this.v[i]) miss++;
		}
		return miss;
	}

	/**
	 * @param {Uint8Array} vram one byte a pixel, WIDTH by HEIGHT
	 * @param {Uint8Array} dirty a byte a row, set where the machine wrote; not cleared here
	 * @param {{ x: number, y: number } | null} [hint] where the pointer believes the cursor is
	 * @param {{ x: number, y: number }} [since] the motion sent since the cursor was last seen
	 * @returns {{ x: number, y: number, clean: boolean, picture: number } | null} a pixel in from the
	 *   picture's corner, when the cursor was found somewhere new; clean when the frame changed
	 *   nothing else, as a warp does; picture counts the pictures learned
	 */
	look(vram, dirty, hint = null, since = { x: 0, y: 0 }) {
		if (!this.copy) {
			this.copy = vram.slice();
			return null;
		}
		const copy = this.copy;
		/** @type {Patch[]} */
		const patches = [];
		const runs = this.runs;
		runs.length = 0;
		let many = false;
		const all = { x0: WIDTH, y0: HEIGHT, x1: 0, y1: 0 };
		for (let y = 0; y < HEIGHT; y++) {
			if (!dirty[y]) continue;
			const base = y * WIDTH;
			for (let x = 0; x < WIDTH; x++) {
				if (vram[base + x] === copy[base + x]) continue;
				const x0 = x;
				while (x < WIDTH && vram[base + x] !== copy[base + x]) x++;
				if (runs.length < 3 * 4096) runs.push(y, x0, x);
				all.x0 = Math.min(all.x0, x0);
				all.x1 = Math.max(all.x1, x);
				all.y0 = Math.min(all.y0, y);
				all.y1 = y;
				let p = null;
				for (const q of patches) if (x0 <= q.x1 + 8 && x >= q.x0 - 8 && y <= q.y1 + 2) p = q;
				if (p) {
					p.x0 = Math.min(p.x0, x0);
					p.x1 = Math.max(p.x1, x);
					p.y1 = y;
					p.n += x - x0;
				} else if (patches.length < 64) patches.push({ x0, y0: y, x1: x, y1: y, n: x - x0 });
				else many = true;
			}
			this.before.set(copy.subarray(base, base + WIDTH), base);
			copy.set(vram.subarray(base, base + WIDTH), base);
		}
		if (all.x1 === 0) return null;
		const { w, h } = this;
		const was = this.at;
		const ox = was ? was.x - 1 : -999;
		const oy = was ? was.y - 1 : -999;
		const over = (/** @type {Patch} */ p) => p.x0 < ox + w && p.x1 > ox && p.y0 < oy + h && p.y1 >= oy;
		// Where a window opens or closes over the cursor, the cursor drawn somewhere new is lost in
		// the drawing; but once it is gone from its old place, the picture found exactly anywhere
		// in what changed is the cursor.
		const gone = !!was && this.v.length > 0 && this.misses(vram, ox, oy) > this.v.length / 16;
		if (gone) this.lost = true;
		const sought = () => (gone ? this.find(vram, all, 1 / 16, { x: ox, y: oy }) : null);
		if (many || patches.length > 6) {
			const c = sought();
			return c ? this.found(c, true) : null;
		}
		const small = (/** @type {Patch} */ p) => p.n >= 40 && p.x1 - p.x0 <= 48 && p.y1 - p.y0 < 48;
		const cursors = patches.filter(small);

		/** @type {{ x: number, y: number } | null} */
		let corner = null;
		// Exactly first; then nearly, as where part of the cursor is drawn over or clipped.
		for (const loose of [1 / 16, 1 / 3]) {
			for (const p of cursors) {
				if (p.x1 - p.x0 > 2 * w + 2 || p.y1 - p.y0 > 2 * h + 2) continue;
				const c = this.find(vram, p, loose);
				if (c && !(was && c.x === ox && c.y === oy)) corner = c;
			}
			if (corner) break;
		}
		if (!corner && gone) {
			corner = sought();
			if (corner) return this.found(corner, true);
		}
		if (!corner) {
			const away = cursors.filter((p) => !over(p));
			const old = was && patches.some(over);
			const near = hint ? cursors.filter((p) => Math.hypot(p.x0 + 1 - hint.x, p.y0 + 1 - hint.y) < 24) : [];
			const alike = cursors.length === 2 && Math.abs(cursors[0].x1 - cursors[0].x0 - (cursors[1].x1 - cursors[1].x0)) <= 3 && Math.abs(cursors[0].y1 - cursors[0].y0 - (cursors[1].y1 - cursors[1].y0)) <= 3;
			let pick = null;
			// Something else drawn as the cursor changes shape, as a button lit under it, is not where the mouse went.
			if (old && away.length === 1 && patches.length === 2 && ((!since.x && !since.y) || within(away[0].x0 - ox, away[0].y0 - oy, since))) pick = away[0];
			else if (!old && near.length === 1 && patches.length === 2 && alike) pick = near[0];
			// Wherever it is: the same picture gone from one place and drawn in another, the way the
			// mouse went. The Sun drops motion while it is busy, so the belief can be far off.
			else if (cursors.length === 2) pick = cursors.find((p, i) => this.moved(vram, cursors[1 - i], p, since)) ?? null;
			if (!pick || pick.x1 - pick.x0 > 22 || pick.y1 - pick.y0 > 21) return null;
			this.learn(vram, pick);
			this.picture++;
			corner = { x: pick.x0, y: pick.y0 };
		}
		// Clean: everything that changed is inside the cursor's old place or its new one.
		const nx0 = corner.x - 2;
		const ny0 = corner.y - 2;
		const inBox = (/** @type {Patch} */ p, /** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1) =>
			p.x0 >= x0 && p.x1 <= x1 && p.y0 >= y0 && p.y1 <= y1;
		const clean = patches.every(
			(p) =>
				inBox(p, nx0, ny0, nx0 + this.w + 4, ny0 + this.h + 4) ||
				(!!was && inBox(p, ox - 2, oy - 2, ox + w + 2, oy + h + 2)) ||
				(!!was && inBox(p, Math.min(nx0, ox - 2), Math.min(ny0, oy - 2), Math.max(nx0 + this.w + 4, ox + w + 2), Math.max(ny0 + this.h + 4, oy + h + 2)) && over(p))
		);
		return this.found(corner, clean || (gone && this.misses(vram, corner.x, corner.y) <= this.v.length / 16));
	}

	/** The cursor is at corner now: the sighting, or null when it has not moved. */
	found(/** @type {{ x: number, y: number }} */ corner, /** @type {boolean} */ clean) {
		this.lost = false;
		const at = { x: corner.x + 1, y: corner.y + 1 };
		if (this.at && at.x === this.at.x && at.y === this.at.y) return null;
		this.at = at;
		return { ...at, clean, picture: this.picture };
	}

	/** Starts with the picture another screen's watch has learned, for a cursor crossing from there. @param {CursorWatch} other */
	adopt(other) {
		if (!other.v.length) return;
		({ dx: this.dx, dy: this.dy, v: this.v, w: this.w, h: this.h, picture: this.picture } = other);
		this.at = null;
	}

	/** Forget the copy and the picture, after a snapshot replaces the screen. */
	reset() {
		this.copy = null;
		this.at = null;
		this.v = new Uint8Array(0);
	}
}
