<script>
	/** What node-window.js mounts in a window of its own: the page's snippet, with its argument, nothing around it. */
	/** @type {{ content: import('svelte').Snippet<[any]>, arg?: any }} */
	let { content, arg } = $props();
</script>

{@render content(arg)}
