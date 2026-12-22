<script>
	/**
	 * The network, all of it (packages/cabinet/VIRTUAL-NETWORK.md): a picture of the fleet's
	 * switch with its machines and the other players' trunks, every machine and what crossed its
	 * port, each player's WebRTC connection as ICE chose it, every connection seen in the packets'
	 * headers, the streams, and the configuration the guests and the page share. It watches the
	 * fleet's switch (sparc-switch.js), which sends its whole view every second; nothing here is
	 * a copy of a setting, so what it shows is what is running.
	 */

	/**
	 * @typedef {{ packets: number, bytes: number }} Tally
	 * @typedef {{ address: string, title: string, id: string, page: string, since: number, out: Tally, in: Tally, adapter: Record<string, number> | null }} Machine
	 * @typedef {{ player: number, out: Tally, in: Tally }} Trunk
	 * @typedef {{ proto: string, a: string, b: string, ab: Tally, ba: Tally, flags: string, first: number, last: number }} Flow
	 * @typedef {{ type: string, protocol: string, relay: string, network?: string } | null} End
	 * @typedef {{ kind: string, says: string }} Where
	 * @typedef {{ player: number, connection: string, ice: string, path: { local: End, remote: End, rtt: number | null } | null, where?: Where, channel: Record<string, any>, media: { kind: string, direction: string, mid: string | null }[] }} Peer
	 * @typedef {{ page: string, server: string, socket: string, room: string, tag?: string, player: number, iceServers: string[], queued: number, error: string, peers: Peer[] }} Uplink
	 * @typedef {{ at: number, fleet: string, room: string, player: number, players: number[], counts: Record<string, number>, machines: Machine[], trunks: Trunk[], flows: Flow[], uplink: Uplink | null }} View
	 */

	/** @type {{ connect: () => MessagePort, self?: string, guest?: string }} */
	let { connect, self = '', guest = '' } = $props();

	/** @type {View | null} */
	let v = $state(null);
	/** Packets a second, by machine address, `p<n>` for a trunk, and flow key. @type {Record<string, number>} */
	let rate = $state({});
	/** @type {View | null} */
	let last = null;
	let allFlows = $state(false);

	const flowKey = (/** @type {Flow} */ f) => `${f.proto} ${f.a} ${f.b}`;
	const packets = (/** @type {{ out?: Tally, in?: Tally, ab?: Tally, ba?: Tally }} */ t) =>
		(t.out?.packets ?? 0) + (t.in?.packets ?? 0) + (t.ab?.packets ?? 0) + (t.ba?.packets ?? 0);

	/** @param {View} next */
	function take(next) {
		/** @type {Record<string, number>} */
		const r = {};
		if (last) {
			const dt = Math.max(0.001, (next.at - last.at) / 1000);
			const before = new Map([
				...last.machines.map((m) => /** @type {[string, number]} */ ([m.address, packets(m)])),
				...last.trunks.map((t) => /** @type {[string, number]} */ ([`p${t.player}`, packets(t)])),
				...last.flows.map((f) => /** @type {[string, number]} */ ([flowKey(f), packets(f)]))
			]);
			const per = (/** @type {string} */ k, /** @type {number} */ n) => (r[k] = Math.max(0, (n - (before.get(k) ?? n)) / dt));
			for (const m of next.machines) per(m.address, packets(m));
			for (const t of next.trunks) per(`p${t.player}`, packets(t));
			for (const f of next.flows) per(flowKey(f), packets(f));
		}
		last = next;
		rate = r;
		v = next;
	}

	$effect(() => {
		const port = connect();
		port.onmessage = (e) => e.data?.net === 'view' && take(e.data);
		port.start();
		port.postMessage({ net: 'view-on' });
		return () => {
			port.postMessage({ net: 'view-off' });
			port.close();
		};
	});

	/** The guests' name for an address, from /etc/hosts. @param {string} ip */
	function hostName(ip) {
		const [a, b, c, d] = ip.split('.').map(Number);
		if (a === 192 && b === 168 && c === 60) {
			if (d === 1) return 'the router';
			if (d === 2) return guest || 'the guest';
			if (d >= 10) return `m${d - 10}`;
		}
		if (a === 10 && b === 0 && d >= 10) return d === 10 ? `player${c}` : `m${d - 10}.player${c}`;
		return ip;
	}

	/** @type {Record<number, string>} */
	const SERVICES = { 7: 'echo', 21: 'ftp', 23: 'telnet', 25: 'smtp', 53: 'domain', 69: 'tftp', 79: 'finger', 111: 'sunrpc', 513: 'login', 514: 'shell', 517: 'talk', 2000: 'news', 2049: 'nfs' };
	/** @param {number} port */
	const service = (port) => (port >= 6000 && port < 6064 ? `x11 :${port - 6000}` : SERVICES[port]);

	/** One end of a connection: host and service, or host and port. @param {string} s */
	function endName(s) {
		const [ip, port] = s.split(':');
		if (port === undefined) return hostName(ip);
		return `${hostName(ip)}:${service(Number(port)) ?? port}`;
	}

	/** The switch keeps the end that sent the first packet as `a`: the client, the pinger. @param {Flow} f */
	function sides(f) {
		return { client: f.a, server: f.b, up: f.ab, down: f.ba };
	}

	/** @param {Flow} f */
	function tcpState(f) {
		if (f.proto !== 'tcp') return '';
		if (f.flags.includes('R')) return 'reset';
		if (f.flags.includes('F')) return 'closing';
		if (f.flags.includes('S')) return 'open';
		return 'already open';
	}

	/** The ICE path itself: each end's candidate type, and the transport. @param {NonNullable<Peer['path']>} p */
	function pathSays(p) {
		const t = [p.local?.type, p.remote?.type];
		const how = t.includes('relay') ? 'relayed' : t.every((x) => x === 'host') ? 'direct' : 'direct, across NATs';
		return `${how}: ${p.local?.type ?? '?'} to ${p.remote?.type ?? '?'}, ${p.local?.protocol ?? '?'}${p.local?.relay ? ` (relay over ${p.local.relay})` : ''}`;
	}

	/** Where the other player is, short, for the picture. @param {Peer | undefined} p */
	const whereShort = (p) =>
		({ browser: 'this browser', computer: 'this computer', local: 'this network', internet: 'the internet', relay: 'a relay' })[p?.where?.kind ?? ''] ?? p?.connection ?? 'trunk';

	const bytes = (/** @type {number} */ n) => (n < 1024 ? `${n} B` : n < 1 << 20 ? `${(n / 1024).toFixed(1)} KB` : `${(n / (1 << 20)).toFixed(1)} MB`);
	const per = (/** @type {number | undefined} */ n) => (n ? `${n < 10 ? n.toFixed(1) : Math.round(n)}/s` : '');
	const ago = (/** @type {number} */ t) => {
		const s = Math.round(((v?.at ?? Date.now()) - t) / 1000);
		return s < 2 ? 'now' : s < 120 ? `${s} s ago` : `${Math.round(s / 60)} min ago`;
	};
	const roomAddress = (/** @type {string} */ ip) => (v?.room ? `10.0.${v.player}.${ip.split('.')[3]}` : '');

	const shownFlows = $derived(v ? (allFlows ? v.flows : v.flows.slice(0, 12)) : []);
	const peerOf = (/** @type {number} */ p) => v?.uplink?.peers.find((x) => x.player === p);
	const media = $derived(v?.uplink?.peers.flatMap((p) => p.media.map((m) => ({ ...m, player: p.player }))) ?? []);

	/** /etc/hosts as `build.sh home` writes it on the NeWS workstation's disk. */
	const hosts = $derived.by(() => {
		const rows = [
			['127.0.0.1', 'localhost loghost'],
			['192.168.60.2', guest || 'tumtum']
		];
		for (let m = 0; m < 16; m++) rows.push([`192.168.60.${10 + m}`, `m${m}`]);
		for (let p = 0; p < 16; p++) {
			rows.push([`10.0.${p}.10`, `player${p} m0.player${p}`]);
			for (let m = 1; m < 4; m++) rows.push([`10.0.${p}.${10 + m}`, `m${m}.player${p}`]);
		}
		return rows;
	});
	/** The addresses on the network now, in the guests' terms. */
	const live = $derived.by(() => {
		const s = new Set(v?.machines.map((m) => m.address) ?? []);
		for (const m of v?.machines ?? []) if (v?.room) s.add(roomAddress(m.address));
		for (const t of v?.trunks ?? []) s.add(`10.0.${t.player}.10`);
		return s;
	});

	const ROW = 44;
	const TOP = $derived(v?.uplink ? 58 : 10);
	const rows = $derived(Math.max(v?.machines.length ?? 0, v?.trunks.length ?? 0, 1));
	const height = $derived(TOP + rows * ROW + 4);
	const switchY = $derived(TOP + (rows * ROW) / 2 - 22);
	/** The switch's box: as wide as its longer line, room name and all, and no narrower than 120. */
	let switchW = $state(120);
	const switchL = $derived(300 - switchW / 2);
	const switchR = $derived(300 + switchW / 2);
	/** @param {SVGGElement} g */
	function fitSwitch(g) {
		$effect(() => {
			void v?.room;
			void v?.player;
			void v?.fleet;
			switchW = Math.max(120, Math.ceil(g.getBBox().width) + 16);
		});
	}
</script>

{#if !v}
	<p class="note">Asking the switch.</p>
{:else}
	<svg
		class="picture"
		viewBox="0 0 600 {height}"
		role="img"
		aria-label="The switch{v.fleet ? ` of the fleet ${v.fleet.replace(/^fleet-/, '')}` : ''} with {v.machines.length} machine{v.machines.length === 1 ? '' : 's'}{v.trunks.length ? ` and trunks to ${v.trunks.map((t) => `player${t.player}`).join(', ')}` : ''}"
	>
		{#if v.uplink}
			<line class="signal" x1="300" y1={switchY} x2="300" y2="40" />
			<rect class="server" x="190" y="6" width="220" height="34" rx="4" />
			<text x="300" y="20" text-anchor="middle">room server, {v.uplink.socket}</text>
			<text class="small" x="300" y="34" text-anchor="middle">{v.uplink.server.replace(/^wss?:\/\//, '')}</text>
		{/if}
		{#each v.machines as m, i (m.address)}
			{@const y = TOP + i * ROW}
			<line class="wire" x1="196" y1={y + 17} x2={switchL} y2={switchY + 22} />
			<rect class={['box', { me: m.address === self }]} x="6" y={y} width="190" height="34" rx="4" />
			<text x="14" y={y + 14}>{hostName(m.address)}{m.address === self ? ' (this one)' : ''}</text>
			<text class="small" x="14" y={y + 28}>{m.address}{v.room ? `, ${roomAddress(m.address)}` : ''}</text>
			{#if rate[m.address]}<text class="rate" x="218" y={y + 12} text-anchor="middle">{per(rate[m.address])}</text>{/if}
		{/each}
		<rect class="switch" x={switchL} y={switchY} width={switchW} height="44" rx="4" />
		<g {@attach fitSwitch}>
			<text x="300" y={switchY + 18} text-anchor="middle">switch{v.fleet ? ` ${v.fleet.replace(/^fleet-/, '')}` : ''}</text>
			<text class="small" x="300" y={switchY + 34} text-anchor="middle">{v.room ? `player${v.player} in ${v.room}` : 'no room'}</text>
		</g>
		{#each v.trunks as t, j (t.player)}
			{@const y = TOP + j * ROW}
			{@const p = peerOf(t.player)}
			<line class={['wire', { waiting: p?.channel.state !== 'open' }]} x1={switchR} y1={switchY + 22} x2="404" y2={y + 17} />
			<rect class="box" x="404" y={y} width="190" height="34" rx="4" />
			<text x="412" y={y + 14}>player{t.player}</text>
			<text class="small" x="412" y={y + 28}>{whereShort(p)}{p?.path?.rtt != null ? `, ${Math.round(p.path.rtt * 1000)} ms` : ''}</text>
			{#if rate[`p${t.player}`]}<text class="rate" x="382" y={y + 12} text-anchor="middle">{per(rate[`p${t.player}`])}</text>{/if}
		{/each}
	</svg>

	<details open>
		<summary>Machines on the switch: {v.machines.length}</summary>
		<table>
			<thead><tr><th>Name</th><th>Address</th><th>Runs</th><th>Out</th><th>In</th><th>Adapter</th></tr></thead>
			<tbody>
				{#each v.machines as m (m.address)}
					<tr class={{ me: m.address === self }}>
						<td><code>{hostName(m.address)}</code>{#if v.room}<br /><code>{hostName(roomAddress(m.address))}</code>{/if}</td>
						<td>{m.address}{#if v.room}<br />{roomAddress(m.address)}{/if}</td>
						<td>{#if m.page}<a href={m.page}>{m.title || m.id}</a>{:else}{m.title || m.id}{/if}<br /><span class="dim">since {ago(m.since)}</span></td>
						<td>{m.out.packets}<br /><span class="dim">{bytes(m.out.bytes)}</span></td>
						<td>{m.in.packets}<br /><span class="dim">{bytes(m.in.bytes)}</span></td>
						<td class="dim">
							{#if m.adapter}ARP {m.adapter.arp}, ping .1 {m.adapter.ping}, routed {m.adapter.routed}, dropped {m.adapter.dropped}{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="note">
			The switch routed {v.counts.routed}, sent {v.counts.sent} to other players, took {v.counts.received} from them, and
			dropped {v.counts.dropped}: too short, for no machine, or from a player not who they said.
		</p>
	</details>

	<details open>
		<summary>Players: {v.room ? `${v.trunks.length + 1} in ${v.room}` : 'not in a room'}</summary>
		{#if !v.room}
			<p class="note">This fleet is player 0 on its own. Its machines reach each other here; nobody else reaches them.</p>
		{:else}
			<table>
				<thead><tr><th>Player</th><th>Connection</th><th>Where, and the path</th><th>Trunk</th><th>Channel</th></tr></thead>
				<tbody>
					<tr class="me"><td><code>player{v.player}</code></td><td colspan="4">this fleet{v.uplink ? `, its uplink in ${v.uplink.page}` : ''}</td></tr>
					{#each v.trunks as t (t.player)}
						{@const p = peerOf(t.player)}
						<tr>
							<td><code>player{t.player}</code></td>
							<td>{p ? `${p.connection}, ICE ${p.ice}` : 'trunk up'}</td>
							<td>
								{#if p?.path}{p.where?.says ?? ''}{#if p.path.rtt != null}, {Math.round(p.path.rtt * 1000)} ms{/if}<br /><span class="dim">{pathSays(p.path)}</span>{:else}<span class="dim">choosing</span>{/if}
							</td>
							<td class="nowrap">out {t.out.packets}, {bytes(t.out.bytes)}<br />in {t.in.packets}, {bytes(t.in.bytes)}</td>
							<td class="dim">
								{#if p}
									<code>{p.channel.label}</code> {p.channel.state}, {p.channel.ordered ? 'ordered' : 'unordered'}, {p.channel.maxRetransmits === 0
										? 'no retransmits'
										: `${p.channel.maxRetransmits ?? 'reliable'}`}; {p.channel.messagesSent} sent, {p.channel.messagesReceived} received, {p.channel.buffered} B queued{p.channel.dropped
										? `, ${p.channel.dropped} dropped full`
										: ''}
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
		{#if v.uplink?.error}<p class="note">{v.uplink.error}</p>{/if}
	</details>

	<details open>
		<summary>Connections: {v.flows.length}</summary>
		{#if !v.flows.length}
			<p class="note">No packets have crossed the switch yet. Try <code>ping m1</code> or <code>rsh player1 who</code>.</p>
		{:else}
			<table>
				<thead><tr><th></th><th>From</th><th>To</th><th>Packets</th><th>Bytes</th><th>Last</th></tr></thead>
				<tbody>
					{#each shownFlows as f (flowKey(f))}
						{@const s = sides(f)}
						<tr>
							<td>{f.proto}{#if tcpState(f)}<br /><span class="dim">{tcpState(f)}</span>{/if}</td>
							<td><code>{endName(s.client)}</code></td>
							<td><code>{endName(s.server)}</code></td>
							<td>→ {s.up.packets}<br />← {s.down.packets}</td>
							<td>→ {bytes(s.up.bytes)}<br />← {bytes(s.down.bytes)}</td>
							<td>{per(rate[flowKey(f)]) || ago(f.last)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			{#if v.flows.length > 12}
				<button type="button" onclick={() => (allFlows = !allFlows)}>{allFlows ? 'The latest 12' : `All ${v.flows.length}`}</button>
			{/if}
			<p class="note">In this fleet's terms, both directions of a connection on one row, the newest first. The switch keeps the last 200.</p>
		{/if}
	</details>

	<details open>
		<summary>Streams</summary>
		<ul class="plain">
			{#each v.uplink?.peers ?? [] as p (p.player)}
				<li>Data: the <code>{p.channel.label}</code> channel to <code>player{p.player}</code>, IP packets, {p.channel.state}.</li>
			{/each}
			{#each media as m (`${m.player} ${m.mid}`)}
				<li>{m.kind === 'video' ? 'Video' : 'Audio'} with <code>player{m.player}</code>, {m.direction}.</li>
			{:else}
				<li>Video and audio: none yet. Screens and sound go to other players as X and the sound server's connections, inside the IP channel.</li>
			{/each}
		</ul>
	</details>

	<details>
		<summary>Configuration</summary>
		<dl>
			<dt>Inside every machine</dt>
			<dd>
				<code>192.168.60.2</code>/24{guest ? `, ${guest}` : ''}, Ethernet <code>8:0:20:0:0:1</code>, the same in every snapshot. Default route
				<code>192.168.60.1</code>.
			</dd>
			<dt>The router, <code>192.168.60.1</code></dt>
			<dd>
				Each machine's adapter, outside the guest, at Ethernet <code>2:60:0:0:0:1</code>. It answers ARP for every address the switch can
				reach, answers ping, and does 1:1 NAT: the guest's <code>.2</code> leaves as the machine's own address, with the IP, TCP and UDP checksums
				repaired.
			</dd>
			<dt>This fleet</dt>
			<dd>
				Machine <var>m</var> is <code>192.168.60.(10 + m)</code>, <code>m0</code> to <code>m15</code>, numbered by the switch as they join.
				{v.fleet ? `The fleet is ${v.fleet.replace(/^fleet-/, '')}, from fleet= in the address.` : 'The browser’s own fleet; fleet= in the address makes another.'}
			</dd>
			<dt>Other players</dt>
			<dd>
				Player <var>p</var>'s machine <var>m</var> is <code>10.0.p.(10 + m)</code>: <code>player1</code> is <code>10.0.1.10</code>,
				<code>m2.player1</code> is <code>10.0.1.12</code>. A packet for them leaves in their terms, from <code>10.0.{v.player}.(10 + m)</code> to
				<code>192.168.60.(10 + m)</code>, and theirs come in from <code>10.0.p.*</code> or are dropped.
			</dd>
			<dt>Trust</dt>
			<dd>Lab, 1993: wide open. <code>+</code> in <code>hosts.equiv</code> and <code>.rhosts</code>, root with no password, <code>xhost +</code>.</dd>
			{#if v.uplink}
				<dt>The room server</dt>
				<dd>
					<code>{v.uplink.server}</code>, {v.uplink.socket}: signaling only, the room's names and numbers and the WebRTC offers, answers and
					candidates. No packets.{#if v.uplink.tag} Its log calls this room <code>{v.uplink.tag}</code>.{/if}
				</dd>
				<dt>ICE servers</dt>
				<dd>{#each v.uplink.iceServers as u, i (u)}{i ? ', ' : ''}<code>{u}</code>{:else}none{/each}</dd>
				<dt>The channel to each player</dt>
				<dd>
					One WebRTC data channel, <code>ip</code>, negotiated as id 0, unordered with no retransmits, as Ethernet is. A packet that finds {bytes(
						v.uplink.queued
					)} already queued is dropped.
				</dd>
			{/if}
		</dl>
		{#if guest}
			<details>
				<summary><code>/etc/hosts</code>, {hosts.length} lines, the live ones marked</summary>
				<pre class="hosts">{#each hosts as [ip, names] (ip)}<span class={{ live: live.has(ip) }}>{`${ip.padEnd(16)}${names}\n`}</span>{/each}</pre>
			</details>
		{/if}
	</details>
{/if}

<style>
	.picture {
		width: 100%;
		max-width: 600px;
		font: 12px system-ui, sans-serif;
	}
	.picture text {
		fill: currentColor;
	}
	.picture .small,
	.picture .rate {
		font-size: 10px;
		opacity: 0.8;
	}
	.picture .rate {
		fill: #e8d89f;
	}
	.box,
	.switch,
	.server {
		fill: #0d1a0d;
		stroke: #4f9a50;
	}
	.box.me {
		stroke: #e8d89f;
		stroke-width: 2;
	}
	.switch {
		fill: #16301a;
	}
	.server {
		stroke-dasharray: 4 3;
	}
	.wire {
		stroke: #4f9a50;
		stroke-width: 2;
	}
	.wire.waiting {
		stroke: #b08a3a;
		stroke-dasharray: 5 4;
	}
	.signal {
		stroke: #4f9a50;
		stroke-dasharray: 3 4;
	}
	table {
		border-collapse: collapse;
		font-size: 0.9em;
		margin: 0.3rem 0;
	}
	th,
	td {
		text-align: left;
		vertical-align: top;
		padding: 0.15rem 0.6rem 0.15rem 0;
	}
	th {
		font-weight: normal;
		opacity: 0.7;
	}
	tr.me td:first-child code {
		color: #e8d89f;
	}
	.dim {
		opacity: 0.7;
	}
	.nowrap {
		white-space: nowrap;
	}
	.note {
		font-size: 0.9em;
		opacity: 0.85;
	}
	summary {
		cursor: pointer;
		margin: 0.4rem 0 0.2rem;
	}
	dl {
		font-size: 0.9em;
	}
	dt {
		margin-top: 0.4rem;
		opacity: 0.8;
	}
	dd {
		margin-left: 1rem;
	}
	ul.plain {
		margin: 0.2rem 0;
		padding-left: 1.2rem;
		font-size: 0.9em;
	}
	.hosts {
		font-size: 0.85em;
		line-height: 1.3;
	}
	.hosts .live {
		color: #e8d89f;
	}
</style>
