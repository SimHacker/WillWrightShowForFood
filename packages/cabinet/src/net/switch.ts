// The switch (VIRTUAL-NETWORK.md, "Fleets, and the switch in the browser"): the fabric that
// connects machines' adapters in one browser. It routes IP packets between them by destination
// address and nothing more; the adapters do the NAT. This is the pure routing core, unit-tested
// in Node. In the page it lives in a SharedWorker (sparc-switch.js), where "deliver" crosses a
// MessageChannel to another worker; in a Node test the adapters are in the same process.

import { Adapter, FLEET_BASE, type Ip4 } from "./adapter.js";

const key = (ip: Ip4): string => `${ip[0]}.${ip[1]}.${ip[2]}.${ip[3]}`;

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
	readonly counts = { routed: 0, dropped: 0 };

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

	/** Adds an adapter in this process (Node, tests) and wires its uplink and reachability to this switch. */
	attach(adapter: Adapter, address: Ip4 = adapter.address): void {
		adapter.address = address;
		this.attachPort({ address, deliver: (packet) => adapter.deliverPacket(packet) });
		adapter.uplink = (packet) => this.route(packet);
		adapter.reachable = (ip) => this.has(ip);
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

	/** An IP packet from one port goes to the port whose address is its destination. */
	route(packet: Uint8Array): void {
		if (packet.length < 20) return void this.counts.dropped++;
		const dst: Ip4 = [packet[16]!, packet[17]!, packet[18]!, packet[19]!];
		const port = this.ports.get(key(dst));
		if (!port) return void this.counts.dropped++;
		this.counts.routed++;
		port.deliver(packet);
	}
}
