// The cabinet's adapter (VIRTUAL-NETWORK.md): what a machine's Ethernet card is plugged into,
// outside the guest. It is two things at once:
//   - the router at 192.168.60.1, answering ARP and ICMP echo for itself, and TFTP for names:
//     the machine's names on the network, which the guest cannot know; and, where the host
//     serves them (files), files from outside, for trying a change without making a disk; and
//     files the guest puts there, which it can get back (stored);
//   - a 1:1 NAT for the guest, which is always 192.168.60.2. Outgoing, it rewrites the source
//     to the machine's own fleet address and hands the IP packet to the switch; incoming, it
//     rewrites the destination back to .2 and gives the guest a frame.
// The switch (switch.ts) routes packets between machines' adapters by address. TCP for .1 goes
// to Titan's stack (tcp.ts), which connects to the guest and takes its connections.

import { Tcp, buildSegment, parseSegment, type Ip4 } from "./tcp.js";

export type { Ip4 };


export const GUEST_IP: Ip4 = [192, 168, 60, 2];
export const ROUTER_IP: Ip4 = [192, 168, 60, 1];
/** A fleet's first machine, m0; machine m is 192.168.60.(10 + m). */
export const FLEET_BASE: Ip4 = [192, 168, 60, 10];
/** Locally administered, so it is no maker's: the adapter's Ethernet address for every address it answers for. */
export const ROUTER_MAC = Uint8Array.of(0x02, 0x60, 0x00, 0x00, 0x00, 0x01);
/** Every guest's own Ethernet address (VIRTUAL-NETWORK.md): it does not matter, the network is routed. */
export const GUEST_MAC = Uint8Array.of(0x08, 0x00, 0x20, 0x00, 0x00, 0x01);

const ETH_ARP = 0x0806;
const ETH_IP = 0x0800;
const IP_ICMP = 1;
const IP_TCP = 6;
const IP_UDP = 17;
const TCP_FIN = 1;
const TCP_SYN = 2;
const TCP_RST = 4;
const TCP_ACK = 16;
/** The shortest frame on the wire, less its 4-byte CRC (the LANCE appends that, and strips it). */
const MIN_FRAME = 60;
const TFTP_PORT = 69;
const TFTP_BLOCK = 512;

/** What the adapter has seen, for the page's panels and the tests. */
export interface AdapterCounts {
	fromGuest: number;
	toGuest: number;
	arp: number;
	ping: number;
	tftp: number;
	routed: number;
	dropped: number;
}

/**
 * A machine's names on the network, the one it should call itself first (VIRTUAL-NETWORK.md,
 * "Mail"). Every snapshot is tumtum inside, so only the adapter knows them. They are the room's
 * names, the same to every machine in it: player p's m0 is player<p>, their machine m is
 * m<m>.player<p>, and to its own fleet it is also m<m>. Alone, a fleet is player 0.
 */
export function machineNames(address: Ip4, player: number): string[] {
	const m = address[3] - FLEET_BASE[3];
	return m === 0 ? [`player${player}`, "m0"] : [`m${m}.player${player}`, `m${m}`];
}

/**
 * A name as Titan's TCP reaches it, `a.b.c.d`, or null: Titan itself by `titan` or its address,
 * the guest by `tumtum`, `localhost` or its names in the room (machineNames), and dotted addresses
 * as they are. The room's other machines come when Titans route to each other.
 */
export function hostAddress(name: string, guestNames: string[]): string | null {
	const n = name.toLowerCase();
	if (/^\d+\.\d+\.\d+\.\d+$/.test(n)) return n;
	if (n === "titan" || n === "router") return ROUTER_IP.join(".");
	if (n === "tumtum" || n === "localhost" || guestNames.includes(n)) return GUEST_IP.join(".");
	return null;
}

/** The 16-bit ones' complement sum of RFC 1071, over bytes [start, end). */
export function checksum(b: Uint8Array, start: number, end: number): number {
	let sum = 0;
	for (let i = start; i < end; i += 2) sum += (b[i]! << 8) | (i + 1 < end ? b[i + 1]! : 0);
	while (sum > 0xffff) sum = (sum & 0xffff) + (sum >>> 16);
	return ~sum & 0xffff;
}

/** RFC 1624: a checksum with one 16-bit word changed from old to now, without re-summing the rest. */
function patch16(sum: number, old: number, now: number): number {
	let c = (~sum & 0xffff) + (~old & 0xffff) + now;
	while (c >>> 16) c = (c & 0xffff) + (c >>> 16);
	return ~c & 0xffff;
}

/** Rewrites an address in an IP packet (src at 12, dst at 16) and repairs the header and transport checksums. */
export function rewriteAddress(p: Uint8Array, at: number, ip: Ip4): void {
	const ihl = (p[0]! & 15) * 4;
	const proto = p[9]!;
	let tsum = -1;
	if (proto === IP_TCP) tsum = ihl + 16;
	else if (proto === IP_UDP && ((p[ihl + 6]! << 8) | p[ihl + 7]!) !== 0) tsum = ihl + 6;
	for (let w = 0; w < 4; w += 2) {
		const old = (p[at + w]! << 8) | p[at + w + 1]!;
		const now = (ip[w]! << 8) | ip[w + 1]!;
		if (old === now) continue;
		if (tsum >= 0 && tsum + 1 < p.length) {
			const c = patch16((p[tsum]! << 8) | p[tsum + 1]!, old, now);
			p[tsum] = c >> 8;
			p[tsum + 1] = c & 0xff;
		}
		p[at + w] = ip[w]!;
		p[at + w + 1] = ip[w + 1]!;
	}
	p[10] = p[11] = 0;
	const hc = checksum(p, 0, ihl);
	p[10] = hc >> 8;
	p[11] = hc & 0xff;
}

/** Netascii (RFC 764) on the wire: a newline is CR LF, and a CR alone is CR NUL. */
export function toNetascii(b: Uint8Array): Uint8Array {
	const out: number[] = [];
	for (const c of b) {
		if (c === 10) out.push(13, 10);
		else if (c === 13) out.push(13, 0);
		else out.push(c);
	}
	return Uint8Array.from(out);
}

export function fromNetascii(b: Uint8Array): Uint8Array {
	const out: number[] = [];
	for (let i = 0; i < b.length; i++) {
		const c = b[i]!;
		if (c === 13 && (b[i + 1] === 10 || b[i + 1] === 0)) {
			out.push(b[i + 1] === 10 ? 10 : 13);
			i++;
		} else out.push(c);
	}
	return Uint8Array.from(out);
}

function same(b: Uint8Array, at: number, ip: Ip4): boolean {
	return b[at] === ip[0] && b[at + 1] === ip[1] && b[at + 2] === ip[2] && b[at + 3] === ip[3];
}

function frame(length: number): Uint8Array {
	return new Uint8Array(Math.max(length, MIN_FRAME));
}

export class Adapter {
	/** This machine's own address on its fleet, 192.168.60.(10 + m). */
	address: Ip4;
	/** Where the adapter's frames for the guest go: the machine's card, after their time on the wire. */
	toGuest: (frame: Uint8Array) => void = () => {};
	/** IP packets for other machines (no Ethernet header): the switch routes them by destination. */
	uplink: (packet: Uint8Array) => void = () => {};
	/** Whether an address has a machine behind it: the switch's membership. The router, .1, is always reachable and not asked. */
	reachable: (ip: Ip4) => boolean = () => false;
	/**
	 * What the guest sends a player who has left: false, a reset, which ends the connection now;
	 * true, it is acknowledged and thrown away, so the guest's program neither waits nor gets an
	 * error. For Self, whose whole world can hang when a display is lost under it: the page has it
	 * drop the window first (VIRTUAL-NETWORK.md, "Self with several people").
	 */
	quiet = false;
	/** This fleet's player number in its room, from the switch: it names the machine. */
	player: () => number = () => 0;
	/** Files the host serves by TFTP besides names, by the name asked for; null is not found. */
	files: (name: string) => Uint8Array | null = () => null;
	/** Titan's own files, by name: what the guest puts by TFTP, which it can get back, and the web serves. */
	readonly stored = new Map<string, Uint8Array>();
	/** Told of each file the guest puts, once it is all there. */
	received: (name: string, bytes: Uint8Array) => void = () => {};
	/** TFTP reads under way, by the client's port: what is being sent, and the last block sent. */
	private readonly reads = new Map<number, { data: Uint8Array; block: number }>();
	/** TFTP writes under way, by the client's port: the name, the mode, the blocks so far. */
	private readonly writes = new Map<number, { name: string; netascii: boolean; chunks: Uint8Array[]; block: number }>();
	readonly counts: AdapterCounts = { fromGuest: 0, toGuest: 0, arp: 0, ping: 0, tftp: 0, routed: 0, dropped: 0 };
	/** Titan's TCP at the router's address: the guest is 192.168.60.2 to it. */
	readonly tcp: Tcp;

	constructor(address: Ip4 = FLEET_BASE) {
		this.address = address;
		this.tcp = new Tcp(ROUTER_IP, (p) => this.fromTitan(p));
	}

	/** An IP packet from Titan's stack, for the guest. */
	private fromTitan(p: Uint8Array): void {
		if (!same(p, 16, GUEST_IP)) return this.drop();
		const f = frame(14 + p.length);
		f.set(GUEST_MAC, 0);
		f.set(ROUTER_MAC, 6);
		f[12] = ETH_IP >> 8;
		f[13] = ETH_IP & 0xff;
		f.set(p, 14);
		this.send(f);
	}

	/** A frame the guest sent. */
	transmit(f: Uint8Array): void {
		this.counts.fromGuest++;
		if (f.length < 14) return this.drop();
		const type = (f[12]! << 8) | f[13]!;
		if (type === ETH_ARP) return this.arp(f);
		if (type === ETH_IP) return this.ip(f);
		this.drop();
	}

	/** An IP packet from the switch (no Ethernet header), addressed to this machine. */
	deliverPacket(packet: Uint8Array): void {
		if (packet.length < 20) return this.drop();
		const p = packet.slice();
		// 1:1 NAT in: the destination, this machine's fleet address, becomes the guest's .2.
		rewriteAddress(p, 16, GUEST_IP);
		const f = frame(14 + p.length);
		f.set(GUEST_MAC, 0);
		f.set(ROUTER_MAC, 6);
		f[12] = ETH_IP >> 8;
		f[13] = ETH_IP & 0xff;
		f.set(p, 14);
		this.counts.toGuest++;
		this.toGuest(f);
	}

	private drop(): void {
		this.counts.dropped++;
	}

	private send(f: Uint8Array): void {
		this.counts.toGuest++;
		this.toGuest(f);
	}

	/** ARP for the router, or proxy ARP for any machine the switch can reach, gets a made-up address. */
	private arp(f: Uint8Array): void {
		// Ethernet hardware (1), IPv4 (0x800), 6- and 4-byte addresses, a request (1).
		if (f.length < 42 || f[14] !== 0 || f[15] !== 1 || f[16] !== 8 || f[17] !== 0 || f[18] !== 6 || f[19] !== 4 || f[20] !== 0 || f[21] !== 1) return this.drop();
		const target: Ip4 = [f[38]!, f[39]!, f[40]!, f[41]!];
		if (!same(f, 38, ROUTER_IP) && !this.reachable(target)) return this.drop();
		const r = frame(42);
		r.set(f.subarray(6, 12), 0);
		r.set(ROUTER_MAC, 6);
		r.set(f.subarray(12, 20), 12);
		r[21] = 2;
		r.set(ROUTER_MAC, 22);
		r.set(target, 28);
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
		const dst: Ip4 = [f[30]!, f[31]!, f[32]!, f[33]!];
		if (same(f, 30, ROUTER_IP)) {
			if (f[23] === IP_ICMP) return this.echo(f, ihl, total);
			if (f[23] === IP_UDP) return this.tftp(f, ihl, total);
			if (f[23] === IP_TCP) return this.tcp.deliver(f.slice(14, 14 + total));
			return this.drop();
		}
		if (this.reachable(dst)) return this.route(f, ihl, total);
		if (dst[0] === 10 && dst[1] === 0 && f[23] === IP_TCP) return this.reset(f.slice(14, 14 + total));
		this.drop();
	}

	/**
	 * A TCP segment for a player's machine that is not in the room, their tab closed: a reset
	 * back, as that machine would send after a restart, so the guest's connection ends now rather
	 * than when its TCP gives up, minutes later. SimCity's X connection to a player who left is
	 * the one that matters: it hangs the game until it ends. With `quiet`, only a SYN is reset, and
	 * the rest is acknowledged.
	 */
	private reset(p: Uint8Array): void {
		this.drop();
		const s = parseSegment(p);
		if (!s || s.flags & TCP_RST) return;
		const acked = !!(s.flags & TCP_ACK);
		const length = s.data.length + (s.flags & TCP_SYN ? 1 : 0) + (s.flags & TCP_FIN ? 1 : 0);
		const hush = this.quiet && acked && !(s.flags & TCP_SYN);
		if (hush && !length) return;
		this.fromTitan(
			buildSegment({
				src: s.dst,
				dst: s.src,
				srcPort: s.dstPort,
				dstPort: s.srcPort,
				seq: acked ? s.ack : 0,
				ack: acked && !hush ? 0 : (s.seq + length) >>> 0,
				flags: hush ? TCP_ACK : acked ? TCP_RST : TCP_RST | TCP_ACK,
				window: hush ? 8192 : 0,
				data: new Uint8Array(0),
			}),
		);
	}

	/** 1:1 NAT out: the guest's .2 source becomes this machine's fleet address; the packet goes to the switch. */
	private route(f: Uint8Array, ihl: number, total: number): void {
		const p = f.slice(14, 14 + total);
		rewriteAddress(p, 12, this.address);
		this.counts.routed++;
		this.uplink(p);
	}

	/**
	 * TFTP (RFC 1350) at the router. Reads: names, the machine's names one to a line
	 * (machineNames), then what the guest has put (stored), then whatever files serves. A read is
	 * a request, then DATA blocks of 512 bytes, each ACKed, the short one last. Everything is on
	 * port 69: the client takes the port of the first DATA as the server's, and ACKs there. An
	 * ACK for the block before the last one sent asks for it again. A file not there is an error,
	 * as tftpd's would be. Writes: a request, ACK 0, then each DATA ACKed, the short one last; the
	 * file goes in stored, under its name as given. A block sent again is ACKed again. Netascii,
	 * SunOS tftp's mode unless told `binary`, is CR LF for a newline on the wire, both ways.
	 */
	private tftp(f: Uint8Array, ihl: number, total: number): void {
		const udp = 14 + ihl;
		const end = 14 + total;
		if (end - udp < 12 || ((f[udp + 2]! << 8) | f[udp + 3]!) !== TFTP_PORT) return this.drop();
		const port = (f[udp]! << 8) | f[udp + 1]!;
		const op = (f[udp + 8]! << 8) | f[udp + 9]!;
		if (op === 2) {
			const [name = "", mode = ""] = new TextDecoder("latin1").decode(f.subarray(udp + 10, end)).split("\0");
			if (!name) return this.tftpError(f, port, 2, "No name");
			this.reads.delete(port);
			this.writes.set(port, { name, netascii: mode.toLowerCase() === "netascii", chunks: [], block: 0 });
			return this.tftpAck(f, port, 0);
		}
		if (op === 3) {
			const w = this.writes.get(port);
			const n = (f[udp + 10]! << 8) | f[udp + 11]!;
			if (!w) return this.drop();
			if (n === (w.block & 0xffff)) return this.tftpAck(f, port, n);
			if (n !== ((w.block + 1) & 0xffff)) return this.drop();
			const chunk = f.slice(udp + 12, end);
			w.chunks.push(chunk);
			w.block++;
			this.tftpAck(f, port, n);
			if (chunk.length === TFTP_BLOCK) return;
			const whole = new Uint8Array(w.chunks.reduce((s, c) => s + c.length, 0));
			let at = 0;
			for (const c of w.chunks) {
				whole.set(c, at);
				at += c.length;
			}
			const bytes = w.netascii ? fromNetascii(whole) : whole;
			this.stored.set(w.name, bytes);
			w.chunks = [];
			this.received(w.name, bytes);
			return;
		}
		if (op === 4) {
			const read = this.reads.get(port);
			const acked = (f[udp + 10]! << 8) | f[udp + 11]!;
			if (!read) return this.drop();
			if (acked === (read.block & 0xffff)) {
				if (read.block * TFTP_BLOCK > read.data.length) return void this.reads.delete(port);
				read.block++;
			} else if (acked !== ((read.block - 1) & 0xffff)) return this.drop();
			return this.tftpData(f, port, read.data, read.block);
		}
		if (op !== 1) return this.drop();
		const fields = new TextDecoder().decode(f.subarray(udp + 10, end)).split("\0");
		const [file = "", mode = ""] = fields;
		let data = file === "names" ? new TextEncoder().encode(machineNames(this.address, this.player()).join("\n") + "\n") : (this.stored.get(file) ?? this.files(file));
		this.writes.delete(port);
		if (!data) {
			this.reads.delete(port);
			return this.tftpError(f, port, 1, "File not found");
		}
		if (mode.toLowerCase() === "netascii") data = toNetascii(data);
		this.reads.set(port, { data, block: 1 });
		this.tftpData(f, port, data, 1);
	}

	private tftpAck(f: Uint8Array, port: number, n: number): void {
		this.tftpSend(f, port, Uint8Array.of(0, 4, (n >> 8) & 0xff, n & 0xff));
	}

	private tftpError(f: Uint8Array, port: number, code: number, why: string): void {
		const msg = new TextEncoder().encode(`${why}\0`);
		const reply = new Uint8Array(4 + msg.length);
		reply.set([0, 5, 0, code]);
		reply.set(msg, 4);
		this.tftpSend(f, port, reply);
	}

	/** DATA block n (from 1) of data. */
	private tftpData(f: Uint8Array, port: number, data: Uint8Array, n: number): void {
		const chunk = data.subarray((n - 1) * TFTP_BLOCK, n * TFTP_BLOCK);
		const reply = new Uint8Array(4 + chunk.length);
		reply.set([0, 3, (n >> 8) & 0xff, n & 0xff]);
		reply.set(chunk, 4);
		this.tftpSend(f, port, reply);
	}

	/** A TFTP packet to the client that sent f, at its port. */
	private tftpSend(f: Uint8Array, port: number, reply: Uint8Array): void {
		const length = 8 + reply.length;
		const r = frame(14 + 20 + length);
		r.set(f.subarray(6, 12), 0);
		r.set(ROUTER_MAC, 6);
		r[12] = ETH_IP >> 8;
		r[13] = ETH_IP & 0xff;
		r.set([0x45, 0, (20 + length) >> 8, (20 + length) & 0xff, 0, 0, 0, 0, 64, IP_UDP, 0, 0], 14);
		r.set(ROUTER_IP, 26);
		r.set(f.subarray(26, 30), 30);
		const ipSum = checksum(r, 14, 34);
		r[24] = ipSum >> 8;
		r[25] = ipSum & 0xff;
		// From port 69, to the client's; a UDP checksum of 0 is none, which IPv4 allows.
		r.set([0, TFTP_PORT, port >> 8, port & 0xff, length >> 8, length & 0xff, 0, 0], 34);
		r.set(reply, 42);
		this.counts.tftp++;
		this.send(r);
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
