<script module>
	/** @typedef {{ id: string, title: string, length: string, about: string }} Video */
	/** @typedef {{ title: string, by: string, playlist: string, videos: Video[] }} Series */
</script>

<script>
	/**
	 * A series of YouTube videos in one panel: the player, and beside it every part to pick from.
	 * The player has the playlist too, so it goes on to the next part by itself, and to any part
	 * added since the list here was written. Nothing loads from YouTube until a part is picked.
	 */
	/** @type {{ series: Series }} */
	let { series } = $props();

	let at = $state(-1);
	const video = $derived(series.videos[at]);
	const playlist = $derived(`https://www.youtube.com/playlist?list=${series.playlist}`);
	const src = $derived(video ? `https://www.youtube-nocookie.com/embed/${video.id}?list=${series.playlist}&index=${at}&autoplay=1&rel=0` : '');
</script>

<p class="head"><b>{series.title}</b>, by {series.by}. <a href={playlist} target="_blank" rel="noopener noreferrer">The playlist on YouTube</a></p>
<div class="series">
	<div class="player">
		{#if video}
			{#key video.id}
				<iframe {src} title="{series.title} {at + 1}: {video.title}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
			{/key}
		{:else}
			<button type="button" class="start" onclick={() => (at = 0)}>▶ Play from the Start</button>
		{/if}
	</div>
	<ol>
		{#each series.videos as v, i (v.id)}
			<li>
				<button type="button" aria-current={i === at ? 'true' : undefined} onclick={() => (at = i)}>
					<span class="title">{i + 1}. {v.title}</span> <span class="length">{v.length}</span>
					<span class="what">{v.about}</span>
				</button>
			</li>
		{/each}
	</ol>
</div>

<style>
	.head {
		margin: 0.2rem 0 0.4rem;
	}
	.series {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(15rem, 2fr);
		gap: 0.6rem;
		align-items: start;
	}
	.player {
		position: sticky;
		top: 0;
		aspect-ratio: 16 / 9;
		background: #000;
	}
	iframe,
	.start {
		width: 100%;
		height: 100%;
		border: 0;
	}
	.start {
		background: #111;
		color: #fff;
		font: 1.1rem system-ui, sans-serif;
		cursor: pointer;
	}
	ol {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li button {
		width: 100%;
		padding: 0.25rem 0.4rem;
		border: 0;
		border-left: 3px solid transparent;
		background: none;
		color: inherit;
		font: 0.85rem system-ui, sans-serif;
		text-align: left;
		cursor: pointer;
	}
	li button:hover {
		background: color-mix(in srgb, currentColor 10%, transparent);
	}
	li button[aria-current] {
		border-left-color: #4a90d9;
		background: color-mix(in srgb, currentColor 14%, transparent);
	}
	.title {
		font-weight: 600;
	}
	.length {
		opacity: 0.7;
	}
	.what {
		display: block;
	}
	@media (max-width: 700px) {
		.series {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
