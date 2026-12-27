<script>
	// Your account: your display name, your password, and what you keep on the site, such as your
	// Snap! projects.
	import { onMount } from 'svelte';
	import '$lib/account/account.css';
	import { send, session } from '$lib/account/session.js';

	let user = $state(null);
	let loaded = $state(false);
	let displayName = $state('');
	let email = $state('');
	let current = $state('');
	let fresh = $state('');
	let said = $state({ name: '', password: '' });
	let snapProjects = $state([]);
	let snapCount = $state(null);

	onMount(async () => {
		const s = await session();
		user = s.user;
		displayName = user?.displayName ?? '';
		email = user?.email ?? '';
		loaded = true;
		if (user) {
			const [ok, b] = await send('GET', '/api/snapcloud/api/v1/projects');
			snapProjects = ok ? (b.projects ?? []) : [];
			snapCount = snapProjects.length;
		}
	});
	async function saveName(e) {
		e.preventDefault();
		const [ok, b] = await send('PATCH', '/api/account', { displayName, email: email.trim() || null });
		said.name = ok ? 'Saved.' : b.message;
		if (ok) {
			user.displayName = b.displayName;
			user.email = b.email;
		}
	}
	async function savePassword(e) {
		e.preventDefault();
		const [ok, b] = await send('PATCH', '/api/account', { password: fresh, currentPassword: current });
		current = fresh = '';
		said.password = ok ? 'Your password is changed. Your other sessions are signed out.' : b.message;
	}
	async function signOut() {
		await send('POST', '/api/auth/logout');
		location.href = '/login/';
	}
</script>

<svelte:head><title>Your account — hyperties.org</title></svelte:head>

<main class="account-page">
	<h1>Your account</h1>
	<nav><a href="/">hyperties.org</a> <a href="/machine/">Machine Room</a> {#if user?.roles?.includes('admin')}<a href="/admin/">Admin</a>{/if}</nav>
	{#if !loaded}
		<p>…</p>
	{:else if !user}
		<p>You are not signed in. <a href="/login/?next=/account/">Sign in</a></p>
	{:else}
		<p>Signed in as <b>{user.username}</b>{user.roles?.length ? ` (${user.roles.join(', ')})` : ''}. <button type="button" onclick={signOut}>Sign out</button></p>

		<h2>Your name and email</h2>
		<form onsubmit={saveName}>
			<label>Display name <input bind:value={displayName} maxlength="80" required /></label>
			<label>Email <input type="email" bind:value={email} placeholder="none" autocomplete="email" /></label>
			<button type="submit">Save</button>
			{#if said.name}<p class="said">{said.name}</p>{/if}
		</form>

		<h2>Your password</h2>
		<form onsubmit={savePassword}>
			<label>Current password <input type="password" bind:value={current} autocomplete="current-password" required /></label>
			<label>New password <input type="password" bind:value={fresh} autocomplete="new-password" minlength="8" required /></label>
			<button type="submit">Change it</button>
			{#if said.password}<p class="said">{said.password}</p>{/if}
		</form>

		<h2>Snap! projects</h2>
		<p>
			Projects you save from Snap! here are kept on hyperties.org's own Snap! Cloud, with this account: {snapCount === null ? '…' : snapCount === 0 ? 'none yet' : `${snapCount} of them`}.
			Snap!'s own login dialog takes this account's name and password.
		</p>
		{#if snapProjects.length}
			<ul>
				{#each snapProjects as p (p.id)}<li>{p.projectname}{p.ispublished ? ' (published)' : p.ispublic ? ' (shared)' : ''}</li>{/each}
			</ul>
		{/if}
	{/if}
</main>
