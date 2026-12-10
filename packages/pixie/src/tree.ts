import type { Chain, ChainKind, Scene, SceneNode } from "./scene.js";

/**
 * A ring scene as an outline: the same walk the 3D view draws, read as nested rows. A chain is a
 * row whose children are its cells in order; a cell's children are the chains its car (or a
 * forwarding word) leads to. A chain reached a second time, from another cell, is a reference
 * back to where it was first shown, so a shared or circular structure reads as a tree with links.
 */
export type RingTreeNode = {
	/** Stable across frames while the structure stands still: the kind and the first address. */
	key: string;
	type: "chain" | "cell" | "ref";
	addr: number;
	/** A chain's kind; a cell's own kind. */
	kind: ChainKind | SceneNode["kind"];
	/** A printname or a cell's character or atom. */
	text: string;
	/** The car word (a cell), the header (a block), the nonitem (a forward). */
	word?: number;
	cdrWord?: number;
	/** A chain's length in cells; a block's in words. */
	size?: number;
	children: RingTreeNode[];
};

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

export function ringTree(scene: Scene): RingTreeNode[] {
	const byAddr = new Map<number, SceneNode>();
	for (const n of scene.nodes) byAddr.set(n.addr, n);
	// The chains each cell leads into, in the order the walk met them.
	const out = new Map<number, number[]>();
	for (const e of scene.edges) {
		if (e.kind === "close") continue;
		const from = byAddr.get(e.from);
		const to = byAddr.get(e.to);
		if (!from || !to || from.chain === to.chain) continue;
		const list = out.get(e.from) ?? [];
		list.push(to.chain);
		out.set(e.from, list);
	}
	const shown = new Set<number>();
	const chainRow = (c: Chain, via: number): RingTreeNode => {
		const first = c.cells[0] ?? -1;
		if (shown.has(c.id)) {
			return { key: `ref:${via}:${first}`, type: "ref", addr: first, kind: c.kind, text: c.text ?? "", children: [] };
		}
		shown.add(c.id);
		const head = byAddr.get(first);
		const size = c.kind === "block" ? (head?.len ?? 0) : c.cells.length;
		return {
			key: `chain:${first}`,
			type: "chain",
			addr: first,
			kind: c.kind,
			text: c.text ?? (c.cells.length === 1 ? (head?.label ?? "") : ""),
			size,
			children: c.kind === "block" || c.kind === "outside" ? [] : c.cells.map((a) => cellRow(byAddr.get(a)!)),
		};
	};
	const cellRow = (n: SceneNode): RingTreeNode => {
		const row: RingTreeNode = { key: `cell:${n.addr}`, type: "cell", addr: n.addr, kind: n.kind, text: n.label, word: n.word, children: [] };
		if (n.cdrWord !== undefined) row.cdrWord = n.cdrWord;
		for (const id of out.get(n.addr) ?? []) row.children.push(chainRow(scene.chains[id]!, n.addr));
		return row;
	};
	return scene.chains.filter((c) => c.parent < 0).map((c) => chainRow(c, -1));
}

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
