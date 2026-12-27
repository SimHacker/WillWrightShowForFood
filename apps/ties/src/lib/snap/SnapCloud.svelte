<script>
	// Snap!'s cloud on this site: hyperties.org's own Snap! Cloud (lib/server/snapcloud.js), where
	// Snap! saves and opens projects with a hyperties.org account. Signed in to the site, Snap! is
	// signed in too; Snap!'s own login dialog takes the same name and password.
	import { onMount } from 'svelte';

	/** @type {{ who?: string }} */
	let { who = $bindable('') } = $props();
	/** @type {{ username: string, displayName?: string } | null} */
	let user = $state(null);
	let loaded = $state(false);
	let projects = $state(0);

	onMount(async () => {
		const session = await fetch('/api/auth/session').then((r) => (r.ok ? r.json() : null)).catch(() => null);
		user = session?.user ?? null;
		who = user?.username ?? '';
		if (user) {
			const list = await fetch('/api/snapcloud/api/v1/projects').then((r) => (r.ok ? r.json() : null)).catch(() => null);
			projects = list?.projects?.length ?? 0;
		}
		loaded = true;
	});
	const here = () => encodeURIComponent(location.pathname + location.search);
</script>

<div class="cloud">
	<p>
		Snap!'s cloud here is hyperties.org's own Snap! Cloud. Projects you save from Snap!'s cloud menu (the cloud button) are kept on hyperties.org, with your account, and open again
		from any browser you sign in on. Your projects at <a href="https://snap.berkeley.edu/" target="_blank" rel="noopener">snap.berkeley.edu</a> are separate: export one there and
		open it here to bring it over.
	</p>
	{#if !loaded}
		<p>…</p>
	{:else if user}
		<p class="state ok">Signed in as {user.displayName || user.username}: Snap! is signed in too. {projects ? `${projects} project${projects === 1 ? '' : 's'} saved.` : 'No projects saved yet.'} <a href="/account/">Your account</a></p>
	{:else}
		<p class="state">Not signed in. <a href="/login/?next={here()}">Sign in to hyperties.org</a> to save projects, or log in from Snap!'s cloud menu with the same name and password. Accounts are made by invitation.</p>
	{/if}
</div>

<style>
	.cloud p {
		margin: 0 0 0.5rem;
	}
	.state {
		font-weight: 600;
	}
	.ok {
		color: #8e8;
	}
</style>
