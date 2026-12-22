// The switch (VIRTUAL-NETWORK.md, "Fleets, and the switch in the browser"), as a SharedWorker: the
// one place a fleet's machines' adapters meet, in this tab and in others. The page names it by
// fleet (`fleet=` in the address, none by default), so one browser can hold two players' fleets.
// Each machine's worker connects through the page (SparcMachine.svelte bridges its dedicated
// worker's `net` messages to this port), joins to get a fleet address, and then its IP packets to
// other machines are routed here by destination and posted to that machine's worker.
//
// In a room, one tab of the fleet is its uplink (room-uplink.js): it holds the WebRTC data
// channels to the other players' browsers. It tells this switch the fleet's player number and
// which players' channels are open; packets for them go to it as `trunk`, and what arrives on
// the channels comes back as `trunk-in`.
//
// The routing is the cabinet's tested Switch (packages/cabinet/src/net/switch.ts); this file is
// only the glue that makes a MessagePort a switch port. Frames cross as transferred ArrayBuffers,
// so nothing is copied. The membership is pushed to every worker so their adapters can proxy-ARP
// for each other and know which players are in the room.
//
// Everything it knows is public to the fleet's pages: a port that sends `view-on` gets the whole
// view every second (NetworkPanel.svelte), the machines and what crossed each one's port, the
// trunks, every connection seen in the packets' headers, and the uplink's WebRTC statistics.
//
// Later: a direct MessageChannel between a pair of workers on their first frame, so same-tab
// traffic skips this worker entirely (the design's optimization).

import { Switch } from '@wwsff/cabinet/sparc';

const net = new Switch();
/** Every connected port, to push membership to. @type {Set<MessagePort>} */
const ports = new Set();
/** The uplink tab's port, while the fleet is in a room. @type {MessagePort | null} */
let uplink = null;
let room = '';
/** The names the other players chose, from the uplink, and this fleet's player's own, from its tabs. @type {Record<number, string>} */
let names = {};
let myName = '';
/** What the uplink last said about its room server and its WebRTC connections. @type {object | null} */
let uplinkInfo = null;
/** Ports that asked for the view. @type {Set<MessagePort>} */
const watchers = new Set();
/** @type {ReturnType<typeof setInterval> | 0} */
let viewTimer = 0;

/**
 * The machines whose game has called in, the longest there first. The first is the one that adds
 * the room's players to its game: with two games in a fleet, both asking would put two on every
 * player's screen. Which machine it is (m0, m1) doesn't matter, so other SPARCstations may be open.
 * @type {Map<MessagePort, string>}
 */
const games = new Map();

/** @typedef {{ packets: number, bytes: number }} Tally */
const tally = () => ({ packets: 0, bytes: 0 });
/** @param {Tally} t @param {Uint8Array} pkt */
const count = (t, pkt) => ((t.packets += 1), (t.bytes += pkt.length));

/**
 * The machines on the switch, by port: who they are, as their page said, and what crossed.
 * @type {Map<MessagePort, { address: number[], title: string, id: string, page: string, since: number, out: Tally, in: Tally, adapter: object | null }>}
 */
const machines = new Map();
/** Per player: what went out on the trunk and what came in. @type {Map<number, { out: Tally, in: Tally }>} */
const trunkTallies = new Map();
const trunkTally = (/** @type {number} */ p) => trunkTallies.get(p) ?? trunkTallies.set(p, { out: tally(), in: tally() }).get(p);

/**
 * Connections, as the packets' headers show them, in this fleet's terms: the two ends sorted, so
 * both directions of a TCP connection are one row.
 * @typedef {{ proto: string, a: string, b: string, ab: Tally, ba: Tally, flags: string, first: number, last: number }} Flow
 * @type {Map<string, Flow>}
 */
const flows = new Map();
const MAX_FLOWS = 200;
const PROTOS = /** @type {Record<number, string>} */ ({ 1: 'icmp', 6: 'tcp', 17: 'udp' });

/** @param {Uint8Array} pkt */
function observe(pkt) {
	if (pkt.length < 20) return;
	const ihl = (pkt[0] & 15) * 4;
	const n = pkt[9];
	const proto = PROTOS[n] ?? `ip ${n}`;
	const src = `${pkt[12]}.${pkt[13]}.${pkt[14]}.${pkt[15]}`;
	const dst = `${pkt[16]}.${pkt[17]}.${pkt[18]}.${pkt[19]}`;
	const ports = (n === 6 || n === 17) && pkt.length >= ihl + 4;
	const sp = ports ? (pkt[ihl] << 8) | pkt[ihl + 1] : -1;
	const dp = ports ? (pkt[ihl + 2] << 8) | pkt[ihl + 3] : -1;
	const s = sp >= 0 ? `${src}:${sp}` : src;
	const d = dp >= 0 ? `${dst}:${dp}` : dst;
	const key = s <= d ? `${proto} ${s} ${d}` : `${proto} ${d} ${s}`;
	const now = Date.now();
	let f = flows.get(key);
	if (!f) {
		f = { proto, a: s, b: d, ab: tally(), ba: tally(), flags: '', first: now, last: now };
		flows.set(key, f);
		if (flows.size > MAX_FLOWS) {
			const oldest = [...flows].sort(([, x], [, y]) => x.last - y.last)[0];
			if (oldest) flows.delete(oldest[0]);
		}
	}
	count(s === f.a ? f.ab : f.ba, pkt);
	f.last = now;
	if (n === 6 && pkt.length >= ihl + 14) {
		const fl = pkt[ihl + 13];
		for (const [bit, c] of /** @type {const} */ ([[2, 'S'], [1, 'F'], [4, 'R']])) if (fl & bit && !f.flags.includes(c)) f.flags += c;
	}
}

function state() {
	return { net: 'members', members: net.members(), player: net.player, players: net.players(), room, names: { ...names, [net.player]: myName }, game: [...games.values()][0] ?? '' };
}

function view() {
	return {
		net: 'view',
		at: Date.now(),
		fleet: globalThis.name ?? '',
		room,
		player: net.player,
		players: net.players(),
		counts: { ...net.counts },
		machines: [...machines.values()].map((m) => ({ ...m, address: m.address.join('.') })),
		trunks: net.players().filter((p) => p !== net.player).map((p) => ({ player: p, ...trunkTally(p) })),
		flows: [...flows.values()].sort((x, y) => y.last - x.last),
		uplink: uplinkInfo
	};
}

function broadcast() {
	const s = state();
	for (const p of ports) p.postMessage(s);
}

function pushView() {
	const v = view();
	for (const p of watchers) p.postMessage(v);
}

/** @param {MessagePort} port @param {boolean} on */
function watch(port, on) {
	if (on) watchers.add(port);
	else watchers.delete(port);
	if (watchers.size && !viewTimer) viewTimer = setInterval(pushView, 1000);
	if (!watchers.size && viewTimer) (clearInterval(viewTimer), (viewTimer = 0));
	if (on) port.postMessage(view());
}

/** @param {{ player: number, open: number[], room: string, names?: Record<number, string> }} r */
function setRoom(r) {
	for (const p of net.players()) if (p !== net.player) net.setTrunk(p, null);
	net.player = r.player;
	room = r.room;
	names = r.names ?? {};
	if (!room) uplinkInfo = null;
	for (const p of r.open) {
		if (p === r.player) continue;
		net.setTrunk(p, (pkt) => {
			count(trunkTally(p).out, pkt);
			uplink?.postMessage({ net: 'trunk', to: p, packet: pkt.buffer }, [pkt.buffer]);
		});
	}
	broadcast();
}

globalThis.onconnect = (e) => {
	const port = e.ports[0];
	ports.add(port);
	/** @type {import('@wwsff/cabinet/sparc').Ip4 | null} */
	let address = null;
	port.onmessage = (ev) => {
		const d = ev.data;
		if (d.net === 'join') {
			address = net.nextAddress();
			const m = { address: [...address], title: String(d.title ?? ''), id: String(d.id ?? ''), page: String(d.page ?? ''), since: Date.now(), out: tally(), in: tally(), adapter: null };
			machines.set(port, m);
			net.attachPort({
				address,
				deliver: (pkt) => {
					count(m.in, pkt);
					port.postMessage({ net: 'frame', packet: pkt.buffer }, [pkt.buffer]);
				}
			});
			port.postMessage({ ...state(), net: 'joined', address });
			broadcast();
		} else if (d.net === 'frame') {
			const pkt = new Uint8Array(d.packet);
			const m = machines.get(port);
			if (m) count(m.out, pkt);
			observe(pkt);
			net.route(pkt);
		} else if (d.net === 'game') {
			if (!address || !!d.on === games.has(port)) return;
			if (d.on) games.set(port, address.join('.'));
			else games.delete(port);
			broadcast();
		} else if (d.net === 'note') {
			// For the room server's log, which only the uplink's page can reach.
			uplink?.postMessage(d);
		} else if (d.net === 'adapter') {
			const m = machines.get(port);
			if (m) m.adapter = d.counts;
		} else if (d.net === 'watch') {
			port.postMessage(state());
		} else if (d.net === 'view-on' || d.net === 'view-off') {
			watch(port, d.net === 'view-on');
		} else if (d.net === 'room') {
			uplink = port;
			setRoom(d);
		} else if (d.net === 'name') {
			myName = String(d.name ?? '');
			uplink?.postMessage({ net: 'rename', name: myName });
			broadcast();
		} else if (d.net === 'uplink') {
			if (port === uplink) uplinkInfo = d.info;
		} else if (d.net === 'trunk-in') {
			if (port !== uplink) return;
			const pkt = new Uint8Array(d.packet);
			count(trunkTally(d.from).in, pkt);
			observe(pkt);
			net.fromTrunk(d.from, pkt);
		} else if (d.net === 'bye') {
			leave();
		}
	};
	function leave() {
		if (address) net.detachPort({ address, deliver: () => {} });
		machines.delete(port);
		games.delete(port);
		ports.delete(port);
		watch(port, false);
		address = null;
		if (port === uplink) {
			uplink = null;
			setRoom({ player: 0, open: [], room: '' });
		} else broadcast();
	}
	port.start();
};
