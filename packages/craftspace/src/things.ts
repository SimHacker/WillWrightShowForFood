/**
 * What CraftSpace shows: a collection of things, whatever they are. A source adapter
 * (sources/) turns some store into a collection: the Machine Room's catalog, SpaceCraft's item
 * folders, and later the Internet Archive or anything else. Nothing here knows which.
 */

/** A picture of a thing, by URL. The space draws the first one; the others are for inspection. */
export interface Picture {
	url: string;
	width?: number;
	height?: number;
	/** What the picture is: "cover", "screen", "logo", "portrait". */
	role?: string;
}

/** A link from a thing to something else: its guide, its source, a person, a page. */
export interface Link {
	rel: string;
	url: string;
	title?: string;
}

export interface Thing {
	/** Unique within its collection. */
	id: string;
	title: string;
	/** A short name, for a label with little room: "HyperLook Clocks" for "SPARCstation HyperLook Clocks". */
	label?: string;
	pictures: Picture[];
	/** Facets, each a list of values: machine, system, year, by, subject, folder. */
	facets: Record<string, string[]>;
	/** Text to search beyond the title and the facets: a description, an introduction. */
	text: string[];
	/** When it is from: a year, or an ISO date. */
	date?: string;
	/** What following the thing opens, by URL: a running machine, an Archive item. */
	opens?: string;
	/** A video that plays in the space itself when you zoom in on the thing: an embed URL
	 *  (YouTube's /embed/ form) or a video file. Its picture is the video's still. [designed] */
	video?: string;
	/** A sound bite: a short clip that plays when the thing is pressed, overlapping, at a speed
	 *  strayed at random around `rate` by up to `spread` octaves (SOUNDBOARD.md). */
	bite?: { url: string; rate?: number; spread?: number };
	links: Link[];
	/** A number that says how much it is used, where the source knows one (downloads). */
	popularity?: number;
}

export interface Collection {
	id: string;
	title: string;
	description?: string;
	things: Thing[];
}

/** The values of every facet over a collection, with how many things have each. */
export function facetCounts(things: readonly Thing[]): Record<string, Record<string, number>> {
	const out: Record<string, Record<string, number>> = {};
	for (const t of things)
		for (const [facet, values] of Object.entries(t.facets)) {
			const counts = (out[facet] ??= {});
			for (const v of values) counts[v] = (counts[v] ?? 0) + 1;
		}
	return out;
}

/**
 * The facet that best sorts a collection into groups. A value nearly every thing has (90% or
 * more) sorts nothing, so it doesn't count. Of the facets given, the best is the one whose two
 * to eight most common remaining values reach the most things; ties go to the earlier facet.
 */
export function bestFacet(things: readonly Thing[], facets: readonly string[]): string | undefined {
	const counts = facetCounts(things);
	let best: string | undefined;
	let reach = 0;
	for (const f of facets) {
		const values = Object.entries(counts[f] ?? {})
			.filter(([, n]) => n < things.length * 0.9)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 8)
			.map(([v]) => v);
		if (values.length < 2) continue;
		const r = things.filter((t) => (t.facets[f] ?? []).some((v) => values.includes(v))).length;
		if (r > reach) (best = f), (reach = r);
	}
	return best;
}
