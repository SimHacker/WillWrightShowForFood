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

	let invites = $state([]);
	let invite = $state({ email: '', roles: '', note: '' });
	/** The invite just made: its link, shown once. */
	let made = $state(null);

	async function reload() {
		const [iok, ib] = await send('GET', '/api/admin/invites');
		if (iok) invites = ib.invites;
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
	async function makeInvite(e) {
		e.preventDefault();
		const [ok, b] = await send('POST', '/api/admin/invites', { email: invite.email, roles: parse(invite.roles), note: invite.note });
		if (!ok) return void (said = b.message);
		made = { email: invite.email, link: b.link, expiresAt: b.expiresAt };
		invite = { email: '', roles: '', note: '' };
		await reload();
	}
	/** Your own mail program, with the invitation written. */
	const mailto = (m) =>
		`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Your invitation to hyperties.org')}&body=${encodeURIComponent(
			`You are invited to make an account on hyperties.org. Open this link to choose your name and password (it works once, until ${new Date(m.expiresAt).toLocaleDateString()}):\n\n${m.link}\n`
		)}`;
	async function takeBack(i) {
		const [ok, b] = await send('DELETE', `/api/admin/invites/${i.id}`);
		said = ok ? `Took back the invitation to ${i.email}.` : b.message;
		await reload();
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
			<thead><tr><th>User</th><th>Email</th><th>Display name</th><th>Roles</th><th>Snap!</th><th></th></tr></thead>
			<tbody>
				{#each users as u (u.id)}
					<tr>
						<td>{u.username}</td>
						<td><input type="email" value={u.email ?? ''} placeholder="none" onchange={(e) => change(u, { email: e.currentTarget.value.trim() || null })} /></td>
						<td><input value={u.displayName} onchange={(e) => change(u, { displayName: e.currentTarget.value })} /></td>
						<td>
							<input value={u.roles.join(', ')} title="Role names, separated by commas" onchange={(e) => change(u, { roles: parse(e.currentTarget.value) })} />
						</td>
						<td>{u.snapProjects ? `${u.snapProjects} project${u.snapProjects === 1 ? '' : 's'}` : ''}</td>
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

		<h2>Invite someone</h2>
		<form onsubmit={makeInvite}>
			<label>Email <input type="email" bind:value={invite.email} required /></label>
			<label>Roles <input bind:value={invite.roles} placeholder="none, or admin, …" /></label>
			<label>Note <input bind:value={invite.note} placeholder="for you: who and why" /></label>
			<button type="submit">Make an invitation</button>
		</form>
		{#if made}
			<p class="said">The invitation to {made.email}, shown this once:</p>
			<p><input readonly value={made.link} style="width: 100%" onfocus={(e) => e.currentTarget.select()} /></p>
			<p>
				<button type="button" onclick={() => navigator.clipboard.writeText(made.link)}>Copy the link</button>
				<a href={mailto(made)}>Email it</a> (opens your mail program)
			</p>
		{/if}
		{#if invites.length}
			<table>
				<thead><tr><th>Email</th><th>Roles</th><th>Note</th><th>State</th><th></th></tr></thead>
				<tbody>
					{#each invites as i (i.id)}
						<tr>
							<td>{i.email}</td>
							<td>{i.roles.join(', ')}</td>
							<td>{i.note}</td>
							<td>{i.usedAt ? `used, by ${i.usedAs ?? 'someone since deleted'}` : new Date(i.expiresAt) < new Date() ? 'expired' : `open until ${new Date(i.expiresAt).toLocaleDateString()}`}</td>
							<td>{#if !i.usedAt}<button type="button" onclick={() => takeBack(i)}>Take back</button>{/if}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}

		<h2>Roles</h2>
		<p class="note">A user can have any number of roles, each a plain name, separated by commas. These are the ones the site acts on; any other name is kept, and does nothing until something reads it.</p>
		<ul>
			{#each Object.entries(known) as [name, what] (name)}<li><b>{name}</b>: {what}</li>{/each}
		</ul>
	{/if}
</main>
