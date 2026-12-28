/**
 * A magnet: a search that pulls the things matching it, SpaceCraft's MagnetView.cs
 * (CalculateMagneticForce) in two dimensions, with its parameters and defaults.
 *
 * A thing whose score is in [scoreMin, scoreMax] is pulled: inside the hole (holeRadius) by
 * holeStrength (negative pushes it out), in the ring from the hole to `radius` by `strength`,
 * both times its score. `softness` (0 to 1) rounds the edges of the hole and the ring. An orbit
 * band of `orbitWidth` around the hole's edge pushes it sideways by `orbitForce`, so it
 * circles. A thing scoring under scoreMin is pushed away instead, within ejectRadius by
 * ejectStrength, or within deflectRadius by deflectStrength when another magnet pulls it, the
 * push strongest for a score of 0. Above scoreMax, nothing.
 */
import { score as scoreThing, thingWords, scoreWords, words } from "./score.js";
import type { Thing } from "./things.js";

export interface MagnetParams {
	enabled: boolean;
	strength: number;
	radius: number;
	softness: number;
	holeRadius: number;
	holeStrength: number;
	orbitForce: number;
	orbitWidth: number;
	ejectStrength: number;
	ejectRadius: number;
	deflectStrength: number;
	deflectRadius: number;
	scoreMin: number;
	scoreMax: number;
	/**
	 * Orbitals: 0 is off; otherwise the things it pulls roll like marbles in circular troughs
	 * around it, this many thing-sizes apart (the first trough one step out, the next two steps,
	 * and so on), each holding as many as fit and the rest spilling to the next one out, best
	 * matches innermost. The trough holds them as hard as `strength` pulls (space.ts).
	 */
	orbitals: number;
	/**
	 * Dips in the troughs, so the things settle at even turns of the circle: 8 in the first
	 * trough, 16 in the second, 8 more in each one out. Off (the default), the troughs are
	 * smooth: the things roll freely, bounce off each other, and can be pushed around.
	 */
	snap: boolean;
	/** How fast the rings turn, radians per step; 0 holds every thing where it is. */
	spin: number;
}

/** SpaceCraft's defaults (MagnetView.cs). */
/** A reach far past any space's edge: a magnet made by the space pulls from anywhere. */
export const FAR = 100000;

export const MAGNET_DEFAULTS: MagnetParams = {
	enabled: true,
	strength: 15,
	radius: 500,
	softness: 0,
	holeRadius: 0,
	holeStrength: -15,
	orbitForce: 0,
	orbitWidth: 4,
	ejectStrength: 10,
	ejectRadius: 10,
	deflectStrength: 2,
	deflectRadius: 7,
	scoreMin: 0.8,
	scoreMax: 1,
	orbitals: 0,
	snap: false,
	spin: 0
};

/** Each parameter's meaning and range, for the sheet generated from them. */
export const MAGNET_SHEET: Record<keyof MagnetParams, { category: string; description: string; min?: number; max?: number; step?: number }> = {
	enabled: { category: "Magnet", description: "Pulls things when on" },
	strength: { category: "Field", description: "How hard it pulls things in its ring", min: -100, max: 100, step: 0.5 },
	radius: { category: "Field", description: "How far it reaches", min: 0, max: FAR, step: 1 },
	softness: { category: "Field", description: "How rounded the edges of the hole and the ring are", min: 0, max: 1, step: 0.01 },
	holeRadius: { category: "Hole", description: "The hole at its center", min: 0, max: 1000, step: 0.5 },
	holeStrength: { category: "Hole", description: "The pull inside the hole; negative pushes out", min: -100, max: 100, step: 0.5 },
	orbitForce: { category: "Orbit", description: "The sideways push along the hole's edge", min: -100, max: 100, step: 0.5 },
	orbitWidth: { category: "Orbit", description: "The width of the orbit band", min: 0, max: 200, step: 0.5 },
	ejectStrength: { category: "Eject", description: "The push on things that don't match", min: 0, max: 100, step: 0.5 },
	ejectRadius: { category: "Eject", description: "How far the push reaches", min: 0, max: 1000, step: 0.5 },
	deflectStrength: { category: "Eject", description: "The push instead, on things another magnet pulls", min: 0, max: 100, step: 0.5 },
	deflectRadius: { category: "Eject", description: "How far that push reaches", min: 0, max: 1000, step: 0.5 },
	scoreMin: { category: "Scores", description: "The lowest score it pulls", min: 0, max: 1, step: 0.01 },
	scoreMax: { category: "Scores", description: "The highest score it pulls", min: 0, max: 1, step: 0.01 },
	orbitals: { category: "Orbitals", description: "Troughs around it for what it pulls, this many thing-sizes apart; 0 is off", min: 0, max: 6, step: 0.1 },
	snap: { category: "Orbitals", description: "Dips in the troughs, so things settle at even turns; off, they roll freely" },
	spin: { category: "Orbitals", description: "How fast the rings turn; 0 holds them still", min: -0.05, max: 0.05, step: 0.001 }
};

export interface Vec {
	x: number;
	y: number;
}

/** GLSL's smoothstep, with SpaceCraft's answer when the edges meet. */
function smoothStep(e0: number, e1: number, x: number): number {
	if (e1 <= e0) return x >= e1 ? 1 : 0;
	const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
	return t * t * (3 - 2 * t);
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export class Magnet {
	params: MagnetParams;
	position: Vec;
	/**
	 * A magnet for one value of a facet: it scores 1 for the things with exactly that value and
	 * 0 for the rest, instead of searching their words, so "sunos-4-1-3" doesn't pull SunOS
	 * 4.1.4 and "its" doesn't pull everything whose description says "its".
	 */
	facet: string | undefined;
	/**
	 * Where a word search looks: the title, the description (the thing's text), or both and the
	 * tags too ("all", the default).
	 */
	field: "title" | "text" | "all" = "all";
	#search = "";
	#searchWords: string[] = [];
	#scores = new Map<string, number>();
	/** The rings' turn so far, in radians. */
	phase = 0;

	constructor(public id: string, search = "", params: Partial<MagnetParams> = {}, position: Vec = { x: 0, y: 0 }, facet?: string) {
		this.params = { ...MAGNET_DEFAULTS, ...params };
		this.position = { ...position };
		this.facet = facet;
		this.search = search;
	}

	get search(): string {
		return this.#search;
	}
	/** A new search forgets every score. */
	set search(s: string) {
		if (s === this.#search) return;
		this.#search = s;
		this.#searchWords = words(s);
		this.#scores.clear();
	}

	/** The thing's score for this magnet's search, kept until the search changes. */
	score(thing: Thing): number {
		let s = this.#scores.get(thing.id);
		if (s === undefined) {
			if (this.facet) s = (thing.facets[this.facet] ?? []).some((v) => v.toLowerCase() === this.#search.toLowerCase()) ? 1 : 0;
			else if (!this.#searchWords.length) s = 0;
			else if (this.field === "title") s = scoreWords(this.#searchWords, words(`${thing.title} ${thing.label ?? ""}`));
			else if (this.field === "text") s = scoreWords(this.#searchWords, thing.text.flatMap((t) => words(t)));
			else s = scoreWords(this.#searchWords, thingWords(thing));
			this.#scores.set(thing.id, s);
		}
		return s;
	}

	/** Does it pull the thing: on, and its score in range. */
	pulls(thing: Thing): boolean {
		if (!this.params.enabled || !this.#searchWords.length) return false;
		const s = this.score(thing);
		return s >= this.params.scoreMin && s <= this.params.scoreMax;
	}

	/** The force on a thing at `at`. `pulledElsewhere`: another magnet pulls it. */
	force(thing: Thing, at: Vec, pulledElsewhere = false): Vec {
		const p = this.params;
		if (!p.enabled || !this.#searchWords.length) return { x: 0, y: 0 };
		const s = this.score(thing);
		const dx = this.position.x - at.x;
		const dy = this.position.y - at.y;
		const d = Math.hypot(dx, dy);
		if (d < 0.0001) return { x: 0, y: 0 };
		const ux = dx / d;
		const uy = dy / d;
		const inner = Math.max(0, p.holeRadius);
		const outer = Math.max(inner, p.radius);
		const soft = clamp01(p.softness);
		const edge = 0.5 * soft;

		if (s < p.scoreMin) {
			const radius = pulledElsewhere ? p.deflectRadius : p.ejectRadius;
			const strength = pulledElsewhere ? p.deflectStrength : p.ejectStrength;
			if (strength <= 0.001 || d >= radius) return { x: 0, y: 0 };
			const scoreFactor = clamp01(1 - s / Math.max(p.scoreMin, 0.0001));
			const u = d / Math.max(radius, 0.0001);
			const edgeFactor = edge > 0 ? 1 - smoothStep(1 - edge, 1, u) : u < 1 ? 1 : 0;
			const f = strength * scoreFactor * edgeFactor;
			return { x: -ux * f, y: -uy * f };
		}
		if (s > p.scoreMax) return { x: 0, y: 0 };

		const m = clamp01(s);
		let fx = 0;
		let fy = 0;
		if (d < inner && Math.abs(p.holeStrength) > 0.001) {
			const u = d / Math.max(inner, 0.0001);
			const edgeFactor = edge > 0 ? 1 - smoothStep(1 - edge, 1, u) : 1;
			const f = p.holeStrength * edgeFactor * m;
			fx = ux * f;
			fy = uy * f;
		} else if (d >= inner && d < outer) {
			const u = (d - inner) / Math.max(outer - inner, 0.0001);
			const a = inner > 0 && edge > 0 ? smoothStep(0, edge, u) : u > 0 ? 1 : 0;
			const b = edge > 0 ? 1 - smoothStep(1 - edge, 1, u) : u < 1 ? 1 : 0;
			const f = p.strength * clamp01(a * b) * m;
			fx = ux * f;
			fy = uy * f;
		}
		if (Math.abs(p.orbitForce) > 0.001 && p.orbitWidth > 0) {
			const start = Math.max(0, inner - p.orbitWidth / 2);
			const end = inner + p.orbitWidth / 2;
			if (d > start && d < end) {
				// Unity's tangent (toMagnet.z, -toMagnet.x) in the XZ plane, here (dy, -dx).
				const f = p.orbitForce * m * Math.sin(((d - start) / p.orbitWidth) * Math.PI);
				fx += uy * f;
				fy += -ux * f;
			}
		}
		return { x: fx, y: fy };
	}
}

/** The score of one search against a thing, without a magnet. */
export { scoreThing as score };
