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
 * it together, or rock it if they pull against each other.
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
}

export interface PresenceOptions {
	/** How hard a push moves a thing. */
	push?: number;
	/** How fast a turtle turns, radians per step. */
	turn?: number;
	/** Drag on a flying avatar, per step. */
	airDrag?: number;
	/** Slower than this, a flying avatar lands on what is under it. */
	landSpeed?: number;
	/** The jump's speed for a jump of power 1. */
	jumpSpeed?: number;
}

export class Presences {
	avatars: Avatar[] = [];
	o: Required<PresenceOptions>;

	constructor(public space: Space, o: PresenceOptions = {}) {
		this.o = { push: 1.5, turn: 0.08, airDrag: 0.97, landSpeed: 2, jumpSpeed: 26, ...o };
	}

	add(a: Partial<Avatar> & { id: string; soul?: string }): Avatar {
		const av: Avatar = { soul: a.id, name: a.id, color: "#7fffd4", on: null, x: 0, y: 0, vx: 0, vy: 0, heading: -Math.PI / 2, hovering: false, thrust: { x: 0, y: 0 }, left: null, airtime: 0, ...a };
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

	/** Put an avatar on a thing, at its middle. */
	land(a: Avatar, thingId: string): void {
		a.on = thingId;
		a.x = a.y = a.vx = a.vy = 0;
		a.hovering = false;
		a.left = null;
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
			if (b) {
				// Standing still is no push: the platform rests as any other thing does.
				if (!a.thrust.x && !a.thrust.y) continue;
				const p = pushes.get(b) ?? { x: 0, y: 0 };
				pushes.set(b, { x: p.x + a.thrust.x, y: p.y + a.thrust.y });
			} else if (!a.hovering) {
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
					if (under && under.thing.id !== a.left) this.land(a, under.thing.id);
				}
			} else if (a.thrust.x || a.thrust.y) {
				// Hovering, a push sends it on.
				a.hovering = false;
				a.vx = a.thrust.x * this.o.push * 4;
				a.vy = a.thrust.y * this.o.push * 4;
			}
			a.thrust = { x: 0, y: 0 };
		}
		for (const [b, p] of pushes) {
			if (b.pinned || b.hidden) continue;
			b.vx += p.x * this.o.push;
			b.vy += p.y * this.o.push;
			b.stuck = false;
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

	/** The shown thing nearest in a direction from an avatar, for hopping to it. */
	nextInDirection(a: Avatar, dx: number, dy: number): Body | undefined {
		const p = this.where(a);
		const len = Math.hypot(dx, dy) || 1;
		const ux = dx / len;
		const uy = dy / len;
		let best: Body | undefined;
		let score = Infinity;
		for (const b of this.space.bodies) {
			if (b.hidden || b.thing.id === a.on) continue;
			const vx = b.x - p.x;
			const vy = b.y - p.y;
			const along = vx * ux + vy * uy;
			if (along <= 0) continue;
			const across = Math.abs(vx * uy - vy * ux);
			const s = along + across * 2.5;
			if (s < score) (score = s), (best = b);
		}
		return best;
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
