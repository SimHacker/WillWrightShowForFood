import { error } from '@sveltejs/kit';
import { guideNames, guidePath, loadRepoDoc, repoDocTitle } from '$lib/repo-docs.js';

export const entries = () => guideNames().map((name) => ({ name }));

export async function load({ params }) {
	const at = guidePath(params.name);
	if (!at) error(404, `no guide called ${params.name}`);
	return { at, title: (await repoDocTitle(at)) || params.name, html: (await loadRepoDoc(at, { ids: true })) ?? '' };
}
