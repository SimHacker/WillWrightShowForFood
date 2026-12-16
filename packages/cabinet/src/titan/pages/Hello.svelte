<script lang="ts">
	import type { TitanStats } from "../web.js";

	let { stats }: { stats: TitanStats } = $props();
</script>

<h1>Titan</h1>
<p>
	Hello, {stats.from}. This is Titan, the cabinet's side of the network, at {stats.address}: a host
	written in TypeScript, running beside {stats.names.join(", ")} in the same browser tab or Node
	process. It has been up {stats.up}.
</p>
<p>The machine's own site is <a href="http://{stats.names[0]}/">{stats.names[0]}</a>, served by its Apache.</p>

<h2>The network</h2>
<pre>{stats.network}</pre>

<h2>TCP</h2>
<pre>{stats.tcp}</pre>
<p>Listening on {stats.listening || "nothing"}.</p>
{#if stats.connections}
	<pre>{stats.connections}</pre>
{/if}

<h2>Files</h2>
{#if stats.files.length}
	<ul>
		{#each stats.files as f (f.name)}
			<li><a href={f.href}>{f.name}</a>, {f.size} bytes</li>
		{/each}
	</ul>
{:else}
	<p>None yet. From the Sun, <tt>tftp titan</tt>, then <tt>binary</tt> and <tt>put FILE</tt>.</p>
{/if}

{#each stats.sections as s (s.title)}
	<h2>{s.title}</h2>
	<pre>{s.text}</pre>
{/each}

<hr />
<address>Titan, HTTP/1.0</address>
