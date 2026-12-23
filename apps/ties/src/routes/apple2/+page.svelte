<script>
	// The Apple II page. microM8 is one engine in the menu, not the address of the machine.
	import MicroM8 from '$lib/MicroM8.svelte';
	import { appleDisks } from '$lib/catalog.js';

	/** What a machine boots when nothing is in its drives. The ][+ waits for a disk. */
	const FIRST_DISKS = { apple2e: 'prodos/prodos-8-2.0.3.dsk' };
</script>

<svelte:head>
	<title>Apple II</title>
</svelte:head>

<main>
	<h1>Apple II</h1>
	<MicroM8 disks={appleDisks} defaultCpu="compile" firstDisks={FIRST_DISKS} />
</main>

<style>
	main {
		padding: 1rem;
	}
	h1 {
		font: 600 1.1rem system-ui, sans-serif;
		margin: 0 0 0.75rem;
	}
</style>
