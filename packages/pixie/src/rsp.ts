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
/**
 * An element as RFELN and RADDW leave it, one run from its top: the head (ring words: RINGSTART
 * words head rings of their own, the others are this element's place in another element's
 * ring), the atname, a word pointing back to the top, then the data. RADDW adds head words at
 * the top and moves that back pointer.
 */
export type Element = { top: number; atname: number; name: string | null; items: number[]; head: number[]; back: number | null; data: number[] };

/** Reads an image the RSPPIX way. Every walk is bounded; damage reads as what it is. */
export class RspGraph {
	readonly beg: number;
	readonly end: number;
	private runs = new Map<number, Run>();
	private rings = new Map<number, Ring>();
	private names = new Map<number, string | null>();
	private elements = new Map<number, Element | null>();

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

	/** The element a word belongs to: along the run to its atname (RFINDN), then back to the top. */
	element(a: number): Element | null {
		const key = a & AMASK;
		if (this.elements.has(key)) return this.elements.get(key)!;
		let el: Element | null = null;
		const from = this.run(key).items;
		const k = from.findIndex((p) => this.at(p).kind === "atname");
		if (k >= 0) {
			const atname = from[k]!;
			const back = from[k + 1] ?? null;
			const t = back === null ? undefined : this.at(back).target;
			const r = t === undefined ? null : this.resolve(t);
			const top = r !== null && this.run(r).items.includes(atname) ? r : from[0]!;
			const items = this.run(top).items;
			const i = items.indexOf(atname);
			const after = items[i + 1];
			const backs = after !== undefined && this.at(after).target !== undefined && this.resolve(this.at(after).target!) === top;
			el = {
				top,
				atname,
				name: this.nameAt(atname),
				items,
				head: items.slice(0, i),
				back: backs ? after! : null,
				data: items.slice(i + (backs ? 2 : 1)),
			};
		}
		this.elements.set(key, el);
		return el;
	}

	/** Round by CAR from a ring word to the word with RINGSTART, as RFINDS goes. */
	ringHead(a: number, limit = 4096): number | null {
		let p = a & AMASK;
		const seen = new Set<number>();
		for (let n = 0; n < limit; n += 1) {
			const w = this.at(p);
			if (w.kind === "ring") return p;
			if (w.kind !== "name" || seen.has(p)) return null;
			seen.add(p);
			const next = this.resolve(w.target!);
			if (next === null) return null;
			p = next;
		}
		return null;
	}

	/** What a pointer reaches, read as RSPPIX would: a ring, an element, a run. */
	describe(a: number): string {
		const w = this.at(a);
		const el = this.element(a);
		if (el && (a === el.top || a === el.atname)) {
			const label = el.name ? `“${el.name}”` : "an unnamed element";
			return `${label}, ${el.head.length} ring ${el.head.length === 1 ? "word" : "words"}, ${el.data.length} data`;
		}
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
 * The same reading as a 3D scene. A ring is a circle: its head and the ring words that go round
 * to it, each named by its element. Each element is a line of its words under where it was
 * met, and the walk goes on from every ring word, both to the rings an element heads and to the
 * rings it belongs to, so a picture is reached whole from any part of it. Every word is one node
 * at its own address, so a node in the scene, a row in the outline and a word in memory are the
 * same thing.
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
	const add = (c: Chain, a: number, label = ""): void => {
		if (nodes.has(a)) return;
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
	};
	const line = (items: number[]): void => {
		for (let i = 1; i < items.length; i += 1) edges.push({ from: items[i - 1]!, to: items[i]!, kind: "cdr" });
	};
	const done = new Set<string>();
	const pending: { at: number; from: number; parent: number }[] = [];
	const go = (at: number | null, from: number, parent: number): void => {
		if (at !== null) pending.push({ at, from, parent });
	};
	const elementName = (a: number): string => g.element(a)?.name ?? "";
	// Each root is walked to the end before the next, so a later name that points into structure
	// an earlier root reaches (NM at the last letter of a printname) can't take its words away.
	let i = 0;
	for (const r of roots) {
		if ((r & WMASK) !== JMS) go(g.resolve(r & AMASK), -1, -1);
		walk();
	}
	function walk(): void {
		for (; i < pending.length && nodes.size < 20_000; i += 1) {
			const { at, from, parent } = pending[i]!;
			if (from >= 0 && from !== at) edges.push({ from, to: at, kind: "car" });
			const w = g.at(at);
			const el = g.element(at);
			if (el && (at === el.top || at === el.atname)) {
				if (done.has(`el:${el.top}`)) continue;
				done.add(`el:${el.top}`);
				const c = chain("list", parent, el.name ?? undefined);
				for (const a of el.items) add(c, a, a === el.atname ? (el.name ?? "") : "");
				line(el.items);
				for (const a of el.head) {
					const h = g.at(a).kind === "ring" ? a : g.ringHead(a);
					if (h !== null && g.ring(h).members.length) go(h, -1, c.id);
				}
				const t = g.at(el.atname).target;
				go(t === undefined ? null : g.resolve(t), el.atname, c.id);
				for (const a of el.data) {
					const d = g.at(a);
					if (d.target !== undefined && d.kind !== "nonitem") go(g.resolve(d.target), a, c.id);
				}
				continue;
			}
			if (w.kind === "ring") {
				if (done.has(`ring:${at}`)) continue;
				done.add(`ring:${at}`);
				const r = g.ring(at);
				const c = chain("ring", parent);
				add(c, at, elementName(at));
				for (const m of r.members) add(c, m, elementName(m));
				line([at, ...r.members]);
				if (r.closed && r.members.length) edges.push({ from: r.members.at(-1)!, to: at, kind: "close" });
				// The elements on the ring, and the element whose head it is.
				for (const m of [at, ...r.members]) {
					const e = g.element(m);
					if (e) go(e.top, -1, c.id);
				}
				continue;
			}
			if (done.has(`run:${at}`)) continue;
			done.add(`run:${at}`);
			const run = g.run(at).items.filter((a) => !nodes.has(a));
			if (!run.length) continue;
			const text = g.pname(at);
			const c = chain(w.kind === "block" ? "block" : "list", parent, text && text.length > 1 ? text : undefined);
			for (const a of run) add(c, a);
			line(run);
			for (const a of run) {
				const d = g.at(a);
				if (d.target !== undefined && d.kind !== "nonitem" && d.kind !== "atname") go(g.resolve(d.target), a, c.id);
			}
		}
	}
	const seen = new Set<string>();
	const kept = edges.filter((e) => {
		const k = `${e.from}:${e.to}`;
		if (!nodes.has(e.from) || !nodes.has(e.to) || seen.has(k)) return false;
		seen.add(k);
		return true;
	});
	const list = [...nodes.values()];
	const radius = layout(chains, nodes);
	const root = roots[0] === undefined ? -1 : (g.resolve(roots[0] & AMASK) ?? -1);
	return { image, root, nodes: list, edges: kept, chains, radius };
}
