// A fleet's uplink to its room (packages/cabinet/VIRTUAL-NETWORK.md): the one tab of a browser
// that holds the WebRTC data channels to the other players' browsers, chosen with
// navigator.locks, so a second tab of the same fleet waits and takes over if the first closes.
// A worker cannot hold an RTCPeerConnection, so this lives in a page.
//
// It meets the others through the room server (apps/rooms): joins the room by name, gets its
// player number, and trades offers, answers and ICE candidates with each player through it.
// The player who joins later makes the offer. Each pair has one data channel, unordered and
// with no retransmission, as Ethernet is: a lost packet is the guests' TCP's business.
//
// To the fleet's switch (sparc-switch.js) it says the player number and whose channels are
// open; the switch sends it each packet for another player, already in that player's terms,
// and it hands what arrives back to the switch, which checks the source. Every two seconds it
// tells the switch everything it knows, the room server's socket and each connection's WebRTC
// statistics, for the network panel (NetworkPanel.svelte). Each change in another player, their
// arriving, saying who they are, a connection, ICE or channel state, the path ICE chose, their
// leaving, goes to the browser's console: a line, and under it everything known about them.

/** A packet waits on a channel with this much already queued: past it, it is dropped, as a full wire would. */
const QUEUED = 1 << 20;

/** This browser's own id, the same in all its tabs and windows; another profile or browser has its own. */
function browserId() {
	try {
		let id = localStorage.getItem('room-browser');
		if (!id) localStorage.setItem('room-browser', (id = crypto.randomUUID()));
		return id;
	} catch {
		return '';
	}
}

/**
 * A token two browsers on one computer share: a hash of the platform, the screen and the time
 * zone, so nothing readable leaves the page. Two computers alike in all of them look like one.
 */
async function deviceToken() {
	try {
		const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const text = [navigator.platform, screen.width, screen.height, devicePixelRatio, tz].join('|');
		const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
		return [...hash.subarray(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
	} catch {
		return '';
	}
}

/**
 * Where the other player is, as near as the two browsers can tell: the path ICE chose, what the
 * other said of itself (its browser and device), whether the two share a public address, and the
 * round trip. The panel shows `says`; `kind` is browser, computer, local, internet or relay.
 * @param {{ browser: string, device: string }} me
 * @param {{ about: { browser?: string, device?: string } | null, remotePublic: Set<string> }} p
 * @param {Set<string>} mine this browser's public addresses
 * @param {{ local: any, remote: any, rtt: number | null } | null} path
 */
export function placeOf(me, p, mine, path) {
	if (!path) return { kind: '', says: 'not connected yet' };
	const types = [path.local?.type, path.remote?.type];
	const direct = types.every((t) => t === 'host');
	const shared = [...p.remotePublic].some((ip) => mine.has(ip));
	const ms = path.rtt == null ? null : path.rtt * 1000;
	const net = path.local?.network;
	const also = [path.local?.protocol === 'tcp' ? 'over TCP, as UDP is blocked' : '', net === 'vpn' ? 'through a VPN' : net === 'cellular' ? 'over mobile data' : net === 'wifi' ? 'over Wi-Fi here' : ''].filter(Boolean);
	const tail = also.length ? `, ${also.join(', ')}` : '';
	if (types.includes('relay')) return { kind: 'relay', says: `through a TURN relay${path.local?.relay ? ` (${path.local.relay})` : ''}${tail}` };
	if (p.about?.browser && p.about.browser === me.browser) return { kind: 'browser', says: `in this browser, another tab or window${tail}` };
	if (direct && p.about?.device && p.about.device === me.device) return { kind: 'computer', says: `on this computer, in another browser${tail}` };
	if (direct || shared) return { kind: 'local', says: `on this local network${direct ? '' : ', through its router'}${tail}` };
	const far =
		ms == null ? 'across the internet' : ms < 15 ? 'nearby, across the internet' : ms < 60 ? 'in this region' : ms < 150 ? 'across a continent' : 'long haul, across an ocean';
	return { kind: 'internet', says: `${far}${tail}` };
}

/**
 * `fleet` names the switch, its build as well as its name: a tab left open from an older build has
 * a switch of its own, and an uplink keyed by the name alone would wait on its lock for good.
 * `relay` sends everything through the room server's TURN relay, so the other players never learn
 * this player's address (nor the relay theirs, beyond what TURN must). `page` and `build` say in
 * the room server's log which page this is.
 * @param {{ room: string, port: MessagePort, fleet?: string, server?: string, name?: string, host?: boolean, relay?: boolean, page?: string, build?: string, onstate?: (s: RoomState) => void }} o
 * @returns {(() => void) & { rename: (name: string) => void }} stops it; `rename` tells the others a new name
 *
 * @typedef {{ room: string, player: number, players: { player: number, name: string, state: string }[], server: string, error: string }} RoomState
 */
export function startUplink(o) {
	const server = o.server ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/rooms/ws`;
	let stopped = false;
	/** @type {(() => void) | null} */
	let release = null;
	/** @type {RoomState} */
	const st = { room: o.room, player: -1, players: [], server, error: '' };
	/** @type {Map<number, { pc: RTCPeerConnection, dc: RTCDataChannel, ice: RTCIceCandidateInit[], ready: boolean, sent: number, bytesSent: number, received: number, bytesReceived: number, dropped: number, about: { browser?: string, device?: string, name?: string } | null, remotePublic: Set<string>, since: number, why: string }>} */
	const peers = new Map();
	/** What this browser tells each player about itself: for placeOf, and the name its player chose. */
	const me = { browser: browserId(), device: '', name: playerName(o.name ?? '') };
	const meReady = deviceToken().then((d) => (me.device = d));
	/** This browser's public addresses, from its server-reflexive candidates. @type {Set<string>} */
	const mine = new Set();
	/** @type {WebSocket | null} */
	let ws = null;
	/** @type {RTCIceServer[]} */
	let iceServers = [];
	let retry = 1000;
	/** What the room server's log calls this room, whose name it never writes; '' from a server that takes no notes. */
	let tag = '';

	const show = () =>
		o.onstate?.({ ...st, players: [...peers].map(([player, p]) => ({ player, name: p.about?.name ?? '', state: p.dc.readyState === 'open' ? 'open' : p.pc.connectionState })) });
	const tell = () =>
		o.port.postMessage({
			net: 'room',
			room: st.player >= 0 ? o.room : '',
			player: Math.max(st.player, 0),
			open: [...peers].filter(([, p]) => p.dc.readyState === 'open').map(([n]) => n),
			names: Object.fromEntries([...peers].map(([n, p]) => [n, p.about?.name ?? '']))
		});
	/** @param {object} m */
	const signal = (m) => ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify(m));

	/** A change in player n, to the console: what happened, then all that is known of them. @param {number} n @param {string} what */
	async function logPlayer(n, what) {
		const p = peers.get(n);
		if (!p) return;
		const r = await peerReport(n);
		const rtt = r.path?.rtt == null ? '' : `, ${(r.path.rtt * 1000).toFixed(1)} ms round trip`;
		const route = r.path ? `, ${r.path.local?.type ?? '?'} to ${r.path.remote?.type ?? '?'} over ${r.path.local?.protocol ?? '?'}` : '';
		console.groupCollapsed(`room ${o.room}: player${n} ${what}. ${r.where.says}; connection ${r.connection}, ICE ${r.ice}, channel ${r.channel.state}${route}${rtt}`);
		console.log({
			player: n,
			name: p.about?.name || `player${n}`,
			chosenName: !!p.about?.name,
			room: o.room,
			me: `player${st.player}`,
			inRoomFor: `${((Date.now() - p.since) / 1000).toFixed(0)} s`,
			came: p.why,
			where: r.where,
			browser: p.about?.browser || 'not said yet',
			sameBrowser: !!p.about?.browser && p.about.browser === me.browser,
			device: p.about?.device || 'not said yet',
			sameDevice: !!p.about?.device && p.about.device === me.device,
			theirPublicAddresses: [...p.remotePublic],
			myPublicAddresses: [...mine],
			connection: r.connection,
			ice: r.ice,
			signaling: p.pc.signalingState,
			gathering: p.pc.iceGatheringState,
			path: r.path,
			channel: r.channel,
			media: r.media,
			server,
			iceServers: iceServers.flatMap((i) => i.urls)
		});
		console.groupEnd();
	}

	/**
	 * A line for the room server's log (apps/rooms/log.mjs lists what may be said), so a game that
	 * won't start can be looked into from there. Notes, not chatter: once for each thing that happens.
	 * @param {{ what: string, player?: number, [k: string]: unknown }} n
	 */
	function note(n) {
		if (tag && ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ ...n, type: 'note' }));
	}

	o.port.onmessage = (e) => {
		const d = e.data;
		if (d.net === 'note') {
			const { net: _, ...n } = d;
			const about = n.what === 'waiting' ? peers.get(n.player) : null;
			return note(about ? { ...n, channel: about.dc.readyState, packets: about.received } : n);
		}
		if (d.net === 'rename') {
			const n = playerName(String(d.name ?? ''));
			if (n === me.name) return;
			me.name = n;
			for (const k of peers.keys()) signal({ type: 'signal', to: k, data: { about: me } });
			return;
		}
		if (d.net !== 'trunk') return;
		const p = peers.get(d.to);
		if (!p || p.dc.readyState !== 'open') return;
		if (p.dc.bufferedAmount < QUEUED) {
			p.dc.send(d.packet);
			p.sent++;
			p.bytesSent += d.packet.byteLength;
		} else p.dropped++;
	};
	o.port.start();

	/** @param {number} n @param {boolean} offer */
	function peer(n, offer) {
		const pc = new RTCPeerConnection({ iceServers, iceTransportPolicy: o.relay ? 'relay' : 'all' });
		const dc = pc.createDataChannel('ip', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 });
		dc.binaryType = 'arraybuffer';
		const p = {
			pc,
			dc,
			ice: /** @type {RTCIceCandidateInit[]} */ ([]),
			ready: false,
			sent: 0,
			bytesSent: 0,
			received: 0,
			bytesReceived: 0,
			dropped: 0,
			about: /** @type {{ browser?: string, device?: string, name?: string } | null} */ (null),
			remotePublic: /** @type {Set<string>} */ (new Set()),
			since: Date.now(),
			why: offer ? 'was in the room when this player joined' : 'joined after this player'
		};
		peers.set(n, p);
		logPlayer(n, offer ? 'is in the room' : 'came into the room');
		meReady.then(() => signal({ type: 'signal', to: n, data: { about: me } }));
		dc.onopen = dc.onclose = () => (tell(), show(), logPlayer(n, `channel ${dc.readyState}`));
		dc.addEventListener('open', () =>
			peerReport(n).then(({ path }) => note({ what: 'channel', state: 'open', player: n, path: path ? `${path.local?.type}/${path.remote?.type}` : '', ms: path?.rtt == null ? undefined : path.rtt * 1000 })).catch(() => {})
		);
		pc.oniceconnectionstatechange = () => logPlayer(n, `ICE ${pc.iceConnectionState}`);
		pc.sctp?.transport.iceTransport.addEventListener('selectedcandidatepairchange', () => logPlayer(n, 'took a new path'));
		dc.onmessage = (e) => {
			p.received++;
			p.bytesReceived += e.data.byteLength;
			o.port.postMessage({ net: 'trunk-in', from: n, packet: e.data }, [e.data]);
		};
		pc.onicecandidate = (e) => {
			if (!e.candidate) return;
			if (e.candidate.type === 'srflx' && e.candidate.address) mine.add(e.candidate.address);
			signal({ type: 'signal', to: n, data: { candidate: e.candidate.toJSON() } });
		};
		pc.onconnectionstatechange = () => {
			show();
			logPlayer(n, `connection ${pc.connectionState}`);
			if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') note({ what: 'channel', state: pc.connectionState, player: n });
			if (pc.connectionState === 'failed') pc.restartIce();
		};
		if (offer)
			pc.createOffer()
				.then((d) => pc.setLocalDescription(d))
				.then(() => signal({ type: 'signal', to: n, data: { description: pc.localDescription?.toJSON() } }))
				.catch((err) => ((st.error = String(err)), show()));
		show();
		return p;
	}

	/** @param {number} n @param {string} [why] */
	function drop(n, why) {
		const p = peers.get(n);
		if (!p) return;
		if (why) console.info(`room ${o.room}: player${n} ${why}, after ${((Date.now() - p.since) / 1000).toFixed(0)} s; it was ${p.about?.browser === me.browser ? 'in this browser' : p.about?.device === me.device ? 'on this computer' : 'elsewhere'}, and sent ${p.received} packets (${p.bytesReceived} bytes), took ${p.sent} (${p.bytesSent} bytes), dropped ${p.dropped}`);
		peers.delete(n);
		p.dc.close();
		p.pc.close();
		tell();
		show();
	}

	/** @param {number} from @param {any} data */
	async function onSignal(from, data) {
		const p = peers.get(from) ?? peer(from, false);
		if (data.about) {
			const was = p.about?.name;
			p.about = { browser: String(data.about.browser ?? ''), device: String(data.about.device ?? ''), name: playerName(String(data.about.name ?? '')) };
			tell();
			show();
			return void logPlayer(from, was === undefined ? 'said who they are' : was !== p.about.name ? `is now called ${p.about.name || `player${from}`}` : 'said who they are again');
		}
		if (data.candidate?.candidate) {
			try {
				const c = new RTCIceCandidate(data.candidate);
				if (c.type === 'srflx' && c.address) p.remotePublic.add(c.address);
			} catch {
				// An unreadable candidate still goes to ICE, which decides.
			}
		}
		try {
			if (data.description) {
				await p.pc.setRemoteDescription(data.description);
				p.ready = true;
				for (const c of p.ice.splice(0)) await p.pc.addIceCandidate(c);
				if (data.description.type === 'offer') {
					await p.pc.setLocalDescription(await p.pc.createAnswer());
					signal({ type: 'signal', to: from, data: { description: p.pc.localDescription?.toJSON() } });
				}
			} else if (data.candidate) {
				if (p.ready) await p.pc.addIceCandidate(data.candidate);
				else p.ice.push(data.candidate);
			}
		} catch (err) {
			st.error = String(err);
			show();
		}
	}

	/** One connection's statistics: the path ICE chose, its round trip, and what crossed the channel. @param {number} player */
	async function peerReport(player) {
		const p = /** @type {NonNullable<ReturnType<typeof peers.get>>} */ (peers.get(player));
		/** @type {RTCStatsReport | null} */
		const s = await p.pc.getStats().catch(() => null);
		/** @type {any} */
		let pair = null;
		s?.forEach((r) => {
			if (r.type === 'transport' && r.selectedCandidatePairId) pair = s.get(r.selectedCandidatePairId) ?? pair;
			if (!pair && r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r;
		});
		/** @param {string} id */
		const end = (id) => {
			const c = s?.get(id);
			return c ? { type: c.candidateType, protocol: c.protocol, relay: c.relayProtocol ?? '', network: c.networkType ?? '' } : null;
		};
		const path = pair ? { local: end(pair.localCandidateId), remote: end(pair.remoteCandidateId), rtt: pair.currentRoundTripTime ?? null } : null;
		return {
			player,
			connection: p.pc.connectionState,
			ice: p.pc.iceConnectionState,
			path,
			where: placeOf(me, p, mine, path),
			channel: {
				label: p.dc.label,
				id: p.dc.id,
				ordered: p.dc.ordered,
				maxRetransmits: p.dc.maxRetransmits,
				state: p.dc.readyState,
				buffered: p.dc.bufferedAmount,
				messagesSent: p.sent,
				messagesReceived: p.received,
				bytesSent: p.bytesSent,
				bytesReceived: p.bytesReceived,
				dropped: p.dropped
			},
			media: p.pc.getTransceivers().map((t) => ({ kind: t.receiver.track.kind, direction: t.currentDirection ?? t.direction, mid: t.mid }))
		};
	}

	async function report() {
		const list = await Promise.all([...peers.keys()].map(peerReport));
		o.port.postMessage({
			net: 'uplink',
			info: {
				page: location.pathname,
				server,
				socket: ws ? ['connecting', 'open', 'closing', 'closed'][ws.readyState] : 'none',
				room: o.room,
				tag,
				player: st.player,
				iceServers: iceServers.flatMap((i) => i.urls),
				queued: QUEUED,
				error: st.error,
				peers: list
			}
		});
	}

	function connect() {
		if (stopped) return;
		ws = new WebSocket(server);
		ws.onopen = () => {
			retry = 1000;
			st.error = '';
			ws?.send(JSON.stringify({ type: 'join', room: o.room, host: !!o.host, page: o.page, build: o.build }));
		};
		ws.onmessage = (e) => {
			const m = JSON.parse(String(e.data));
			if (m.type === 'welcome') {
				st.player = m.player;
				tag = m.tag ?? '';
				iceServers = m.iceServers ?? [];
				if (o.relay && !iceServers.some((s) => s.username)) st.error = 'Relay only was asked for, and this room server has no TURN relay, so no player can be reached.';
				console.info(`room ${o.room}: this tab is player${m.player}, with ${m.players.length - 1} other${m.players.length === 2 ? '' : 's'} there${m.players.length > 1 ? `: ${m.players.filter((/** @type {number} */ x) => x !== m.player).map((/** @type {number} */ x) => `player${x}`).join(', ')}` : ''}; room server ${server}${tag ? `, whose log calls this room ${tag}` : ''}`);
				for (const n of m.players) if (n !== m.player) peer(n, true);
				tell();
				show();
			} else if (m.type === 'signal') onSignal(m.from, m.data);
			else if (m.type === 'left') drop(m.player, 'left the room');
			else if (m.type === 'error') ((st.error = m.error), show());
		};
		ws.onclose = () => {
			for (const n of [...peers.keys()]) drop(n, 'is cut off: the room server went away');
			st.player = -1;
			tell();
			if (stopped) return;
			st.error = 'The room server went away; trying again.';
			show();
			setTimeout(connect, retry);
			retry = Math.min(retry * 2, 30_000);
		};
	}

	navigator.locks
		.request(`room-uplink:${o.fleet ?? ''}`, () => {
			if (stopped) return;
			connect();
			const timer = setInterval(report, 2000);
			return new Promise((resolve) => (release = () => (clearInterval(timer), resolve(undefined))));
		})
		.catch((err) => ((st.error = String(err)), show()));
	show();

	const stop = () => {
		stopped = true;
		ws?.close();
		for (const n of [...peers.keys()]) drop(n);
		o.port.postMessage({ net: 'bye' });
		o.port.close();
		release?.();
	};
	/** A new name for this player, from any tab of the fleet: the switch keeps it and hands it to the tab holding the uplink, which tells every other player. @param {string} name */
	stop.rename = (name) => o.port.postMessage({ net: 'name', name: playerName(name) });
	return stop;
}

/** A name a player chose, as SimCity and the others are given it: printable ASCII, 24 characters at most. @param {string} name */
export function playerName(name) {
	return name.replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}

/**
 * A room's name: an Amsterdam bridge and eight random letters and digits, about 40 bits. A join
 * shows who is in a room, and the room server lets an address try 30 a minute, so finding a room
 * by trying names would take one address a hundred thousand years.
 */
export function roomName() {
	const bridges = ['magere-brug', 'blauwbrug', 'hoge-sluis', 'torontobrug'];
	const a = 'abcdefghjkmnpqrstuvwxyz23456789';
	const r = crypto.getRandomValues(new Uint32Array(9));
	return `${bridges[r[0] % bridges.length]}-${[...r.slice(1)].map((b) => a[b % a.length]).join('')}`;
}
