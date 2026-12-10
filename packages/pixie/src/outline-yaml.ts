import { parseDocument } from "yaml";
import type { RingImage } from "./image.js";
import type { OutlineRoot, OutlineRow, Overlay } from "./outline.js";
import type { RspGraph } from "./rsp.js";
import { AMASK, WMASK } from "./words.js";

/**
 * The ring outliner as YAML: the rows as shown, nested as they are indented, each word of core
 * as `address word` in octal with the row's title and note as its comment. A person reads it as
 * the outline; a program reads it back as words. Import takes every `address word` it finds
 * anywhere in the document, so the structure and the comments can be edited or dropped freely.
 *
 * A whole export also has `rest:`, the words of the area the outline doesn't show (the free list,
 * garbage, anything behind a closed row), so importing it gives back exactly the area exported,
 * and `views:`, zero or more named views of it, each tagged with the kind of view it is: a tree
 * view is the rows the person opened or closed and the row they were on; a 3D view is where its
 * camera was, whether it spun and the word picked in it. Every view comes back as it was. The one of each kind on show
 * says `shown: true`. A view with no kind is a tree view, as the first exports wrote them.
 */
export type TreeView = { kind?: "tree"; name: string; overlay: Overlay; at?: string; shown?: boolean };
/** Turned by yaw and pitch, in radians; distance as the 3D view zooms; pan slid in pixels. */
export type SceneCamera = { yaw: number; pitch: number; distance: number; pan: [number, number] };
/** at: the word picked in it, by address. */
export type SceneView = { kind: "3d"; name: string; camera: SceneCamera; spin: boolean; at?: number; shown?: boolean };
export type RingsView = TreeView | SceneView;
export const VIEW_KINDS = ["tree", "3d"] as const;
export type ViewKind = (typeof VIEW_KINDS)[number];
export const viewKind = (v: RingsView): ViewKind => v.kind ?? "tree";
export const OUTLINE_YAML = "rings outline";
export const WORDS_YAML = "rings words";

const oct = (n: number, w: number): string => n.toString(8).padStart(w, "0");
const WORD = /(?:^|\s)([0-7]{1,6}) ([0-7]{1,6})$/;
const LABEL_KINDS = new Set(["root", "element", "text"]);

/** A plain scalar when YAML would read it back unchanged, else quoted. */
function scalar(s: string): string {
	return /^[^\s"'[\]{}&*!|>%@`#,?:-][^#\n]*$/.test(s) && !/: |:$|\s$/.test(s) ? s : JSON.stringify(s);
}
const comment = (s: string): string => (s ? `  # ${s.replace(/\s+/g, " ")}` : "");

function rowText(g: RspGraph, row: OutlineRow): { key: string | null; note: string } {
	const word = row.addr >= 0 && g.has(row.addr) ? `${oct(row.addr, 5)} ${oct(g.at(row.addr).word, 6)}` : "";
	const flags = [row.expandable && !row.open ? "closed" : "", row.repeat && !row.cycle ? "shown above" : "", row.cycle ? "goes round" : ""].filter(Boolean);
	const tail = flags.length ? ` (${flags.join(", ")})` : "";
	if (LABEL_KINDS.has(row.kind)) return { key: word ? `${row.title} ${word}` : row.title, note: `${row.note}${tail}` };
	if (!word) return { key: null, note: `${row.title}: ${row.note}${tail}` };
	return { key: word, note: `${row.title}${row.note ? ` — ${row.note}` : ""}${tail}` };
}

/** Rows from `from` and its descendants, as YAML list items; returns the lines and the words written. */
function emitRows(g: RspGraph, rows: OutlineRow[], from: number, to: number, indent: string, out: string[], written: Set<number>): void {
	const base = rows[from]?.depth ?? 0;
	for (let i = from; i < to; ) {
		const row = rows[i]!;
		let end = i + 1;
		while (end < to && rows[end]!.depth > row.depth) end += 1;
		const pad = indent + "    ".repeat(row.depth - base);
		const { key, note } = rowText(g, row);
		if (row.ghost || key === null) {
			out.push(`${pad}# ${row.ghost ? "gone: " : ""}${note}`);
			if (end > i + 1) emitRows(g, rows, i + 1, end, `${pad}    `, out, written);
		} else {
			if (row.addr >= 0 && !LABEL_KINDS.has(row.kind)) written.add(row.addr);
			if (row.addr >= 0 && LABEL_KINDS.has(row.kind) && g.has(row.addr)) written.add(row.addr);
			out.push(`${pad}- ${scalar(key)}${end > i + 1 ? ":" : ""}${comment(note)}`);
			if (end > i + 1) emitRows(g, rows, i + 1, end, `${pad}    `, out, written);
		}
		i = end;
	}
}

function brief(g: RspGraph, a: number): string {
	const w = g.at(a);
	if (w.kind === "char") return `‘${w.char}’`;
	if (w.kind === "block") return `block of ${w.len}`;
	if (w.kind === "nonitem") return `nonitem → ${oct(w.target!, 5)}`;
	if (w.target !== undefined) return `${w.kind} → ${oct(w.target, 5)}`;
	return w.kind;
}

export type OutlineYamlOpts = {
	/** What the area is, for the reader: "Forth PIXIE Rings". */
	label?: string;
	roots?: OutlineRoot[];
	/** The views to keep with it, in order. */
	views?: RingsView[];
	/** A row's path: export it and what's under it, as words to paste back. */
	from?: string;
};

/** The outline as YAML, the whole area or one row and what's under it. */
export function outlineYaml(g: RspGraph, rows: OutlineRow[], opts: OutlineYamlOpts = {}): string {
	const lines: string[] = [];
	const written = new Set<number>();
	const area = `{ beg: "${oct(g.beg, 5)}", end: "${oct(g.end, 5)}" }`;
	if (opts.from !== undefined) {
		const i = rows.findIndex((r) => r.path === opts.from);
		if (i < 0) throw new Error("that row isn't shown");
		let end = i + 1;
		while (end < rows.length && rows[end]!.depth > rows[i]!.depth) end += 1;
		lines.push(
			`# PIXIE rings: ${rows[i]!.title}${opts.label ? `, from ${opts.label}` : ""}, as the ring outliner shows it.`,
			"# Each `address word` is a word of core, both octal; the rest is for people.",
			"# Pasted back, every word listed is written to its address.",
			`pixie: ${WORDS_YAML}`,
			...(opts.label ? [`label: ${scalar(opts.label)}`] : []),
			`area: ${area}`,
			`path: ${JSON.stringify(opts.from)}`,
			"outline:",
		);
		emitRows(g, rows, i, end, "  ", lines, written);
		return `${lines.join("\n")}\n`;
	}
	lines.push(
		`# PIXIE rings${opts.label ? `: ${opts.label}` : ""}, ${oct(g.beg, 5)} to ${oct(g.end, 5)}, as the ring outliner shows it.`,
		"# Each `address word` is a word of core, both octal; the rest is for people. outline: is the",
		"# structure as shown, rest: the words it doesn't show, views: the views of it, a tree view the",
		"# rows opened or closed, a 3D view its camera. Imported, every word goes back to its address",
		"# and every view comes back.",
		`pixie: ${OUTLINE_YAML}`,
		...(opts.label ? [`label: ${scalar(opts.label)}`] : []),
		`area: ${area}`,
	);
	if (opts.roots?.length) {
		lines.push("roots:");
		for (const r of opts.roots) lines.push(`  ${scalar(r.name)}: "${oct(r.word & WMASK, 6)}"`);
	}
	lines.push("outline:");
	emitRows(g, rows, 0, rows.length, "  ", lines, written);
	const rest: string[] = [];
	for (let a = g.beg; a < g.end; a += 1) if (!written.has(a)) rest.push(`  - ${oct(a, 5)} ${oct(g.at(a).word, 6)}${comment(brief(g, a))}`);
	if (rest.length) lines.push("rest:", ...rest);
	const views = opts.views ?? [];
	if (views.length) {
		lines.push("views:");
		const num = (n: number): string => String(Math.round(n * 1000) / 1000);
		for (const v of views) {
			lines.push(`  - name: ${scalar(v.name)}`);
			if (v.kind === "3d") {
				lines.push("    kind: 3d");
				if (v.shown) lines.push("    shown: true  # the view the 3D view shows");
				const c = v.camera;
				lines.push(`    camera: { yaw: ${num(c.yaw)}, pitch: ${num(c.pitch)}, distance: ${num(c.distance)}, pan: [${num(c.pan[0])}, ${num(c.pan[1])}] }  # radians, zoom, pixels`);
				lines.push(`    spin: ${v.spin}`);
				if (v.at !== undefined && v.at >= 0) lines.push(`    at: "${oct(v.at, 5)}"  # the word picked`);
				continue;
			}
			lines.push("    kind: tree");
			if (v.shown) lines.push("    shown: true  # the view the tree shows");
			if (v.at) lines.push(`    at: ${JSON.stringify(v.at)}`);
			const rows = Object.entries(v.overlay);
			if (!rows.length) {
				lines.push("    rows: {}  # as the outline starts: all open, each structure where first met");
				continue;
			}
			lines.push("    rows:");
			for (const [path, e] of rows) lines.push(`      ${JSON.stringify(path)}: ${e.open ? "open" : "closed"}${comment(e.label)}`);
		}
	}
	return `${lines.join("\n")}\n`;
}

export type RingsYaml = {
	kind: "outline" | "words";
	label: string;
	beg: number | null;
	end: number | null;
	roots: OutlineRoot[];
	/** Every word found, by address. */
	words: Map<number, number>;
	/** The views it keeps, in order; empty when it keeps none. */
	views: RingsView[];
	/** Addresses listed twice with different words: the later one is kept. */
	conflicts: number[];
	/** A whole area, when the document says where it is and lists every word of it. */
	image: RingImage | null;
	/** Words of the area the document doesn't list. */
	missing: number;
};

/** Whether text is outline YAML, without parsing it all. */
export function isRingsYaml(text: string): boolean {
	return new RegExp(`^pixie:\\s*(${OUTLINE_YAML}|${WORDS_YAML})\\s*$`, "m").test(text);
}

/** Reads outline YAML back: the words, where they go, and how the outline was opened. */
export function readRingsYaml(text: string): RingsYaml {
	const doc = parseDocument(text);
	if (doc.errors.length) throw new Error(doc.errors[0]!.message);
	const data = doc.toJS() as Record<string, unknown> | null;
	if (!data || typeof data !== "object") throw new Error("not PIXIE rings YAML");
	const kind = data.pixie === OUTLINE_YAML ? "outline" : data.pixie === WORDS_YAML ? "words" : null;
	if (!kind) throw new Error("not PIXIE rings YAML: no `pixie: rings outline` or `pixie: rings words`");
	const words = new Map<number, number>();
	const conflicts: number[] = [];
	const take = (s: string): void => {
		const m = WORD.exec(s.trim());
		if (!m) return;
		const a = Number.parseInt(m[1]!, 8) & AMASK;
		const w = Number.parseInt(m[2]!, 8) & WMASK;
		if (words.has(a) && words.get(a) !== w) conflicts.push(a);
		words.set(a, w);
	};
	const walk = (v: unknown): void => {
		if (typeof v === "string") take(v);
		else if (Array.isArray(v)) v.forEach(walk);
		else if (v && typeof v === "object")
			for (const [k, x] of Object.entries(v)) {
				take(k);
				walk(x);
			}
	};
	walk(data.outline);
	walk(data.rest);
	const area = (data.area ?? {}) as { beg?: unknown; end?: unknown };
	const num = (v: unknown): number | null => (v === undefined || v === null ? null : Number.parseInt(String(v), 8) & AMASK);
	const beg = num(area.beg);
	const end = num(area.end);
	const roots: OutlineRoot[] = Object.entries((data.roots ?? {}) as Record<string, unknown>).map(([name, w]) => ({ name, word: Number.parseInt(String(w), 8) & WMASK }));
	const now = Date.now();
	const rowsOf = (m: unknown): Overlay => {
		const overlay: Overlay = {};
		for (const [path, v] of Object.entries((m ?? {}) as Record<string, unknown>)) overlay[path] = { open: v === "open" || v === true, label: "", addr: -1, at: now };
		return overlay;
	};
	const views: RingsView[] = [];
	if (Array.isArray(data.views)) {
		data.views.forEach((v: unknown, i: number) => {
			const o = (v ?? {}) as { name?: unknown; kind?: unknown; rows?: unknown; at?: unknown; shown?: unknown; camera?: unknown; spin?: unknown };
			const name = typeof o.name === "string" && o.name ? o.name : `View ${i + 1}`;
			let view: RingsView;
			if (o.kind === "3d") {
				const c = (o.camera ?? {}) as Record<string, unknown>;
				const n = (x: unknown, d: number): number => (typeof x === "number" && Number.isFinite(x) ? x : d);
				const pan = Array.isArray(c.pan) ? c.pan : [];
				view = { kind: "3d", name, camera: { yaw: n(c.yaw, -0.6), pitch: n(c.pitch, 0.5), distance: n(c.distance, 2.4), pan: [n(pan[0], 0), n(pan[1], 0)] }, spin: o.spin === true };
				if ((typeof o.at === "string" || typeof o.at === "number") && /^[0-7]+$/.test(String(o.at))) view.at = Number.parseInt(String(o.at), 8) & AMASK;
			} else {
				view = { name, overlay: rowsOf(o.rows) };
				if (typeof o.at === "string") view.at = o.at;
			}
			if (o.shown === true) view.shown = true;
			views.push(view);
		});
	} else if (data.view) views.push({ name: "Tree", overlay: rowsOf(data.view) });
	let image: RingImage | null = null;
	let missing = 0;
	if (beg !== null && end !== null && end > beg) {
		const list: number[] = [];
		for (let a = beg; a < end; a += 1) {
			const w = words.get(a);
			if (w === undefined) missing += 1;
			list.push(w ?? 0);
		}
		if (kind === "outline") image = { beg, end, savins: roots[0]?.word ?? 0o100000, words: list };
	}
	return { kind, label: typeof data.label === "string" ? data.label : "", beg, end, roots, words, views, conflicts, image, missing };
}
