/**
 * Presences: where each person is in a space. There is no global selection; each person has an
 * avatar, and the avatar is somewhere. It stands on one thing at a time, its platform, or flies
 * between things. Several avatars can share a soul (one person in several places at once), and
 * several avatars can stand on the same thing, all in the same boat.
 *
 * Standing on a thing, an avatar steers it, carrying itself along:
 * - as a **puck**: push in a direction and the thing goes that way;
 * - as a **turtle**: turn, then thrust along the heading.
 * Every avatar on a thing pushes it, and their pushes add up, so people steering together move
 * it together, or rock it if they pull against each other. A push held down grows smoothly
 * stronger (up to `maxPower` times, over `ramp` steps), and while pushed a thing goes where it is
 * pushed: no magnet pulls it, and it shoves the others aside. Braking slows the thing (or, in
 * flight, the avatar) to a stop. An avatar standing still has no effect on anything.
 *
 * An avatar **hops** to a neighbor: the nearest thing in a direction (within the quarter of the
 * circle around it), flying straight to it and landing on it, wherever it has moved meanwhile.
 *
 * An avatar **jumps**: it leaves its thing along its heading, at a speed that sets how far it
 * goes, and flies. In flight it can be steered, stopped in mid-air to look around, and sent on
 * again. It lands on the first thing it comes down on: a thing within reach once it has slowed
 * enough. Nothing an avatar does is a cutscene; a person can always take over.
 */
import type { Body, Space } from "./space.js";
import type { Vec } from "./magnet.js";

export interface Avatar {
	id: string;
	/** Whose avatar it is: one soul can have several avatars. */
	soul: string;
	name: string;
	color: string;
	/** The thing it stands on, by id, or null in flight. */
	on: string | null;
	/** Where it is, on its thing (relative to the thing's center) or, in flight, on the plane. */
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Which way it faces, in radians, 0 to the right, clockwise (screen y is down). */
	heading: number;
	/** Stopped in mid-air: it stays where it is until sent on. */
	hovering: boolean;
	/** How hard it is pushing its thing this step, from the keys or a phone. */
	thrust: Vec;
	/** The thing it jumped from, which it does not land back on until it has cleared it. */
	left: string | null;
	/** Steps since it jumped. */
	airtime: number;
	/** Steps it has pushed without letting go, for the push's ramp. */
	pushing: number;
	/** The thing it is hopping to, by id: it flies to it and lands on it. */
	target: string | null;
	/** Braking this step. */
	braking: boolean;
}

export interface PresenceOptions {
	/** How hard a push moves an avatar in flight. */
	push?: number;
	/** How hard a push (a tap's, before the ramp) moves the thing an avatar stands on. */
	shove?: number;
	/** How fast a turtle turns, radians per step. */
	turn?: number;
	/** Drag on a flying avatar, per step. */
	airDrag?: number;
	/** Slower than this, a flying avatar lands on what is under it. */
	landSpeed?: number;
	/** The jump's speed for a jump of power 1. */
	jumpSpeed?: number;
	/** Steps of pushing without letting go to reach full power. */
	ramp?: number;
	/** A push held for `ramp` steps is this many times as strong as a tap. */
	maxPower?: number;
	/** Steps a thing stays driven after the last push. */
	drive?: number;
	/** Speed kept each step while braking. */
	brake?: number;
	/** Fastest a hop flies, per step. */
	hopSpeed?: number;
}

export class Presences {
	avatars: Avatar[] = [];
	o: Required<PresenceOptions>;

	constructor(public space: Space, o: PresenceOptions = {}) {
		this.o = { push: 1.5, shove: 0.4, turn: 0.08, airDrag: 0.97, landSpeed: 2, jumpSpeed: 26, ramp: 240, maxPower: 6, drive: 20, brake: 0.8, hopSpeed: 30, ...o };
	}

	add(a: Partial<Avatar> & { id: string; soul?: string }): Avatar {
		const av: Avatar = { soul: a.id, name: a.id, color: "#7fffd4", on: null, x: 0, y: 0, vx: 0, vy: 0, heading: -Math.PI / 2, hovering: false, thrust: { x: 0, y: 0 }, left: null, airtime: 0, pushing: 0, target: null, braking: false, ...a };
		this.avatars.push(av);
		return av;
	}

	get(id: string): Avatar | undefined {
		return this.avatars.find((a) => a.id === id);
	}

	/** The body an avatar stands on. */
	platform(a: Avatar): Body | undefined {
		return a.on ? this.space.bodies.find((b) => b.thing.id === a.on) : undefined;
	}

	/** Every avatar on a thing: who is in the boat. */
	aboard(thingId: string): Avatar[] {
		return this.avatars.filter((a) => a.on === thingId);
	}

	/** Where an avatar is on the plane. */
	where(a: Avatar): Vec {
		const b = this.platform(a);
		return b ? { x: b.x + a.x, y: b.y + a.y } : { x: a.x, y: a.y };
	}

	/**
	 * Put an avatar on a thing: at its middle, or with `at`, where it came down on it (inside it), so
	 * a landing doesn't jump the avatar across the thing to its middle.
	 */
	land(a: Avatar, thingId: string, at?: Vec): void {
		const b = at && this.space.bodies.find((o) => o.thing.id === thingId);
		const half = b ? b.size * 0.4 : 0;
		// Its card, when one is open, is part of the thing: an avatar can come down on it.
		const below = b ? half + b.extraH : 0;
		a.on = thingId;
		a.x = b && at ? Math.max(-half, Math.min(half, at.x - b.x)) : 0;
		a.y = b && at ? Math.max(-half, Math.min(below, at.y - b.y)) : 0;
		a.vx = a.vy = 0;
		a.hovering = false;
		a.left = null;
		a.target = null;
	}

	/** Brake this step: the thing it stands on, or itself in flight, slows to a stop. */
	brake(a: Avatar): void {
		a.braking = true;
	}

	/** How strong its push is now: a tap is 1, growing smoothly while it is held. */
	power(a: Avatar): number {
		const t = Math.min(1, a.pushing / this.o.ramp);
		return 1 + (this.o.maxPower - 1) * t * t * (3 - 2 * t);
	}

	/** Push as a puck: in a direction, this step. */
	pushPuck(a: Avatar, dx: number, dy: number): void {
		a.thrust = { x: a.thrust.x + dx, y: a.thrust.y + dy };
		if (dx || dy) a.heading = Math.atan2(dy, dx);
	}

	/** Steer as a turtle: turn by `turn` (−1 left, 1 right) and thrust by `go` along the heading. */
	steerTurtle(a: Avatar, turn: number, go: number): void {
		a.heading += turn * this.o.turn;
		a.thrust = { x: a.thrust.x + Math.cos(a.heading) * go, y: a.thrust.y + Math.sin(a.heading) * go };
	}

	/** Leave the platform along the heading, `power` 0 to 1 setting how far. */
	jump(a: Avatar, power = 1): void {
		const p = this.where(a);
		const b = this.platform(a);
		a.left = a.on;
		a.airtime = 0;
		a.target = null;
		a.on = null;
		a.x = p.x;
		a.y = p.y;
		const v = this.o.jumpSpeed * Math.max(0.1, power);
		a.vx = Math.cos(a.heading) * v + (b?.vx ?? 0);
		a.vy = Math.sin(a.heading) * v + (b?.vy ?? 0);
		a.hovering = false;
	}

	/** Stop in mid-air, or go on. */
	hover(a: Avatar, on = !a.hovering): void {
		if (a.on) return;
		a.hovering = on;
		if (on) a.vx = a.vy = 0;
	}

	/**
	 * One step, after the space's own: every thing with avatars aboard is pushed by the sum of
	 * their thrusts; flying avatars move, are steered by their thrust, slow down, and land.
	 */
	step(): void {
		const pushes = new Map<Body, Vec>();
		for (const a of this.avatars) {
			const b = this.platform(a);
			const pushed = !!(a.thrust.x || a.thrust.y);
			a.pushing = pushed ? a.pushing + 1 : 0;
			if (b) {
				if (a.braking && !b.pinned) {
					b.vx *= this.o.brake;
					b.vy *= this.o.brake;
					b.driven = Math.max(b.driven, this.o.drive);
				}
				// Standing still is no push: the platform rests as any other thing does.
				if (pushed) {
					const k = this.power(a);
					const p = pushes.get(b) ?? { x: 0, y: 0 };
					pushes.set(b, { x: p.x + a.thrust.x * k, y: p.y + a.thrust.y * k });
				}
			} else if (a.target) {
				// Hopping: straight to the thing, slowing as it comes near, and onto it.
				const to = this.space.bodies.find((o) => o.thing.id === a.target);
				if (!to || to.hidden) a.target = null;
				else {
					const dx = to.x - a.x;
					const dy = to.y - a.y;
					const d = Math.hypot(dx, dy);
					if (d < Math.max(2, to.size * 0.05)) this.land(a, to.thing.id);
					else {
						const v = Math.min(this.o.hopSpeed, Math.max(this.o.landSpeed, d * 0.25));
						a.vx = (dx / d) * v;
						a.vy = (dy / d) * v;
						a.x += a.vx;
						a.y += a.vy;
						a.heading = Math.atan2(dy, dx);
					}
				}
			} else if (!a.hovering) {
				if (a.braking) (a.vx *= this.o.brake), (a.vy *= this.o.brake);
				a.vx = (a.vx + a.thrust.x * this.o.push) * this.o.airDrag;
				a.vy = (a.vy + a.thrust.y * this.o.push) * this.o.airDrag;
				a.x += a.vx;
				a.y += a.vy;
				a.airtime++;
				// Clear of the thing it jumped from once it is outside it.
				const from = a.left ? this.space.bodies.find((b) => b.thing.id === a.left) : undefined;
				if (from && (Math.abs(a.x - from.x) > from.size / 2 || Math.abs(a.y - from.y) > from.size / 2)) a.left = null;
				if (Math.hypot(a.vx, a.vy) < this.o.landSpeed) {
					const under = this.space.bodyAt({ x: a.x, y: a.y }) ?? this.nearest({ x: a.x, y: a.y }, this.space.o.baseSize * 1.5);
					if (under && under.thing.id !== a.left) this.land(a, under.thing.id, { x: a.x, y: a.y });
				}
			} else if (pushed) {
				// Hovering, a push sends it on.
				a.hovering = false;
				a.vx = a.thrust.x * this.o.push * 4;
				a.vy = a.thrust.y * this.o.push * 4;
			}
			a.thrust = { x: 0, y: 0 };
			a.braking = false;
		}
		for (const [b, p] of pushes) {
			if (b.pinned || b.hidden) continue;
			b.vx += p.x * this.o.shove;
			b.vy += p.y * this.o.shove;
			b.stuck = false;
			b.driven = this.o.drive;
			if (Math.hypot(b.vx, b.vy) > this.space.o.flying) b.flying = true;
			b.home = { x: b.x, y: b.y };
		}
	}

	/** The shown body nearest a point, within `reach`. */
	nearest(p: Vec, reach: number): Body | undefined {
		let best: Body | undefined;
		let d = reach;
		for (const b of this.space.bodies) {
			if (b.hidden) continue;
			const dd = Math.hypot(b.x - p.x, b.y - p.y);
			if (dd < d) (best = b), (d = dd);
		}
		return best;
	}

	/**
	 * The neighbor in a direction: of the shown things in that quarter of the circle around the
	 * avatar (further along the direction than across it), the nearest, as SpaceCraft's arrow
	 * keys chose (CollectionLayoutGrid.GetNextItemId). Things at least as big as the one it
	 * stands on come first, so a hop doesn't stop on a dot.
	 */
	nextInDirection(a: Avatar, dx: number, dy: number): Body | undefined {
		const p = this.where(a);
		const len = Math.hypot(dx, dy) || 1;
		const ux = dx / len;
		const uy = dy / len;
		const min = (this.platform(a)?.size ?? this.space.o.baseSize) * 0.5;
		let best: Body | undefined;
		let bestBig: Body | undefined;
		let d0 = Infinity;
		let d1 = Infinity;
		for (const b of this.space.bodies) {
			if (b.hidden || b.thing.id === a.on) continue;
			const vx = b.x - p.x;
			const vy = b.y - p.y;
			const along = vx * ux + vy * uy;
			const across = Math.abs(vx * uy - vy * ux);
			if (along <= 0 || across >= along) continue;
			const d = Math.hypot(vx, vy);
			if (d < d0) (d0 = d), (best = b);
			if (b.size >= min && d < d1) (d1 = d), (bestBig = b);
		}
		return bestBig ?? best;
	}

	/** Hop to a thing: fly straight to it and land on it. */
	hopOnto(a: Avatar, b: Body): void {
		const p = this.where(a);
		a.left = a.on;
		a.on = null;
		a.x = p.x;
		a.y = p.y;
		a.hovering = false;
		a.target = b.thing.id;
		a.heading = Math.atan2(b.y - p.y, b.x - p.x);
	}

	/** Aim an avatar's heading at a thing and jump just hard enough to reach it. */
	hopTo(a: Avatar, b: Body): void {
		const p = this.where(a);
		const d = Math.hypot(b.x - p.x, b.y - p.y);
		a.heading = Math.atan2(b.y - p.y, b.x - p.x);
		// A flight slows by airDrag each step, so the distance covered is v / (1 - drag) at most.
		// A flight covers v * drag / (1 - drag) before it stops; aim to come down just short, at landing speed.
		const v = (d * (1 - this.o.airDrag)) / this.o.airDrag + this.o.landSpeed * 1.5;
		this.jump(a, v / this.o.jumpSpeed);
	}
}
