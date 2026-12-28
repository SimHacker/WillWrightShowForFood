/**
 * The Machine Room's catalog (@wwsff/catalog) as a CraftSpace collection: one thing per
 * entry, enabled entries only unless asked. An entry's picture is its picture, often a
 * snapshot's screen. Its tags are its facets (machine, system, language, year, by...), with
 * two more: `folder`, the titles of the folders it sits in and is also listed in, and
 * `runnable`. Following a thing opens the entry at `base` + its path, as the catalog's own
 * pages do.
 */
import type { Catalog, Entry } from "@wwsff/catalog";
import type { Collection, Link, Thing } from "../things.js";

export interface CatalogSourceOptions {
	/** Where the catalog is served; an entry's URL is this plus its path. */
	base?: string;
	/** The site the URLs are on, for links that leave the page; empty for the page's own. */
	origin?: string;
	/** Where a guide's markdown is shown, given its path from the repo root. */
	guideUrl?: (path: string) => string;
	/** Disabled entries too. */
	all?: boolean;
	/** The saved-search folders each entry appears in, by entry id (catalogCollection finds them). */
	queryPlaces?: Map<string, string[]>;
	/** Guides for every thing, smaller than its own: the collection's general guide. */
	generalGuides?: string[];
	/** Guides shared by the things of each system, by system (catalogCollection finds them). */
	systemGuides?: Map<string, string[]>;
	id?: string;
	title?: string;
}

/** Every folder a path passes through, by title: games/infocom/zork → Games, Infocom. */
function folderTitles(catalog: Catalog, path: string): string[] {
	const parts = path.split("/");
	const out: string[] = [];
	for (let i = 1; i < parts.length; i++) {
		const at = parts.slice(0, i).join("/");
		const title = catalog.resolve(at)?.folder?.title;
		if (title) out.push(title);
	}
	return out;
}

export function entryThing(catalog: Catalog, entry: Entry, o: CatalogSourceOptions = {}): Thing {
	const base = o.base ?? "/machine/";
	const origin = o.origin ?? "";
	const folders = new Set(folderTitles(catalog, entry.path + "/x"));
	for (const also of entry.also) for (const t of folderTitles(catalog, also + "/x")) folders.add(t);
	const links: Link[] = [];
	// Its places: the folder it lives in, then every folder it is also listed in.
	const place = (path: string) => {
		if (!path || links.some((l) => l.rel === "in" && l.url === `${origin}${base}${path}/`)) return;
		const title = folderTitles(catalog, path + "/x").join(": ") || path;
		links.push({ rel: "in", url: `${origin}${base}${path}/`, title });
	};
	place(entry.path.split("/").slice(0, -1).join("/"));
	for (const also of entry.also) place(also);
	for (const path of o.queryPlaces?.get(entry.id) ?? []) place(path);
	// Its guides: its own, then the ones shared by its system's things, then the general ones,
	// each once ("guide" for its own, "guide-shared" for the rest, drawn smaller).
	const guideUrl = (g: string) => (o.guideUrl ? o.guideUrl(g) : g);
	const guideTitle = (g: string) => g.split("/").pop()!.replace(/\.md$/, "").replace(/-/g, " ");
	const seen = new Set<string>();
	const guide = (g: string, rel: string) => {
		if (!g || seen.has(g)) return;
		seen.add(g);
		links.push({ rel, url: guideUrl(g), title: guideTitle(g) });
	};
	if (entry.guide) guide(entry.guide, "guide");
	for (const sys of entry.tags.system ?? []) for (const g of o.systemGuides?.get(sys) ?? []) guide(g, "guide-shared");
	for (const g of o.generalGuides ?? []) guide(g, "guide-shared");
	const year = entry.tags.year?.[0];
	return {
		id: entry.id,
		title: entry.title,
		...(entry.name ? { label: entry.name } : {}),
		pictures: entry.picture ? [{ url: entry.picture.startsWith("/") ? origin + entry.picture : entry.picture, role: "screen" }] : [],
		facets: { ...entry.tags, folder: [...folders], runnable: [entry.runs ? "yes" : "no"] },
		text: [entry.description, entry.intro, entry.name].filter((t): t is string => !!t),
		...(year ? { date: year } : {}),
		opens: `${origin}${base}${entry.path}/`,
		links
	};
}

/** The catalog as one collection, things in the catalog's own order. */
export function catalogCollection(catalog: Catalog, o: CatalogSourceOptions = {}): Collection {
	return {
		id: o.id ?? "machine-room",
		title: o.title ?? "Machine Room",
		things: catalog.find({ all: o.all }).map((e) => entryThing(catalog, e, { ...o, queryPlaces: o.queryPlaces ?? queryPlaces(catalog), systemGuides: o.systemGuides ?? systemGuides(catalog) }))
	};
}

/**
 * The saved-search folders (a folder with a `query`, such as people/don-hopkins for everything
 * by Don) each entry appears in, by entry id: places an entry is listed in without naming them.
 */
export function queryPlaces(catalog: Catalog): Map<string, string[]> {
	const out = new Map<string, string[]>();
	for (const f of catalog.folders) {
		if (!f.query) continue;
		for (const e of catalog.find(f.query)) {
			const list = out.get(e.id) ?? [];
			list.push(f.path);
			out.set(e.id, list);
		}
	}
	return out;
}

/**
 * The guides each system's things share: for every system, the guides at least two of its
 * entries have, most used first. A thing then sprouts them beside its own.
 */
export function systemGuides(catalog: Catalog): Map<string, string[]> {
	const counts = new Map<string, Map<string, number>>();
	for (const e of catalog.find({})) {
		if (!e.guide) continue;
		for (const sys of e.tags.system ?? []) {
			const m = counts.get(sys) ?? new Map<string, number>();
			m.set(e.guide, (m.get(e.guide) ?? 0) + 1);
			counts.set(sys, m);
		}
	}
	const out = new Map<string, string[]>();
	for (const [sys, m] of counts)
		out.set(
			sys,
			[...m].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([g]) => g)
		);
	return out;
}
