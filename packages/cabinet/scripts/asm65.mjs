// The 6502 assembler and disassembler from the command line (src/asm/ca65.ts, recover65.ts).
//
//   node scripts/asm65.mjs asm FILE.s [-o OUT] [--list] [--symbols] [--docs]
//   node scripts/asm65.mjs dis FILE --at 0x2000 [--entry 0x2000,0x2100] [--facts F.yml] [--forth] [--cpu 65C02] [-o OUT.s]
//   node scripts/asm65.mjs check FILE.s BINARY              builds FILE.s and compares every byte
//
// --at takes several pieces of one file, each `address:size` and the last one without a size:
// H19.SYSTEM is `--at 0x800:0x2000,0x4000`. --forth reads a fig-FORTH dictionary for names.
// A facts file is YAML: `entries: [0x2000]`, `labels: {main: 0x2000}`, `comments: {0x2000: text}`,
// `data: [{addr: 0x2100, size: 32, as: words|text|bytes}]`, `inline: {0xBF00: 3}`.
import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parse } from "yaml";
import { assemble65 } from "../dist/asm/ca65.js";
import { formatListing } from "../dist/asm/core.js";
import { figFacts } from "../dist/asm/fig65.js";
import { output65, recover65 } from "../dist/asm/recover65.js";

const flags = {};
const args = [];
const BARE = new Set(["list", "symbols", "docs", "forth"]);
for (let i = 2; i < process.argv.length; i++) {
	const a = process.argv[i];
	if (a === "-o") flags.out = process.argv[++i];
	else if (a.startsWith("--")) flags[a.slice(2)] = BARE.has(a.slice(2)) || process.argv[++i];
	else args.push(a);
}
const [cmd, file, other] = args;
const fail = (text) => {
	console.error(text);
	process.exit(1);
};
if (!file) fail("usage: asm65.mjs asm|dis|check FILE ...");
const hex = (n) => `$${n.toString(16).toUpperCase().padStart(4, "0")}`;
const build = () => {
	const read = (name) => readFileSync(join(dirname(file), name));
	const r = assemble65([{ name: basename(file), text: readFileSync(file, "utf8") }], { cpu: flags.cpu, read });
	if (r.errors.length) fail(r.errors.join("\n"));
	return r;
};

if (cmd === "asm") {
	const r = build();
	const bytes = output65(r);
	if (flags.out) writeFileSync(flags.out, bytes);
	if (flags.list) console.log(formatListing(r));
	if (flags.symbols) for (const [n, v] of [...r.symbols].sort((a, b) => a[1] - b[1])) console.log(hex(v), n);
	if (flags.docs) for (const d of r.docs) console.log(`## ${d.name}\n\n${d.addr === null ? d.kind : `${d.kind} at ${hex(d.addr)}`}\n\n${d.text}\n`);
	console.error(`${bytes.length} bytes`);
} else if (cmd === "check") {
	const got = output65(build());
	const want = readFileSync(other);
	const at = want.findIndex((b, i) => b !== got[i]);
	if (at >= 0 || got.length !== want.length) fail(`different: ${got.length} bytes and ${want.length}, first at offset ${at}`);
	console.log(`the same ${got.length} bytes`);
} else if (cmd === "dis") {
	if (!flags.at) fail("dis needs --at, the address the file loads at");
	const bytes = new Uint8Array(readFileSync(file));
	let from = 0;
	const pieces = flags.at.split(",").map((p) => {
		const [addr, size] = p.split(":").map(Number);
		const piece = { addr, bytes: bytes.slice(from, size ? from + size : undefined) };
		from += piece.bytes.length;
		return piece;
	});
	const given = flags.facts ? parse(readFileSync(flags.facts, "utf8")) : {};
	const forth = flags.forth ? figFacts(pieces, undefined, new Map(Object.entries(given.labels ?? {}).map(([n, a]) => [a, n]))) : { entries: [], labels: new Map(), data: [] };
	const r = recover65(
		pieces,
		{
			entries: [...(flags.entry ? flags.entry.split(",").map(Number) : given.entries ?? [pieces[0].addr]), ...forth.entries],
			labels: new Map([...forth.labels, ...Object.entries(given.labels ?? {}).map(([n, a]) => [a, n])]),
			comments: new Map(Object.entries(given.comments ?? {}).map(([a, c]) => [Number(a), c])),
			data: [...forth.data, ...(given.data ?? [])],
			inline: new Map(Object.entries(given.inline ?? {}).map(([a, n]) => [Number(a), n])),
		},
		{ cpu: flags.cpu, title: given.title ?? basename(file) },
	);
	if (flags.out) writeFileSync(flags.out, r.source);
	else console.log(r.source);
	console.error(`${r.exact ? "exact" : `NOT exact:\n${r.problems.join("\n")}`}: ${r.total} bytes, ${r.code} of them code${forth.words ? `, ${forth.words.length} Forth words` : ""}`);
	if (!r.exact) process.exit(1);
} else fail(`no command ${cmd}`);
