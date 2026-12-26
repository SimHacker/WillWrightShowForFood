<script>
	// Admins: every account, and making, changing and deleting them. You can't delete yourself or
	// take away your own admin role, so the site always keeps an admin.
	import { onMount } from 'svelte';
	import '$lib/account/account.css';
	import { send, session } from '$lib/account/session.js';

	let me = $state(null);
	let loaded = $state(false);
	let users = $state([]);
	let said = $state('');
	let fresh = $state({ username: '', displayName: '', password: '', roles: '' });
	/** The roles the code acts on, and what each allows. */
	let known = $state({});
	/** Roles typed as a list: "admin, snap-tester". */
	const parse = (text) => [...new Set(String(text).split(/[\s,]+/).map((r) => r.trim().toLowerCase()).filter(Boolean))];

	async function reload() {
		const [ok, b] = await send('GET', '/api/admin/users');
		if (ok) {
			users = b.users;
			known = b.known ?? {};
		}
		else said = b.message;
	}
	onMount(async () => {
		me = (await session()).user;
		loaded = true;
		if (me?.roles?.includes('admin')) await reload();
	});
	async function create(e) {
		e.preventDefault();
		const [ok, b] = await send('POST', '/api/admin/users', { ...fresh, roles: parse(fresh.roles) });
		said = ok ? `Made ${fresh.username}.` : b.message;
		if (ok) {
			fresh = { username: '', displayName: '', password: '', roles: '' };
			await reload();
		}
	}
	async function change(u, what) {
		const [ok, b] = await send('PATCH', `/api/admin/users/${u.id}`, what);
		said = ok ? `Changed ${u.username}.` : b.message;
		await reload();
	}
	async function newPassword(u) {
		const p = prompt(`A new password for ${u.username} (at least 8 characters). Their sessions are signed out.`);
		if (p) await change(u, { password: p });
	}
	async function remove(u) {
		if (!confirm(`Delete ${u.username}, with their sessions and everything saved for them?`)) return;
		const [ok, b] = await send('DELETE', `/api/admin/users/${u.id}`);
		said = ok ? `Deleted ${u.username}.` : b.message;
		await reload();
	}
</script>

<svelte:head><title>Admin — hyperties.org</title></svelte:head>

<main class="account-page">
	<h1>Accounts</h1>
	<nav><a href="/">hyperties.org</a> <a href="/account/">Your account</a></nav>
	{#if !loaded}
		<p>…</p>
	{:else if !me}
		<p>You are not signed in. <a href="/login/?next=/admin/">Sign in</a></p>
	{:else if !me.roles?.includes('admin')}
		<p>This page is for admins.</p>
	{:else}
		{#if said}<p class="said">{said}</p>{/if}
		<table>
			<thead><tr><th>User</th><th>Display name</th><th>Roles</th><th>Saved</th><th></th></tr></thead>
			<tbody>
				{#each users as u (u.id)}
					<tr>
						<td>{u.username}</td>
						<td><input value={u.displayName} onchange={(e) => change(u, { displayName: e.currentTarget.value })} /></td>
						<td>
							<input value={u.roles.join(', ')} title="Role names, separated by commas" onchange={(e) => change(u, { roles: parse(e.currentTarget.value) })} />
						</td>
						<td>{u.snap ? `Snap!: ${u.snap}` : ''}</td>
						<td>
							<button type="button" onclick={() => newPassword(u)}>New password</button>
							<button type="button" disabled={u.id === me.id} onclick={() => remove(u)}>Delete</button>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>

		<h2>Make an account</h2>
		<form onsubmit={create}>
			<label>User name <input bind:value={fresh.username} pattern="[a-z0-9._\-]{'{'}2,32{'}'}" required /></label>
			<label>Display name <input bind:value={fresh.displayName} /></label>
			<label>Password <input type="password" bind:value={fresh.password} minlength="8" autocomplete="new-password" required /></label>
			<label>Roles <input bind:value={fresh.roles} placeholder="none, or admin, …" /></label>
			<button type="submit">Make it</button>
		</form>

		<h2>Roles</h2>
		<p class="note">A user can have any number of roles, each a plain name, separated by commas. These are the ones the site acts on; any other name is kept, and does nothing until something reads it.</p>
		<ul>
			{#each Object.entries(known) as [name, what] (name)}<li><b>{name}</b>: {what}</li>{/each}
		</ul>
	{/if}
</main>
