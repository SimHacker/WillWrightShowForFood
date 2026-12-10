import type { Element, Ring, RspGraph, RspKind } from "./rsp.js";
import { JMS, NONITEM, WMASK } from "./words.js";
import { MARK, RINGSTART } from "./rsp.js";

/**
 * The ring outliner's rows: a sparse overlay over a graph with cycles, not a tree built from it.
 * Every structure opens where it is first met, so the outline starts all open; a later meeting
 * (a ring closing, a pointer back to an element's top) is shown closed and opens on demand.
 * The overlay holds only what the person changed, by path. A path is a chain of roles (this
 * root, the element named HEX, word 2), not addresses, which the garbage collector reuses.
 * A path that no longer resolves stays as a ghost, with what it last showed, and comes back
 * live when it resolves again. Nothing in the overlay is dropped except by the person.
 */
export type OverlayEntry = { open: boolean; label: string; addr: number; at: number };
export type Overlay = Record<string, OverlayEntry>;

export type RowKind = RspKind | "root" | "element" | "text" | "raw" | "end" | "ghost";

export type OutlineRow = {
	path: string;
	depth: number;
	addr: number;
	kind: RowKind;
	title: string;
	note: string;
	expandable: boolean;
	open: boolean;
	/** Opened where it was first met, above; closed here by default. */
	repeat: boolean;
	/** Points back up to one of its own ancestors: opening it goes round once more. */
	cycle: boolean;
	ghost: boolean;
};

type Spec = { step: string; addr: number; kind: RowKind; title: string; note: string; expand: Expand | null };
/** target: the word it opens onto, so a pointer back to a row above can say so. */
type Expand = { key: string; target: number; children: () => Spec[] };

export type OutlineRoot = { name: string; word: number };

const oct = (n: number, w = 5): string => n.toString(8).padStart(w, "0");
const step = (s: string): string => encodeURIComponent(s);
const parentOf = (path: string): string => {
	const i = path.lastIndexOf("/");
	return i < 0 ? "" : path.slice(0, i);
};
const lastStep = (path: string): string => decodeURIComponent(path.slice(path.lastIndexOf("/") + 1));

function viewOf(g: RspGraph, t: number): Expand {
	const el = g.element(t);
	if (el && (t === el.top || t === el.atname)) return elementView(g, el);
	if (g.at(t).kind === "ring") {
		return {
			key: `ring:${t}`,
			target: t,
			children: () => ringSpecs(g, g.ring(t)),
		};
	}
	return { key: `run:${t}`, target: t, children: () => runSpecs(g, t, -1) };
}

/** An element from its top: its ring words, its name, the word back to the top, its data. */
function elementView(g: RspGraph, el: Element): Expand {
	return {
		key: `el:${el.top}`,
		target: el.top,
		children: () => {
			const out: Spec[] = el.head.map((a, i) => headSpec(g, a, i, el));
			const n = el.head.length;
			out.push(itemSpec(g, el.atname, n, el.top));
			if (el.back !== null) out.push({ step: `w:${n + 1}`, addr: el.back, kind: g.at(el.back).kind, title: "↑ to this element's top", note: `${oct(el.top)}; RADDW moves it when it adds a ring word`, expand: null });
			out.push(...itemsSpecs(g, el.data, n + (el.back === null ? 1 : 2), el.top));
			const run = g.run(el.top);
			if (run.end !== "nil" && run.end !== "block") out.push(endSpec(el.items.at(-1) ?? el.top, `element ${endNote[run.end]}`));
			return out;
		},
	};
}

/** A word in an element's head: a ring it heads, or its place on another element's ring. */
function headSpec(g: RspGraph, a: number, i: number, el: Element): Spec {
	const w = g.at(a);
	const base = { step: `w:${i}`, addr: a, kind: w.kind as RowKind };
	if (w.kind === "ring") {
		const r = g.ring(a);
		if (!r.members.length) return { ...base, title: "ring, empty", note: "RINGSTART, pointing to itself: nothing on this element's ring yet", expand: null };
		return { ...base, title: `ring of ${r.members.length}`, note: `this element's ring: ${g.describe(a).replace(/^ring of \d+: /, "")}`, expand: { key: `ring:${a}`, target: a, children: () => ringSpecs(g, r) } };
	}
	if (w.kind !== "name") return itemSpec(g, a, i, el.top);
	const h = g.ringHead(a);
	const owner = h === null ? null : g.element(h);
	if (h === null) return { ...base, title: `→ ${oct(w.target ?? 0)}`, note: "a ring word that never reaches a RINGSTART", expand: viewOf(g, g.resolve(w.target!) ?? a) };
	if (!owner) return { ...base, title: `on the ring at ${oct(h)}`, note: `ring word → ${oct(w.target ?? 0)}; ${g.describe(h)}`, expand: viewOf(g, h) };
	const label = owner.name !== null ? `“${owner.name}”` : `the element at ${oct(owner.top)}`;
	return { ...base, title: `on the ring of ${label}`, note: `ring word → ${oct(w.target ?? 0)}; that ring starts at ${oct(h)}`, expand: elementView(g, owner) };
}

function ringSpecs(g: RspGraph, r: Ring): Spec[] {
	const out = r.members.map((m, i) => elementSpec(g, m, i));
	if (!r.closed) out.push(endSpec(r.members.at(-1) ?? r.head, "ring not closed: a pointer leaves it or goes round elsewhere"));
	return out;
}

function elementSpec(g: RspGraph, m: number, i: number): Spec {
	const el = g.element(m);
	const name = el?.name ?? null;
	const n = el ? el.items.length : g.run(m).items.length;
	return {
		step: name !== null ? `e:${step(name)}` : `i:${i}`,
		addr: m,
		kind: "element",
		title: name !== null ? `“${name}”` : `element ${i + 1}`,
		note: `on the ring, ${i + 1} of the round; ${n} ${n === 1 ? "word" : "words"}`,
		expand: el ? elementView(g, el) : { key: `run:${m}`, target: m, children: () => runSpecs(g, m, -1) },
	};
}

const endNote = { nil: "", block: "", loop: "goes round without reaching NIL", outside: "leaves the ring area before NIL", long: "longer than 4096 words; cut here" };

function endSpec(addr: number, note: string): Spec {
	return { step: "end", addr, kind: "end", title: "⚠", note, expand: null };
}

function runSpecs(g: RspGraph, at: number, top: number): Spec[] {
	const run = g.run(at);
	const out = itemsSpecs(g, run.items, 0, top);
	if (run.end !== "nil" && run.end !== "block") out.push(endSpec(run.items.at(-1) ?? at, endNote[run.end]));
	return out;
}

/** Words in order, a run of characters read as one text row; steps count from `from`. */
function itemsSpecs(g: RspGraph, items: number[], from: number, top: number): Spec[] {
	const out: Spec[] = [];
	for (let k = 0; k < items.length; k += 1) {
		const i = from + k;
		const a = items[k]!;
		const w = g.at(a);
		if (w.kind === "char") {
			let j = k;
			let s = "";
			while (j < items.length && g.at(items[j]!).kind === "char") s += g.at(items[j++]!).char;
			if (j - k > 1) {
				const chars = items.slice(k, j);
				out.push({
					step: `t:${i}`,
					addr: a,
					kind: "text",
					title: `“${s}”`,
					note: `${chars.length} characters, a word each, as COPIN stores them`,
					expand: { key: `text:${a}`, target: a, children: () => chars.map((c, k) => itemSpec(g, c, i + k, top)) },
				});
				k = j - 1;
				continue;
			}
		}
		out.push(itemSpec(g, a, i, top));
	}
	return out;
}

function itemSpec(g: RspGraph, a: number, i: number, top: number): Spec {
	const w = g.at(a);
	const base = { step: `w:${i}`, addr: a, kind: w.kind as RowKind };
	const t = w.target === undefined ? null : g.resolve(w.target);
	switch (w.kind) {
		case "ring": {
			const r = g.ring(a);
			if (!r.members.length) return { ...base, title: "son ring, empty", note: "RINGSTART, pointing to itself", expand: null };
			return { ...base, title: "son ring", note: g.describe(a), expand: viewOf(g, a) };
		}
		case "char":
			return { ...base, title: `‘${w.char}’`, note: `character ${oct(w.word, 3)}`, expand: null };
		case "atom":
			return { ...base, title: oct(w.word, 6), note: `atom, ${w.word & 0o17777} decimal`, expand: null };
		case "block":
			return {
				...base,
				title: `block, ${w.len} words`,
				note: "block data: raw words the relocation leaves alone",
				expand: {
					key: `block:${a}`,
					target: a,
					children: () =>
						Array.from({ length: Math.min(w.len ?? 0, 512) }, (_, k) => ({
							step: `b:${k}`,
							addr: a + 1 + k,
							kind: "raw" as RowKind,
							title: oct(g.at(a + 1 + k).word, 6),
							note: "",
							expand: null,
						})),
				},
			};
		case "atname": {
			const name = t === null ? null : g.pname(t);
			return { ...base, title: name !== null ? `name “${name}”` : "name", note: t === null ? "atname, pointing outside" : `atname → printname at ${oct(t)}`, expand: t === null ? null : viewOf(g, t) };
		}
		default:
			break;
	}
	if (t === null) return { ...base, title: w.kind === "outside" ? "outside" : `→ ${oct(w.target ?? 0)}`, note: "points outside the ring area", expand: null };
	return {
		...base,
		title: `→ ${oct(t)} ${g.describe(t)}`,
		note: t === top ? "back to this element's top" : w.kind === "name" ? "a name: a pointer RSPPIX can follow" : "pointer",
		expand: viewOf(g, t),
	};
}

function rootSpec(g: RspGraph, r: OutlineRoot): Spec {
	const word = r.word & WMASK;
	if (word === JMS) return { step: `r:${step(r.name)}`, addr: -1, kind: "root", title: r.name, note: "NIL: nothing yet", expand: null };
	const t = g.resolve(word);
	if (t === null) return { step: `r:${step(r.name)}`, addr: -1, kind: "root", title: r.name, note: `→ ${oct(word & 0o17777)}, outside the ring area`, expand: null };
	return { step: `r:${step(r.name)}`, addr: t, kind: "root", title: r.name, note: `→ ${oct(t)} ${g.describe(t)}`, expand: viewOf(g, t) };
}

/** Steps made unique among siblings: a second element named AB is e:AB#2. */
function uniq(specs: Spec[]): Spec[] {
	const n = new Map<string, number>();
	return specs.map((s) => {
		const k = (n.get(s.step) ?? 0) + 1;
		n.set(s.step, k);
		return k === 1 ? s : { ...s, step: `${s.step}#${k}` };
	});
}

const MAX_ROWS = 6000;

export function outlineRows(g: RspGraph, roots: OutlineRoot[], overlay: Overlay = {}): OutlineRow[] {
	// Every path the overlay mentions, and each of its ancestors, by parent: where ghosts can be.
	const kids = new Map<string, Set<string>>();
	for (const p of Object.keys(overlay)) {
		for (let c = p; c; c = parentOf(c)) {
			const parent = parentOf(c);
			let s = kids.get(parent);
			if (!s) kids.set(parent, (s = new Set()));
			s.add(c);
		}
	}
	const rows: OutlineRow[] = [];
	const shown = new Set<string>();
	const ghosts = (parent: string, live: Set<string>, depth: number): void => {
		for (const path of kids.get(parent) ?? []) {
			if (live.has(path) || rows.length >= MAX_ROWS) continue;
			const e = overlay[path];
			const under = kids.has(path);
			const open = e ? e.open : true;
			rows.push({
				path,
				depth,
				addr: e?.addr ?? -1,
				kind: "ghost",
				title: e?.label || lastStep(path),
				note: e ? `gone; last seen at ${oct(e.addr)}, ${new Date(e.at).toLocaleTimeString()}` : "gone",
				expandable: under,
				open: under && open,
				repeat: false,
				cycle: false,
				ghost: true,
			});
			if (under && open) ghosts(path, new Set(), depth + 1);
		}
	};
	const visit = (s: Spec, parent: string, depth: number, above: Set<string>, up: Set<number>): void => {
		if (rows.length >= MAX_ROWS) return;
		const path = parent ? `${parent}/${s.step}` : s.step;
		const x = s.expand;
		const repeat = !!x && shown.has(x.key);
		const cycle = !!x && (above.has(x.key) || up.has(x.target));
		const e = overlay[path];
		const open = !!x && (e ? e.open : !repeat && !cycle && depth < 48);
		const note = cycle && !above.has(x!.key) ? `↩ back up to ${oct(x!.target)}; ${s.note}` : s.note;
		rows.push({ path, depth, addr: s.addr, kind: s.kind, title: s.title, note, expandable: !!x, open, repeat, cycle, ghost: false });
		if (x) shown.add(x.key);
		if (!open || !x) return;
		const next = new Set(above).add(x.key);
		const upNext = new Set(up).add(s.addr);
		const children = uniq(x.children());
		const live = new Set<string>();
		for (const c of children) {
			live.add(`${path}/${c.step}`);
			visit(c, path, depth + 1, next, upNext);
		}
		ghosts(path, live, depth + 1);
	};
	const tops = uniq(roots.map((r) => rootSpec(g, r)));
	for (const s of tops) visit(s, "", 0, new Set(), new Set());
	ghosts("", new Set(tops.map((s) => s.step)), 0);
	if (rows.length >= MAX_ROWS) rows.push({ path: "\u0000more", depth: 0, addr: -1, kind: "end", title: "…", note: `the first ${MAX_ROWS} rows; close some to see more`, expandable: false, open: false, repeat: false, cycle: false, ghost: false });
	return rows;
}

/**
 * A path to a word, for showing in the outline a node picked in another view: breadth first
 * over the unfolding, each structure once. The rows on the way are the ones to open.
 */
export function pathTo(g: RspGraph, roots: OutlineRoot[], addr: number, limit = 50_000): string[] | null {
	const queue: { s: Spec; path: string; chain: string[] }[] = uniq(roots.map((r) => rootSpec(g, r))).map((s) => ({ s, path: s.step, chain: [s.step] }));
	const seen = new Set<string>();
	for (let i = 0; i < queue.length && i < limit; i += 1) {
		const { s, path, chain } = queue[i]!;
		if (s.addr === addr) return chain;
		const x = s.expand;
		if (!x || seen.has(x.key)) continue;
		seen.add(x.key);
		for (const c of uniq(x.children())) {
			const p = `${path}/${c.step}`;
			queue.push({ s: c, path: p, chain: [...chain, p] });
		}
	}
	return null;
}

/** What a word is, bit by bit and in RSPPIX's terms, for the inspector under the outline. */
export function explainWord(g: RspGraph, addr: number): string[] {
	if (!g.has(addr)) return [`${oct(addr)} is outside the ring area.`];
	const w = g.at(addr);
	const bits: string[] = [];
	if (w.word & NONITEM) bits.push("400000 nonitem");
	if (w.word & MARK) bits.push("200000 garbage collector's mark");
	if (w.word & JMS) bits.push("100000 JMS, a name");
	if (w.word & RINGSTART) bits.push("040000 RINGSTART");
	if ((w.word & 0o560000) === 0o020000) bits.push("020000 block data");
	const lines = [`${oct(addr)}: ${oct(w.word, 6)}${bits.length ? ` (${bits.join(", ")})` : ""}`];
	const t = w.target === undefined ? null : g.resolve(w.target);
	const to = t === null ? "outside the ring area" : `${oct(t)}, ${g.describe(t)}`;
	const say: Record<string, string> = {
		nil: "NIL: the end of a run. RSPPIX allocates items two words at a time, each ending NIL.",
		atom: "An atom: the top five bits are zero, so it is data, not a pointer.",
		char: `A character atom, ‘${w.char}’, mark-parity ASCII as COPIN stores it. A printname is a run of these.`,
		block: `Block data: ${w.len} raw words follow. The garbage collector stops here, and relocation leaves them alone.`,
		ring: `A ring's head: RINGSTART set by RNULLR. CAR goes round to ${to}${t === addr ? " (itself: the ring is empty)" : ""}.`,
		name: `A name: JMS and an address, so the machine can indirect through it. CAR goes to ${to}.`,
		atname: `An atname: RINGSTART without JMS. It names the element; it points to the printname list at ${to}.`,
		pointer: `A pointer to ${to}.`,
		nonitem: `A nonitem: the run continues at ${oct(w.target ?? 0)}. CAR and CDR pass over it.`,
	};
	lines.push(say[w.kind] ?? "");
	const name = g.nameAt(addr);
	if (name !== null && w.kind !== "atname") lines.push(`In the element named “${name}”.`);
	return lines;
}
