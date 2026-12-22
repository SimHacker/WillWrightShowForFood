<script>
	import EngelbartPanel from '$lib/EngelbartPanel.svelte';
</script>

<svelte:head><title>Engelbart's mouse and keyset</title></svelte:head>

<main>
	<h1>Engelbart's mouse and keyset</h1>
	<EngelbartPanel height={440} />
</main>

<style>
	main {
		max-width: 60rem;
		margin: 0 auto;
		padding: 0.75rem;
	}
	h1 {
		font-size: 1.2rem;
		margin: 0 0 0.5rem;
	}
</style>
