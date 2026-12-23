import type { Data65, Facts65, Piece65 } from "./recover65.js";

/**
 * Facts for recover65 from a fig-FORTH dictionary for the 6502: a name and its link, then a code
 * field that points to machine code, then the body. Names become `n_` labels and code fields `w_`
 * labels; the bodies of colon definitions are written as the words they are made of.
 */

export type FigWord = { name: string; nfa: number; cfa: number; end: number; link: number; /** A blank after the name keeps the code field off a page's last byte, where `JMP (ind)` fails. */ pad: boolean; immediate: boolean; kind: "code" | "colon" | "constant" | "variable" | "other" };

const SPELL: Record<string, string> = {
	"!": "store", "@": "at", "#": "num", $: "dollar", "%": "pct", "&": "and", "'": "tick", "(": "paren", ")": "end", "*": "star", "+": "plus", ",": "comma", "-": "_", ".": "dot", "/": "slash",
	":": "colon", ";": "semi", "<": "lt", "=": "eq", ">": "gt", "?": "q", "[": "lbrack", "\\": "bslash", "]": "rbrack", "^": "caret", "`": "grave", "{": "lbrace", "|": "bar", "}": "rbrace", "~": "tilde", '"': "quote", "\0": "null",
};
/** A Forth name as an assembler can take it: `0=` is `0_eq`, `(LOOP)` is `paren_LOOP_end`. */
export const figLabel = (name: string): string =>
	[...name].map((c) => (/\w/.test(c) ? c : c === "-" ? "_" : `_${SPELL[c] ?? `x${c.charCodeAt(0).toString(16)}`}_`)).join("").replace(/_+/g, "_").replace(/^_|_$/g, "") || "dash";

export function figWords(pieces: readonly Piece65[]): FigWord[] {
	const mem = new Int16Array(0x10002).fill(-1);
	for (const p of pieces) p.bytes.forEach((b, i) => (mem[p.addr + i] = b));
	const word = (a: number): number => (mem[a]! < 0 || mem[a + 1]! < 0 ? -1 : mem[a]! | (mem[a + 1]! << 8));
	const found = new Map<number, FigWord>();
	for (const p of pieces)
		for (let a = p.addr; a < p.addr + p.bytes.length - 5; a++) {
			const n = mem[a]! & 31;
			if (!(mem[a]! & 128) || mem[a]! & 32) continue;
			// The last character has the high bit, and a pad after it is a blank with the high bit.
			const pad = mem[a + n + 1] === 0xa0 && (n === 0 || !(mem[a + n]! & 128)) ? 1 : 0;
			const size = 1 + n + pad;
			if (!(mem[a + size - 1]! & 128) || size < 2) continue;
			const chars = Array.from(mem.slice(a + 1, a + 1 + n), (c, i) => (i === n - 1 ? c & 127 : c));
			if (!chars.every((c) => (c > 32 && c < 127) || (n === 1 && c === 0))) continue;
			const cfa = a + size + 2;
			if (word(cfa) < 0) continue;
			found.set(a, { name: String.fromCharCode(...chars), nfa: a, cfa, end: 0, link: word(a + size), pad: pad === 1 && n > 0, immediate: !!(mem[a]! & 64), kind: "other" });
		}
	const fields = new Map<number, number>();
	const linked = new Set<number>();
	for (const w of found.values()) {
		fields.set(word(w.cfa), (fields.get(word(w.cfa)) ?? 0) + 1);
		linked.add(w.link);
	}
	const colon = [...fields].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1;
	// Two of three: its link leads to a name, a name links to it, its code field looks like one.
	const real = [...found.values()].filter((w) => {
		const back = w.link === 0 || (w.link < w.nfa && (found.has(w.link) || (mem[w.link] === 0x81 && mem[w.link + 1] === 0xa0)));
		const c = word(w.cfa);
		return +back + +linked.has(w.nfa) + +(c === w.cfa + 2 || fields.get(c)! > 4) >= 2;
	});
	const words: FigWord[] = [];
	for (const w of real.sort((x, y) => x.nfa - y.nfa)) if (w.nfa >= (words.at(-1)?.cfa ?? -2) + 2) words.push(w);
	const code = (n: string): number => word(words.find((w) => w.name === n)?.cfa ?? 0x10000);
	const [constant, variable] = [code("BL"), code("USE")];
	for (const [i, w] of words.entries()) {
		const p = pieces.find((q) => w.nfa >= q.addr && w.nfa < q.addr + q.bytes.length)!;
		const next = words[i + 1]?.nfa ?? 0x10000;
		w.end = Math.min(next, p.addr + p.bytes.length);
		const c = word(w.cfa);
		w.kind = c === w.cfa + 2 ? "code" : c === colon ? "colon" : c === constant ? "constant" : c === variable ? "variable" : "other";
	}
	return words;
}

const quoted = (s: number[]): string => {
	const parts: string[] = [];
	let run = "";
	for (const c of s) {
		if (c >= 32 && c < 127 && c !== 34) run += String.fromCharCode(c);
		else {
			if (run) parts.push(`"${run}"`);
			run = "";
			parts.push(`$${c.toString(16).toUpperCase().padStart(2, "0")}`);
		}
	}
	if (run) parts.push(`"${run}"`);
	return parts.join(",");
};
const hex = (n: number, w = 4): string => `$${n.toString(16).toUpperCase().padStart(w, "0")}`;

export function figFacts(pieces: readonly Piece65[], words = figWords(pieces), names: ReadonlyMap<number, string> = new Map()): Required<Pick<Facts65, "entries" | "labels" | "data">> & { words: FigWord[]; unread: { word: string; at: number }[] } {
	const mem = new Int16Array(0x10002).fill(-1);
	for (const p of pieces) p.bytes.forEach((b, i) => (mem[p.addr + i] = b));
	const word = (a: number): number => mem[a]! | (mem[a + 1]! << 8);
	const labels = new Map<number, string>();
	const taken = new Map<string, number>();
	const byCfa = new Map<number, FigWord>();
	for (const w of words) {
		const base = figLabel(w.name);
		const n = (taken.get(base.toLowerCase()) ?? 0) + 1;
		taken.set(base.toLowerCase(), n);
		const label = n > 1 ? `${base}__${n}` : base;
		labels.set(w.nfa, `n_${label}`);
		labels.set(w.cfa, `w_${label}`);
		byCfa.set(w.cfa, w);
	}
	const data: Data65[] = [];
	const entries = new Set<number>();
	const unread: { word: string; at: number }[] = [];
	for (const w of words) {
		const n = mem[w.nfa]! & 31;
		const last = mem[w.nfa + n]! & 127;
		const front = n > 1 ? `${quoted([...mem.slice(w.nfa + 1, w.nfa + n)])},` : "";
		const end = n === 0 ? "$A0" : w.pad ? `${quoted([last])},` : `${last > 32 && last !== 39 ? `'${String.fromCharCode(last)}'` : hex(last, 2)}|$80`;
		data.push({ addr: w.nfa, size: w.cfa - 2 - w.nfa, as: "line", source: `.byte ${hex(mem[w.nfa]!, 2)},${front}${end}${w.pad ? "' '|$80" : ""}` });
		data.push({ addr: w.cfa - 2, size: 2, as: "words" }, { addr: w.cfa, size: 2, as: "words" });
		entries.add(word(w.cfa));
		if (w.kind === "constant" && w.end >= w.cfa + 4) data.push({ addr: w.cfa + 2, size: 2, as: "words" });
		if (w.kind !== "colon") continue;
		let at = w.cfa + 2;
		let compiling = false;
		const colon = word(w.cfa);
		const put = (size: number, source: string): void => {
			data.push({ addr: at, size, as: "line", source });
			at += size;
		};
		while (at + 1 < w.end) {
			const t = byCfa.get(word(at));
			if (!t) {
				const len = mem[at]!;
				const s = [...mem.slice(at + 1, at + 1 + len)];
				if (len && at + 1 + len <= w.end && (s.every((c) => (c >= 32 && c < 127) || c === 13 || c === 7) || s.every((c) => c >= 160 && c < 255))) {
					const high = s[0]! > 127;
					put(1 + len, `.byte ${len},${high ? s.map((c) => hex(c, 2)).join(",") : quoted(s)}${high ? ` ; ${String.fromCharCode(...s.map((c) => c & 127))}` : ""}`);
					compiling = false;
					continue;
				}
				// A word whose header was wiped or never made, known by its code field.
				const to = word(at);
				if (mem[to]! >= 0 && (word(to) === to + 2 || word(to) === colon)) {
					if (!labels.has(to)) labels.set(to, names.get(to) ?? `w_noname_${hex(to).slice(1)}`);
					put(2, `.word ${labels.get(to)}`);
					continue;
				}
				unread.push({ word: w.name, at });
				break;
			}
			put(2, `.word ${labels.get(t.cfa)}`);
			if (t.name === "(;CODE)") {
				entries.add(at);
				break;
			}
			if (at + 1 >= w.end) break;
			// After COMPILE a word is compiled, not run, so nothing of its own follows it.
			const was = compiling;
			compiling = t.name === "COMPILE";
			if (was) continue;
			if (t.name === "LIT") put(2, `.word ${hex(word(at))}`);
			else if (t.name === "CLIT") put(1, `.byte ${hex(mem[at]!, 2)}`);
			else if (/^(0?BRANCH|\(.?LOOP\)|\(OF\))$/.test(t.name)) {
				const to = (at + word(at)) & 0xffff;
				if (to >= w.cfa && to <= w.end) {
					if (!labels.has(to)) labels.set(to, `t_${hex(to).slice(1)}`);
					put(2, `.word .loword(${labels.get(to)} - *)`);
				} else put(2, `.word ${hex(word(at))}`);
			}
		}
	}
	return { entries, labels, data, words, unread };
}
