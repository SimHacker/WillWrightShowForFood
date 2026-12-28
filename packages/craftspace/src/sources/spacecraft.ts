/**
 * The collections SpaceCraft made, as CraftSpace collections: a folder per collection with a
 * `collection.json` and `items/<id>/item.json` beside its `cover.jpg`. Its items' fields are
 * the Internet Archive's (title, creator, date, description, mediatype, collection, subject,
 * downloads), so subjects, creators, collections and the media type become facets, and the
 * Archive's download count is the popularity. Reading the folder is Node's (node.ts); this
 * turns what was read into things.
 */
import type { Collection, Thing } from "../things.js";

/** An item as the Archive's metadata gives it: any field may be a string, a number or a list. */
export interface SpaceCraftItem {
	id: string;
	title?: unknown;
	creator?: unknown;
	date?: unknown;
	description?: unknown;
	mediatype?: unknown;
	collection?: unknown;
	subject?: unknown;
	downloads?: unknown;
}

/** The Archive's fields are a string, a number or a list of them: always a list of strings. */
const list = (v: unknown): string[] => (v === undefined || v === null ? [] : (Array.isArray(v) ? v : [v]).filter((x) => x !== null && x !== undefined).map(String));
/** One string: a list's items joined. */
const one = (v: unknown): string | undefined => (list(v).length ? list(v).join("; ") : undefined);

/** One item, its cover at `coverUrl` when it has one. */
export function itemThing(item: SpaceCraftItem, coverUrl?: string): Thing {
	const facets: Record<string, string[]> = {};
	const put = (k: string, v: string[]) => v.length && (facets[k] = v);
	put("creator", list(item.creator));
	put("subject", list(item.subject));
	put("collection", list(item.collection));
	put("mediatype", list(item.mediatype));
	const date = one(item.date);
	const description = one(item.description);
	const year = date?.slice(0, 4);
	if (year && /^\d{4}$/.test(year)) facets.year = [year];
	return {
		id: item.id,
		title: one(item.title) ?? item.id,
		pictures: coverUrl ? [{ url: coverUrl, role: "cover" }] : [],
		facets,
		text: description ? [description] : [],
		...(date ? { date } : {}),
		opens: `https://archive.org/details/${encodeURIComponent(item.id)}`,
		links: [],
		...(Number.isFinite(Number(item.downloads)) && item.downloads !== undefined ? { popularity: Number(item.downloads) } : {})
	};
}

export function spacecraftCollection(meta: { id: string; title?: string; description?: string }, items: { item: SpaceCraftItem; cover?: string }[]): Collection {
	return {
		id: meta.id,
		title: meta.title ?? meta.id,
		...(meta.description ? { description: meta.description } : {}),
		things: items.map(({ item, cover }) => itemThing(item, cover))
	};
}
