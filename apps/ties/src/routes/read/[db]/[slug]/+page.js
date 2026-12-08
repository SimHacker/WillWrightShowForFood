import { error, redirect } from '@sveltejs/kit';
import { databases, getArticle, movedSlugs, movedTo } from '$lib/corpus.js';

/** Every article, bare: /read/<db>/<slug>/ is the article alone, no HyperTIES frame. */
export function entries() {
	const out = [];
	for (const [db, data] of databases) {
		for (const slug of data.articles.keys()) out.push({ db, slug });
	}
	for (const moved of movedSlugs) out.push({ db: moved.db, slug: moved.from });
	return out;
}

export function load({ params }) {
	const next = movedTo(params.db, params.slug);
	if (next) redirect(308, `/read/${params.db}/${next}/`);
	const article = getArticle(params.db, params.slug);
	if (!article) error(404, `no article ${params.slug} in ${params.db}`);
	return { db: params.db, slug: article.slug };
}
