/**
 * The world a space's things move in: the forces on every thing at once, beside the magnets
 * that pull some of them. Every one is off at its default, so a space with no world settings
 * behaves as before.
 *
 * - **Gravity**: a steady pull in one direction on everything, the same for big and small
 *   things, as Galileo found. Phones can set it by tilting, together (`tilt`), as in
 *   SpaceCraft.
 * - **Mass**: a thing's mass grows with its area, so big things (good matches) push small
 *   ones aside, and the small ones roll into the valleys between them.
 * - **Wind**: a steady push, with gusts that come and go.
 * - **Swirl**: a whirlpool around a point, which sends things around it.
 * - **Fizz**: a small random jiggle on every thing, like molecules in a warm gas, so a packed
 *   space keeps finding better arrangements.
 * - **Home**: a spring back to where each thing was when the space was last arranged, so
 *   after a shake or an explosion everything finds its way back.
 * - **Friction**: a thing moving slower than this stops, so things come to rest instead of
 *   quivering (not while fizz is on).
 * - **Center**: a gentle pull toward the middle on things no magnet holds, while magnets hold
 *   others, so they don't drift away; 0 turns it off.
 * - **Walls**: a box around the space, which things bounce off (`bounce` sets how much of
 *   their speed they keep), or wrap around, leaving one side and coming back at the other.
 *
 * Randomness comes from a seeded generator, so every screen given the same seed and the same
 * inputs computes the same motion.
 */
import type { Vec } from "./magnet.js";

export interface WorldParams {
	gravity: Vec;
	/** Mass grows with area: 0 makes every thing weigh the same, 1 by its area. */
	mass: number;
	wind: Vec;
	/** How strong the gusts are, as a fraction of the wind. */
	gusts: number;
	swirl: { x: number; y: number; strength: number; radius: number };
	fizz: number;
	home: number;
	walls: { on: boolean; wrap: boolean; x0: number; y0: number; x1: number; y1: number; bounce: number };
	/** The pull toward the center on things no magnet holds, while magnets hold others; 0 is off. */
	center: number;
	/** A thing slower than this, in points per step, stops. */
	friction: number;
	/**
	 * A thing's card, its title, description and tags below its picture: it opens as you zoom in,
	 * from nothing when the picture is `from` pixels across on screen to all of it at `to`, eased,
	 * and opens as far as `height` of its full height, pushing the others aside as it grows.
	 */
	cards: { from: number; to: number; height: number };
	seed: number;
}

export const WORLD_DEFAULTS: WorldParams = {
	gravity: { x: 0, y: 0 },
	mass: 0,
	wind: { x: 0, y: 0 },
	gusts: 0.5,
	swirl: { x: 0, y: 0, strength: 0, radius: 600 },
	fizz: 0,
	home: 0,
	walls: { on: false, wrap: false, x0: -1500, y0: -1000, x1: 1500, y1: 1000, bounce: 0.6 },
	center: 0.002,
	friction: 0.1,
	cards: { from: 110, to: 260, height: 1 },
	seed: 1
};

/**
 * Each setting's meaning and range, for the sheet generated from them. Paths name nested values.
 * `curve`, where given, is how its slider reaches its range: the slider's position (0 to 1) raised
 * to that power, so a curve of 3 spends most of the slider on small values, for subtle settings,
 * and still reaches the max at the top.
 */
export const WORLD_SHEET: Record<string, { category: string; description: string; min?: number; max?: number; step?: number; curve?: number }> = {
	"gravity.x": { category: "Gravity", description: "The pull to the right (negative: to the left)", min: -2, max: 2, step: 0.01 },
	"gravity.y": { category: "Gravity", description: "The pull down (negative: up)", min: -2, max: 2, step: 0.01 },
	mass: { category: "Gravity", description: "How much more big things weigh than small ones", min: 0, max: 2, step: 0.05 },
	"wind.x": { category: "Wind", description: "The wind to the right", min: -2, max: 2, step: 0.01 },
	"wind.y": { category: "Wind", description: "The wind down", min: -2, max: 2, step: 0.01 },
	gusts: { category: "Wind", description: "How gusty the wind is", min: 0, max: 2, step: 0.05 },
	"swirl.strength": { category: "Swirl", description: "The whirlpool's strength (negative turns the other way)", min: -5, max: 5, step: 0.05 },
	"swirl.radius": { category: "Swirl", description: "How far the whirlpool reaches", min: 0, max: 5000, step: 10 },
	"swirl.x": { category: "Swirl", description: "The whirlpool's center, across", min: -5000, max: 5000, step: 1 },
	"swirl.y": { category: "Swirl", description: "The whirlpool's center, down", min: -5000, max: 5000, step: 1 },
	fizz: { category: "Fizz", description: "The random jiggle on every thing", min: 0, max: 5, step: 0.001, curve: 3 },
	"cards.from": { category: "Cards", description: "How big a picture is on screen, in pixels, when its card starts to open", min: 20, max: 600, step: 5 },
	"cards.to": { category: "Cards", description: "How big it is when its card is all the way open", min: 40, max: 1200, step: 5 },
	"cards.height": { category: "Cards", description: "How far a card opens, as a part of its full height", min: 0, max: 1.5, step: 0.05 },
	home: { category: "Home", description: "The spring back to where things were arranged", min: 0, max: 0.2, step: 0.001 },
	"walls.on": { category: "Walls", description: "A box around the space" },
	"walls.wrap": { category: "Walls", description: "Things leaving one side come back at the other" },
	"walls.bounce": { category: "Walls", description: "How much speed a thing keeps when it bounces", min: 0, max: 1.2, step: 0.05 },
	center: { category: "World", description: "A gentle pull toward the middle on the things no magnet holds, so they gather instead of drifting off; not a magnet, and 0 turns it off", min: 0, max: 0.02, step: 0.0005 },
	friction: { category: "World", description: "A thing slower than this stops, so nothing quivers at rest", min: 0, max: 2, step: 0.01 },
	seed: { category: "World", description: "The seed for the world's randomness", min: 0, max: 1e9, step: 1 }
};

/** A world's settings, missing ones filled in from the defaults. */
export function world(p: DeepPartial<WorldParams> = {}): WorldParams {
	return {
		...WORLD_DEFAULTS,
		...p,
		gravity: { ...WORLD_DEFAULTS.gravity, ...p.gravity },
		wind: { ...WORLD_DEFAULTS.wind, ...p.wind },
		swirl: { ...WORLD_DEFAULTS.swirl, ...p.swirl },
		walls: { ...WORLD_DEFAULTS.walls, ...p.walls },
		cards: { ...WORLD_DEFAULTS.cards, ...p.cards }
	} as WorldParams;
}

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

/** Read a setting by its sheet path ("walls.bounce"). */
export function getPath(w: WorldParams, path: string): unknown {
	return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], w);
}

/** Set a setting by its sheet path. */
export function setPath(w: WorldParams, path: string, value: unknown): void {
	const keys = path.split(".");
	const last = keys.pop()!;
	const at = keys.reduce<Record<string, unknown>>((o, k) => o[k] as Record<string, unknown>, w as unknown as Record<string, unknown>);
	at[last] = value;
}

/** mulberry32: a small, fast, seeded generator of numbers in [0, 1). */
export function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Gravity from the tilts of several phones, as SpaceCraft's cooperative tilt did: each phone's
 * tilt in degrees, left and right (`tiltX`) and toward and away (`tiltZ`), averaged, so a group
 * of people tilting together roll the things together. `strength` is the gravity a phone tilted
 * 90 degrees gives.
 */
export function tiltGravity(tilts: readonly { tiltX: number; tiltZ: number }[], strength = 1): Vec {
	if (!tilts.length) return { x: 0, y: 0 };
	let x = 0;
	let y = 0;
	for (const t of tilts) {
		x += Math.sin((Math.max(-90, Math.min(90, t.tiltX)) * Math.PI) / 180);
		y += Math.sin((Math.max(-90, Math.min(90, t.tiltZ)) * Math.PI) / 180);
	}
	return { x: (x / tilts.length) * strength, y: (y / tilts.length) * strength };
}
