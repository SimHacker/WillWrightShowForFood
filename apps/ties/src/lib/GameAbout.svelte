<script>
	/**
	 * A game's About (game-about.js): its history, where it came from, and songs about it. Each
	 * link opens in the page's viewer; ⌘-click opens a tab. It looks as the page's About does
	 * (CreditOffer.svelte): the same type, lines and green names.
	 */
	/** @type {{ about: import('./game-about.js').GameAbout }} */
	let { about } = $props();
</script>

{#snippet link(/** @type {import('./game-about.js').AboutLink} */ s, /** @type {string} */ mark)}
	<a class="credit" href={s.url} target="_blank" rel="noopener noreferrer" data-view data-name={s.label} data-about={s.title} title="{s.title}. Opens in the viewer; ⌘-click for a new tab.">{mark} {s.label}</a>
{/snippet}

<div class="about">
	{#each about.lines as line (line)}<p class="line">{line}</p>{/each}
	<p class="line links">{#each about.links as s (s.url)}{@render link(s, '📍')}{/each}</p>
	<p class="line"><b>Songs</b></p>
	<ul class="names">
		{#each about.songs as s (s.url)}
			<li>{@render link(s, '♪')}<span class="for">{s.title}</span></li>
		{/each}
	</ul>
</div>

<style>
	.about {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font: 0.85rem system-ui, sans-serif;
	}
	.line {
		margin: 0;
		max-width: 46rem;
		line-height: 1.4;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1rem;
	}
	/* Each name runs on into what it is, as a line of prose: no column of white beside the names. */
	.names {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		margin: 0;
		padding: 0;
		list-style: none;
		line-height: 1.35;
	}
	.names .for {
		margin-left: 0.5em;
	}
	.for {
		opacity: 0.7;
	}
	.credit {
		color: light-dark(#1d6b1d, #9fe8a0);
		text-decoration: none;
		white-space: nowrap;
	}
	.credit:hover,
	.credit:focus-visible {
		text-decoration: underline;
	}
</style>
