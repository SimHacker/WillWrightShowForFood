/**
 * Browsing the objects in a running program's memory, whatever language it is in. A reader for one
 * language (ka10/maclisp.ts, ka10/mdl.ts) says what its globals and its garbage collector's roots
 * are and how to name, print and open a value; everything after that is here, and in the one panel
 * that draws it (apps/ties ObjectBrowser.svelte).
 *
 * What a person has open is kept as paths, from a global or a root down through what is inside, and
 * followed again in each new copy of memory. A collector may have moved every object since.
 */

/** A row: a value of the language's, or a group the reader made, such as a stack frame, or only words. */
export type ObjectItem<V> = { label: string; value?: V; type?: string; text?: string; items?: ObjectItem<V>[]; /** What a path calls it, when its place in the list can change. */ key?: string };

export type ObjectRoot<V> = { id: string; title: string; about: string; items: ObjectItem<V>[] };

export interface ObjectWorld<V> {
	language: string;
	/** What to say about the whole of it: the number bases, how much memory each type has. */
	facts(): { label: string; text: string }[];
	globals(): ObjectItem<V>[];
	/** What the garbage collector marks from, given the program's registers. */
	roots(acs: number[]): ObjectRoot<V>[];
	typeOf(v: V): string;
	print(v: V): string;
	inside(v: V): ObjectItem<V>[] | null;
}

export type ObjectRow = { label: string; key: string; type: string; text: string; more: boolean };
export type ObjectView = {
	language: string;
	facts: { label: string; text: string }[];
	globals: ObjectRow[] | null;
	roots: { id: string; title: string; about: string; count: number }[];
	/** What is in each open path; null where the path leads nowhere now. */
	opened: Record<string, ObjectRow[] | null>;
};

const LONGEST = 300;
const keyOf = <V>(item: ObjectItem<V>, i: number) => item.key ?? String(i);

function contents<V>(world: ObjectWorld<V>, item: ObjectItem<V>): ObjectItem<V>[] | null {
	return item.items ?? (item.value === undefined ? null : world.inside(item.value));
}

function row<V>(world: ObjectWorld<V>, item: ObjectItem<V>, i: number): ObjectRow {
	const { value } = item;
	return {
		label: item.label,
		key: keyOf(item, i),
		type: item.type ?? (value === undefined ? "" : world.typeOf(value)),
		text: (item.text ?? (value === undefined ? "" : world.print(value))).slice(0, LONGEST),
		more: !!contents(world, item)?.length
	};
}

/**
 * One look: the globals if they are wanted, the roots, and what is in each open path. A path is
 * JSON, `["globals", key, …]` or `["root id", key, …]`, each key a row's.
 */
export function browseObjects<V>(world: ObjectWorld<V>, acs: number[], want: { globals: boolean; open: string[] }): ObjectView {
	const roots = world.roots(acs);
	let globals: ObjectItem<V>[] | null = null;
	const all = () => (globals ??= world.globals());
	const follow = (path: string[]) => {
		const [section, ...keys] = path;
		let items: ObjectItem<V>[] | null = section === "globals" ? all() : (roots.find((r) => r.id === section)?.items ?? null);
		for (const key of keys) {
			const item: ObjectItem<V> | undefined = items?.find((x, i) => keyOf(x, i) === key);
			items = item ? contents(world, item) : null;
		}
		return items;
	};
	return {
		language: world.language,
		facts: world.facts(),
		globals: want.globals ? all().map((g, i) => row(world, g, i)) : null,
		roots: roots.map(({ id, title, about, items }) => ({ id, title, about, count: items.length })),
		opened: Object.fromEntries(want.open.map((path) => [path, follow(JSON.parse(path) as string[])?.map((x, i) => row(world, x, i)) ?? null]))
	};
}
