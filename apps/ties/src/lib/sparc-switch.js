// The switch (VIRTUAL-NETWORK.md, "Fleets, and the switch in the browser"), as a SharedWorker for
// the origin: the one place every machine's adapter meets, in this tab and in others. Each
// machine's worker connects through the page (SparcMachine.svelte bridges its dedicated worker's
// `net` messages to this port), joins to get a fleet address, and then its IP packets to other
// machines are routed here by destination and posted to that machine's worker.
//
// The routing is the cabinet's tested Switch (packages/cabinet/src/net/switch.ts); this file is
// only the glue that makes a MessagePort a switch port. Frames cross as transferred ArrayBuffers,
// so nothing is copied. A machine's number is given here as it joins, m0, m1, ...; the membership
// is pushed to every worker so their adapters can proxy-ARP for each other.
//
// Later: a direct MessageChannel between a pair of workers on their first frame, so same-tab
// traffic skips this worker entirely (the design's optimization); and fleets and a room, once
// more than one player shares a switch.

import { Switch } from '@wwsff/cabinet/sparc';

const net = new Switch();
/** Every connected worker's port, to push membership to. @type {Set<MessagePort>} */
const ports = new Set();

function broadcastMembers() {
	const members = net.members();
	for (const p of ports) p.postMessage({ net: 'members', members });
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
			net.attachPort({ address, deliver: (pkt) => port.postMessage({ net: 'frame', packet: pkt.buffer }, [pkt.buffer]) });
			port.postMessage({ net: 'joined', address, members: net.members() });
			broadcastMembers();
		} else if (d.net === 'frame') {
			net.route(new Uint8Array(d.packet));
		} else if (d.net === 'bye') {
			leave();
		}
	};
	function leave() {
		if (address) net.detachPort({ address, deliver: () => {} });
		ports.delete(port);
		address = null;
		broadcastMembers();
	}
	port.start();
};
