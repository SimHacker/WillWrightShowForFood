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
	if (entry.guide) links.push({ rel: "guide", url: o.guideUrl ? o.guideUrl(entry.guide) : entry.guide, title: "Guide" });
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
		things: catalog.find({ all: o.all }).map((e) => entryThing(catalog, e, { ...o, queryPlaces: o.queryPlaces ?? queryPlaces(catalog) }))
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
