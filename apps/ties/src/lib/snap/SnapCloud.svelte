<script>
	// The Snap! Cloud, honestly: what it takes to reach it from this site, and the person's choice.
	// snap.berkeley.edu does not answer hyperties.org yet, so the only way to the cloud from here is
	// through hyperties.org's server (the bridge, lib/server/snapcloud.js), which means trusting
	// it with a Snap! name, password and projects in passing. Nothing is turned on without the
	// person reading that and agreeing, and being signed in to hyperties.org. Each visit checks
	// whether the cloud answers this site directly; once it does, the bridge is not used.
	import { onMount } from 'svelte';

	/** @type {{ mode?: 'off' | 'direct' | 'bridge' }} */
	let { mode = $bindable('off') } = $props();

	const CONSENT = 'snap-cloud-consent';
	const CLOUD = 'https://snap.berkeley.edu';
	/** @type {{ username: string, displayName?: string } | null} */
	let user = $state(null);
	let authAvailable = $state(false);
	let consented = $state(false);
	let understood = $state(false);
	let direct = $state(false);
	let username = $state('');
	let password = $state('');
	let said = $state('');

	/** Does the cloud answer this site itself? Then nothing needs to pass through us. */
	async function cloudAnswersUs() {
		try {
			const r = await fetch(`${CLOUD}/api/v1/init`, { method: 'POST', credentials: 'include', mode: 'cors' });
			return r.type === 'cors' || r.ok;
		} catch {
			return false;
		}
	}

	function decide() {
		mode = direct ? 'direct' : consented && user ? 'bridge' : 'off';
	}

	onMount(async () => {
		consented = localStorage.getItem(CONSENT) === 'yes';
		const [session, answers] = await Promise.all([fetch('/api/auth/session').then((r) => (r.ok ? r.json() : null)).catch(() => null), cloudAnswersUs()]);
		user = session?.user ?? null;
		authAvailable = !!session?.authAvailable;
		direct = answers;
		decide();
	});

	async function signIn() {
		said = '';
		const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
		const body = await r.json().catch(() => ({}));
		password = '';
		if (!r.ok) {
			said = body.message ?? 'That did not work.';
			return;
		}
		const session = await fetch('/api/auth/session').then((x) => x.json());
		user = session.user;
		decide();
	}

	async function signOut() {
		await fetch('/api/auth/logout', { method: 'POST' });
		user = null;
		decide();
	}

	function turnOn() {
		localStorage.setItem(CONSENT, 'yes');
		consented = true;
		decide();
	}
	function turnOff() {
		localStorage.removeItem(CONSENT);
		consented = false;
		understood = false;
		decide();
	}
</script>

<div class="cloud">
	{#if direct}
		<p class="state ok">The Snap! Cloud answers this site directly. Log in from Snap!'s cloud menu as at snap.berkeley.edu: nothing passes through hyperties.org.</p>
	{:else}
		<p>
			Snap!'s cloud, where your projects are kept at snap.berkeley.edu, does not yet accept this site, so Snap! here cannot log in to it on its own. hyperties.org can carry your cloud
			connection for you, if you choose.
		</p>
		<p><b>What that takes is trust.</b> When you log in to the Snap! Cloud here, your Snap! user name and password, and every project you open or save, pass through hyperties.org's server on
			their way to Berkeley and back. The bridge keeps none of it: no passwords, no projects, no log of what passes, and it carries only Snap!'s own cloud requests. But you cannot check that from
			here, so you would be trusting us. If you would rather not, keep your cloud projects at <a href="https://snap.berkeley.edu/" target="_blank" rel="noopener">snap.berkeley.edu</a> and use
			Snap! here without logging in. Everything else on this page works without it.</p>
		<p><b>What you get:</b> your own Snap! Cloud projects in the Machine Room, beside its machines, opened and saved as at snap.berkeley.edu.</p>
		<p class="small">This bridge is hyperties.org's, not Berkeley's, and the Snap! team has not endorsed it. When the cloud allows hyperties.org, this page goes to it directly and stops using the
			bridge; it checks on every visit. If you have used the bridge and want to be safe, change your Snap! password at snap.berkeley.edu.</p>

		{#if !authAvailable}
			<p class="state">Signing in to hyperties.org is not available here, so the bridge is off.</p>
		{:else if !user}
			<form
				class="signin"
				onsubmit={(e) => {
					e.preventDefault();
					void signIn();
				}}
			>
				<p class="state">The bridge is only for people signed in to hyperties.org. Sign in (your hyperties.org account, not your Snap! one):</p>
				<label>User name <input bind:value={username} autocomplete="username" /></label>
				<label>Password <input type="password" bind:value={password} autocomplete="current-password" /></label>
				<button type="submit">Sign in to hyperties.org</button>
				{#if said}<span class="trouble">{said}</span>{/if}
			</form>
		{:else}
			<p class="state">Signed in to hyperties.org as {user.displayName || user.username}. <button type="button" onclick={signOut}>Sign out</button></p>
			{#if consented}
				<p class="state ok">The bridge is on: log in from Snap!'s cloud menu (the cloud button) with your Snap! account. <button type="button" onclick={turnOff}>Turn it off</button></p>
			{:else}
				<label class="consent"><input type="checkbox" bind:checked={understood} /> I have read this. I understand my Snap! name, password and projects will pass through hyperties.org, and I trust it to carry them.</label>
				<button type="button" disabled={!understood} onclick={turnOn}>Turn on the Snap! Cloud bridge</button>
			{/if}
		{/if}
	{/if}
</div>

<style>
	.cloud p {
		margin: 0 0 0.5rem;
	}
	.small {
		font-size: 0.85rem;
		opacity: 0.8;
	}
	.state {
		font-weight: 600;
	}
	.ok {
		color: #8e8;
	}
	.trouble {
		color: #f96;
		margin-left: 0.5rem;
	}
	.signin {
		display: grid;
		gap: 0.3rem;
		max-width: 26rem;
	}
	.signin label {
		display: grid;
		grid-template-columns: 7rem 1fr;
		align-items: center;
	}
	.consent {
		display: flex;
		gap: 0.4rem;
		align-items: flex-start;
		margin: 0 0 0.4rem;
	}
</style>
