/**
 * Focus: which things a person is attending to, and how much, as a list of things with weights
 * from 0 to 1. It replaces the single "selection" most interfaces have.
 *
 * - Pointing raises the weight of the things near the pointer, the nearest the most.
 * - Weights fade when the pointer moves on, so attention leaves a short trail.
 * - Selected things are pinned at 1 until they are deselected.
 *
 * Labels use the weights for progressive disclosure: a thing barely in focus shows a small,
 * faint, shortened label or none; one fully in focus shows its whole title, large and opaque.
 * The weighted list is also what an agent reads to know what the person is looking at, and an
 * agent can raise weights itself to point something out.
 */
import type { Vec } from "./magnet.js";

export interface Focused {
	id: string;
	weight: number;
	pinned: boolean;
}

export class Focus {
	#w = new Map<string, number>();
	#pinned = new Set<string>();
	/** How much a weight keeps each step when nothing renews it. */
	fade = 0.9;
	/** Below this a weight is dropped. */
	floor = 0.02;

	weight(id: string): number {
		return this.#pinned.has(id) ? 1 : (this.#w.get(id) ?? 0);
	}

	/** Raise a thing's weight to at least `w`. */
	raise(id: string, w: number): void {
		if (w > (this.#w.get(id) ?? 0)) this.#w.set(id, Math.min(1, w));
	}

	/**
	 * The pointer is at `p`: each thing within `radius` is raised by its nearness, squared so
	 * focus falls off quickly. `things` are anything with an id and a position.
	 */
	pointAt(things: Iterable<{ id: string; x: number; y: number }>, p: Vec, radius: number): void {
		for (const t of things) {
			const d = Math.hypot(t.x - p.x, t.y - p.y);
			if (d < radius) this.raise(t.id, (1 - d / radius) ** 2);
		}
	}

	pin(id: string): void {
		this.#pinned.add(id);
	}
	unpin(id: string): void {
		this.#pinned.delete(id);
	}
	toggle(id: string): boolean {
		if (this.#pinned.has(id)) return this.unpin(id), false;
		return this.pin(id), true;
	}
	pinned(): string[] {
		return [...this.#pinned];
	}

	/** One step of fading. Returns whether any weight is still above the floor. */
	step(): boolean {
		for (const [id, w] of this.#w) {
			const n = w * this.fade;
			if (n < this.floor) this.#w.delete(id);
			else this.#w.set(id, n);
		}
		return this.#w.size > 0;
	}

	/** Everything in focus, most focused first. */
	list(): Focused[] {
		const ids = new Set([...this.#w.keys(), ...this.#pinned]);
		return [...ids].map((id) => ({ id, weight: this.weight(id), pinned: this.#pinned.has(id) })).sort((a, b) => b.weight - a.weight || a.id.localeCompare(b.id));
	}
}

/**
 * A label for a weight: how big, how opaque, and how much of the text to show. Out of focus a
 * label is small, faint and cut short; in focus it grows, darkens its background and shows the
 * whole text.
 */
export function labelFor(text: string, weight: number, o: { minSize?: number; maxSize?: number; shortChars?: number } = {}): { text: string; size: number; alpha: number; background: number } | null {
	const { minSize = 10, maxSize = 16, shortChars = 18 } = o;
	if (weight < 0.08) return null;
	const chars = weight > 0.75 ? text.length : Math.max(6, Math.round(shortChars + (text.length - shortChars) * Math.max(0, (weight - 0.3) / 0.45)));
	const shown = text.length > chars ? text.slice(0, chars).trimEnd() + "…" : text;
	return { text: shown, size: minSize + (maxSize - minSize) * weight, alpha: Math.min(1, 0.25 + weight), background: 0.75 * weight };
}
