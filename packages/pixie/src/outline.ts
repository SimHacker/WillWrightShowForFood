import type { RspGraph, RspKind } from "./rsp.js";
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
	if (g.at(t).kind === "ring") {
		return {
			key: `ring:${t}`,
			target: t,
			children: () => {
				const r = g.ring(t);
				const out = r.members.map((m, i) => elementSpec(g, m, i));
				if (!r.closed) out.push(endSpec(r.members.at(-1) ?? t, "ring not closed: a pointer leaves it or goes round elsewhere"));
				return out;
			},
		};
	}
	return { key: `run:${t}`, target: t, children: () => runSpecs(g, t, -1) };
}

function elementSpec(g: RspGraph, m: number, i: number): Spec {
	const name = g.nameAt(m);
	const n = g.run(m).items.length;
	return {
		step: name !== null ? `e:${step(name)}` : `i:${i}`,
		addr: m,
		kind: "element",
		title: name !== null ? `“${name}”` : `element ${i + 1}`,
		note: `element ${i + 1}, ${n} ${n === 1 ? "word" : "words"}`,
		expand: { key: `run:${m}`, target: m, children: () => runSpecs(g, m, m) },
	};
}

function endSpec(addr: number, note: string): Spec {
	return { step: "end", addr, kind: "end", title: "⚠", note, expand: null };
}

function runSpecs(g: RspGraph, at: number, top: number): Spec[] {
	const run = g.run(at);
	const out: Spec[] = [];
	const items = run.items;
	for (let i = 0; i < items.length; i += 1) {
		const a = items[i]!;
		const w = g.at(a);
		if (w.kind === "char") {
			let j = i;
			let s = "";
			while (j < items.length && g.at(items[j]!).kind === "char") s += g.at(items[j++]!).char;
			if (j - i > 1) {
				const chars = items.slice(i, j);
				out.push({
					step: `t:${i}`,
					addr: a,
					kind: "text",
					title: `“${s}”`,
					note: `${chars.length} characters, a word each, as COPIN stores them`,
					expand: { key: `text:${a}`, target: a, children: () => chars.map((c, k) => itemSpec(g, c, i + k, top)) },
				});
				i = j - 1;
				continue;
			}
		}
		out.push(itemSpec(g, a, i, top));
	}
	if (run.end === "loop") out.push(endSpec(items.at(-1) ?? at, "goes round without reaching NIL"));
	if (run.end === "outside") out.push(endSpec(items.at(-1) ?? at, "leaves the ring area before NIL"));
	if (run.end === "long") out.push(endSpec(items.at(-1) ?? at, "longer than 4096 words; cut here"));
	return out;
}

function itemSpec(g: RspGraph, a: number, i: number, top: number): Spec {
	const w = g.at(a);
	const base = { step: `w:${i}`, addr: a, kind: w.kind as RowKind };
	const t = w.target === undefined ? null : g.resolve(w.target);
	switch (w.kind) {
		case "ring": {
			const r = g.ring(a);
			if (a === top) break;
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
	if (a === top) {
		const head = g.at(t).kind === "ring";
		return { ...base, title: head ? "↻ to the ring's head" : `next in ring → ${g.nameAt(t) ?? oct(t)}`, note: `ring word → ${oct(t)}`, expand: null };
	}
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
