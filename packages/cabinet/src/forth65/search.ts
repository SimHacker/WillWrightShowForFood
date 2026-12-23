/**
 * How a name finds a word, for the decompiler that writes names and the metacompiler that reads
 * them: the latest one before this place in the word's own vocabulary, then in FORTH, then in any;
 * and if there is none before, the first one after. `NAME::2` is the second word called NAME.
 */
export type Named = { name: string; voc: string };

export function search(words: readonly Named[], name: string, from: number, voc: string, among?: readonly number[]): number {
	const all = among ?? words.flatMap((w, i) => (w.name === name ? [i] : []));
	for (const ok of [(w: Named) => w.voc === voc, (w: Named) => w.voc === "FORTH", () => true]) {
		let found = -1;
		for (const i of all) if (i < from && ok(words[i]!)) found = i;
		if (found >= 0) return found;
	}
	return all.find((i) => i >= from) ?? -1;
}
