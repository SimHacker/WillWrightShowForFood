// A CraftSpace view as a URL's search parameters, so a link can open the space already sorted:
//
//   ?show=<tag expression>   what shows; the rest shrink to dots. The bar's Show field:
//                            facet:value, words, and, or, not, -, parentheses.
//   &magnet=<search>         a magnet, once for each; words ("pie menus") or one value of a
//                            facet ("people:alan-kay"). They go in order around a big circle,
//                            the first at the top; a single one goes in the middle.
//   &center=<search>         one more magnet, in the middle of the circle.
//   &facet=<facet>           with no magnet: a magnet for each of the facet's commonest values
//                            among what shows, around the circle (the bar's "Magnets for").
//
// For example, every post that mentions Alan Kay, with him in the middle and three topics
// around him:
//
//   ?show=people:alan-kay&center=people:alan-kay&magnet=smalltalk&magnet=dynabook&magnet=education

/**
 * The view a URL's search string asks for, or null when it asks for none.
 * @param {string} search location.search
 * @returns {{ show: string, magnets: string[], center: string, facet: string } | null}
 */
export function viewFromUrl(search) {
	const p = new URLSearchParams(search);
	const view = {
		show: (p.get('show') ?? '').trim(),
		magnets: p.getAll('magnet').map((m) => m.trim()).filter(Boolean),
		center: (p.get('center') ?? '').trim(),
		facet: (p.get('facet') ?? '').trim()
	};
	return view.show || view.magnets.length || view.center || view.facet ? view : null;
}

/**
 * A URL for a view: the page's own address with the view's parameters, any others kept.
 * @param {string} href location.href
 * @param {{ show?: string, magnets?: string[], center?: string, facet?: string }} view
 */
export function urlForView(href, view) {
	const u = new URL(href);
	for (const k of ['show', 'magnet', 'center', 'facet']) u.searchParams.delete(k);
	if (view.show?.trim()) u.searchParams.set('show', view.show.trim());
	if (view.center?.trim()) u.searchParams.set('center', view.center.trim());
	for (const m of view.magnets ?? []) if (m.trim()) u.searchParams.append('magnet', m.trim());
	if (!view.magnets?.length && !view.center && view.facet) u.searchParams.set('facet', view.facet);
	return u.toString();
}

/**
 * A magnet as a search the URL can carry: "facet:value", or its words.
 * @param {{ facet?: string, search: string }} m
 */
export const magnetSpec = (m) => (m.facet ? `${m.facet}:${m.search}` : m.search);
