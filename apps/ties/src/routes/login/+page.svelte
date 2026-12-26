<script>
	// Sign in to hyperties.org, then back where you came from (?next=), or to your account.
	import { onMount } from 'svelte';
	import '$lib/account/account.css';
	import { send, session } from '$lib/account/session.js';

	let username = $state('');
	let password = $state('');
	let said = $state('');
	let signedIn = $state(null);
	let available = $state(true);
	const next = () => {
		const n = new URLSearchParams(location.search).get('next') ?? '/account/';
		return n.startsWith('/') && !n.startsWith('//') ? n : '/account/';
	};
	onMount(async () => {
		const s = await session();
		signedIn = s.user;
		available = s.authAvailable;
	});
	async function signIn(e) {
		e.preventDefault();
		said = '';
		const [ok, body] = await send('POST', '/api/auth/login', { username, password });
		password = '';
		if (!ok) return void (said = body.message ?? 'That did not work.');
		location.href = next();
	}
</script>

<svelte:head><title>Sign in — hyperties.org</title></svelte:head>

<main class="account-page">
	<h1>Sign in</h1>
	<nav><a href="/">hyperties.org</a> <a href="/machine/">Machine Room</a></nav>
	{#if !available}
		<p>Signing in is not available here.</p>
	{:else if signedIn}
		<p>You are signed in as {signedIn.displayName || signedIn.username}. <a href="/account/">Your account</a></p>
	{:else}
		<form onsubmit={signIn}>
			<label>User name <input bind:value={username} autocomplete="username" required /></label>
			<label>Password <input type="password" bind:value={password} autocomplete="current-password" required /></label>
			<button type="submit">Sign in</button>
			{#if said}<p class="said bad">{said}</p>{/if}
		</form>
		<p class="note">Accounts are made by an admin. Nothing on the site needs one: they are for saving things of your own.</p>
	{/if}
</main>
