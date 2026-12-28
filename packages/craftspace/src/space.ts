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
	/** Held in a slot of a magnet's orbitals: the slots are spaced apart, so it skips the overlap pass. */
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
	bodies: Record<string, { x: number; y: number; pinned?: boolean; stuck?: boolean }>;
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
		this.bodies = things.map((thing) => ({ thing, x: 0, y: 0, vx: 0, vy: 0, size: this.o.baseSize, pinned: false, home: { x: 0, y: 0 }, stuck: false, flying: false, group: "", hidden: false, orbiting: false, openH: 0, extraH: 0, extraV: 0 }));
		this.grid();
	}

	/** Change the world; a new seed starts its randomness over. */
	setWorld(w: DeepPartial<WorldParams>): void {
		const seed = this.world.seed;
		this.world = worldOf({ ...this.world, ...w, gravity: { ...this.world.gravity, ...w.gravity }, wind: { ...this.world.wind, ...w.wind }, swirl: { ...this.world.swirl, ...w.swirl }, walls: { ...this.world.walls, ...w.walls } });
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
	 * a circle in order of how common they are. Their reach goes far past the whole space, so
	 * nothing left out on the edge is missed when the view changes.
	 */
	magnetsFor(facet: string, count = 8): Magnet[] {
		const counts = new Map<string, number>();
		for (const b of this.shown()) for (const v of b.thing.facets[facet] ?? []) counts.set(v, (counts.get(v) ?? 0) + 1);
		// A value nearly everything shown has sorts nothing, so it gets no magnet.
		const shown = this.shown().length;
		const top = [...counts].filter(([, n]) => n < shown * 0.9 || counts.size === 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, count);
		// Room for each magnet's cluster: its things at their grown size, packed, around a circle.
		const grown = this.o.baseSize * (1 + this.o.grow);
		const r = Math.max(200, grown * Math.sqrt(this.shown().length) * 1.2);
		this.magnets = top.map(([value], i) => {
			const a = (i / top.length) * 2 * Math.PI - Math.PI / 2;
			return new Magnet(`${facet}:${value}`, value, { radius: FAR, strength: 2, scoreMin: 0.8 }, { x: Math.cos(a) * r, y: Math.sin(a) * r }, facet);
		});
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
			b.size = this.o.baseSize * (1 + this.o.grow * best);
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
		for (const b of this.bodies) b.orbiting = slots.has(b);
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
				// Held in a slot of a ring: a spring to it, softly, and no other magnet's pull.
				fx[i]! += (slot.x - b.x) * 0.08;
				fy[i]! += (slot.y - b.y) * 0.08;
			}
			for (const m of b.hidden || slot ? [] : this.magnets) {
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
			if (!pulling.length && this.magnets.length && !W.walls.on && !W.gravity.x && !W.gravity.y) {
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
		for (let i = 0; i < this.bodies.length; i++) {
			const a = this.bodies[i]!;
			if (a.hidden) continue;
			for (let j = i + 1; j < this.bodies.length; j++) {
				const b = this.bodies[j]!;
				if (b.hidden) continue;
				const A = this.box(a);
				const B = this.box(b);
				const dx = B.cx - A.cx;
				const dy = B.cy - A.cy;
				const ox = A.hw + B.hw - Math.abs(dx);
				const oy = A.hh + B.hh - Math.abs(dy);
				if (ox <= 0 || oy <= 0) continue;
				const d = Math.hypot(dx, dy) || 0.001;
				// Apart along the line between them, by how much they overlap: for two squares, the
				// overlap of their sizes along that line; with a card open, of their boxes.
				const over = a.extraH || b.extraH ? Math.min(ox, oy) : (a.size + b.size) / 2 - d;
				const push = (over / d) * separation;
				// Two at exactly the same place separate along a direction their order fixes.
				const px = d < 0.01 ? (j - i) * 0.1 : dx * push;
				const py = d < 0.01 ? 0 : dy * push;
				fx[i]! -= px;
				fy[i]! -= py;
				fx[j]! += px;
				fy[j]! += py;
			}
		}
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
			b.x += b.vx;
			b.y += b.vy;
			if (W.walls.on) bounced[i]! |= this.#walls(b);
		});
		const touching = this.#unoverlap();
		// After the overlap pass, the walls again, and each thing's speed is how far it really
		// moved, so things pressed together lose the speed they can't use and come to rest.
		let fastest = 0;
		this.bodies.forEach((b, i) => {
			if (b.pinned || b.stuck) return;
			if (W.walls.on && !W.walls.wrap) bounced[i]! |= this.#walls(b);
			// Static friction: a thing pressed against others that would move only a hair stays
			// put. Otherwise a steady pull into a crowd, undone by the overlap pass each step,
			// leaves it quivering by a pixel or so and the space never comes to rest. Fizz is meant
			// to jiggle, so not while it is on.
			if (touching[i] && !bounced[i] && !W.fizz && Math.hypot(b.x - px[i]!, b.y - py[i]!) < STICTION && this.#clear(b, px[i]!, py[i]!)) {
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

	/** Whether `b` put at (x, y) would overlap no other thing shown and no magnet. */
	#clear(b: Body, x: number, y: number): boolean {
		const mr = this.o.baseSize * this.o.magnetBody;
		for (const m of this.magnets) if (m.params.enabled && Math.hypot(x - m.position.x, y - m.position.y) < mr + b.size / 2) return false;
		const A = this.box({ ...b, x, y });
		for (const o of this.bodies) {
			if (o === b || o.hidden) continue;
			const B = this.box(o);
			if (A.hw + B.hw - Math.abs(B.cx - A.cx) > 0 && A.hh + B.hh - Math.abs(B.cy - A.cy) > 0) return false;
		}
		return true;
	}

	/**
	 * No two things overlap: any two that do move apart along the axis where they overlap least,
	 * each half the way, or all of it when the other can't move (pinned, stuck, or held). A few
	 * passes settle chains of them. A thrown thing flies over the others until it slows below
	 * `flying`, and things pulled to different magnets pass through each other, so nothing jams
	 * on its way across a crowd; the soft push keeps them apart at rest. The soft push in `step` keeps things moving apart smoothly;
	 * this makes sure the pictures never cover each other.
	 */
	#unoverlap(passes = 3): Uint8Array {
		const n = this.bodies.length;
		const touching = new Uint8Array(n);
		const mr = this.o.baseSize * this.o.magnetBody;
		// Out of every magnet's solid circle: a thing is pushed straight away from its center.
		const offMagnets = (): boolean => {
			let out = false;
			for (const b of this.bodies) {
				if (b.hidden || b.pinned || b.stuck) continue;
				for (const m of this.magnets) {
					if (!m.params.enabled) continue;
					const dx = b.x - m.position.x;
					const dy = b.y - m.position.y;
					const d = Math.hypot(dx, dy);
					const min = mr + b.size / 2 + this.o.gap;
					if (d >= min) continue;
					// Exactly on the center, it leaves along a direction its id fixes, the same everywhere.
					const a = d > 0.001 ? Math.atan2(dy, dx) : (b.thing.id.length * 2.399) % (2 * Math.PI);
					b.x = m.position.x + Math.cos(a) * min;
					b.y = m.position.y + Math.sin(a) * min;
					touching[this.bodies.indexOf(b)] = 1;
					out = true;
				}
			}
			return out;
		};
		for (let k = 0; k < passes; k++) {
			let moved = false;
			if (offMagnets()) moved = true;
			for (let i = 0; i < n; i++) {
				const a = this.bodies[i]!;
				if (a.flying || a.hidden || a.orbiting) continue;
				for (let j = i + 1; j < n; j++) {
					const b = this.bodies[j]!;
					if (b.flying || b.hidden || b.orbiting) continue;
					// Things on their way to different magnets pass through each other, and so do
					// things on their way home (the spring home is on), until they get there.
					if (a.group !== b.group && a.group && b.group) continue;
					if (this.world.home && (Math.hypot(a.x - a.home.x, a.y - a.home.y) > a.size || Math.hypot(b.x - b.home.x, b.y - b.home.y) > b.size)) continue;
					const A = this.box(a);
					const B = this.box(b);
					const dx = B.cx - A.cx;
					const dy = B.cy - A.cy;
					const ox = A.hw + B.hw + this.o.gap - Math.abs(dx);
					const oy = A.hh + B.hh + this.o.gap - Math.abs(dy);
					if (ox <= 0 || oy <= 0) continue;
					const fixedA = a.pinned || a.stuck;
					const fixedB = b.pinned || b.stuck;
					if (fixedA && fixedB) continue;
					const sa = fixedA ? 0 : fixedB ? 1 : 0.5;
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
			}
			if (!moved) break;
		}
		// The magnets last: a thing may share a crowd's edge, but never sits on a magnet.
		offMagnets();
		return touching;
	}

	/**
	 * The slots of every magnet with orbitals, for the bodies it pulls best: ring after ring,
	 * each holding as many as fit around it (a thing's size apart), best scores innermost, evenly
	 * spaced, turned by the magnet's phase. A body pulled by several such magnets takes the one
	 * that pulls it most.
	 */
	#orbitals(): Map<Body, Vec> {
		const out = new Map<Body, Vec>();
		const claimed = new Map<Body, number>();
		for (const m of this.magnets) {
			const p = m.params;
			if (!p.enabled || !p.orbitals) continue;
			m.phase += p.spin;
			const mine = this.bodies
				.filter((b) => !b.hidden && !b.pinned && m.pulls(b.thing))
				.filter((b) => (claimed.get(b) ?? -1) < m.score(b.thing))
				.sort((a, b) => m.score(b.thing) - m.score(a.thing) || a.thing.id.localeCompare(b.thing.id));
			let i = 0;
			for (let ring = 0; i < mine.length; ring++) {
				const size = Math.max(...mine.slice(i, i + 8).map((b) => b.size));
				const r = size * (p.orbitals + ring * 1.15);
				const fit = Math.max(1, Math.floor((2 * Math.PI * r) / (size * 1.15)));
				const here = mine.slice(i, i + fit);
				here.forEach((b, j) => {
					const a = m.phase + (j / here.length) * 2 * Math.PI + ring * 0.3;
					out.set(b, { x: m.position.x + Math.cos(a) * r, y: m.position.y + Math.sin(a) * r });
					claimed.set(b, m.score(b.thing));
				});
				i += fit;
			}
		}
		return out;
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
			bodies[b.thing.id] = { x: Math.round(b.x * 10) / 10, y: Math.round(b.y * 10) / 10, ...(b.pinned ? { pinned: true } : {}), ...(b.stuck ? { stuck: true } : {}) };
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
