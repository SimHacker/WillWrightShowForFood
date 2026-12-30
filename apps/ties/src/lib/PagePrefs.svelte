<script>
	/**
	 * A machine page's preferences, at the bottom of its outline: the way back to how the page
	 * first came. The toolbar resets at once; everything else the page keeps in this browser
	 * (the outline's order and folds, panel sizes, views, volumes, the dance's style) is
	 * forgotten and the page reloads, since each part reads what it keeps as it starts. What
	 * the person made rather than chose, such as saved music seeds, is kept.
	 */
	/**
	 * `keys` match the localStorage keys the page keeps; `kept` says what a reset leaves alone.
	 * `pies` is the id of the page's Pie menus node, for its "Try them" button.
	 * @type {{ bar: import('./toolbar.svelte.js').Toolbar, keys: RegExp[], kept?: string, pies?: string }}
	 */
	import PiePrefs from './PiePrefs.svelte';
	import { forgetPhrase, keptPhrase, pageKeeps, resetPage } from './page-reset.svelte.js';

	let { bar, keys, kept = '', pies } = $props();

	let said = $state('');

	const stored = () => {
		try {
			return Object.keys(globalThis.localStorage ?? {}).filter((k) => keys.some((r) => r.test(k)));
		} catch {
			return [];
		}
	};

	function resetToolbar() {
		bar.reset();
		said = 'The toolbar is as it first came.';
	}

	function resetAll() {
		const keeps = pageKeeps.now ?? { keys, kept };
		if (!confirm(`Forget ${forgetPhrase(keeps, keeps.keys)}, and reload this page as it first came?${keptPhrase(keeps)}`)) return;
		resetPage(keeps);
	}
</script>

<div class="prefs">
	<PiePrefs {pies} />
	<div class="row">
		<button type="button" title="Put the toolbar back as it first came: its controls, their order and ends" onclick={resetToolbar}><span aria-hidden="true">↺</span> Reset the toolbar</button>
		<button type="button" title="Forget everything this page keeps in this browser (outline, sizes, views, volumes, the toolbar) and reload it as it first came" onclick={resetAll}
			><span aria-hidden="true">⟲</span> Reset everything on this page…</button
		>
	</div>
	<p class="note">{said || `This page keeps ${stored().length} settings in this browser.${kept ? ` A reset keeps ${kept}.` : ''}`}</p>
	<p class="note">The base pie (right-click the page's background, or 🥧) has <b>Reset this machine</b> on its first ring, asked yes or no.</p>
	<p class="note">To see the whole site as a new visitor does, add <code>?reset</code> to any address here. It forgets every setting at once, without asking, and Sketchpad's drawings and saved music seeds too. A private window does it without forgetting anything.</p>
</div>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
	}
	.note {
		margin: 0.3rem 0 0;
		opacity: 0.7;
	}
</style>
