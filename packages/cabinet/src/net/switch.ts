// The switch (VIRTUAL-NETWORK.md, "Fleets, and the switch in the browser"): the fabric that
// connects machines' adapters in one browser. It routes IP packets between them by destination
// address; the adapters do the guests' NAT. This is the pure routing core, unit-tested in Node.
// In the page it lives in a SharedWorker (sparc-switch.js), where "deliver" crosses a
// MessageChannel to another worker; in a Node test the adapters are in the same process.
//
// In a room, every player's fleet is 192.168.60.0/24 to itself and 10.0.p.0/24 to the others,
// with the same host numbers. A packet for 10.0.p.h leaves on the trunk to player p's switch
// already in that switch's terms: from 10.0.me.s, to 192.168.60.h. So the receiver checks the
// source is the trunk's player and routes it as its own; a packet for 10.0.me.h turns around here.

import { Adapter, FLEET_BASE, rewriteAddress, type Ip4 } from "./adapter.js";

const key = (ip: Ip4): string => `${ip[0]}.${ip[1]}.${ip[2]}.${ip[3]}`;
const isFleet = (ip: Ip4): boolean => ip[0] === FLEET_BASE[0] && ip[1] === FLEET_BASE[1] && ip[2] === FLEET_BASE[2];
const isPlayer = (ip: Ip4): boolean => ip[0] === 10 && ip[1] === 0;
const fleetIp = (host: number): Ip4 => [FLEET_BASE[0], FLEET_BASE[1], FLEET_BASE[2], host];

/** Player p's machine with host number h: 10.0.p.h, so player1 is 10.0.1.10, their m0. */
export const playerIp = (p: number, host: number): Ip4 => [10, 0, p, host];

/**
 * What a machine's adapter may send to, from what the switch last told its worker: the fleet's
 * machines, this player's own addresses for them, and any other player in the room. Whether a
 * remote host is there is the remote switch's business, which drops what it cannot deliver.
 */
export function reachableIn(ip: Ip4, members: ReadonlySet<string>, player: number, players: ReadonlySet<number>): boolean {
	if (members.has(key(ip))) return true;
	if (!isPlayer(ip)) return false;
	if (ip[2] === player) return members.has(key(fleetIp(ip[3])));
	return players.has(ip[2]);
}

/**
 * A machine on the switch. In a Node test it is an Adapter in the same process; in the page it is
 * a MessagePort to a machine's worker, and `deliver` posts the packet across it (sparc-switch.js).
 */
export interface SwitchPort {
	address: Ip4;
	deliver(packet: Uint8Array): void;
}

export class Switch {
	private readonly ports = new Map<string, SwitchPort>();
	/** The link to each other player's switch: a WebRTC data channel in the page, a function in Node. */
	private readonly trunks = new Map<number, (packet: Uint8Array) => void>();
	/** This fleet's number in its room. Alone it is 0, as a room's host is. */
	player = 0;
	readonly counts = { routed: 0, dropped: 0, sent: 0, received: 0 };

	/** Adds a port at its address. */
	attachPort(port: SwitchPort): void {
		this.ports.set(key(port.address), port);
	}

	detachPort(port: SwitchPort): void {
		this.ports.delete(key(port.address));
	}

	/** Every machine's address, for the workers to proxy-ARP from. */
	members(): Ip4[] {
		return [...this.ports.values()].map((p) => p.address);
	}

	has(ip: Ip4): boolean {
		return this.ports.has(key(ip));
	}

	/** This player and every player with a trunk, in order. */
	players(): number[] {
		return [...new Set([this.player, ...this.trunks.keys()])].sort((a, b) => a - b);
	}

	/** Connects the trunk to player p, or with null takes it down. */
	setTrunk(p: number, send: ((packet: Uint8Array) => void) | null): void {
		if (send) this.trunks.set(p, send);
		else this.trunks.delete(p);
	}

	reachable(ip: Ip4): boolean {
		return reachableIn(ip, new Set(this.ports.keys()), this.player, new Set(this.players()));
	}

	/** Adds an adapter in this process (Node, tests) and wires its uplink and reachability to this switch. */
	attach(adapter: Adapter, address: Ip4 = adapter.address): void {
		adapter.address = address;
		this.attachPort({ address, deliver: (packet) => adapter.deliverPacket(packet) });
		adapter.uplink = (packet) => this.route(packet);
		adapter.reachable = (ip) => this.reachable(ip);
		adapter.player = () => this.player;
	}

	detach(adapter: Adapter): void {
		this.detachPort({ address: adapter.address, deliver: () => {} });
		adapter.uplink = () => {};
		adapter.reachable = () => false;
	}

	/** The next free fleet address, m0, m1, ...: 192.168.60.(10 + m). */
	nextAddress(): Ip4 {
		for (let m = 0; m < 240; m++) {
			const ip: Ip4 = [FLEET_BASE[0], FLEET_BASE[1], FLEET_BASE[2], FLEET_BASE[3] + m];
			if (!this.ports.has(key(ip))) return ip;
		}
		throw new Error("the fleet is full");
	}

	/** An IP packet from one of this fleet's machines goes to the machine or the player it is addressed to. */
	route(packet: Uint8Array): void {
		if (packet.length < 20) return void this.counts.dropped++;
		const dst: Ip4 = [packet[16]!, packet[17]!, packet[18]!, packet[19]!];
		if (isPlayer(dst)) return this.toPlayer(packet, dst[2], dst[3]);
		this.local(packet, dst);
	}

	/** A packet from player p's switch, in this fleet's terms: from 10.0.p.*, to one of these machines. */
	fromTrunk(p: number, packet: Uint8Array): void {
		if (packet.length < 20 || packet[12] !== 10 || packet[13] !== 0 || packet[14] !== p) return void this.counts.dropped++;
		const dst: Ip4 = [packet[16]!, packet[17]!, packet[18]!, packet[19]!];
		if (!isFleet(dst)) return void this.counts.dropped++;
		this.counts.received++;
		this.local(packet, dst);
	}

	private local(packet: Uint8Array, dst: Ip4): void {
		const port = this.ports.get(key(dst));
		if (!port) return void this.counts.dropped++;
		this.counts.routed++;
		port.deliver(packet);
	}

	/** From 192.168.60.s to 10.0.p.h becomes from 10.0.me.s to 192.168.60.h, then goes to p. */
	private toPlayer(packet: Uint8Array, p: number, host: number): void {
		const src: Ip4 = [packet[12]!, packet[13]!, packet[14]!, packet[15]!];
		if (!isFleet(src)) return void this.counts.dropped++;
		const trunk = p === this.player ? null : this.trunks.get(p);
		if (p !== this.player && !trunk) return void this.counts.dropped++;
		rewriteAddress(packet, 12, playerIp(this.player, src[3]));
		rewriteAddress(packet, 16, fleetIp(host));
		if (!trunk) return this.local(packet, fleetIp(host));
		this.counts.sent++;
		trunk(packet);
	}
}
