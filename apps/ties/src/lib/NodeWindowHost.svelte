<script>
	/**
	 * What node-window.js mounts in a window of its own: the page's snippet, with its argument, in
	 * the frame every such tab has. The frame is the catalog's dark page (CatalogShell.svelte), so a
	 * part looks in its tab as it did on the page. Dark only, until the site has light and skins.
	 */
	/** @type {{ content: import('svelte').Snippet<[any]>, arg?: any }} */
	let { content, arg } = $props();
</script>

<div class="node-window">
	{@render content(arg)}
</div>

<style>
	:global(html:has(.node-window)),
	:global(body:has(.node-window)) {
		background: #000;
		color-scheme: dark;
		scrollbar-color: #2f5a30 #000;
	}
	.node-window {
		min-height: 100vh;
		box-sizing: border-box;
		color: #d8e8d8;
		font: 14px/1.4 system-ui, sans-serif;
	}
</style>
