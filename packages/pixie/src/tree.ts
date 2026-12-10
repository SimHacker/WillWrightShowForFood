import type { Scene } from "./scene.js";

/** Counts for the PIXIE rings panel, from either walk's scene. */
export type RingStats = {
	/** Words in the area, BEG to END. */
	words: number;
	/** Words the walk reached: two a cell, a block's header and contents, one a forward. */
	reached: number;
	cells: number;
	blocks: number;
	forwards: number;
	outside: number;
	rings: number;
	lists: number;
	/** Chains that spell a printname or carry a block string. */
	names: number;
	depth: number;
};

export function ringStats(scene: Scene): RingStats {
	const s: RingStats = {
		words: scene.image.words.length,
		reached: 0,
		cells: 0,
		blocks: 0,
		forwards: 0,
		outside: 0,
		rings: 0,
		lists: 0,
		names: 0,
		depth: 0,
	};
	// A set, because a printname run's characters are a word each and overlap as cells.
	const covered = new Set<number>();
	const cover = (a: number, n: number): void => {
		for (let i = 0; i < n; i += 1) covered.add(a + i);
	};
	for (const n of scene.nodes) {
		if (n.kind === "cell") {
			s.cells += 1;
			cover(n.addr, 2);
		} else if (n.kind === "block") {
			s.blocks += 1;
			cover(n.addr, 1 + (n.len ?? 0));
		} else if (n.kind === "forward") {
			s.forwards += 1;
			cover(n.addr, 1);
		} else s.outside += 1;
	}
	const end = scene.image.beg + scene.image.words.length;
	for (const a of covered) if (a >= scene.image.beg && a < end) s.reached += 1;
	for (const c of scene.chains) {
		if (c.kind === "ring") s.rings += 1;
		if (c.kind === "list") s.lists += 1;
		if (c.text) s.names += 1;
		s.depth = Math.max(s.depth, c.depth + 1);
	}
	return s;
}
