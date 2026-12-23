import { OPS65, OPS65C02, hex2, hex4, type Mode65 } from "../m6502/disasm65.js";
import { assemble65, opcodeOf, type Asm65Result } from "./ca65.js";

/**
 * Machine code back to source: bytes and where they sit in, ca65 source out that assembles to the
 * same bytes. It follows the code from its entries, gives every address used a label, and writes
 * what it never reached as data. `recover65` assembles its own output and compares before it
 * returns, so a source it calls `exact` is one.
 *
 * What a person knows goes in as facts (names, comments, what a range of data is), and a program
 * that knows a format can make facts too: fig65.ts reads a Forth dictionary.
 */

/** Consecutive parts of a file and the address of each. */
export type Piece65 = { addr: number; bytes: Uint8Array };
/** How to write a range that isn't code. `line` is source text the maker of the fact guarantees, tested with the rest. */
export type Data65 = { addr: number; size: number; as: "bytes" | "words" | "text" } | { addr: number; size: number; as: "line"; source: string };
export type Facts65 = {
	entries?: Iterable<number>;
	labels?: Map<number, string>;
	/** A line of comment, or several, over an address. */
	comments?: Map<number, string>;
	data?: Data65[];
	/** Bytes after a JSR to this address that are the callee's, not code. ProDOS's `$BF00` takes 3. */
	inline?: Map<number, number>;
};
export type Recovered65 = { source: string; exact: boolean; problems: string[]; result: Asm65Result; code: number; data: number; total: number; /** By address: 1 an instruction starts, 2 the rest of one, 3 data a fact described. */ kind: Uint8Array; labels: Map<number, string> };

const STOPS = new Set(["JMP", "RTS", "RTI", "BRK", "BRA", "STP"]);

export function recover65(pieces: readonly Piece65[], facts: Facts65 = {}, opts: { cpu?: "6502" | "65C02"; title?: string } = {}): Recovered65 {
	const cpu = opts.cpu ?? "6502";
	const ops = cpu === "65C02" ? OPS65C02 : OPS65;
	const mem = new Int16Array(0x10000).fill(-1);
	for (const p of pieces) p.bytes.forEach((b, i) => (mem[(p.addr + i) & 0xffff] = b));
	const has = (a: number): boolean => mem[a & 0xffff]! >= 0;
	const word = (a: number): number => mem[a]! | (mem[a + 1]! << 8);

	/** 0 nothing known, 1 an instruction starts here, 2 the rest of one, 3 data a fact describes. */
	const kind = new Uint8Array(0x10000);
	const data = new Map<number, Data65>();
	for (const d of facts.data ?? []) {
		data.set(d.addr, d);
		kind.fill(3, d.addr, d.addr + d.size);
	}
	const inline = new Map([[0xbf00, 3], ...(facts.inline ?? [])]);
	const used = new Set<number>();
	const target = (at: number, mode: Mode65): number | null => {
		const lo = mem[at + 1]!;
		switch (mode) {
			case "abs": case "abx": case "aby": case "ind": case "iax": return word(at + 1);
			case "zp": case "zpx": case "zpy": case "izx": case "izy": case "izp": return lo;
			case "rel": return (at + 2 + ((lo << 24) >> 24)) & 0xffff;
			case "zpr": return (at + 3 + ((mem[at + 2]! << 24) >> 24)) & 0xffff;
			default: return null;
		}
	};

	const work = [...(facts.entries ?? [])];
	while (work.length) {
		let at = work.pop()!;
		used.add(at);
		while (has(at) && !kind[at]) {
			const op = ops[mem[at]!]!;
			let fits = !op.undocumented;
			for (let i = 1; i < op.bytes; i++) if (!has(at + i) || kind[at + i]) fits = false;
			if (!fits) break;
			kind[at] = 1;
			kind.fill(2, at + 1, at + op.bytes);
			const to = target(at, op.mode);
			if (to !== null) {
				used.add(to);
				if (op.mode === "rel" || op.mode === "zpr" || ((op.mnemonic === "JMP" || op.mnemonic === "JSR") && op.mode === "abs")) work.push(to);
			}
			at += op.bytes;
			if (STOPS.has(op.mnemonic)) break;
			const skip = op.mnemonic === "JSR" && to !== null ? inline.get(to) : undefined;
			if (skip) {
				data.set(at, { addr: at, size: skip, as: "bytes" });
				kind.fill(3, at, at + skip);
				at += skip;
			}
		}
	}

	const labels = new Map(facts.labels);
	for (const a of used) if (!labels.has(a) && has(a)) labels.set(a, `L${hex4(a)}`);
	const name = (a: number, zp: boolean): string => labels.get(a) ?? (zp ? `$${hex2(a)}` : `$${hex4(a)}`);

	const out: string[] = [];
	const line = (text: string, note = ""): void => void out.push(note ? `\t${text.padEnd(30)} ; ${note}` : `\t${text}`);
	if (opts.title) out.push(...opts.title.split("\n").map((l) => `; ${l}`.trimEnd()), "");
	if (cpu === "65C02") line('.setcpu "W65C02"');
	const equates = [...labels].filter(([a]) => !has(a) && used.has(a)).sort((x, y) => x[0] - y[0]);
	for (const [a, n] of equates) out.push(`${n.padEnd(12)} = ${a < 256 ? `$${hex2(a)}` : `$${hex4(a)}`}`);

	/** The label and comment of an address, and names for any address inside the `size` bytes from it. */
	const mark = (at: number, size: number): void => {
		const c = facts.comments?.get(at);
		if (c) out.push(...c.split("\n").map((l) => (l ? `; ${l}` : "")));
		if (labels.has(at)) out.push(`${labels.get(at)}:`);
		for (let i = 1; i < size; i++) if (labels.has(at + i)) out.push(`${labels.get(at + i)} = * + ${i}`);
	};
	const printable = (b: number): boolean => b >= 32 && b < 127 && b !== 34;
	/** Bytes as text where they are text, runs as `.res`, the rest eight to a line; it stops at labels. */
	const bytes = (from: number, to: number, text = false): void => {
		for (let at = from; at < to; ) {
			mark(at, 1);
			let end = at + 1;
			while (end < to && !labels.has(end) && !facts.comments?.has(end)) end += 1;
			while (at < end) {
				let same = at + 1;
				while (same < end && mem[same] === mem[at]) same += 1;
				let run = at;
				while (run < end && run - at < 64 && printable(mem[run]!)) run += 1;
				if (same - at >= 12) {
					line(`.res ${same - at}, $${hex2(mem[at]!)}`);
					at = same;
				} else if (run - at >= (text ? 2 : 5)) {
					line(`.byte "${String.fromCharCode(...mem.slice(at, run))}"`);
					at = run;
				} else {
					let stop = Math.min(at + 8, end);
					for (let i = at + 1; i < stop; i++) if (i + 5 <= end && [0, 1, 2, 3, 4].every((k) => printable(mem[i + k]!))) stop = i;
					const some = [...mem.slice(at, stop)];
					line(`.byte ${some.map((b) => `$${hex2(b)}`).join(",")}`, some.map((b) => ((b & 127) >= 32 && (b & 127) < 127 ? String.fromCharCode(b & 127) : ".")).join(""));
					at = stop;
				}
			}
		}
	};
	const instruction = (at: number): number => {
		const op = ops[mem[at]!]!;
		mark(at, op.bytes);
		const m = op.mnemonic.toLowerCase();
		const to = target(at, op.mode);
		const wide = op.bytes === 3 && to !== null && to < 256 && opcodeOf(cpu, op.mnemonic, ({ abs: "zp", abx: "zpx", aby: "zpy", ind: "izp", iax: "izx" } as Record<string, Mode65>)[op.mode] ?? op.mode) !== undefined;
		const n = to === null ? "" : (wide ? "a:" : "") + name(to, op.bytes === 2 && op.mode !== "rel");
		const text: Record<Mode65, string> = {
			imp: m, acc: `${m} a`, imm: `${m} #$${hex2(mem[at + 1]!)}`, zp: `${m} ${n}`, zpx: `${m} ${n},x`, zpy: `${m} ${n},y`, izx: `${m} (${n},x)`, izy: `${m} (${n}),y`,
			abs: `${m} ${n}`, abx: `${m} ${n},x`, aby: `${m} ${n},y`, ind: `${m} (${n})`, rel: `${m} ${n}`, izp: `${m} (${n})`, iax: `${m} (${n},x)`, zpr: `${m} ${name(mem[at + 1]!, true)},${n}`,
		};
		if (opcodeOf(cpu, op.mnemonic, op.mode) === mem[at]) line(text[op.mode]);
		else line(`.byte ${[...mem.slice(at, at + op.bytes)].map((b) => `$${hex2(b)}`).join(",")}`, text[op.mode]);
		if (STOPS.has(op.mnemonic)) out.push("");
		return at + op.bytes;
	};

	let code = 0;
	for (const p of pieces) {
		out.push("");
		line(`.org $${hex4(p.addr)}`);
		out.push("");
		const end = p.addr + p.bytes.length;
		for (let at = p.addr; at < end; ) {
			if (kind[at] === 1) {
				const next = instruction(at);
				code += next - at;
				at = next;
				continue;
			}
			const d = data.get(at);
			if (d) {
				if (d.as === "line") {
					mark(at, d.size);
					line(d.source);
				} else if (d.as === "words") {
					for (let i = 0; i + 1 < d.size; i += 2) {
						mark(at + i, 2);
						line(`.word ${name(word(at + i), false)}`);
					}
					if (d.size & 1) bytes(at + d.size - 1, at + d.size);
				} else bytes(at, at + d.size, d.as === "text");
				at += d.size;
				continue;
			}
			let stop = at + 1;
			while (stop < end && kind[stop] !== 1 && !data.has(stop)) stop += 1;
			bytes(at, stop);
			at = stop;
		}
	}
	const source = `${out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;

	const result = assemble65(source, { cpu });
	const problems = [...result.errors];
	const want = pieces.flatMap((p) => [...p.bytes].map((b, i) => [p.addr + i, b] as const));
	if (!problems.length && result.words.length !== want.length) problems.push(`${result.words.length} bytes came back, not ${want.length}`);
	if (!problems.length)
		want.forEach(([a, b], i) => {
			const w = result.words[i]!;
			if ((w[0] !== a || w[1] !== b) && problems.length < 10) problems.push(`$${hex4(a)} is $${hex2(b)}, and came back $${hex2(w[1])} at $${hex4(w[0])}`);
		});
	return { source, exact: !problems.length, problems, result, code, data: want.length - code, total: want.length, kind, labels };
}

/** The bytes in the order the source gives them, which is how `ld65` writes a flat file. */
export const output65 = (r: { words: ReadonlyArray<readonly [number, number]> }): Uint8Array => Uint8Array.from(r.words, (w) => w[1]);
