// The cabinet's adapter (VIRTUAL-NETWORK.md): what a machine's Ethernet card is plugged into,
// outside the guest. For now only the router at 192.168.60.1: it answers ARP for that address and
// ping to it, and drops the rest. The switch, NAT and the router's services come after.

/** IPv4 addresses as four numbers. */
export type Ip4 = readonly [number, number, number, number];

export const GUEST_IP: Ip4 = [192, 168, 60, 2];
export const ROUTER_IP: Ip4 = [192, 168, 60, 1];
/** Locally administered, so it is no maker's: the adapter's Ethernet address for every address it answers for. */
export const ROUTER_MAC = Uint8Array.of(0x02, 0x60, 0x00, 0x00, 0x00, 0x01);

const ETH_ARP = 0x0806;
const ETH_IP = 0x0800;
const IP_ICMP = 1;
/** The shortest frame on the wire, less its 4-byte CRC (the LANCE appends that, and strips it). */
const MIN_FRAME = 60;

/** What the adapter has seen, for the page's panels and the tests. */
export interface AdapterCounts {
	fromGuest: number;
	toGuest: number;
	arp: number;
	ping: number;
	dropped: number;
}

/** The 16-bit ones' complement sum of RFC 1071, over bytes [start, end). */
export function checksum(b: Uint8Array, start: number, end: number): number {
	let sum = 0;
	for (let i = start; i < end; i += 2) sum += (b[i]! << 8) | (i + 1 < end ? b[i + 1]! : 0);
	while (sum > 0xffff) sum = (sum & 0xffff) + (sum >>> 16);
	return ~sum & 0xffff;
}

function same(b: Uint8Array, at: number, ip: Ip4): boolean {
	return b[at] === ip[0] && b[at + 1] === ip[1] && b[at + 2] === ip[2] && b[at + 3] === ip[3];
}

function frame(length: number): Uint8Array {
	return new Uint8Array(Math.max(length, MIN_FRAME));
}

export class Adapter {
	/** Where the adapter's frames for the guest go: the machine's card, after their time on the wire. */
	toGuest: (frame: Uint8Array) => void = () => {};
	readonly counts: AdapterCounts = { fromGuest: 0, toGuest: 0, arp: 0, ping: 0, dropped: 0 };

	/** A frame the guest sent. */
	transmit(f: Uint8Array): void {
		this.counts.fromGuest++;
		if (f.length < 14) return this.drop();
		const type = (f[12]! << 8) | f[13]!;
		if (type === ETH_ARP) return this.arp(f);
		if (type === ETH_IP) return this.ip(f);
		this.drop();
	}

	private drop(): void {
		this.counts.dropped++;
	}

	private send(f: Uint8Array): void {
		this.counts.toGuest++;
		this.toGuest(f);
	}

	/** An ARP request for the router gets the router's Ethernet address. */
	private arp(f: Uint8Array): void {
		// Ethernet hardware (1), IPv4 (0x800), 6- and 4-byte addresses, a request (1).
		if (f.length < 42 || f[14] !== 0 || f[15] !== 1 || f[16] !== 8 || f[17] !== 0 || f[18] !== 6 || f[19] !== 4 || f[20] !== 0 || f[21] !== 1) return this.drop();
		if (!same(f, 38, ROUTER_IP)) return this.drop();
		const r = frame(42);
		r.set(f.subarray(6, 12), 0);
		r.set(ROUTER_MAC, 6);
		r.set(f.subarray(12, 20), 12);
		r[21] = 2;
		r.set(ROUTER_MAC, 22);
		r.set(ROUTER_IP, 28);
		r.set(f.subarray(22, 32), 32);
		this.counts.arp++;
		this.send(r);
	}

	private ip(f: Uint8Array): void {
		if (f.length < 34 || f[14]! >> 4 !== 4) return this.drop();
		const ihl = (f[14]! & 15) * 4;
		const total = (f[16]! << 8) | f[17]!;
		if (ihl < 20 || total < ihl || 14 + total > f.length) return this.drop();
		if (checksum(f, 14, 14 + ihl) !== 0) return this.drop();
		// Fragments are not reassembled.
		if (((f[20]! << 8) | f[21]!) & 0x3fff) return this.drop();
		if (f[23] === IP_ICMP && same(f, 30, ROUTER_IP)) return this.echo(f, ihl, total);
		this.drop();
	}

	/** An ICMP echo request to the router comes back as its reply. */
	private echo(f: Uint8Array, ihl: number, total: number): void {
		const icmp = 14 + ihl;
		const end = 14 + total;
		if (end - icmp < 8 || f[icmp] !== 8 || checksum(f, icmp, end) !== 0) return this.drop();
		const r = frame(end);
		r.set(f.subarray(0, end));
		r.set(f.subarray(6, 12), 0);
		r.set(ROUTER_MAC, 6);
		r[22] = 64;
		r.set(f.subarray(30, 34), 26);
		r.set(f.subarray(26, 30), 30);
		r[24] = r[25] = 0;
		const ipSum = checksum(r, 14, icmp);
		r[24] = ipSum >> 8;
		r[25] = ipSum & 0xff;
		r[icmp] = 0;
		r[icmp + 2] = r[icmp + 3] = 0;
		const icmpSum = checksum(r, icmp, end);
		r[icmp + 2] = icmpSum >> 8;
		r[icmp + 3] = icmpSum & 0xff;
		this.counts.ping++;
		this.send(r);
	}
}
