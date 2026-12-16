<script lang="ts">
	import type { PageProps } from "../web.js";

	let { title, here, nav, blocks }: PageProps = $props();
</script>

{#snippet navigation()}
	<p>
		{#each nav as n, i (n.href)}
			{#if i}&nbsp;|{/if}
			{#if n.href === here}<b>{n.title}</b>{:else}<a href={n.href}>{n.title}</a>{/if}
		{/each}
	</p>
{/snippet}

{@render navigation()}
<h1>{title}</h1>

{#each blocks as b, i (i)}
	{#if b.heading}
		<h2>{#if b.href}<a href={b.href}>{b.heading}</a>{:else}{b.heading}{/if}</h2>
	{/if}
	{#if b.p}
		<p>{b.p}</p>
	{/if}
	{#if b.pre}
		<pre>{b.pre}</pre>
	{/if}
	{#if b.rows}
		<pre>{#each b.rows as r, j (j)}{#if r.href}<a href={r.href}>{r.first}</a>{:else}{r.first}{/if}{r.rest}
{/each}</pre>
	{/if}
	{#if b.images}
		<p>
			{#each b.images as im (im.src)}
				{#if im.href}<a href={im.href}><img src={im.src} alt={im.alt} border="0" /></a>{:else}<img src={im.src} alt={im.alt} />{/if}
			{/each}
		</p>
	{/if}
	{#if b.links}
		<ul>
			{#each b.links as l (l.href)}
				<li><a href={l.href}>{l.text}</a>{#if l.note}, {l.note}{/if}</li>
			{/each}
		</ul>
	{/if}
{/each}

<hr />
{@render navigation()}
<address>Titan, HTTP/1.0</address>
