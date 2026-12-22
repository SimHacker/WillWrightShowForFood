<script module>
	/** The job picked, here or from its row in the jobs table (JobPie); null follows the console. @type {{ picked: number | null }} */
	export const lisps = $state({ picked: null });
</script>

<script>
	/**
	 * Every Lisp running on ITS, MacLisp and MDL alike, and the objects of the one chosen: read out
	 * of its job's memory by the worker while this is open. Each keeps its own search and what is
	 * open in it. With none chosen it is the one the console types to.
	 */
	import Outline from './Outline.svelte';
	import ObjectBrowser from './ObjectBrowser.svelte';
	import { BrowserStates } from './object-browser.svelte.js';
	import { pdp10 } from './pdp10.svelte.js';

	/** `name`: what this page calls it, MDL Data on Zork's. @type {{ move?: (id: string, to: string | number) => void, name?: string }} */
	let { move, name: called } = $props();

	const states = new BrowserStates();
	/** @param {import('./pdp10.svelte.js').ItsWorld} w */
	const name = (w) => `${w.uname} ${w.jname}`;
	const chosen = $derived(pdp10.worlds.find((w) => w.job === lisps.picked) ?? pdp10.worlds.find((w) => w.job === pdp10.browsed?.job) ?? null);
	const view = $derived(chosen && pdp10.browsed?.job === chosen.job ? pdp10.browsed.view : null);
	const ui = $derived(chosen ? states.of(name(chosen)) : null);
	const summary = $derived(chosen ? `${name(chosen)}, ${chosen.language}${pdp10.worlds.length > 1 ? `, one of ${pdp10.worlds.length}` : ''}` : '');
	/** @param {import('./pdp10.svelte.js').ItsWorld} w */
	const where = (w) => (w.tty === null ? 'no terminal' : w.tty === 0 ? 'the console' : `TTY ${w.tty}`);

	let watching = $state(false);
	$effect(() => {
		if (!watching) return;
		const job = pdp10.worlds.some((w) => w.job === lisps.picked) ? lisps.picked : null;
		pdp10.watch('lisps', { worlds: true, browse: { job, globals: ui?.globals ?? true, open: [...(ui?.open ?? [])] } });
	});
	/** Watch while the panel is open. */
	function watched() {
		watching = true;
		return () => {
			watching = false;
			pdp10.watch('lisps', null);
		};
	}
</script>

<Outline id="pdp10-lisps" name={chosen ? `${chosen.language === 'MDL' ? 'MDL' : 'Lisp'} Data` : called} {move} title="Lisps: globals and GC roots" hint="Every MacLisp and MDL running on ITS: its global variables, what its garbage collector starts from, and what is inside them" {summary}>
	<div {@attach watched}>
		{#if pdp10.worlds.length}
			<label class="which">
				Program
				<select value={chosen?.job ?? ''} onchange={(e) => (lisps.picked = Number(e.currentTarget.value))}>
					{#each pdp10.worlds as w (w.job)}<option value={w.job}>{name(w)}: {w.language} on {where(w)}, {w.state === 'blocked' ? 'waiting' : w.state}</option>{/each}
				</select>
			</label>
		{/if}
		{#if view && ui}
			<ObjectBrowser {view} {ui} example={view.language === 'MDL' ? 'TROLL-FLAG' : 'BASE'} />
			<p class="note">Read only, and read while it waits for a key. What is not in core is on a page the program has not used yet.</p>
		{:else}
			<p class="note">{!pdp10.running ? 'The KA10 is not running.' : pdp10.worlds.length ? 'Waiting for it to be at its prompt.' : 'No Lisp is running, or none has come to its prompt yet.'}</p>
		{/if}
	</div>
</Outline>

<style>
	.which {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		margin-bottom: 0.5rem;
	}
	.note {
		opacity: 0.7;
	}
</style>
