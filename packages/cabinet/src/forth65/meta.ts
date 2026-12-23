/**
 * The metacompiler: Forth source for Don's 6502 Forth in, the bytes of a running system out. It
 * knows the header, the threads, the RPN assembler and the defining words, so no Forth has to be
 * running to build one. The language is what decompile.ts writes (FORTH65.md).
 *
 * It runs over the source again until every name has the same address twice, so a word can use one
 * that comes later.
 */
import { opcodeOf } from "../asm/ca65.js";
import type { Mode65 } from "../m6502/disasm65.js";
import { CONDITIONS, NULL_NAME, STRINGS } from "./decompile.js";
import { search } from "./search.js";

export type MetaWord = { name: string; voc: string; nfa: number; cfa: number; line: number; /** The word that defined it, `:` or `CODE`. */ by: string; immediate: boolean; /** A constant's value. */ value?: number };
export type MetaResult = { pieces: { addr: number; bytes: Uint8Array }[]; output: Uint8Array; words: MetaWord[]; labels: Map<string, number>; /** Source line of each address, for source maps. */ lines: Map<number, number>; errors: string[]; passes: number };
export type MetaOptions = {
	/** Where a header goes: with its word, or nowhere, for a word nothing looks up by name. */
	headerless?: (name: string) => boolean;
};

type Tables = { words: MetaWord[]; labels: Map<string, number>; latest: Map<string, number>; does: Map<number, number>; semi: Map<number, number>; end: number };
const empty = (): Tables => ({ words: [], labels: new Map(), latest: new Map(), does: new Map(), semi: new Map(), end: 0 });

const SPELLED = Object.fromEntries(Object.entries(STRINGS).map(([run, say]) => [say, run]));
const ACTS: Record<string, (m: Mode65) => Mode65> = {
	",X": (m) => (m === "abs" ? "abx" : "zpx"), ",Y": (m) => (m === "abs" ? "aby" : "zpy"), "X)": () => "izx", ")Y": () => "izy", ")": () => "ind",
};

export function metacompile(source: string, options: MetaOptions = {}): MetaResult {
	let last = empty();
	let run!: ReturnType<typeof pass>;
	let passes = 0;
	const print = (t: Tables): string => JSON.stringify([t.words.map((w) => [w.nfa, w.cfa, w.value]), [...t.labels], [...t.latest], t.end]);
	do {
		run = pass(source, last, options);
		passes += 1;
		const same = print(run.tables) === print(last);
		last = run.tables;
		if (same) break;
	} while (passes < 12);
	if (passes === 12) run.errors.push("the addresses never settled");
	const pieces = run.pieces.map((p) => ({ addr: p.addr, bytes: Uint8Array.from(p.bytes) }));
	return { pieces, output: Uint8Array.from(pieces.flatMap((p) => [...p.bytes])), words: last.words, labels: last.labels, lines: run.lines, errors: run.errors, passes };
}

function pass(source: string, last: Tables, options: MetaOptions) {
	const errors: string[] = [];
	const pieces: { addr: number; bytes: number[] }[] = [];
	const lines = new Map<number, number>();
	const t = empty();
	const byName = new Map<string, number[]>();
	const lastByName = new Map<string, number[]>();
	last.words.forEach((w, i) => (lastByName.get(w.name) ?? lastByName.set(w.name, []).get(w.name)!).push(i));

	let pos = 0;
	let line = 1;
	const fail = (what: string): void => void (errors.length < 50 && errors.push(`${line}: ${what}`));
	const next = (): string => {
		while (pos < source.length && source.charCodeAt(pos) <= 32) if (source[pos++] === "\n") line += 1;
		const from = pos;
		while (pos < source.length && source.charCodeAt(pos) > 32) pos += 1;
		return source.slice(from, pos);
	};
	/** Text up to a quote, after the one space that ends the word before it. */
	const quote = (): string => {
		const end = source.indexOf('"', pos + 1);
		const s = source.slice(pos + 1, end < 0 ? source.length : end);
		if (end < 0 || s.includes("\n")) fail("a string with no end on its line");
		pos = end < 0 ? source.length : end + 1;
		return s;
	};

	let here = 0;
	const c = (...b: number[]): void => {
		const p = pieces.at(-1);
		if (!p) return fail("nothing can be compiled before ORG");
		for (const x of b) {
			lines.set(here++, line);
			p.bytes.push(x & 255);
		}
	};
	const cell = (v: number): void => c(v, v >> 8);
	const patch = (a: number, ...b: number[]): void => {
		const p = pieces.at(-1)!;
		b.forEach((x, i) => (p.bytes[a - p.addr + i] = x & 255));
	};
	let voc = "FORTH";
	/** The word being defined doesn't find itself, as with SMUDGE; `self` is where the search ends. */
	let self = 0;
	const label = (n: string, a: number): void => {
		if (t.labels.has(n)) fail(`there are two labels ${n}`);
		t.labels.set(n, a);
	};

	/** The word a name means here, from this pass if it's behind us and the last one if it's ahead. */
	const word = (said: string): MetaWord | undefined => {
		const nth = /^(.+)::(\d+)$/.exec(said);
		const name = (nth ? nth[1]! : said) === NULL_NAME ? "" : nth ? nth[1]! : said;
		if (nth) {
			const n = Number(nth[2]) - 1;
			const i = byName.get(name)?.[n];
			return i !== undefined ? t.words[i] : last.words[lastByName.get(name)?.[n] ?? -1];
		}
		const behind = (byName.get(name) ?? []).filter((i) => i < self);
		if (behind.length) return t.words[search(t.words, name, self, voc, behind)];
		const i = (lastByName.get(name) ?? []).find((k) => k >= self);
		return i === undefined ? undefined : last.words[i];
	};
	const known = (n: string): number | undefined => t.labels.get(n) ?? last.labels.get(n);
	/** `&label`, `cfa:X`, `pfa:X+4`, `nfa:X`, `latest:VOC`, `END:`. Undefined when it isn't one of these. */
	const address = (s: string): number | undefined => {
		const half = /^(lo|hi):(.+)$/.exec(s);
		if (half) {
			const v = address(half[2]!) ?? 0;
			return half[1] === "lo" ? v & 255 : v >> 8;
		}
		if (s === "END:") return last.end;
		if (s.startsWith("&") && s.length > 1) {
			const plus = /^&(\w+)(?:\+(\d+))?$/.exec(s);
			const v = plus && known(plus[1]!);
			if (v === undefined || v === null) {
				if (last.words.length) fail(`no label ${s}`);
				return 0xffff;
			}
			return v + Number(plus![2] ?? 0);
		}
		const m = /^(cfa|pfa|nfa|latest):(.+?)(?:\+(\d+))?$/.exec(s);
		if (!m) return undefined;
		if (m[1] === "latest") return last.latest.get(m[2]!) ?? 0;
		const w = word(m[2]!) ?? (m[3] ? word(`${m[2]}+${m[3]}`) : undefined);
		if (!w) {
			if (last.words.length) fail(`no word ${m[2]}`);
			return 0xffff;
		}
		return (m[1] === "nfa" ? w.nfa : m[1] === "cfa" ? w.cfa : w.cfa + 2) + Number(m[3] ?? 0);
	};
	const digits = (s: string, n = 4): number | undefined => (new RegExp(`^[0-9A-F]{1,${n}}$`).test(s) ? parseInt(s, 16) : undefined);

	let link: number | undefined;
	/** A header and code field. The blank after a name keeps the code field off the end of a page. */
	const create = (said: string, codeField: number | "own", by: string): MetaWord => {
		const name = said === NULL_NAME ? "" : said;
		if (name.length > 31) fail(`${said} is longer than a header allows`);
		const nfa = here;
		self = t.words.length;
		const forth = t.words.find((w) => w.name === "FORTH");
		const before = link ?? t.latest.get(voc) ?? (voc === "FORTH" || !forth ? 0 : forth.cfa + 4);
		link = undefined;
		if (!options.headerless?.(name)) {
			const chars = [...name].map((x) => x.charCodeAt(0));
			const pad = name === "" || ((nfa + 1 + chars.length + 2) & 255) === 255;
			if (pad) chars.push(0x20);
			chars[chars.length - 1]! |= 0x80;
			c(0x80 | name.length, ...chars);
			cell(before);
			t.latest.set(voc, nfa);
		} else if ((here & 255) === 255) c(0);
		const w: MetaWord = { name, voc, nfa, cfa: here, line, by, immediate: false };
		t.words.push(w);
		(byName.get(name) ?? byName.set(name, []).get(name)!).push(self);
		cell(codeField === "own" ? here + 2 : codeField);
		return w;
	};
	/** The machine code a defining word gives its children, after its `;CODE`. */
	const semi = (w: MetaWord | undefined): number | undefined => (w ? (t.semi.get(w.cfa) ?? last.semi.get(w.cfa)) : undefined);
	const need = (n: string): MetaWord => {
		const w = word(n);
		if (!w && last.words.length) fail(`no word ${n}`);
		return w ?? { name: n, voc, nfa: 0xffff, cfa: 0xffff, line, by: "", immediate: false };
	};

	type Open = { what: string; at: number };
	/** Compiles a definition up to its `;`. */
	const colon = (cfa: number): void => {
		const open: Open[] = [];
		const top = (...what: string[]): number => {
			const o = open.pop();
			if (!o || !what.includes(o.what)) fail(`${what.join(" or ")} is missing, or crosses ${o?.what ?? "nothing"}`);
			return o?.at ?? here;
		};
		const run = (n: string): void => cell(need(n).cfa);
		const ahead = (n: string, what: string): void => {
			run(n);
			open.push({ what, at: here });
			cell(0);
		};
		const land = (at: number): void => patch(at, here - at, (here - at) >> 8);
		const back = (n: string, to: number): void => {
			run(n);
			cell(to - here);
		};
		const start = line;
		for (;;) {
			const w = next();
			switch (w) {
				case "": fail(`the definition on line ${start} has no ;`); return;
				case "\\": while (pos < source.length && source[pos] !== "\n") pos++; break;
				case "(": while (pos < source.length && source[pos] !== ")") if (source[pos++] === "\n") line++; pos++; break;
				case ";": run("EXIT"); if (open.length) fail(`${open.at(-1)!.what} is still open at ;`); return;
				case "[;]": if (open.length) fail(`${open.at(-1)!.what} is still open at [;]`); return;
				case ";CODE": run("(;CODE)"); t.semi.set(cfa, here); return;
				case "IF": ahead("0BRANCH", "IF"); break;
				case "ELSE": { const at = top("IF"); ahead("BRANCH", "IF"); land(at); break; }
				case "THEN": land(top("IF")); break;
				case "BEGIN": open.push({ what: "BEGIN", at: here }); break;
				case "UNTIL": back("0BRANCH", top("BEGIN")); break;
				case "AGAIN": back("BRANCH", top("BEGIN")); break;
				case "WHILE": ahead("0BRANCH", "WHILE"); break;
				case "REPEAT": { const at = top("WHILE"); back("BRANCH", top("BEGIN")); land(at); break; }
				case "DO": run("(DO)"); open.push({ what: "DO", at: here }); break;
				case "LOOP": case "+LOOP": back(`(${w})`, top("DO")); break;
				case "CASE": open.push({ what: "CASE", at: here }); break;
				case "OF": run("OVER"); run("="); ahead("0BRANCH", "OF"); run("DROP"); break;
				case "ENDOF": { const at = top("OF"); ahead("BRANCH", "ENDOF"); land(at); break; }
				case "ENDCASE": run("DROP"); while (open.at(-1)?.what === "ENDOF") land(open.pop()!.at); top("CASE"); break;
				case "LABEL": label(next(), here); break;
				case "BRANCH>": case "0BRANCH>": { run(w.slice(0, -1)); const to = known(next()) ?? here; cell(to - here); break; }
				case "[COMPILE]": run(next()); break;
				case "[']": run("LIT"); cell(need(next()).cfa + 2); break;
				case "C[": bytes(); break;
				default: {
					if (w in SPELLED) {
						const s = quote();
						run(SPELLED[w]!);
						c(s.length, ...[...s].map((x) => x.charCodeAt(0)));
						break;
					}
					const lit = /^LIT:(.+)$/.exec(w);
					if (lit) { run("LIT"); cell(address(lit[1]!) ?? 0); break; }
					const a = address(w);
					if (a !== undefined) { cell(a); break; }
					const found = word(w);
					if (found) cell(found.cfa);
					else if (/^[0-9A-F]{1,2}$/.test(w)) { run("CLIT"); c(parseInt(w, 16)); }
					else if (/^[0-9A-F]{3,4}$/.test(w)) { run("LIT"); cell(parseInt(w, 16)); }
					else { cell(0xffff); if (last.words.length) fail(`${w} ?`); }
					if (found?.name === "DOES>") t.does.set(cfa, here);
				}
			}
		}
	};
	const bytes = (): void => {
		for (let w = next(); w !== "]"; w = next()) {
			const v = digits(w, 2);
			if (v === undefined) return fail(`${w || "the end"} in C[ is not a byte`);
			c(v);
		}
	};

	/** The assembler's state: values waiting, the operand's mode, and structures to close. */
	let stack: number[] = [];
	let mode: "mem" | "imm" | "acc" | string = "mem";
	let wide = false;
	const nest: Open[] = [];
	const operate = (m: string): boolean => {
		const v = stack.at(-1);
		const short = v !== undefined && v < 256 && !wide;
		let k: Mode65 | undefined;
		const has = (x: Mode65): boolean => opcodeOf("6502", m, x) !== undefined;
		if (has("rel")) k = "rel";
		else if (mode === "acc") k = "acc";
		else if (mode === "imm") k = "imm";
		else if (mode !== "mem") {
			k = ACTS[mode]!(short ? "zp" : "abs");
			if (!has(k) && short) k = ACTS[mode]!("abs");
		} else if (v === undefined) k = "imp";
		else k = short && has("zp") ? "zp" : "abs";
		const op = opcodeOf("6502", m, k);
		if (op === undefined) return false;
		if (k !== "imp" && k !== "acc") stack.pop();
		c(op);
		if (k === "rel") {
			const d = v! - here - 1;
			if ((d < -128 || d > 127) && last.words.length) fail(`${m}, can't reach that far`);
			c(d);
		} else if (k === "abs" || k === "abx" || k === "aby" || k === "ind") cell(v!);
		else if (k !== "imp" && k !== "acc") c(v!);
		if (stack.length) { fail(`${m}, left a value`); stack = []; }
		mode = "mem";
		wide = false;
		return true;
	};
	const shut = (...what: string[]): number => {
		const o = nest.pop();
		if (!o || !what.includes(o.what)) fail(`${what.join(" or ")} is missing, or crosses ${o?.what ?? "nothing"}`);
		return o?.at ?? here;
	};
	const branch = (to: number): void => {
		c(stack.pop() ?? 0);
		const d = to - here - 1;
		if (d < -128) fail("a branch can't reach that far back");
		c(d);
	};
	const skip = (what: string): void => {
		c(stack.pop() ?? 0);
		nest.push({ what, at: here });
		c(0);
	};
	const arrive = (at: number): void => {
		const d = here - at - 1;
		if (d > 127) fail("a branch can't reach that far");
		patch(at, d);
	};

	const outside = (w: string): boolean => {
		switch (w) {
			case "\\": while (pos < source.length && source[pos] !== "\n") pos++; return true;
			case "(": while (pos < source.length && source[pos] !== ")") if (source[pos++] === "\n") line++; pos++; return true;
			case "ORG": here = stack.pop() ?? 0; pieces.push({ addr: here, bytes: [] }); return true;
			case "LABEL": label(next(), here); return true;
			case "LABEL+": label(next(), here + (stack.pop() ?? 0)); return true;
			case "LINK": link = stack.pop(); return true;
			case "IMMEDIATE": { const x = t.words.at(-1)!; x.immediate = true; const p = pieces.at(-1)!; p.bytes[x.nfa - p.addr]! |= 0x40; return true; }
			case ":": { const x = create(next(), need("QUERY").cfa === 0xffff ? 0xffff : docol(), ":"); colon(x.cfa); self = t.words.length; return true; }
			case ":HEADLESS": { label(next(), here); const at = here; cell(docol()); self = t.words.length; colon(at); return true; }
			case "CODE": create(next(), "own", "CODE"); self = t.words.length; return true;
			case "END-CODE": return true;
			case "CFA:": { const v = stack.pop() ?? 0; create(next(), v, "CFA:"); self = t.words.length; return true; }
			case "CONSTANT": case "VARIABLE": {
				const v = stack.pop();
				if (v === undefined) fail(`${w} needs a value`);
				const x = create(next(), semi(word(w)) ?? 0xffff, w);
				if (w === "CONSTANT") x.value = v ?? 0;
				self = t.words.length;
				cell(v ?? 0);
				return true;
			}
			case "C[": bytes(); return true;
			case "W[":
				for (let x = next(); x !== "]"; x = next()) {
					if (!x) { fail("W[ has no ]"); return true; }
					cell(address(x) ?? (/^[0-9A-F]{4}$/.test(x) ? parseInt(x, 16) : need(x).cfa));
				}
				return true;
			case 'T"': c(...[...quote()].map((x) => x.charCodeAt(0))); return true;
			case "FILL,": { const v = stack.pop() ?? 0; const n = stack.pop() ?? 0; c(...new Array<number>(n).fill(v)); return true; }
			case "#": mode = "imm"; return true;
			case ".A": mode = "acc"; return true;
			case "WIDE": wide = true; return true;
			case "BOT": stack.push(0); mode = ",X"; return true;
			case "SEC": stack.push(2); mode = ",X"; return true;
			case "RP)": stack.push(0x101); mode = ",X"; return true;
			case "1+": stack.push((stack.pop() ?? 0) + 1); return true;
			case "NOT": stack.push((stack.pop() ?? 0) | 0x20); return true;
			case "BEGIN,": nest.push({ what: "BEGIN,", at: here }); return true;
			case "UNTIL,": branch(shut("BEGIN,")); return true;
			case "IF,": skip("IF,"); return true;
			case "WHILE,": skip("WHILE,"); return true;
			case "ELSE,": { const at = shut("IF,"); c(0x4c); nest.push({ what: "ELSE,", at: here }); cell(0); arrive(at); return true; }
			case "ENDIF,": case "THEN,": { const o = nest.at(-1)?.what; const at = shut("IF,", "ELSE,"); if (o === "ELSE,") patch(at, here, here >> 8); else arrive(at); return true; }
			case "REPEAT,": { const at = shut("WHILE,"); c(0x4c); cell(shut("BEGIN,")); arrive(at); return true; }
		}
		if (w in ACTS) { mode = w; return true; }
		if (w in CONDITIONS) { stack.push(CONDITIONS[w]!); return true; }
		if (/^[A-Z]{3},$/.test(w)) return operate(w.slice(0, 3));
		const a = address(w);
		if (a !== undefined) { stack.push(a); return true; }
		if (/^[0-9A-F]{2,4}$/.test(w)) { stack.push(parseInt(w, 16)); return true; }
		if (w.length > 1 && w.endsWith(":")) {
			const p = word(w.slice(0, -1));
			if (p) {
				const code = semi(p);
				const does = t.does.get(p.cfa) ?? last.does.get(p.cfa);
				create(next(), code ?? (does === undefined ? 0xffff : (semi(word("DOES>")) ?? 0xffff)), p.name);
				if (code === undefined) cell(does ?? 0xffff);
				self = t.words.length;
				return true;
			}
		}
		const x = word(w);
		if (x?.value !== undefined) { stack.push(x.value); return true; }
		if (x) {
			// A vocabulary's name changes where words go; anything else gives the address of its body.
			const mark = pos;
			const at = line;
			if (next() === "DEFINITIONS") { voc = x.name; return true; }
			pos = mark;
			line = at;
			stack.push(x.cfa + 2);
			return true;
		}
		if (!last.words.length) { stack.push(0xffff); return true; }
		return false;
	};
	/** The colon interpreter: `:`'s own machine code, after its `;CODE`. */
	const docol = (): number => {
		const i = (byName.get(":")?.[0] !== undefined ? t.words[byName.get(":")![0]!] : last.words[lastByName.get(":")?.[0] ?? -1]);
		return semi(i) ?? 0xffff;
	};

	for (let w = next(); w; w = next()) if (!outside(w)) fail(`${w} ?`);
	if (nest.length) fail(`${nest.at(-1)!.what} is still open at the end`);
	t.end = here;
	return { tables: t, pieces, errors, lines };
}
