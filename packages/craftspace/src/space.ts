/**
 * A space: things as bodies on a plane, magnets pulling them, and a small force simulation
 * that settles them. The same inputs give the same arrangement on every screen: no randomness,
 * a fixed step, bodies in a fixed order.
 *
 * Each step, every body feels the magnets that pull it (or push it away), a push from any
 * body it overlaps so pictures don't pile up, and, if no magnet pulls it while others pull
 * other things, a gentle pull toward the center so nothing drifts off. Velocity is damped, and a body someone is dragging, or has pinned, doesn't move.
 * The space is settled when nothing moves faster than `restSpeed`.
 *
 * The world (world.ts) adds forces on everything: gravity, wind, a whirlpool, a jiggle, a
 * spring home, walls; and diffusion-limited aggregation, in which wandering things stick to
 * whatever stuck thing they touch, so crystals grow. Actions (explode, shake, scatter, freeze)
 * act on everything at once.
 *
 * An arrangement is the positions, the magnets and the world, plain data, saved and restored
 * like any other snapshot.
 */
import { FAR, Magnet, type MagnetParams, type Vec } from "./magnet.js";
import type { Thing } from "./things.js";
import { rng, world as worldOf, type DeepPartial, type WorldParams } from "./world.js";

/** How far a thing pressed against others must move in a step before it does: static friction. */
const STICTION = 1;
/**
 * Faster than this (units a step), a thing is in transit: on its way to its magnet it passes
 * through things in other groups instead of jamming in a crowd. Slower, it is where it is going,
 * and it keeps apart from everything, whatever pulls it.
 */
const TRANSIT = 1;
const moving = (b: Body): boolean => Math.abs(b.vx) + Math.abs(b.vy) > TRANSIT;
/** How hard a trough holds its things per unit of the magnet's strength: 0.03 at the default 15. */
const ORBIT_PULL = 0.002;

/** A body's trough: its magnet, its radius, and how many dips it has. */
interface Trough {
	magnet: Magnet;
	r: number;
	dips: number;
	/** The angle of its own dip, with snap. */
	dip: number;
}

/** An angle brought into (-π, π]. */
const turn = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export interface Body {
	thing: Thing;
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Its size on the plane: bigger the better it matches the magnets. */
	size: number;
	pinned: boolean;
	/** Where its spring home pulls it: where it was when the space was last arranged. */
	home: Vec;
	/** Stuck to the growing crystal, in diffusion-limited aggregation. */
	stuck: boolean;
	/** Thrown (by a flick, a poke, an explosion, a shake): it flies over the others until it slows. */
	flying: boolean;
	/** The magnet that pulls it hardest, or "" for none. */
	group: string;
	/** Not in the current view: it shrinks to a dot, no magnet pulls it, and it overlaps nothing. */
	hidden: boolean;
	/** Its own size, set by hand: its size from the magnets times this (1 is as they make it). */
	scale: number;
	/** Steps left under an avatar's push: while driven, no magnet pulls it and it shoves the others aside. */
	driven: number;
	/** Rolling in a trough of a magnet's orbitals: it bounces off the others there like a marble, instead of the overlap pass. */
	orbiting: boolean;
	/**
	 * Its card: how far below its picture its solid shape should reach (`openH`, set by whoever
	 * draws the card, 0 when no card shows), and how far it reaches now (`extraH`), growing toward
	 * it as a spring does, with `extraV` its speed, so it inflates and deflates smoothly, with a jiggle.
	 */
	openH: number;
	extraH: number;
	extraV: number;
}

export interface Arrangement {
	version: 1;
	bodies: Record<string, { x: number; y: number; pinned?: boolean; stuck?: boolean; scale?: number }>;
	magnets: { id: string; search: string; x: number; y: number; params?: Partial<MagnetParams>; facet?: string; field?: "title" | "text" | "all" }[];
	world?: DeepPartial<WorldParams>;
	/** Diffusion-limited aggregation's settings, when it was on. */
	aggregate?: Aggregate;
}

/**
 * Diffusion-limited aggregation: things that aren't stuck wander (the world's fizz moves them),
 * and one that touches a stuck thing sticks to it, with `stickiness` its chance each step. The
 * first stuck things are the seeds: the pinned things, and, with `magnetSeeds`, whatever comes
 * within its own size of a magnet that pulls it.
 */
export interface Aggregate {
	on: boolean;
	stickiness: number;
	magnetSeeds: boolean;
}

export interface SpaceOptions {
	/** A body's size with no magnet pulling it. */
	baseSize?: number;
	/** How much bigger a full match makes it. */
	grow?: number;
	damping?: number;
	separation?: number;
	restSpeed?: number;
	/** Within this many body sizes of a magnet, its pull eases off. */
	arrive?: number;
	/** The least space between two things, on the plane. */
	gap?: number;
	/** A thrown thing flies over the others until it is slower than this. */
	flying?: number;
	/** A magnet's solid circle, as a fraction of the base size: things gather around it, not on it. */
	magnetBody?: number;
	/** How fast a card's shape inflates, and deflates: the spring's pull each step. */
	inflate?: number;
	deflate?: number;
	/** How springy: 0 is no jiggle, toward 1 bouncier. */
	jiggle?: number;
	world?: DeepPartial<WorldParams>;
}

/** The bodies by cell, for the overlap passes (Space#grid). */
type Grid = { cell: number; at: Map<number, number[]>; big: number[]; gx: Int32Array; gy: Int32Array };

export class Space {
	bodies: Body[] = [];
	magnets: Magnet[] = [];
	o: Required<Omit<SpaceOptions, "world">>;
	world: WorldParams;
	aggregate: Aggregate = { on: false, stickiness: 1, magnetSeeds: true };
	/** Steps taken, for the gusts. */
	t = 0;
	#rand: () => number;

	constructor(things: readonly Thing[], o: SpaceOptions = {}) {
		const { world: w, ...rest } = o;
		this.o = { baseSize: 64, grow: 1, damping: 0.85, separation: 0.5, restSpeed: 0.05, arrive: 2, gap: 2, flying: 3, magnetBody: 0.75, inflate: 0.06, deflate: 0.12, jiggle: 0.55, ...rest };
		this.world = worldOf(w);
		this.#rand = rng(this.world.seed);
		this.bodies = things.map((thing) => ({ thing, x: 0, y: 0, vx: 0, vy: 0, size: this.o.baseSize, pinned: false, home: { x: 0, y: 0 }, stuck: false, flying: false, group: "", hidden: false, orbiting: false, scale: 1, driven: 0, openH: 0, extraH: 0, extraV: 0 }));
		this.grid();
	}

	/** Change the world; a new seed starts its randomness over. */
	setWorld(w: DeepPartial<WorldParams>): void {
		const seed = this.world.seed;
		this.world = worldOf({ ...this.world, ...w, gravity: { ...this.world.gravity, ...w.gravity }, wind: { ...this.world.wind, ...w.wind }, swirl: { ...this.world.swirl, ...w.swirl }, walls: { ...this.world.walls, ...w.walls }, cards: { ...this.world.cards, ...w.cards } });
		if (this.world.seed !== seed) this.#rand = rng(this.world.seed);
	}

	/** Where everything is now becomes home, for the spring home. */
	setHome(): void {
		for (const b of this.bodies) b.home = { x: b.x, y: b.y };
	}

	/** A body's mass: 1 at the base size, growing with its area by the world's `mass`. */
	massOf(b: Body): number {
		const area = (b.size / this.o.baseSize) ** 2;
		return Math.max(0.05, 1 + this.world.mass * (area - 1));
	}

	// Actions on everything at once.

	/** Push everything within `radius` of a point away from it, hardest at the center. */
	/**
	 * How much more widely what shows is spread than a usual space (about 2,500 across), and 1 at
	 * least: the buttons' kicks are tuned for a catalog, so a big map, like Zork's, is kicked by
	 * this many times as much to look the same.
	 */
	spread(): number {
		const shown = this.shown();
		if (shown.length < 2) return 1;
		let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
		for (const b of shown) {
			x0 = Math.min(x0, b.x);
			y0 = Math.min(y0, b.y);
			x1 = Math.max(x1, b.x);
			y1 = Math.max(y1, b.y);
		}
		return Math.max(1, Math.hypot(x1 - x0, y1 - y0) / 2500);
	}

	explode(at: Vec, strength = 40, radius = 800): void {
		for (const b of this.bodies) {
			if (b.pinned) continue;
			const dx = b.x - at.x;
			const dy = b.y - at.y;
			const d = Math.hypot(dx, dy) || 0.001;
			if (d >= radius) continue;
			const f = (strength * (1 - d / radius)) / this.massOf(b);
			b.vx += (dx / d) * f;
			b.vy += (dy / d) * f;
			b.stuck = false;
			this.#launch(b);
		}
	}

	/** A thrown thing flies over the others while it is fast. */
	#launch(b: Body): void {
		if (Math.hypot(b.vx, b.vy) > this.o.flying) b.flying = true;
	}

	/** The opposite: pull everything within `radius` toward a point. */
	implode(at: Vec, strength = 40, radius = 800): void {
		this.explode(at, -strength, radius);
	}

	/** Shake the space: a random kick to every thing. */
	shake(amount = 20): void {
		for (const b of this.bodies) {
			if (b.pinned) continue;
			const a = this.#rand() * 2 * Math.PI;
			const f = (amount * (0.5 + this.#rand())) / this.massOf(b);
			b.vx += Math.cos(a) * f;
			b.vy += Math.sin(a) * f;
			b.stuck = false;
			this.#launch(b);
		}
	}

	/** Throw everything to random places within the walls (or around the center), at rest. */
	scatter(): void {
		const w = this.world.walls;
		const r = Math.max(400, this.o.baseSize * Math.sqrt(this.bodies.length) * 2);
		const [x0, y0, x1, y1] = w.on ? [w.x0, w.y0, w.x1, w.y1] : [-r, -r, r, r];
		for (const b of this.bodies) {
			if (b.pinned) continue;
			b.x = x0 + this.#rand() * (x1 - x0);
			b.y = y0 + this.#rand() * (y1 - y0);
			b.vx = b.vy = 0;
			b.stuck = false;
		}
	}

	/** Stop everything where it is. */
	freeze(): void {
		for (const b of this.bodies) b.vx = b.vy = 0;
	}

	/** A push on one thing, as a flick of a finger gives it. */
	poke(b: Body, vx: number, vy: number): void {
		b.vx += vx;
		b.vy += vy;
		b.stuck = false;
		this.#launch(b);
	}

	/** Lay the bodies out in a square grid around the origin, in their order. */
	grid(gap = 1.25): void {
		const n = this.bodies.length;
		const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
		const step = this.o.baseSize * gap;
		const rows = Math.ceil(n / cols);
		this.bodies.forEach((b, i) => {
			b.x = ((i % cols) - (cols - 1) / 2) * step;
			b.y = (Math.floor(i / cols) - (rows - 1) / 2) * step;
			b.vx = b.vy = 0;
		});
		this.setHome();
	}

	/**
	 * A magnet for each of the most common values of a facet, `count` at most, placed evenly on
	 * a circle, in the collection's `order` for the facet if it gives one, else by how common they are. Their reach goes far past the whole space, so
	 * nothing left out on the edge is missed when the view changes.
	 */
	magnetsFor(facet: string, count = 12, order: string[] = []): Magnet[] {
		const counts = new Map<string, number>();
		for (const b of this.shown()) for (const v of b.thing.facets[facet] ?? []) counts.set(v, (counts.get(v) ?? 0) + 1);
		// A value nearly everything shown has sorts nothing, so it gets no magnet.
		const shown = this.shown().length;
		// The collection's own order first (a story's stages, people placed beside each other), then the
		// rest by how common they are; clockwise from the top.
		const rank = (v: string) => (order.includes(v) ? order.indexOf(v) : Infinity);
		const top = [...counts].filter(([, n]) => n < shown * 0.9 || counts.size === 1).sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, count);
		const r = this.ringRadius();
		this.magnets = top.map(([value], i) => {
			const a = (i / top.length) * 2 * Math.PI - Math.PI / 2;
			return new Magnet(`${facet}:${value}`, value, { radius: FAR, strength: 2, scoreMin: 0.8 }, { x: Math.cos(a) * r, y: Math.sin(a) * r }, facet);
		});
		return this.magnets;
	}

	/** The circle magnets go around: room for each one's cluster, its things at their grown size, packed. */
	ringRadius(): number {
		const grown = this.o.baseSize * (1 + this.o.grow);
		return Math.max(200, grown * Math.sqrt(this.shown().length) * 1.2);
	}

	/**
	 * Magnets for a list of searches, in order around a big circle, replacing the magnets there
	 * were. A search is words ("pie menus"), or one value of a facet ("people:alan-kay"), which
	 * pulls only what has that value. `center` is one more search, in the middle of the circle; a
	 * single search with no center goes in the middle itself.
	 */
	magnetsAround(searches: readonly string[], center?: string): Magnet[] {
		const list = searches.map((q) => q.trim()).filter(Boolean);
		const mid = center?.trim() || (list.length === 1 ? list.shift() : undefined);
		const r = this.ringRadius();
		const make = (q: string, at: Vec, i: number) => {
			const fv = /^([a-z][\w-]*):(.+)$/i.exec(q);
			// A value with spaces comes quoted, as in a Show expression: collection:"Pie Menus".
			const value = fv?.[2]?.replace(/^"(.*)"$/, "$1");
			return fv
				? new Magnet(`${fv[1]}:${value}`, value!, { radius: FAR, strength: 2, scoreMin: 0.8 }, at, fv[1])
				: new Magnet(`search:${q}:${i}`, q, { radius: FAR, strength: 2 }, at);
		};
		this.magnets = list.map((q, i) => {
			const a = (i / list.length) * 2 * Math.PI - Math.PI / 2;
			return make(q, { x: Math.cos(a) * r, y: Math.sin(a) * r }, i);
		});
		if (mid) this.magnets.unshift(make(mid, { x: 0, y: 0 }, list.length));
		return this.magnets;
	}

	addMagnet(search: string, at: Vec = { x: 0, y: 0 }, params: Partial<MagnetParams> = {}): Magnet {
		const m = new Magnet(`search:${search}:${this.magnets.length}`, search, { radius: FAR, strength: 2, ...params }, at);
		this.magnets.push(m);
		return m;
	}

	/**
	 * Show only the things a test accepts: the others shrink to dots and drift, out of the
	 * magnets' reach, until a later view shows them again. With no test, everything shows.
	 */
	setVisible(test: ((t: Thing) => boolean) | null): void {
		for (const b of this.bodies) b.hidden = test ? !test(b.thing) : false;
	}

	/** The bodies the view shows. */
	shown(): Body[] {
		return this.bodies.filter((b) => !b.hidden);
	}

	/** Each body's size: the base, grown by its best score among the magnets that pull it; a dot when hidden. */
	sizes(): void {
		for (const b of this.bodies) {
			if (b.hidden) {
				b.size = this.o.baseSize * 0.12;
				continue;
			}
			let best = 0;
			for (const m of this.magnets) if (m.pulls(b.thing)) best = Math.max(best, m.score(b.thing));
			b.size = this.o.baseSize * (1 + this.o.grow * best) * b.scale;
		}
	}

	/** A body's solid box: its picture's square, reaching down over its card when one is open. */
	box(b: Body): { cx: number; cy: number; hw: number; hh: number } {
		return { cx: b.x, cy: b.y + b.extraH / 2, hw: b.size / 2, hh: (b.size + b.extraH) / 2 };
	}

	/** Cards inflating and deflating: each body's reach below it springs toward its target. */
	#inflate(): boolean {
		let busy = false;
		for (const b of this.bodies) {
			const target = b.hidden ? 0 : b.openH;
			const k = target > b.extraH ? this.o.inflate : this.o.deflate;
			b.extraV = (b.extraV + (target - b.extraH) * k) * this.o.jiggle;
			b.extraH = Math.max(0, b.extraH + b.extraV);
			if (Math.abs(target - b.extraH) > 0.5 || Math.abs(b.extraV) > 0.1) busy = true;
		}
		return busy;
	}

	/** One step of the simulation. Returns the fastest body's speed. */
	step(): number {
		this.sizes();
		this.t++;
		const inflating = this.#inflate();
		const { damping, separation } = this.o;
		const centering = this.world.center;
		const W = this.world;
		const gust = 1 + W.gusts * Math.sin(this.t * 0.013) * Math.sin(this.t * 0.0071 + 1.3);
		const fx = new Float64Array(this.bodies.length);
		const fy = new Float64Array(this.bodies.length);
		// Orbitals: a magnet's slots for the things it pulls, by body.
		const slots = this.#orbitals();
		for (const b of this.bodies) b.orbiting = slots.has(b) && !b.pinned;
		this.bodies.forEach((b, i) => {
			const pulling = b.hidden ? [] : this.magnets.filter((m) => m.pulls(b.thing));
			let best = 0;
			b.group = "";
			for (const m of pulling) {
				const sc = m.score(b.thing);
				if (sc > best) (best = sc), (b.group = m.id);
			}
			const slot = slots.get(b);
			if (slot) {
				// In a trough: held to its radius as hard as the magnet pulls, and no other magnet's pull.
				const f = this.#trough(b, slot);
				fx[i]! += f.x;
				fy[i]! += f.y;
			}
			// Driven by an avatar, it goes where it is pushed: no magnet pulls it meanwhile.
			for (const m of b.hidden || slot || b.driven > 0 ? [] : this.magnets) {
				const f = m.force(b.thing, b, pulling.length > 0 && !pulling.includes(m));
				// Arrival: the pull eases off within `arrive` of the magnet, so the things it
				// gathers come to rest around it instead of overshooting it (SpaceCraft had
				// Unity's friction for that).
				const d = Math.hypot(m.position.x - b.x, m.position.y - b.y);
				const ease = Math.min(1, d / (this.o.arrive * b.size));
				fx[i]! += f.x * ease;
				fy[i]! += f.y * ease;
			}
			// Things no magnet pulls drift to the center, so nothing is lost off the edge, unless
			// gravity, wind or walls are what hold the space together.
			// A hidden thing stays where it was, a dot marking where it is in the whole.
			if (b.hidden) return;
			// With no magnets at all nothing gathers, so a grid stays a grid.
			if (!pulling.length && !b.driven && this.magnets.length && !W.walls.on && !W.gravity.x && !W.gravity.y) {
				fx[i]! -= b.x * centering;
				fy[i]! -= b.y * centering;
			}
			fx[i]! += W.wind.x * gust;
			fy[i]! += W.wind.y * gust;
			if (W.swirl.strength) {
				const dx = b.x - W.swirl.x;
				const dy = b.y - W.swirl.y;
				const d = Math.hypot(dx, dy);
				if (d > 0.001 && d < W.swirl.radius) {
					// Around the center, strongest halfway out, a little inward so it doesn't fling.
					const f = W.swirl.strength * Math.sin((d / W.swirl.radius) * Math.PI);
					fx[i]! += (-dy / d) * f - (dx / d) * f * 0.1;
					fy[i]! += (dx / d) * f - (dy / d) * f * 0.1;
				}
			}
			if (W.fizz) {
				fx[i]! += (this.#rand() * 2 - 1) * W.fizz;
				fy[i]! += (this.#rand() * 2 - 1) * W.fizz;
			}
			if (W.home) {
				fx[i]! += (b.home.x - b.x) * W.home;
				fy[i]! += (b.home.y - b.y) * W.home;
			}
		});
		// Overlapping bodies push each other apart, by how much they overlap.
		this.#pairs((i, j) => {
			{
				const a = this.bodies[i]!;
				const b = this.bodies[j]!;
				// Two marbles in troughs part as marbles do (#marbles), round, not as boxes.
				if (a.orbiting && b.orbiting) return;
				// Things in different groups don't push each other while one is on its way: the one on its
				// way out of the crowd at the center goes through it. At rest, they keep apart.
				if (a.group !== b.group && (moving(a) || moving(b))) return;
				const A = this.box(a);
				const B = this.box(b);
				const dx = B.cx - A.cx;
				const dy = B.cy - A.cy;
				const ox = A.hw + B.hw - Math.abs(dx);
				const oy = A.hh + B.hh - Math.abs(dy);
				if (ox <= 0 || oy <= 0) return;
				const d = Math.hypot(dx, dy) || 0.001;
				// Apart along the line between them, by how much they overlap: for two squares, the
				// overlap of their sizes along that line; with a card open, of their boxes.
				const over = a.extraH || b.extraH ? Math.min(ox, oy) : (a.size + b.size) / 2 - d;
				const push = (over / d) * separation;
				// Two at exactly the same place separate along a direction their order fixes.
				const px = d < 0.01 ? (j - i) * 0.1 : dx * push;
				const py = d < 0.01 ? 0 : dy * push;
				// A driven thing isn't pushed back: it pushes the other aside.
				const ka = a.driven && !b.driven ? 0 : b.driven && !a.driven ? 2 : 1;
				const kb = 2 - ka;
				fx[i]! -= px * ka;
				fy[i]! -= py * ka;
				fx[j]! += px * kb;
				fy[j]! += py * kb;
			}
		});
		const px = new Float64Array(this.bodies.length);
		const py = new Float64Array(this.bodies.length);
		const bounced = new Uint8Array(this.bodies.length);
		this.bodies.forEach((b, i) => {
			px[i] = b.x;
			py[i] = b.y;
			if (b.pinned || b.stuck) return void (b.vx = b.vy = 0);
			// Forces move a heavy thing less; gravity moves everything alike.
			const m = this.massOf(b);
			b.vx = (b.vx + fx[i]! / m + W.gravity.x) * damping;
			b.vy = (b.vy + fy[i]! / m + W.gravity.y) * damping;
			// Friction: a thing slower than it stops, so nothing quivers at rest (not while fizz,
			// which is meant to jiggle, is on).
			if (!W.fizz && Math.hypot(b.vx, b.vy) < W.friction) b.vx = b.vy = 0;
			if (b.driven > 0) b.driven--;
			b.x += b.vx;
			b.y += b.vy;
			if (W.walls.on) bounced[i]! |= this.#walls(b);
		});
		this.#marbles();
		const touching = this.#unoverlap();
		// After the overlap pass, the walls again, and each thing's speed is how far it really
		// moved, so things pressed together lose the speed they can't use and come to rest.
		let fastest = 0;
		let settleGrid: Grid | undefined;
		this.bodies.forEach((b, i) => {
			if (b.pinned || b.stuck) return;
			if (W.walls.on && !W.walls.wrap) bounced[i]! |= this.#walls(b);
			// Static friction: a thing pressed against others that would move only a hair stays
			// put. Otherwise a steady pull into a crowd, undone by the overlap pass each step,
			// leaves it quivering by a pixel or so and the space never comes to rest. Fizz is meant
			// to jiggle, so not while it is on.
			if (touching[i] && !bounced[i] && !b.driven && !W.fizz && Math.hypot(b.x - px[i]!, b.y - py[i]!) < STICTION && this.#clear(b, px[i]!, py[i]!, (settleGrid ??= this.#grid()))) {
				b.x = px[i]!;
				b.y = py[i]!;
				b.vx = b.vy = 0;
				return;
			}
			// A wrap jumps across the space, and a bounce keeps the speed the wall gave it.
			if (!(W.walls.on && W.walls.wrap)) {
				if (!(bounced[i]! & 1)) b.vx = b.x - px[i]!;
				if (!(bounced[i]! & 2)) b.vy = b.y - py[i]!;
			}
			if (b.flying && Math.hypot(b.vx, b.vy) < this.o.flying) b.flying = false;
			fastest = Math.max(fastest, Math.hypot(b.vx, b.vy));
		});
		if (this.aggregate.on) this.#aggregate();
		// A card still inflating or deflating keeps the space from settling.
		return inflating ? Math.max(fastest, this.o.restSpeed * 2) : fastest;
	}

	/**
	 * The bodies by where they are, so the overlap passes test each thing only against its
	 * neighbors, not against all of them. Things shown go into square cells a little over twice the
	 * size of nearly all of them, so two that can touch are in the same cell or next-door cells; a
	 * thing bigger than those, or with its card open (few at a time), is in `big` and tested against
	 * every other.
	 */
	#grid(): Grid {
		const n = this.bodies.length;
		// Cells fit the ordinary things; a thing bigger than nearly all (one in focus is drawn larger)
		// goes in `big` with the open cards, so one large picture doesn't make every cell large.
		const halves: number[] = [];
		for (const b of this.bodies) if (!b.hidden) halves.push(b.size / 2);
		halves.sort((a, b) => a - b);
		const half = halves.length ? halves[Math.min(halves.length - 1, Math.floor(halves.length * 0.95))]! : 0;
		const cell = Math.max(1e-6, 2.5 * half + this.o.gap);
		const at = new Map<number, number[]>();
		const big: number[] = [];
		const gx = new Int32Array(n);
		const gy = new Int32Array(n);
		for (let i = 0; i < n; i++) {
			const b = this.bodies[i]!;
			if (b.hidden) continue;
			if (b.extraH > 0 || b.size / 2 > half) {
				big.push(i);
				continue;
			}
			gx[i] = Math.floor(b.x / cell);
			gy[i] = Math.floor(b.y / cell);
			const k = gx[i]! * 65_536 + gy[i]!;
			const list = at.get(k);
			if (list) list.push(i);
			else at.set(k, [i]);
		}
		return { cell, at, big, gx, gy };
	}

	/**
	 * Each pair (i, j), i < j, of bodies shown that may touch: each body with those in its own and
	 * the eight cells around it, and with the big ones, in an order fixed by where they are.
	 */
	#pairs(visit: (i: number, j: number) => void): void {
		const n = this.bodies.length;
		const G = this.#grid();
		const isBig = new Uint8Array(n);
		for (const i of G.big) isBig[i] = 1;
		const near: number[] = [];
		for (let i = 0; i < n; i++) {
			if (this.bodies[i]!.hidden) continue;
			near.length = 0;
			if (isBig[i]) {
				for (let j = i + 1; j < n; j++) if (!this.bodies[j]!.hidden) near.push(j);
			} else {
				for (let dx = -1; dx <= 1; dx++)
					for (let dy = -1; dy <= 1; dy++) {
						const c = G.at.get((G.gx[i]! + dx) * 65_536 + G.gy[i]! + dy);
						if (c) for (const j of c) if (j > i) near.push(j);
					}
				for (const j of G.big) if (j > i) near.push(j);
			}
			for (const j of near) visit(i, j);
		}
	}

	/** A body's open card, the box below its picture, or null when its card is shut. */
	#card(b: Body): { cx: number; cy: number; hw: number; hh: number } | null {
		if (b.extraH < 1) return null;
		return { cx: b.x, cy: b.y + b.size / 2 + b.extraH / 2, hw: b.size / 2, hh: b.extraH / 2 };
	}

	/**
	 * How far a point is from a box, and the box's nearest point to it. A point inside the box is
	 * `inside`, `d` its distance to the nearest side and (nx, ny) the way out through that side.
	 */
	#reach(A: { cx: number; cy: number; hw: number; hh: number }, x: number, y: number) {
		const dx = x - A.cx;
		const dy = y - A.cy;
		const px = A.cx + Math.max(-A.hw, Math.min(A.hw, dx));
		const py = A.cy + Math.max(-A.hh, Math.min(A.hh, dy));
		if (Math.abs(dx) < A.hw && Math.abs(dy) < A.hh) {
			const ex = A.hw - Math.abs(dx);
			const ey = A.hh - Math.abs(dy);
			// Out the side the point is nearest: the box moves the other way from the point.
			return ex < ey ? { inside: true, d: ex, px, py, nx: dx > 0 ? -1 : 1, ny: 0 } : { inside: true, d: ey, px, py, nx: 0, ny: dy > 0 ? -1 : 1 };
		}
		return { inside: false, d: Math.hypot(x - px, y - py), px, py, nx: 0, ny: 0 };
	}

	/** Whether `b` put at (x, y) would overlap no other thing shown and no magnet. */
	#clear(b: Body, x: number, y: number, grid?: Grid): boolean {
		const mr = this.o.baseSize * this.o.magnetBody;
		const card = this.#card({ ...b, x, y });
		for (const m of this.magnets) {
			if (!m.params.enabled) continue;
			if (Math.hypot(x - m.position.x, y - m.position.y) < mr + b.size / 2) return false;
			if (card && this.#reach(card, m.position.x, m.position.y).d < mr) return false;
		}
		const A = this.box({ ...b, x, y });
		const overlaps = (o: Body): boolean => {
			if (o === b || o.hidden) return false;
			const B = this.box(o);
			return A.hw + B.hw - Math.abs(B.cx - A.cx) > 0 && A.hh + B.hh - Math.abs(B.cy - A.cy) > 0;
		};
		// With a card open, against every thing; otherwise against its neighbors in the grid.
		const G = grid ?? this.#grid();
		if (b.extraH > 0 || b.size > G.cell / 1.25) return !this.bodies.some(overlaps);
		const cx = Math.floor(x / G.cell);
		const cy = Math.floor(y / G.cell);
		for (let dx = -1; dx <= 1; dx++)
			for (let dy = -1; dy <= 1; dy++) for (const j of G.at.get((cx + dx) * 65_536 + cy + dy) ?? []) if (overlaps(this.bodies[j]!)) return false;
		for (const j of G.big) if (overlaps(this.bodies[j]!)) return false;
		return true;
	}

	/**
	 * No two things overlap: any two that do move apart along the axis where they overlap least,
	 * each half the way, or all of it when the other can't move (pinned, stuck, or held). A few
	 * passes settle chains of them. A thrown thing flies over the others until it slows below
	 * `flying`, and things pulled to different magnets, or by none, pass through each other, so
	 * nothing jams on its way across a crowd; the soft push keeps them apart at rest. The soft push in `step` keeps things moving apart smoothly;
	 * this makes sure the pictures never cover each other.
	 */
	#unoverlap(passes = 3): Uint8Array {
		const n = this.bodies.length;
		const touching = new Uint8Array(n);
		const mr = this.o.baseSize * this.o.magnetBody;
		// Out of every magnet's solid circle: a thing is pushed straight away from its center.
		const offMagnets = (): boolean => {
			let out = false;
			for (let bi = 0; bi < this.bodies.length; bi++) {
				const b = this.bodies[bi]!;
				if (b.hidden || b.pinned || b.stuck) continue;
				for (const m of this.magnets) {
					if (!m.params.enabled) continue;
					// The magnet's solid circle against the picture, as a circle the way it always was.
					const dx = b.x - m.position.x;
					const dy = b.y - m.position.y;
					const d = Math.hypot(dx, dy);
					const min = mr + b.size / 2 + this.o.gap;
					if (d < min) {
						// Exactly on the center, it leaves along a direction its id fixes, the same everywhere.
						const ang = d > 0.001 ? Math.atan2(dy, dx) : (b.thing.id.length * 2.399) % (2 * Math.PI);
						b.x = m.position.x + Math.cos(ang) * min;
						b.y = m.position.y + Math.sin(ang) * min;
					} else {
						// And against its open card, the box below the picture, so a magnet never sits on a description.
						const card = this.#card(b);
						if (!card) continue;
						const r = this.#reach(card, m.position.x, m.position.y);
						const cmin = mr + this.o.gap;
						if (r.d >= cmin) continue;
						if (r.inside) {
							b.x += r.nx * (r.d + cmin);
							b.y += r.ny * (r.d + cmin);
						} else {
							b.x += ((r.px - m.position.x) / (r.d || 1)) * (cmin - r.d);
							b.y += ((r.py - m.position.y) / (r.d || 1)) * (cmin - r.d);
						}
					}
					touching[bi] = 1;
					out = true;
				}
			}
			return out;
		};
		for (let k = 0; k < passes; k++) {
			let moved = false;
			if (offMagnets()) moved = true;
			this.#pairs((i, j) => {
				const a = this.bodies[i]!;
				if (a.flying || a.hidden || a.orbiting) return;
				{
					const b = this.bodies[j]!;
					if (b.flying || b.hidden || b.orbiting) return;
					// Things on their way to different magnets pass through each other, and a thing on
					// its way to a magnet passes through the crowd no magnet pulls, which the center
					// holds: started inside it, it would otherwise stay there. Once both are at rest
					// (TRANSIT), they keep apart like any two. So do things on their
					// way home (the spring home is on), until they get there.
					if (a.group !== b.group && (a.group || b.group) && (moving(a) || moving(b))) return;
					if (this.world.home && (Math.hypot(a.x - a.home.x, a.y - a.home.y) > a.size || Math.hypot(b.x - b.home.x, b.y - b.home.y) > b.size)) return;
					const A = this.box(a);
					const B = this.box(b);
					const dx = B.cx - A.cx;
					const dy = B.cy - A.cy;
					const ox = A.hw + B.hw + this.o.gap - Math.abs(dx);
					const oy = A.hh + B.hh + this.o.gap - Math.abs(dy);
					if (ox <= 0 || oy <= 0) return;
					const fixedA = a.pinned || a.stuck;
					const fixedB = b.pinned || b.stuck;
					if (fixedA && fixedB) return;
					// A driven thing shoves the other aside, moving only a little itself.
					const sa = fixedA ? 0 : fixedB ? 1 : a.driven && !b.driven ? 0.1 : b.driven && !a.driven ? 0.9 : 0.5;
					const sb = 1 - sa;
					// Along the axis of least overlap; two at one place part by their order.
					if (ox < oy) {
						const sx = dx > 0 || (dx === 0 && j > i) ? 1 : -1;
						a.x -= sx * ox * sa;
						b.x += sx * ox * sb;
					} else {
						const sy = dy > 0 || (dy === 0 && j > i) ? 1 : -1;
						a.y -= sy * oy * sa;
						b.y += sy * oy * sb;
					}
					touching[i] = touching[j] = 1;
					moved = true;
				}
			});
			if (!moved) break;
		}
		// The magnets last: a thing may share a crowd's edge, but never sits on a magnet.
		offMagnets();
		return touching;
	}

	/**
	 * The trough of every magnet with orbitals, for the bodies it pulls best: the troughs one
	 * radius step apart (`orbitals` thing-sizes), each holding as many as fit around it (a
	 * thing's size apart, and with dips no more than its dips), best scores innermost. A body
	 * pulled by several such magnets takes the one that pulls it most. A held body (pinned) keeps
	 * its place in the order, so grabbing one doesn't reshuffle the rest.
	 */
	#orbitals(): Map<Body, Trough> {
		const out = new Map<Body, Trough>();
		const claimed = new Map<Body, number>();
		for (const m of this.magnets) {
			const p = m.params;
			if (!p.enabled || !p.orbitals) continue;
			m.phase += p.spin;
			const mine = this.bodies
				.filter((b) => !b.hidden && m.pulls(b.thing))
				.filter((b) => (claimed.get(b) ?? -1) < m.score(b.thing))
				.sort((a, b) => m.score(b.thing) - m.score(a.thing) || a.thing.id.localeCompare(b.thing.id));
			if (!mine.length) continue;
			const size = Math.max(...mine.slice(0, 8).map((b) => b.size));
			const step = size * Math.max(1.15, p.orbitals);
			let i = 0;
			for (let ring = 0; i < mine.length; ring++) {
				const r = step * (ring + 1);
				const dips = 8 * (ring + 1);
				const fits = Math.max(1, Math.floor((2 * Math.PI * r) / (size * 1.15)));
				const fit = p.snap ? Math.min(fits, dips) : fits;
				const here = mine.slice(i, i + fit);
				for (const b of here) {
					out.set(b, { magnet: m, r, dips, dip: 0 });
					claimed.set(b, m.score(b.thing));
				}
				if (p.snap) this.#dips(here, out, m, dips);
				i += fit;
			}
		}
		return out;
	}

	/**
	 * Each body in a trough with dips takes a dip of its own, the nearest one free, those nearest
	 * a dip choosing first: two never settle in one dip, wedged against each other.
	 */
	#dips(here: Body[], out: Map<Body, Trough>, m: Magnet, dips: number): void {
		const unit = (2 * Math.PI) / dips;
		const at = (b: Body) => turn(Math.atan2(b.y - m.position.y, b.x - m.position.x) - m.phase) / unit;
		const taken = new Set<number>();
		const order = here.map((b) => ({ b, u: at(b) })).sort((x, y) => Math.abs(x.u - Math.round(x.u)) - Math.abs(y.u - Math.round(y.u)));
		for (const { b, u } of order) {
			// The free dips, nearest first.
			let pick = Math.round(u);
			for (let k = 0, best = Infinity; k < dips; k++) {
				const c = Math.floor(u) - Math.floor(dips / 2) + k;
				if (taken.has(((c % dips) + dips) % dips) || Math.abs(c - u) >= best) continue;
				(best = Math.abs(c - u)), (pick = c);
			}
			taken.add(((pick % dips) + dips) % dips);
			out.get(b)!.dip = m.phase + pick * unit;
		}
	}

	/**
	 * A body's push in its trough: toward the trough's radius, as hard as the magnet's strength,
	 * and around it either into the nearest dip (snap; the dips turn with the spin) or, smooth,
	 * toward the spin's speed (none with no spin: it rolls on until it slows).
	 */
	#trough(b: Body, t: Trough): Vec {
		const m = t.magnet;
		const p = m.params;
		const k = ORBIT_PULL * Math.max(0, p.strength);
		const dx = b.x - m.position.x;
		const dy = b.y - m.position.y;
		const d = Math.hypot(dx, dy);
		const ux = d > 0.001 ? dx / d : 1;
		const uy = d > 0.001 ? dy / d : 0;
		const fr = (t.r - d) * k;
		let ft = 0;
		if (p.snap) ft = k * t.r * turn(t.dip - Math.atan2(dy, dx));
		else if (p.spin) ft = (p.spin * t.r - (b.vx * -uy + b.vy * ux)) * 0.05;
		return { x: ux * fr - uy * ft, y: uy * fr + ux * ft };
	}

	/**
	 * Things in troughs are marbles: two that touch part along the line between them, by their
	 * masses, and bounce a little; a held thing doesn't move, so it pushes the others along.
	 */
	#marbles(passes = 3): void {
		const list = this.bodies.filter((b) => !b.hidden && (b.orbiting || (b.pinned && this.bodies.some((o) => o.orbiting))));
		if (list.length < 2) return;
		const bounce = 0.5;
		for (let k = 0; k < passes; k++) {
			let moved = false;
			for (let i = 0; i < list.length; i++) {
				const a = list[i]!;
				for (let j = i + 1; j < list.length; j++) {
					const b = list[j]!;
					const fixedA = a.pinned || a.stuck;
					const fixedB = b.pinned || b.stuck;
					if (fixedA && fixedB) continue;
					if (!a.orbiting && !b.orbiting) continue;
					const dx = b.x - a.x;
					const dy = b.y - a.y;
					const d = Math.hypot(dx, dy);
					const min = (a.size + b.size) / 2 + this.o.gap;
					if (d >= min) continue;
					const nx = d > 0.001 ? dx / d : 1;
					const ny = d > 0.001 ? dy / d : 0;
					const ma = this.massOf(a);
					const mb = this.massOf(b);
					const wa = fixedA ? 0 : fixedB ? 1 : mb / (ma + mb);
					const wb = 1 - wa;
					// Coming together, they bounce: the speed they meet at, partly given back.
					const vn = k ? 0 : Math.min(0, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny) * bounce;
					const over = min - d - vn;
					a.x -= nx * over * wa;
					a.y -= ny * over * wa;
					b.x += nx * over * wb;
					b.y += ny * over * wb;
					moved = true;
				}
			}
			if (!moved) break;
		}
	}

	/** Bounce a body off the walls, or wrap it around them. Returns 1 if it bounced across, 2 down, 3 both. */
	#walls(b: Body): number {
		const w = this.world.walls;
		const h = b.size / 2;
		if (w.wrap) {
			const wd = w.x1 - w.x0;
			const ht = w.y1 - w.y0;
			if (b.x < w.x0) b.x += wd;
			else if (b.x > w.x1) b.x -= wd;
			if (b.y < w.y0) b.y += ht;
			else if (b.y > w.y1) b.y -= ht;
			return 0;
		}
		let hit = 0;
		if (b.x - h < w.x0) (b.x = w.x0 + h), (b.vx = Math.abs(b.vx) * w.bounce), (hit |= 1);
		else if (b.x + h > w.x1) (b.x = w.x1 - h), (b.vx = -Math.abs(b.vx) * w.bounce), (hit |= 1);
		if (b.y - h < w.y0) (b.y = w.y0 + h), (b.vy = Math.abs(b.vy) * w.bounce), (hit |= 2);
		else if (b.y + h > w.y1) (b.y = w.y1 - h), (b.vy = -Math.abs(b.vy) * w.bounce), (hit |= 2);
		return hit;
	}

	/** One round of diffusion-limited aggregation: free things touching stuck ones stick. */
	#aggregate(): void {
		const A = this.aggregate;
		for (const b of this.bodies) if (b.pinned) b.stuck = true;
		if (A.magnetSeeds)
			for (const b of this.bodies)
				if (!b.stuck)
					for (const m of this.magnets)
						if (m.pulls(b.thing) && Math.hypot(b.x - m.position.x, b.y - m.position.y) < b.size) b.stuck = true;
		const stuck = this.bodies.filter((b) => b.stuck);
		for (const b of this.bodies) {
			if (b.stuck) continue;
			for (const s of stuck) {
				const touch = (b.size + s.size) / 2 + this.o.gap + 2;
				if (Math.abs(b.x - s.x) < touch && Math.abs(b.y - s.y) < touch && this.#rand() < A.stickiness) {
					b.stuck = true;
					b.vx = b.vy = 0;
					break;
				}
			}
		}
	}

	/** Steps until settled, `max` at most. Returns the steps taken. */
	settle(max = 2000): number {
		for (let n = 1; n <= max; n++) if (this.step() < this.o.restSpeed) return n;
		return max;
	}

	/** The topmost body under a point, the last drawn first. */
	bodyAt(p: Vec): Body | undefined {
		for (let i = this.bodies.length - 1; i >= 0; i--) {
			const b = this.bodies[i]!;
			if (b.hidden) continue;
			const B = this.box(b);
			if (Math.abs(p.x - B.cx) <= B.hw && Math.abs(p.y - B.cy) <= B.hh) return b;
		}
		return undefined;
	}

	magnetAt(p: Vec, r = 24): Magnet | undefined {
		return this.magnets.find((m) => Math.hypot(p.x - m.position.x, p.y - m.position.y) <= r);
	}

	/** The bounds of everything, for fitting it to a view. */
	bounds(): { x0: number; y0: number; x1: number; y1: number } {
		let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
		for (const b of this.bodies) {
			if (b.hidden) continue;
			x0 = Math.min(x0, b.x - b.size / 2);
			y0 = Math.min(y0, b.y - b.size / 2);
			x1 = Math.max(x1, b.x + b.size / 2);
			y1 = Math.max(y1, b.y + b.size / 2);
		}
		for (const m of this.magnets) {
			x0 = Math.min(x0, m.position.x - 40);
			y0 = Math.min(y0, m.position.y - 20);
			x1 = Math.max(x1, m.position.x + 40);
			y1 = Math.max(y1, m.position.y + 20);
		}
		return Number.isFinite(x0) ? { x0, y0, x1, y1 } : { x0: -100, y0: -100, x1: 100, y1: 100 };
	}

	arrangement(): Arrangement {
		const bodies: Arrangement["bodies"] = {};
		for (const b of this.bodies)
			bodies[b.thing.id] = { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, ...(b.pinned ? { pinned: true } : {}), ...(b.stuck ? { stuck: true } : {}), ...(b.scale !== 1 ? { scale: b.scale } : {}) };
		return {
			version: 1,
			bodies,
			magnets: this.magnets.map((m) => ({ id: m.id, search: m.search, x: m.position.x, y: m.position.y, params: { ...m.params }, ...(m.facet ? { facet: m.facet } : {}), ...(m.field !== "all" ? { field: m.field } : {}) })),
			world: structuredClone(this.world),
			...(this.aggregate.on ? { aggregate: { ...this.aggregate } } : {})
		};
	}

	/** Put the bodies and magnets where an arrangement says. Things it doesn't name keep their places. */
	restore(a: Arrangement): void {
		for (const b of this.bodies) {
			const at = a.bodies[b.thing.id];
			if (!at) continue;
			b.x = at.x;
			b.y = at.y;
			b.vx = b.vy = 0;
			b.pinned = !!at.pinned;
			b.stuck = !!at.stuck;
			b.scale = at.scale ?? 1;
		}
		this.magnets = a.magnets.map((m) => {
			const mg = new Magnet(m.id, m.search, m.params ?? {}, { x: m.x, y: m.y }, m.facet);
			if (m.field) mg.field = m.field;
			return mg;
		});
		this.world = worldOf(a.world);
		this.#rand = rng(this.world.seed);
		this.aggregate = a.aggregate ? { ...a.aggregate } : { ...this.aggregate, on: false };
		this.setHome();
	}
}
