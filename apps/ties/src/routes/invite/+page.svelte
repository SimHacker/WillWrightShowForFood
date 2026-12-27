<script>
	// An invitation to make an account: the link's token (?t=) says which. Choose a name and a
	// password, and you are signed in.
	import { onMount } from 'svelte';
	import '$lib/account/account.css';
	import { send } from '$lib/account/session.js';

	let token = '';
	let email = $state('');
	let phase = $state('loading');
	let said = $state('');
	let username = $state('');
	let displayName = $state('');
	let password = $state('');
	onMount(async () => {
		token = new URLSearchParams(location.search).get('t') ?? '';
		const [ok, b] = await send('GET', `/api/invite?t=${encodeURIComponent(token)}`);
		phase = ok ? 'open' : 'closed';
		email = b.email ?? '';
		said = ok ? '' : b.message;
	});
	async function accept(e) {
		e.preventDefault();
		const [ok, b] = await send('POST', '/api/invite', { token, username, displayName, password });
		password = '';
		if (ok) location.href = '/account/';
		else said = b.message;
	}
</script>

<svelte:head><title>Your invitation — hyperties.org</title></svelte:head>

<main class="account-page">
	<h1>Your invitation to hyperties.org</h1>
	<nav><a href="/">hyperties.org</a> <a href="/machine/">Machine Room</a></nav>
	{#if phase === 'loading'}
		<p>…</p>
	{:else if phase === 'closed'}
		<p>{said}</p>
		<p><a href="/login/">Sign in</a>, if you have an account.</p>
	{:else}
		<p>This invitation was sent to <b>{email}</b>. Choose a name and a password to make your account.</p>
		<form onsubmit={accept}>
			<label>User name <input bind:value={username} autocomplete="username" required /></label>
			<label>Display name <input bind:value={displayName} placeholder="as others see you" /></label>
			<label>Password <input type="password" bind:value={password} minlength="8" autocomplete="new-password" required /></label>
			<button type="submit">Make my account</button>
			{#if said}<p class="said bad">{said}</p>{/if}
		</form>
	{/if}
</main>
