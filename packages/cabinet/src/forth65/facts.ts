/** The YAML facts beside a recovered Forth (h19.yml): what a person knows that the bytes don't say. */
import { parse } from "yaml";
import type { Piece65 } from "../asm/recover65.js";
import type { ForthFacts } from "./decompile.js";

export type FactsFile = ForthFacts & { title: string; pieces: (file: Uint8Array) => Piece65[] };

export function forthFacts(yaml: string): FactsFile {
	const y = (parse(yaml) ?? {}) as Record<string, any>;
	const map = <T>(o: Record<string, T> | undefined): Map<number, T> => new Map(Object.entries(o ?? {}).map(([k, v]) => [Number(k), v]));
	const labels = new Map(Object.entries((y.labels ?? {}) as Record<string, number>).map(([n, a]) => [a, n]));
	const halves = new Map(
		[...map<{ lo?: number; hi?: number }>(y.halves)].map(([a, h]) => [a, h.lo !== undefined ? { half: "lo" as const, of: h.lo } : { half: "hi" as const, of: h.hi! }]),
	);
	const at = (y.at ?? []) as [number, number?][];
	return {
		title: String(y.title ?? "").trimEnd(),
		entries: y.entries ?? [],
		labels,
		tables: y.tables ?? [],
		comments: map<string>(y.comments),
		halves,
		pieces(file) {
			let from = 0;
			return at.map(([addr, size]) => {
				const bytes = file.slice(from, size === undefined ? undefined : from + size);
				from += bytes.length;
				return { addr, bytes };
			});
		},
	};
}
