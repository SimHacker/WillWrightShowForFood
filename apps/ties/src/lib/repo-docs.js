/**
 * WillWrightShowForFood files a `transclude` fence can splice by `path:`.
 *
 * Lazy on purpose: each file is its own chunk, fetched only when an article shows it, so
 * the Heinz room's ~800 KB of markdown never rides along with every page. The globs are
 * the allow-list; a path outside them renders as a link to GitHub instead.
 */
import MarkdownIt from 'markdown-it';

const REPO_URL = 'https://github.com/SimHacker/WillWrightShowForFood';
const BRANCH = 'main';

const loaders = import.meta.glob(
	[
		'../../../../characters/don-hopkins/code/pizzatool/*.md',
		'../../../../characters/heinz-lemke/**/*.md',
		'../../../../characters/lars-brinkhoff/**/*.md',
		'../../../../characters/roy-eagleson/**/*.md',
		'../../../../packages/cabinet/*.md',
		'../../../../packages/cabinet/tapes/**/*.md',
		'../../../../packages/cabinet/guides/**/*.md',
		'../../../../packages/cabinet/cartridges/*/README.md',
		'../../../../packages/cabinet/sparcstation/news-workstation/lucid/*.md',
		'../../../../repo-shows/pixie-pie-menus-pdp7/**/*.md',
		'../../../../repo-shows/ben-and-heinz-pie-menus/**/*.md',
		'!**/node_modules/**'
	],
	{ query: '?raw', import: 'default' }
);

const PREFIX = '../../../../';
const byPath = new Map(Object.entries(loaders).map(([k, v]) => [k.slice(PREFIX.length), v]));

/** The docs with pages of their own on this site, /guide/<file name>/ (routes/guide): the machines' guides, and what sits beside them. */
const guides = new Map(
	[...byPath.keys()]
		.filter((p) => /^(packages\/cabinet\/guides|characters\/don-hopkins\/code\/pizzatool)\/[^/]+\.md$/.test(p) && !p.endsWith('/README.md'))
		.map((p) => [p.slice(p.lastIndexOf('/') + 1, -3), p])
);
export const guideNames = () => [...guides.keys()];
/** The file a guide's page shows. @param {string} name */
export const guidePath = (name) => guides.get(name);
/** A guide's own page, or '' if it has none. @param {string} path */
export function guidePage(path) {
	const at = normalize(path);
	const name = at.slice(at.lastIndexOf('/') + 1).replace(/\.md$/, '');
	return guides.get(name) === at ? `/guide/${name}/` : '';
}

export function hasRepoDoc(path) {
	return byPath.has(normalize(path));
}

export function githubUrl(path, kind = 'blob') {
	return `${REPO_URL}/${kind}/${BRANCH}/${normalize(path)}`;
}

function normalize(path) {
	return String(path ?? '')
		.replace(/^\/+/, '')
		.replace(/^\.\//, '');
}

function dirname(path) {
	const i = path.lastIndexOf('/');
	return i < 0 ? '' : path.slice(0, i + 1);
}

function joinPath(base, rel) {
	const parts = (dirname(base) + rel).split('/');
	const out = [];
	for (const p of parts) {
		if (p === '..') out.pop();
		else if (p !== '.' && p !== '') out.push(p);
	}
	return out.join('/');
}

const md = new MarkdownIt({ html: false, linkify: true, typographer: false });

// Relative links in a repo doc point at its neighbours on disk. On this site they would
// resolve against the article URL, so send them to GitHub, where the neighbours are, or to a
// neighbour's own page here if it has one. Every
// link but an anchor opens a new tab: a doc sits beside a running machine, never in its place.
function rewrite(attr, kind) {
	return (tokens, idx, options, env, self) => {
		const token = tokens[idx];
		const value = token.attrGet(attr);
		if (value && !/^([a-z]+:|#|\/\/)/i.test(value)) {
			const [file, hash] = value.split('#');
			const target = file ? joinPath(env.path, file) : normalize(env.path);
			token.attrSet(attr, ((attr === 'href' && guidePage(target)) || githubUrl(target, kind)) + (hash ? `#${hash}` : ''));
		}
		if (attr === 'href' && !(token.attrGet('href') ?? '#').startsWith('#')) {
			token.attrSet('target', '_blank');
			token.attrSet('rel', 'noopener');
		}
		return self.renderToken(tokens, idx, options);
	};
}
md.renderer.rules.link_open = rewrite('href', 'blob');
const defaultImage = md.renderer.rules.image;
md.renderer.rules.image = (tokens, idx, options, env, self) => {
	const token = tokens[idx];
	const src = token.attrGet('src');
	if (src && !/^([a-z]+:|\/\/)/i.test(src)) token.attrSet('src', githubUrl(joinPath(env.path, src), 'raw'));
	return defaultImage(tokens, idx, options, env, self);
};

// Headings get GitHub's ids on a page of their own, so a link to a section works there. Beside a
// machine there can be several docs on one page, whose ids would collide, so there they get none.
md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
	if (env.ids) {
		const base = (tokens[idx + 1]?.content ?? '').toLowerCase().replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
		const n = env.ids.get(base) ?? 0;
		env.ids.set(base, n + 1);
		tokens[idx].attrSet('id', n ? `${base}-${n}` : base);
	}
	return self.renderToken(tokens, idx, options);
};

function stripFrontmatter(text) {
	const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(text);
	return m ? text.slice(m[0].length) : text;
}

/** Fetch and render a repo doc. Resolves to null when the path is not on the allow-list. `ids` gives its headings ids. @param {string} path @param {{ ids?: boolean }} [o] */
export async function loadRepoDoc(path, o = {}) {
	const key = normalize(path);
	const loader = byPath.get(key);
	if (!loader) return null;
	const raw = await loader();
	return md.render(stripFrontmatter(raw), { path: key, ids: o.ids ? new Map() : null });
}

/** A repo doc's first heading, without its marks. @param {string} path */
export async function repoDocTitle(path) {
	const raw = await byPath.get(normalize(path))?.();
	return /^#\s+(.+)$/m.exec(stripFrontmatter(raw ?? ''))?.[1].replace(/[`*_]/g, '').trim() ?? '';
}
