<script>
	/** What node-window.js mounts in a window of its own: the page's snippet, nothing around it. */
	/** @type {{ content: import('svelte').Snippet }} */
	let { content } = $props();
</script>

{@render content()}
