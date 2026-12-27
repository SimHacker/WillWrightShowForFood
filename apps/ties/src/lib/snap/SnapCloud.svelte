<script>
	// The Snap! Cloud, honestly: what it takes to reach it from this site, and the person's choice.
	// snap.berkeley.edu does not answer hyperties.org yet, so the only way to the cloud from here is
	// through hyperties.org's server (the bridge, lib/server/snapcloud.js), which means trusting it
	// with a Snap! name, password and projects in passing. Nothing is turned on without the person
	// reading that and agreeing; no hyperties.org account is needed. Each visit checks whether the
	// cloud answers this site directly; once it does, the bridge is not used. A person signed in to
	// hyperties.org with a Snap! account saved on their Account page can log in with it here.
	import { onMount } from 'svelte';

	/** @type {{ mode?: 'off' | 'direct' | 'bridge', onlogin?: () => void }} */
	let { mode = $bindable('off'), onlogin } = $props();

	const CONSENT = 'snap-cloud-consent';
	const CLOUD = 'https://snap.berkeley.edu';
	/** @type {{ username: string, displayName?: string, snap?: string | null } | null} */
	let user = $state(null);
	let consented = $state(false);
	let understood = $state(false);
	let direct = $state(false);
	let said = $state('');
	let busy = $state(false);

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
		mode = direct ? 'direct' : consented ? 'bridge' : 'off';
	}

	onMount(async () => {
		consented = localStorage.getItem(CONSENT) === 'yes';
		const [session, answers] = await Promise.all([fetch('/api/auth/session').then((r) => (r.ok ? r.json() : null)).catch(() => null), cloudAnswersUs()]);
		user = session?.user ?? null;
		direct = answers;
		decide();
	});

	/** Log in to the cloud with the account saved on the Account page; Snap! reloads signed in. */
	async function savedLogin() {
		busy = true;
		said = '';
		const r = await fetch('/api/snapcloud-login', { method: 'POST' });
		const body = await r.json().catch(() => ({}));
		busy = false;
		if (!r.ok) {
			said = body.message ?? 'That did not work.';
			return;
		}
		said = `Logged in to the Snap! Cloud as ${body.username}.`;
		onlogin?.();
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

		<p class="state">For now logging in this way doesn't work: the Snap! Cloud refuses logins that come through another site's server ("Please use the Snap! site, not scripts"). It will
			work once Berkeley lets hyperties.org reach the cloud directly, and this page then goes there by itself. Until then, keep your projects at
			<a href="https://snap.berkeley.edu/" target="_blank" rel="noopener">snap.berkeley.edu</a> and export them to open here.</p>
		{#if consented}
			<p class="state ok">The bridge is on: log in from Snap!'s cloud menu (the cloud button) with your Snap! account. <button type="button" onclick={turnOff}>Turn it off</button></p>
			{#if user?.snap}
				<p>
					<button type="button" disabled={busy} onclick={savedLogin}>Log in as {user.snap}</button>
					with the Snap! account saved on <a href="/account/">your account</a>.
				</p>
			{/if}
		{:else}
			<label class="consent"><input type="checkbox" bind:checked={understood} /> I have read this. I understand my Snap! name, password and projects will pass through hyperties.org, and I trust it to carry them.</label>
			<button type="button" disabled={!understood} onclick={turnOn}>Turn on the Snap! Cloud bridge</button>
		{/if}
		{#if said}<p class="state">{said}</p>{/if}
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
	.consent {
		display: flex;
		gap: 0.4rem;
		align-items: flex-start;
		margin: 0 0 0.4rem;
	}
</style>
