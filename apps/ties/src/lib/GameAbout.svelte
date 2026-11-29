<script>
	/**
	 * A game's About (game-about.js): its history, where it came from, and songs about it. Each
	 * link opens in the page's viewer; ⌘-click opens a tab.
	 */
	/** @type {{ about: import('./game-about.js').GameAbout }} */
	let { about } = $props();
</script>

{#snippet link(/** @type {import('./game-about.js').AboutLink} */ s, /** @type {string} */ mark)}
	<a href={s.url} target="_blank" rel="noopener noreferrer" data-view data-name={s.label} data-about={s.title} title="{s.title}. Opens in the viewer; ⌘-click for a new tab.">{mark} {s.label}</a>
{/snippet}

<div class="about">
	{#each about.lines as line (line)}<p>{line}</p>{/each}
	<p class="links">{#each about.links as s (s.url)}{@render link(s, '📍')} {/each}</p>
	<h4>Songs</h4>
	<ul class="songs">
		{#each about.songs as s (s.url)}
			<li>{@render link(s, '♪')} <span class="what">{s.title}</span></li>
		{/each}
	</ul>
</div>

<style>
	.about {
		font: 0.85rem system-ui, sans-serif;
	}
	.about p {
		margin: 0 0 0.4rem;
	}
	h4 {
		margin: 0.5rem 0 0.2rem;
		font-size: 0.85rem;
	}
	.songs {
		margin: 0;
		padding-left: 1.1rem;
	}
	.songs li {
		margin-bottom: 0.25rem;
	}
	.what {
		opacity: 0.75;
	}
</style>
