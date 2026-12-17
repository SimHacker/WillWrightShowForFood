/**
 * Named specs that extend other specs, for input devices and input layers alike
 * (INPUT-PROFILES.md). A spec is a plain map; `extends` names the specs under it, and a spec is
 * read as all of them merged, the furthest ancestor first and itself last.
 *
 * Merging: maps merge key by key, all the way down; a null removes the key; anything else
 * (numbers, strings, lists) replaces what was there.
 */

export type Spec = { [key: string]: unknown };

export const isMap = (v: unknown): v is Spec => typeof v === "object" && v !== null && !Array.isArray(v);

/** `over` merged onto `under`, neither changed. */
export function merge(under: unknown, over: unknown): unknown {
	if (!isMap(under) || !isMap(over)) return over === undefined ? under : over;
	const out: Spec = { ...under };
	for (const [k, v] of Object.entries(over)) {
		if (v === null) delete out[k];
		else out[k] = merge(out[k], v);
	}
	return out;
}

export interface Problem {
	source: string;
	message: string;
}

export class Library {
	private specs = new Map<string, { spec: Spec; source: string }>();
	readonly problems: Problem[] = [];

	/** A document of specs by id: `{ sun-type5: {...}, sun-mouse: {...} }`. */
	add(doc: unknown, source = ""): this {
		if (!isMap(doc)) {
			this.problems.push({ source, message: "not a map of specs by id" });
			return this;
		}
		for (const [id, spec] of Object.entries(doc)) {
			if (!isMap(spec)) {
				this.problems.push({ source, message: `${id}: not a map` });
				continue;
			}
			if (this.specs.has(id)) this.problems.push({ source, message: `${id}: also in ${this.specs.get(id)!.source}; this one wins` });
			this.specs.set(id, { spec, source });
		}
		return this;
	}

	has(id: string): boolean {
		return this.specs.has(id);
	}

	ids(): string[] {
		return [...this.specs.keys()];
	}

	/** The spec as written, without its ancestors. */
	own(id: string): Spec | undefined {
		return this.specs.get(id)?.spec;
	}

	/** `ids` and all their ancestors, each once, every ancestor before the specs that extend it. */
	lineage(ids: string | string[]): string[] {
		const out: string[] = [];
		const visiting = new Set<string>();
		const visit = (id: string) => {
			if (out.includes(id)) return;
			const own = this.own(id);
			if (!own) throw new Error(`no input spec named ${id}`);
			if (visiting.has(id)) throw new Error(`${id} extends itself`);
			visiting.add(id);
			const parents = own.extends;
			for (const p of Array.isArray(parents) ? parents : parents ? [parents] : []) visit(String(p));
			visiting.delete(id);
			out.push(id);
		};
		for (const id of Array.isArray(ids) ? ids : [ids]) visit(id);
		return out;
	}

	/** The spec with its ancestors merged under it, `id` and `extends` as its own. */
	resolve(id: string): Spec {
		let spec: Spec = {};
		for (const a of this.lineage(id)) spec = merge(spec, this.own(a)) as Spec;
		return { ...spec, id, extends: this.own(id)!.extends };
	}
}
