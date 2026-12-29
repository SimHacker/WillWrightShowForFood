<script>
	/**
	 * A guide: a markdown file in the repo, rendered; a link to it while it loads or if it can't.
	 * With `run`, a fenced block in a language the page runs (```simcity, SimCity's Tcl; ```news,
	 * PostScript for the NeWS psh executive) gets a Run button and
	 * its answer, and each `${name=default}` in it is a field to change before running: how much
	 * money, which scenario. Without `run`, those show their defaults. `html` is the guide already
	 * rendered, for a page that is made ahead of time.
	 */
	import { loadRepoDoc, githubUrl } from './repo-docs.js';

	/** @type {{ at: string, html?: string, run?: (lang: string, code: string) => Promise<string> }} */
	let { at, html: ready, run } = $props();

	/** Runnable blocks in the rendered guide, made with the DOM since the guide is HTML. @param {HTMLElement} node */
	function runnable(node) {
		if (!run) {
			for (const code of node.querySelectorAll('pre > code.language-simcity, pre > code.language-news')) code.textContent = (code.textContent ?? '').replace(/\$\{\w+=([^}]*)\}/g, '$1');
			return;
		}
		const go = run;
		for (const code of node.querySelectorAll('pre > code[class^="language-"]')) {
			const lang = code.className.replace(/^language-/, '');
			if (lang !== 'simcity' && lang !== 'news') continue;
			const pre = /** @type {HTMLElement} */ (code.parentElement);
			if (pre.dataset.runnable) continue;
			pre.dataset.runnable = '1';
			const src = code.textContent ?? '';
			code.textContent = '';
			const re = /\$\{(\w+)=([^}]*)\}/g;
			let from = 0;
			for (let m; (m = re.exec(src)); from = re.lastIndex) {
				code.append(src.slice(from, m.index));
				const field = document.createElement('input');
				field.value = m[2];
				field.size = Math.max(3, m[2].length + 1);
				field.setAttribute('aria-label', m[1]);
				field.title = m[1];
				code.append(field);
			}
			code.append(src.slice(from));
			const bar = document.createElement('div');
			bar.className = 'run';
			const button = document.createElement('button');
			button.type = 'button';
			button.textContent = 'Run';
			const out = document.createElement('output');
			button.onclick = async () => {
				const text = [...code.childNodes].map((n) => (n instanceof HTMLInputElement ? n.value : n.textContent)).join('').replace(/\n$/, '');
				out.className = '';
				out.textContent = '…';
				try {
					const r = await go(lang, text);
					out.textContent = r === '' ? 'done' : r;
				} catch (e) {
					out.className = 'error';
					out.textContent = e instanceof Error ? e.message : String(e);
				}
			};
			bar.append(button, out);
			pre.after(bar);
		}
	}
</script>

{#snippet doc(/** @type {string} */ html)}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	<div class="doc" {@attach runnable}>{@html html}</div>
{/snippet}

{#key at}
	{#if ready}
		{@render doc(ready)}
	{:else}
	{#await loadRepoDoc(at)}
		<p class="wait">Loading the guide…</p>
	{:then html}
		{#if html}
			{@render doc(html)}
		{:else}
			<p class="wait"><a href={githubUrl(at)} target="_blank" rel="noopener">{at}</a></p>
		{/if}
	{/await}
	{/if}
{/key}

<style>
	.wait {
		margin: 0;
		padding: 0.75rem 0;
	}
	.doc {
		line-height: 1.5;
	}
	.doc :global(h1),
	.doc :global(h2),
	.doc :global(h3) {
		font-size: 1.05rem;
		margin: 1.1rem 0 0.3rem;
	}
	.doc :global(h1) {
		font-size: 1.2rem;
	}
	.doc :global(table) {
		border-collapse: collapse;
	}
	.doc :global(th),
	.doc :global(td) {
		border: 1px solid #1f3a20;
		padding: 0.15rem 0.5rem;
		text-align: left;
		vertical-align: top;
	}
	.doc :global(code),
	.doc :global(kbd) {
		font-family: ui-monospace, monospace;
		background: #0c160c;
		padding: 0 0.2rem;
	}
	.doc :global(img) {
		max-width: 100%;
		image-rendering: pixelated;
	}
	.doc :global(pre code input) {
		font: inherit;
		background: #13240f;
		color: #f0e080;
		border: 1px solid #3a5a30;
		padding: 0 0.2rem;
	}
	.doc :global(.run) {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		margin: -0.4rem 0 0.8rem;
	}
	.doc :global(.run output) {
		font-family: ui-monospace, monospace;
		white-space: pre-wrap;
	}
	.doc :global(.run output.error) {
		color: #f08080;
	}
</style>
