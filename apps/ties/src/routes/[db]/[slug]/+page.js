import { error, redirect } from '@sveltejs/kit';
import { databases, getArticle, movedSlugs, movedTo } from '$lib/corpus.js';
import { ROOT, articleHref } from '$lib/href.js';

export function entries() {
	const out = [];
	for (const [db, data] of databases) {
		for (const slug of data.articles.keys()) out.push({ db, slug });
	}
	for (const moved of movedSlugs) out.push({ db: moved.db, slug: moved.from });
	return out;
}

export function load({ params }) {
	const db = params.db === 'top' ? ROOT : params.db;
	const next = movedTo(db, params.slug);
	if (next) redirect(308, articleHref(db, next));
	const article = getArticle(db, params.slug);
	if (!article) error(404, `no article ${params.slug} in ${db}`);
	redirect(308, articleHref(db, article.slug));
}
