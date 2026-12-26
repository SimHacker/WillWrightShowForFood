<script>
	// Your account: your display name, your password, and the accounts you have saved for other
	// services, each under its own key of your metadata (users.metadata), starting with Snap!.
	import { onMount } from 'svelte';
	import '$lib/account/account.css';
	import { send, session } from '$lib/account/session.js';

	let user = $state(null);
	let loaded = $state(false);
	let displayName = $state('');
	let current = $state('');
	let fresh = $state('');
	let snapName = $state('');
	let snapPassword = $state('');
	let said = $state({ name: '', password: '', snap: '' });

	onMount(async () => {
		const s = await session();
		user = s.user;
		displayName = user?.displayName ?? '';
		loaded = true;
	});
	async function saveName(e) {
		e.preventDefault();
		const [ok, b] = await send('PATCH', '/api/account', { displayName });
		said.name = ok ? 'Saved.' : b.message;
		if (ok) user.displayName = b.displayName;
	}
	async function savePassword(e) {
		e.preventDefault();
		const [ok, b] = await send('PATCH', '/api/account', { password: fresh, currentPassword: current });
		current = fresh = '';
		said.password = ok ? 'Your password is changed. Your other sessions are signed out.' : b.message;
	}
	async function saveSnap(e) {
		e.preventDefault();
		const [ok, b] = await send('PUT', '/api/account/snapcloud', { username: snapName, password: snapPassword });
		snapPassword = '';
		if (ok) user.snap = b.username;
		said.snap = ok ? `Saved: Snap! pages here can log in as ${b.username}.` : b.message;
	}
	async function forgetSnap() {
		const [ok, b] = await send('DELETE', '/api/account/snapcloud');
		if (ok) user.snap = null;
		said.snap = ok ? 'Removed.' : b.message;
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

		<h2>Your name</h2>
		<form onsubmit={saveName}>
			<label>Display name <input bind:value={displayName} maxlength="80" required /></label>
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

		<h2>Snap! Cloud</h2>
		<p class="note">
			A Snap! account saved here lets the Snap! page log in to the Snap! Cloud with one button, through hyperties.org's Snap! Cloud bridge, until the cloud accepts this site
			directly. The password is kept as you type it, on hyperties.org's server, to log in with.
		</p>
		{#if user.snap}<p>Saved: <b>{user.snap}</b> <button type="button" onclick={forgetSnap}>Remove</button></p>{/if}
		<form onsubmit={saveSnap}>
			<label>Snap! user name <input bind:value={snapName} autocomplete="off" required /></label>
			<label>Snap! password <input type="password" bind:value={snapPassword} autocomplete="off" required /></label>
			<button type="submit">{user.snap ? 'Replace it' : 'Save it'}</button>
			{#if said.snap}<p class="said">{said.snap}</p>{/if}
		</form>
	{/if}
</main>
