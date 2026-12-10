import type { RingImage } from "./image.js";
import type { Chain, ChainKind, EdgeKind, Scene, SceneEdge, SceneNode } from "./scene.js";
import { layout } from "./scene.js";
import { AMASK, JMS, NONITEM, WMASK } from "./words.js";

/**
 * Rings as RSPPIX itself reads them (tapes/pdp7forth/rsppix.s, the 1972 code): a name is a
 * cursor on a word. CAR follows the pointer in that word; CDR moves to the next word in core.
 * Sign-bit nonitems forward a run to wherever it continues, NIL ends it, and block data ends
 * it too. The garbage collector's mark phase walks exactly this way (RGNTR to RGBRTN).
 *
 * A ring is a cycle of CAR pointers. RNULLR sets RINGSTART (040000) on the head; RFINDS goes
 * round until it meets it. RFELN forms an element: son rings (each a head, empty while it
 * points to itself), an atname (RINGSTART without JMS) pointing to the printname list, whose
 * first word points back, and a last word pointing back to the element's top.
 */
export const RINGSTART = 0o040000;
/** The garbage collector's mark, set and cleared within one collection. */
export const MARK = 0o200000;
const KIND_BITS = 0o560000;
const BLOCK = 0o020000;

export type RspKind = "nil" | "atom" | "char" | "block" | "ring" | "name" | "atname" | "pointer" | "nonitem" | "outside";

export type RspWord = {
	addr: number;
	word: number;
	kind: RspKind;
	/** Where a pointer, ring head, atname or nonitem leads. */
	target?: number;
	char?: string;
	/** A block's length in words. */
	len?: number;
};

export function charOfWord(w: number): string | null {
	if ((w & ~0o377) !== 0 || (w & 0o200) === 0) return null;
	const c = w & 0o177;
	return c >= 32 && c < 127 ? String.fromCharCode(c) : null;
}

export function rspKind(w: number): RspKind {
	const word = w & WMASK;
	if (word & NONITEM) return "nonitem";
	const v = word & ~MARK;
	if (v === JMS) return "nil";
	const k = v & KIND_BITS;
	if (k === 0) return charOfWord(v) === null ? "atom" : "char";
	if (k === BLOCK) return "block";
	if (v & JMS && v & RINGSTART) return "ring";
	if (v & JMS) return "name";
	if (v & RINGSTART) return "atname";
	return "pointer";
}

export type RunEnd = "nil" | "block" | "loop" | "outside" | "long";
export type Run = { items: number[]; end: RunEnd };
export type Ring = { head: number; members: number[]; closed: boolean };

/** Reads an image the RSPPIX way. Every walk is bounded; damage reads as what it is. */
export class RspGraph {
	readonly beg: number;
	readonly end: number;
	private runs = new Map<number, Run>();
	private rings = new Map<number, Ring>();
	private names = new Map<number, string | null>();

	constructor(readonly image: RingImage) {
		this.beg = image.beg;
		this.end = image.beg + image.words.length;
	}

	has(a: number): boolean {
		return a >= this.beg && a < this.end;
	}

	at(a: number): RspWord {
		if (!this.has(a)) return { addr: a, word: 0, kind: "outside" };
		const word = this.image.words[a - this.beg]! & WMASK;
		const kind = rspKind(word);
		const w: RspWord = { addr: a, word, kind };
		if (kind === "ring" || kind === "name" || kind === "atname" || kind === "pointer" || kind === "nonitem") w.target = word & AMASK;
		if (kind === "char") w.char = charOfWord(word)!;
		if (kind === "block") w.len = word & AMASK;
		return w;
	}

	/** Past nonitems, as CAR 7 goes; null if that leaves the area or goes round. */
	resolve(a: number): number | null {
		let p = a & AMASK;
		for (let guard = 0; guard < 256; guard += 1) {
			if (!this.has(p)) return null;
			const w = this.at(p);
			if (w.kind !== "nonitem") return p;
			p = w.target!;
		}
		return null;
	}

	/** The items from a, CDR by CDR, to NIL. */
	run(a: number, limit = 4096): Run {
		const key = a & AMASK;
		const kept = this.runs.get(key);
		if (kept) return kept;
		const items: number[] = [];
		const seen = new Set<number>();
		let end: RunEnd = "long";
		let p = this.resolve(key);
		while (items.length < limit) {
			if (p === null) {
				end = "outside";
				break;
			}
			if (seen.has(p)) {
				end = "loop";
				break;
			}
			const w = this.at(p);
			if (w.kind === "nil") {
				end = "nil";
				break;
			}
			seen.add(p);
			items.push(p);
			if (w.kind === "block") {
				end = "block";
				break;
			}
			p = this.resolve(p + 1);
		}
		const run = { items, end };
		this.runs.set(key, run);
		return run;
	}

	/** Round a ring by CAR from its head; members are the words after the head. */
	ring(head: number, limit = 4096): Ring {
		const kept = this.rings.get(head);
		if (kept) return kept;
		const members: number[] = [];
		const seen = new Set([head]);
		let closed = false;
		let p = head;
		while (members.length < limit) {
			const t = this.at(p).target;
			const next = t === undefined ? null : this.resolve(t);
			if (next === null) break;
			if (next === head) {
				closed = true;
				break;
			}
			if (seen.has(next)) break;
			seen.add(next);
			members.push(next);
			p = next;
		}
		const ring = { head, members, closed };
		this.rings.set(head, ring);
		return ring;
	}

	/** A printname list: its first word points back, the characters follow. */
	pname(a: number): string | null {
		const chars = this.run(a).items.map((p) => this.at(p).char);
		const first = chars.findIndex((c) => c !== undefined);
		if (first < 0) return null;
		let s = "";
		for (let i = first; i < chars.length && chars[i] !== undefined; i += 1) s += chars[i];
		return s;
	}

	/** An element's name: the first atname along its run, read as a printname (RFINDN). */
	nameAt(a: number): string | null {
		if (this.names.has(a)) return this.names.get(a)!;
		let name: string | null = null;
		for (const p of this.run(a).items) {
			const w = this.at(p);
			if (w.kind === "atname") {
				const t = this.resolve(w.target!);
				name = t === null ? null : this.pname(t);
				break;
			}
		}
		this.names.set(a, name);
		return name;
	}

	/** What a pointer reaches, read as RSPPIX would: a ring, an element, a run. */
	describe(a: number): string {
		const w = this.at(a);
		if (w.kind === "ring") {
			const r = this.ring(a);
			if (!r.members.length) return r.closed ? "an empty ring" : "a broken ring";
			const names = r.members.slice(0, 6).map((m) => this.nameAt(m) ?? "?");
			return `ring of ${r.members.length}: ${names.join(" ")}${r.members.length > 6 ? " …" : ""}${r.closed ? "" : " (not closed)"}`;
		}
		const name = this.nameAt(a);
		if (name !== null) return `“${name}”`;
		const text = this.pname(a);
		if (text) return `“${text}”`;
		const run = this.run(a);
		return `${run.items.length} ${run.items.length === 1 ? "word" : "words"}`;
	}
}

/**
 * The same reading as a 3D scene: rings as circles of their members (each named by its
 * element), an element's words in a line under its member, printnames as text. Every word is
 * one node at its own address, so a node in the scene, a row in the outline and a word in
 * memory are the same thing.
 */
export function rspScene(image: RingImage, roots: number[] = [image.savins]): Scene {
	const g = new RspGraph(image);
	const nodes = new Map<number, SceneNode>();
	const edges: SceneEdge[] = [];
	const chains: Chain[] = [];
	const chain = (kind: ChainKind, parent: number, text?: string): Chain => {
		const c: Chain = { id: chains.length, kind, cells: [], depth: parent < 0 ? 0 : chains[parent]!.depth + 1, parent, center: [0, 0, 0], radius: 0.5 };
		if (text) c.text = text;
		chains.push(c);
		return c;
	};
	const add = (c: Chain, a: number, label = ""): boolean => {
		if (nodes.has(a)) return false;
		const w = g.at(a);
		const n: SceneNode = {
			addr: a,
			kind: w.kind === "block" ? "block" : w.kind === "outside" ? "outside" : "cell",
			word: w.word,
			label: label || (w.char ?? ""),
			chain: c.id,
			pos: [0, 0, 0],
		};
		if (w.len !== undefined) n.len = w.len;
		nodes.set(a, n);
		c.cells.push(a);
		return true;
	};
	const pending: { at: number; from: number; parent: number; kind: EdgeKind }[] = [];
	for (const r of roots) {
		const t = g.resolve(r & AMASK);
		if (t !== null && (r & WMASK) !== JMS) pending.push({ at: t, from: -1, parent: -1, kind: "car" });
	}
	// What a word in a run leads to: son rings, printnames, elements it names.
	const follow = (a: number, parent: number): void => {
		const w = g.at(a);
		if (w.kind === "ring") {
			if (g.ring(a).members.length) pending.push({ at: a, from: a, parent, kind: "car" });
			return;
		}
		if (w.kind === "atname" || w.kind === "name" || w.kind === "pointer") {
			const t = g.resolve(w.target!);
			if (t !== null) pending.push({ at: t, from: a, parent, kind: w.kind === "atname" ? "car" : "forward" });
		}
	};
	for (let i = 0; i < pending.length && nodes.size < 20_000; i += 1) {
		const { at, from, parent, kind } = pending[i]!;
		if (from >= 0 && from !== at) edges.push({ from, to: at, kind });
		if (nodes.has(at) && !(g.at(at).kind === "ring" && from === at)) continue;
		const w = g.at(at);
		if (w.kind === "ring") {
			const r = g.ring(at);
			// A son ring's head stays in its element's line; the ring is drawn under it.
			const c = chain("ring", parent);
			if (!nodes.has(at)) add(c, at);
			let prev = at;
			for (const m of r.members) {
				const fresh = add(c, m, g.nameAt(m) ?? "");
				edges.push({ from: prev, to: m, kind: prev === at && !c.cells.includes(at) ? "car" : "cdr" });
				if (!fresh) break;
				prev = m;
			}
			if (r.closed && prev !== at) edges.push({ from: prev, to: at, kind: "close" });
			// Each member's element hangs under it: the rest of its run.
			for (const m of r.members) {
				const items = g.run(m).items.slice(1).filter((a) => !nodes.has(a));
				if (!items.length) continue;
				const e = chain("list", c.id);
				edges.push({ from: m, to: items[0]!, kind: "car" });
				let last = -1;
				for (const a of items) {
					add(e, a);
					if (last >= 0) edges.push({ from: last, to: a, kind: "cdr" });
					last = a;
				}
				for (const a of items) follow(a, e.id);
			}
			continue;
		}
		const run = g.run(at).items.filter((a) => !nodes.has(a));
		if (!run.length) continue;
		const text = g.pname(at);
		const c = chain(w.kind === "block" ? "block" : "list", parent, text && text.length > 1 ? text : undefined);
		let last = -1;
		for (const a of run) {
			add(c, a);
			if (last >= 0) edges.push({ from: last, to: a, kind: "cdr" });
			last = a;
		}
		for (const a of run) follow(a, c.id);
	}
	const list = [...nodes.values()];
	const radius = layout(chains, nodes);
	const root = roots[0] === undefined ? -1 : (g.resolve(roots[0] & AMASK) ?? -1);
	return { image, root, nodes: list, edges, chains, radius };
}
