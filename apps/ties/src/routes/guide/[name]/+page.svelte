<script>
	/** A guide on a page of its own: the text, to read, keep open beside a machine, or send to someone. */
	import GuideDoc from '$lib/GuideDoc.svelte';
	import { githubUrl } from '$lib/repo-docs.js';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.title}: HyperTIES Machine Room</title>
</svelte:head>

<main>
	<nav><a href="/machine/">Machine Room</a> <a href={githubUrl(data.at)}>Source</a></nav>
	<GuideDoc at={data.at} html={data.html} />
</main>

<style>
	main {
		box-sizing: border-box;
		min-height: 100vh;
		padding: 1rem max(1rem, calc(50vw - 22rem)) 4rem;
		background: #000;
		color: #d8e8d8;
		color-scheme: dark;
		overflow-wrap: anywhere;
	}
	nav {
		display: flex;
		justify-content: space-between;
		font-size: 0.85rem;
	}
	main :global(a) {
		color: #8fd0ff;
	}
	main :global(pre) {
		overflow-x: auto;
	}
	main :global(table) {
		display: block;
		overflow-x: auto;
	}
</style>
