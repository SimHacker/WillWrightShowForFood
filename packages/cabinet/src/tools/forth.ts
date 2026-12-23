/** Tools for Don's 6502 Forth: a system out of its bytes as source, one word, and a system built from source. */
import { Forth65, forthFacts, metacompile, NULL_NAME } from "../forth65/index.js";
import { tool, type Arg, type Tool, type ToolContext } from "./tool.js";

const IMAGE: Arg = { name: "image", about: "The Forth as a file: H19.SYSTEM" };
const FACTS: Arg = { name: "facts", about: "The YAML facts that go with it: h19.yml" };
const text = (b: Uint8Array): string => new TextDecoder().decode(b);

async function open(ctx: ToolContext, image: unknown, facts: unknown): Promise<{ forth: Forth65; title: string }> {
	const f = forthFacts(text(await ctx.read(String(facts))));
	return { forth: new Forth65(f.pieces(await ctx.read(String(image))), f), title: f.title };
}

export const FORTH_TOOLS: Tool[] = [
	tool<string>({
		name: "forth decompile",
		about: "The whole Forth as source the metacompiler builds it from again",
		args: [IMAGE, FACTS],
		async run(ctx, a) {
			const { forth, title } = await open(ctx, a.image, a.facts);
			return forth.decompile(title);
		},
		text: (r) => r.trimEnd(),
	}),
	tool<{ name: string; address: number; source: string }>({
		name: "forth see",
		aliases: ["forth show"],
		about: "One word as source: a colon definition, or a code word in the Forth's own assembler",
		args: [IMAGE, FACTS, { name: "word", about: "Its name" }],
		async run(ctx, a) {
			const { forth } = await open(ctx, a.image, a.facts);
			const w = forth.find(String(a.word));
			if (!w) throw new Error(`${a.word} ?`);
			return { name: w.name || NULL_NAME, address: w.cfa, source: forth.source(forth.words.indexOf(w)) };
		},
		text: (r) => r.source,
	}),
	tool<{ name: string; vocabulary: string; address: number; by: string }[]>({
		name: "forth words",
		about: "Every word a source defines, with its vocabulary, code field address and what defined it",
		args: [{ name: "source", about: "Forth source: h19.f" }],
		async run(ctx, a) {
			const r = metacompile(text(await ctx.read(String(a.source))));
			if (r.errors.length) throw new Error(r.errors.join("\n"));
			return r.words.map((w) => ({ name: w.name || NULL_NAME, vocabulary: w.voc, address: w.cfa, by: w.by }));
		},
		text: (r) => r.map((w) => `${w.address.toString(16).toUpperCase().padStart(4, "0")} ${w.vocabulary.padEnd(10)} ${w.by.padEnd(12)} ${w.name}`).join("\n"),
	}),
	tool<{ to: string; size: number; words: number; end: number }>({
		name: "forth build",
		about: "Builds a running system from Forth source, with no Forth running",
		writes: true,
		args: [{ name: "source", about: "Forth source: h19.f" }, { name: "to", about: "The file to write: H19.SYSTEM" }],
		async run(ctx, a) {
			const r = metacompile(text(await ctx.read(String(a.source))));
			if (r.errors.length) throw new Error(`\n${r.errors.map((e) => `${a.source}:${e}`).join("\n")}`);
			await ctx.write(String(a.to), r.output);
			const last = r.pieces.at(-1)!;
			return { to: String(a.to), size: r.output.length, words: r.words.length, end: last.addr + last.bytes.length };
		},
		text: (r) => `${r.to}  ${r.size} bytes  ${r.words} words  ends at $${r.end.toString(16).toUpperCase()}`,
	}),
];
