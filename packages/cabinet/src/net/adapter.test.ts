import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Am7990 } from "../sparc/am7990.js";
import { SS1, Sun4c } from "../sparc/sun4c.js";
import { Adapter, FLEET_BASE, GUEST_IP, GUEST_MAC as ADAPTER_GUEST_MAC, ROUTER_IP, ROUTER_MAC, checksum, type Ip4 } from "./adapter.js";
import { Switch } from "./switch.js";
import { buildSegment, parseSegment } from "./tcp.js";

const GUEST_MAC = [0x08, 0x20, 0x00, 0x0a, 0x01, 0x02];

function arpRequest(target: Ip4): Uint8Array {
	const f = new Uint8Array(60);
	f.fill(0xff, 0, 6);
	f.set(GUEST_MAC, 6);
	f.set([0x08, 0x06, 0, 1, 0x08, 0, 6, 4, 0, 1], 12);
	f.set(GUEST_MAC, 22);
	f.set(GUEST_IP, 28);
	f.set(target, 38);
	return f;
}

/** What SunOS's ping sends: an echo request with an identifier, a sequence number and 56 bytes. */
function echoRequest(to: Ip4, payload = 56): Uint8Array {
	const total = 20 + 8 + payload;
	const f = new Uint8Array(14 + total);
	f.set(ROUTER_MAC, 0);
	f.set(GUEST_MAC, 6);
	f.set([0x08, 0x00, 0x45, 0, total >> 8, total & 0xff, 0x12, 0x34, 0, 0, 255, 1], 12);
	f.set(GUEST_IP, 26);
	f.set(to, 30);
	const ip = checksum(f, 14, 34);
	f[24] = ip >> 8;
	f[25] = ip & 0xff;
	f.set([8, 0, 0, 0, 0x05, 0x39, 0, 7], 34);
	for (let i = 0; i < payload; i++) f[42 + i] = i;
	const icmp = checksum(f, 34, f.length);
	f[36] = icmp >> 8;
	f[37] = icmp & 0xff;
	return f;
}

test("adapter: ARP for the router gets its address; for anyone else, nothing", () => {
	const net = new Adapter();
	const got: Uint8Array[] = [];
	net.toGuest = (f) => got.push(f);
	net.transmit(arpRequest(ROUTER_IP));
	assert.equal(got.length, 1);
	const r = got[0]!;
	assert.equal(r.length, 60);
	assert.deepEqual([...r.subarray(0, 6)], GUEST_MAC);
	assert.deepEqual([...r.subarray(6, 12)], [...ROUTER_MAC]);
	assert.deepEqual([...r.subarray(12, 22)], [0x08, 0x06, 0, 1, 0x08, 0, 6, 4, 0, 2]);
	assert.deepEqual([...r.subarray(22, 28)], [...ROUTER_MAC]);
	assert.deepEqual([...r.subarray(28, 32)], [...ROUTER_IP]);
	assert.deepEqual([...r.subarray(32, 38)], GUEST_MAC);
	assert.deepEqual([...r.subarray(38, 42)], [...GUEST_IP]);
	net.transmit(arpRequest([192, 168, 60, 5]));
	assert.equal(got.length, 1);
	assert.deepEqual(net.counts, { fromGuest: 2, toGuest: 1, arp: 1, ping: 0, tftp: 0, routed: 0, dropped: 1 });
});

test("adapter: ping to the router comes back with the addresses swapped and both checksums right", () => {
	const net = new Adapter();
	const got: Uint8Array[] = [];
	net.toGuest = (f) => got.push(f);
	const q = echoRequest(ROUTER_IP);
	net.transmit(q);
	assert.equal(got.length, 1);
	const r = got[0]!;
	assert.equal(r.length, q.length);
	assert.deepEqual([...r.subarray(0, 6)], GUEST_MAC);
	assert.deepEqual([...r.subarray(26, 30)], [...ROUTER_IP]);
	assert.deepEqual([...r.subarray(30, 34)], [...GUEST_IP]);
	assert.equal(checksum(r, 14, 34), 0, "IP header");
	assert.equal(r[34], 0, "echo reply");
	assert.equal(checksum(r, 34, r.length), 0, "ICMP");
	assert.deepEqual([...r.subarray(38)], [...q.subarray(38)], "identifier, sequence and data");
	// A short ping is padded to the shortest frame.
	net.transmit(echoRequest(ROUTER_IP, 0));
	assert.equal(got[1]!.length, 60);
	assert.equal(checksum(got[1]!, 34, 42), 0);
	// To someone else, with a bad checksum, or not ICMP: dropped.
	net.transmit(echoRequest([192, 168, 60, 5]));
	const bad = echoRequest(ROUTER_IP);
	bad[50]! ^= 1;
	net.transmit(bad);
	const udp = echoRequest(ROUTER_IP);
	udp[23] = 17;
	net.transmit(udp);
	assert.equal(got.length, 2);
	assert.equal(net.counts.dropped, 3);
});

test("adapter: a LANCE's ARP request out of its transmit ring, the reply into its receive ring", () => {
	const mem = new Uint16Array(0x8000);
	const lance = new Am7990({ read16: (a) => mem[(a >>> 1) & 0x7fff]!, write16: (a, d) => (mem[(a >>> 1) & 0x7fff] = d) });
	const put = (a: number, ...w: number[]): void => w.forEach((v, i) => (mem[(a >>> 1) + i] = v));
	const ib = 0x100;
	const rx = 0x200;
	const tx = 0x300;
	put(ib, 0, 0x2008, 0x0a00, 0x0201, 0, 0, 0, 0, rx, 0x0000, tx, 0x0000);
	put(rx, 0x1000, 0x8000, -1536 & 0xffff, 0);
	const q = arpRequest(ROUTER_IP);
	for (let i = 0; i < q.length; i += 2) mem[(0x2000 + i) >>> 1] = (q[i]! << 8) | q[i + 1]!;
	put(tx, 0x2000, 0x8300, -q.length & 0xffff, 0);
	const net = new Adapter();
	const wire: Uint8Array[] = [];
	net.toGuest = (f) => wire.push(f);
	lance.onTransmit = (f) => net.transmit(f);
	lance.write(1, 1);
	lance.write(0, ib);
	lance.write(1, 2);
	lance.write(0, 0);
	lance.write(1, 0);
	lance.write(0, 0x41);
	lance.write(0, 0x0142);
	assert.equal(net.counts.arp, 1);
	assert.ok(lance.receive(wire[0]!));
	assert.equal(mem[(rx >>> 1) + 1]! & 0x8300, 0x0300, "STP and ENP, owned by the host");
	assert.equal(mem[(rx >>> 1) + 3], 64);
	const byte = (a: number): number => (a & 1 ? mem[a >>> 1]! & 0xff : mem[a >>> 1]! >>> 8);
	assert.deepEqual([0x1016, 0x1017, 0x1018, 0x1019, 0x101a, 0x101b].map(byte), [...ROUTER_MAC], "the router's address, as the sender");
});

/** An ICMP echo (type 8 request, 0 reply) from one address to another, as a guest's Ethernet frame. */
function icmpFrame(type: number, src: Ip4, dst: Ip4, payload = 56): Uint8Array {
	const total = 20 + 8 + payload;
	const f = new Uint8Array(14 + total);
	f.set(ROUTER_MAC, 0);
	f.set(GUEST_MAC, 6);
	f.set([0x08, 0x00, 0x45, 0, total >> 8, total & 0xff, 0x12, 0x34, 0, 0, 255, 1], 12);
	f.set(src, 26);
	f.set(dst, 30);
	const ip = checksum(f, 14, 34);
	f[24] = ip >> 8;
	f[25] = ip & 0xff;
	f.set([type, 0, 0, 0, 0x05, 0x39, 0, 7], 34);
	for (let i = 0; i < payload; i++) f[42 + i] = i;
	const icmp = checksum(f, 34, f.length);
	f[36] = icmp >> 8;
	f[37] = icmp & 0xff;
	return f;
}

/** True if a TCP segment's checksum is right for the given addresses (RFC 793 pseudo-header). */
function tcpOk(p: Uint8Array, src: Ip4, dst: Ip4): boolean {
	const ihl = (p[0]! & 15) * 4;
	const total = (p[2]! << 8) | p[3]!;
	const tcp = p.subarray(ihl, total);
	const pseudo = new Uint8Array(12 + tcp.length + (tcp.length & 1));
	pseudo.set(src, 0);
	pseudo.set(dst, 4);
	pseudo[9] = 6;
	pseudo[10] = tcp.length >> 8;
	pseudo[11] = tcp.length & 0xff;
	pseudo.set(tcp, 12);
	return checksum(pseudo, 0, pseudo.length) === 0;
}

test("switch: m0 pings m1, the request reaches m1's guest and the reply reaches m0's, NAT and checksums right", () => {
	const net = new Switch();
	const m0 = new Adapter();
	const m1 = new Adapter();
	const g0: Uint8Array[] = [];
	const g1: Uint8Array[] = [];
	m0.toGuest = (f) => g0.push(f);
	m1.toGuest = (f) => g1.push(f);
	net.attach(m0, FLEET_BASE); // 192.168.60.10
	net.attach(m1, [192, 168, 60, 11]);

	// m0's guest (always .2) pings m1, which its /etc/hosts calls .11.
	m0.transmit(icmpFrame(8, GUEST_IP, [192, 168, 60, 11]));
	assert.equal(m0.counts.routed, 1, "m0 routed one packet to the switch");
	assert.equal(net.counts.routed, 1);
	assert.equal(g1.length, 1, "it reached m1's guest");
	const req = g1[0]!;
	assert.deepEqual([...req.subarray(26, 30)], [192, 168, 60, 10], "source is m0's fleet address .10");
	assert.deepEqual([...req.subarray(30, 34)], [...GUEST_IP], "destination rewritten to the guest's .2");
	assert.deepEqual([...req.subarray(0, 6)], [...ADAPTER_GUEST_MAC], "addressed to the guest");
	assert.equal(checksum(req, 14, 34), 0, "IP header checksum");
	assert.equal(checksum(req, 34, req.length), 0, "ICMP checksum unchanged and valid");
	assert.equal(req[34], 8, "still an echo request");

	// m1's guest replies (from .2) to .10; it should come back to m0's guest as from .11.
	m1.transmit(icmpFrame(0, GUEST_IP, [192, 168, 60, 10]));
	assert.equal(g0.length, 1);
	const rep = g0[0]!;
	assert.deepEqual([...rep.subarray(26, 30)], [192, 168, 60, 11], "reply's source is m1, .11");
	assert.deepEqual([...rep.subarray(30, 34)], [...GUEST_IP], "destination back to .2");
	assert.equal(checksum(rep, 14, 34), 0);
	assert.equal(rep[34], 0, "echo reply");

	// Nobody is at .12: proxy ARP declines, and a packet to it is dropped.
	m0.transmit(icmpFrame(8, GUEST_IP, [192, 168, 60, 12]));
	assert.equal(m0.counts.dropped, 1, "unreachable, so dropped before the switch");
	assert.equal(net.counts.routed, 2);
});

test("switch: NAT rewrites a TCP segment's checksum so it still validates (what SimCity needs)", () => {
	const net = new Switch();
	const m0 = new Adapter();
	const m1 = new Adapter();
	let out: Uint8Array | null = null;
	m1.toGuest = (f) => (out = f);
	net.attach(m0, FLEET_BASE);
	net.attach(m1, [192, 168, 60, 11]);

	// A SYN from m0's guest (.2) to m1 (.11), checksummed for .2 as the source.
	const total = 20 + 20;
	const f = new Uint8Array(14 + total);
	f.set(ROUTER_MAC, 0);
	f.set(GUEST_MAC, 6);
	f.set([0x08, 0x00, 0x45, 0, total >> 8, total & 0xff, 0x45, 0x67, 0x40, 0, 64, 6], 12);
	f.set(GUEST_IP, 26);
	f.set([192, 168, 60, 11], 30);
	const ip = checksum(f, 14, 34);
	f[24] = ip >> 8;
	f[25] = ip & 0xff;
	f.set([0x90, 0x00, 0x00, 0x15, 0, 0, 0x30, 0x39, 0, 0, 0, 0, 0x50, 0x02, 0x20, 0x00], 34);
	// The TCP checksum, over the pseudo-header, so it starts out valid for .2 as the source.
	const pseudo = new Uint8Array(12 + 20);
	pseudo.set(GUEST_IP, 0);
	pseudo.set([192, 168, 60, 11], 4);
	pseudo[9] = 6;
	pseudo[11] = 20;
	pseudo.set(f.subarray(34, 54), 12);
	const tc = checksum(pseudo, 0, pseudo.length);
	f[50] = tc >> 8;
	f[51] = tc & 0xff;
	assert.ok(tcpOk(f.subarray(14), GUEST_IP, [192, 168, 60, 11]), "built with a valid checksum");

	m0.transmit(f);
	assert.ok(out, "reached m1's guest");
	const p = (out as unknown as Uint8Array).subarray(14);
	assert.deepEqual([...p.subarray(12, 16)], [192, 168, 60, 10], "source NATed to .10");
	assert.deepEqual([...p.subarray(16, 20)], [...GUEST_IP], "destination back to .2");
	assert.ok(tcpOk(p, [192, 168, 60, 10], GUEST_IP), "TCP checksum repaired for the new source");
});

/** Two players' fleets, each with an m0 and an m1, and their switches joined by a trunk both ways. */
function room() {
	const sw = [new Switch(), new Switch()];
	const guests: Uint8Array[][] = [[], [], [], []];
	const machines = [0, 1].flatMap((p) =>
		[0, 1].map((m) => {
			const a = new Adapter();
			a.toGuest = (f) => guests[p * 2 + m]!.push(f);
			sw[p]!.attach(a, [192, 168, 60, 10 + m]);
			return a;
		}),
	);
	sw[0]!.player = 0;
	sw[1]!.player = 1;
	sw[0]!.setTrunk(1, (packet) => sw[1]!.fromTrunk(0, packet));
	sw[1]!.setTrunk(0, (packet) => sw[0]!.fromTrunk(1, packet));
	return { sw, machines, guests };
}

test("room: player 0's m0 pings player1, and the reply comes back as from player1, checksums right", () => {
	const { sw, machines, guests } = room();
	machines[0]!.transmit(icmpFrame(8, GUEST_IP, [10, 0, 1, 10]));
	assert.equal(sw[0]!.counts.sent, 1);
	assert.equal(sw[1]!.counts.received, 1);
	assert.equal(guests[2]!.length, 1, "it reached player 1's m0");
	const req = guests[2]![0]!;
	assert.deepEqual([...req.subarray(26, 30)], [10, 0, 0, 10], "from player0's m0, 10.0.0.10");
	assert.deepEqual([...req.subarray(30, 34)], [...GUEST_IP]);
	assert.equal(checksum(req, 14, 34), 0);
	assert.equal(checksum(req, 34, req.length), 0);

	machines[2]!.transmit(icmpFrame(0, GUEST_IP, [10, 0, 0, 10]));
	assert.equal(guests[0]!.length, 1, "the reply reached player 0's m0");
	const rep = guests[0]![0]!;
	assert.deepEqual([...rep.subarray(26, 30)], [10, 0, 1, 10], "from player1");
	assert.equal(checksum(rep, 14, 34), 0);
	assert.equal(rep[34], 0);

	// m2.player1 is not there: player 0's side sends it, player 1's switch drops it.
	machines[0]!.transmit(icmpFrame(8, GUEST_IP, [10, 0, 1, 12]));
	assert.equal(sw[1]!.counts.dropped, 1);
	// Player 2 is not in the room: dropped before the switch.
	machines[0]!.transmit(icmpFrame(8, GUEST_IP, [10, 0, 2, 10]));
	assert.equal(machines[0]!.counts.dropped, 1);
});

test("room: a player's own address turns around in its switch, from its own player address", () => {
	const { sw, machines, guests } = room();
	machines[0]!.transmit(icmpFrame(8, GUEST_IP, [10, 0, 0, 11]));
	assert.equal(sw[0]!.counts.sent, 0, "nothing on the trunk");
	assert.equal(guests[1]!.length, 1, "m1 got it");
	assert.deepEqual([...guests[1]![0]!.subarray(26, 30)], [10, 0, 0, 10], "from m0.player0, so the reply comes back this way");
});

test("room: a trunk's packet must come from that trunk's player", () => {
	const { sw, guests } = room();
	const p = icmpFrame(8, [10, 0, 5, 10], [192, 168, 60, 10]).slice(14);
	sw[1]!.fromTrunk(0, p);
	assert.equal(guests[2]!.length, 0);
	assert.equal(sw[1]!.counts.dropped, 1);
});

test("room: a TCP segment to another player still validates after both rewrites", () => {
	const { machines, guests } = room();
	const total = 40;
	const f = new Uint8Array(14 + total);
	f.set(ROUTER_MAC, 0);
	f.set(GUEST_MAC, 6);
	f.set([0x08, 0x00, 0x45, 0, total >> 8, total & 0xff, 0x45, 0x67, 0x40, 0, 64, 6], 12);
	f.set(GUEST_IP, 26);
	f.set([10, 0, 1, 10], 30);
	const ip = checksum(f, 14, 34);
	f[24] = ip >> 8;
	f[25] = ip & 0xff;
	f.set([0x90, 0x00, 0x17, 0x70, 0, 0, 0x30, 0x39, 0, 0, 0, 0, 0x50, 0x02, 0x20, 0x00], 34);
	const pseudo = new Uint8Array(12 + 20);
	pseudo.set(GUEST_IP, 0);
	pseudo.set([10, 0, 1, 10], 4);
	pseudo[9] = 6;
	pseudo[11] = 20;
	pseudo.set(f.subarray(34, 54), 12);
	const tc = checksum(pseudo, 0, pseudo.length);
	f[50] = tc >> 8;
	f[51] = tc & 0xff;
	machines[0]!.transmit(f);
	assert.equal(guests[2]!.length, 1);
	const p = guests[2]![0]!.subarray(14);
	assert.ok(tcpOk(p, [10, 0, 0, 10], GUEST_IP), "valid for 10.0.0.10 to .2");
});

/** What SunOS's tftp sends to read a file: a request from a port of its own, with no UDP checksum. */
function tftpRequest(file: string, mode: string, port = 1033): Uint8Array {
	return tftpPacket(new TextEncoder().encode(`\0\x01${file}\0${mode}\0`), port);
}

function tftpAck(block: number, port = 1033): Uint8Array {
	return tftpPacket(Uint8Array.of(0, 4, block >> 8, block & 0xff), port);
}

function tftpPacket(body: Uint8Array, port: number): Uint8Array {
	const total = 20 + 8 + body.length;
	const f = new Uint8Array(Math.max(60, 14 + total));
	f.set(ROUTER_MAC, 0);
	f.set(GUEST_MAC, 6);
	f.set([0x08, 0x00, 0x45, 0, total >> 8, total & 0xff, 0, 9, 0, 0, 30, 17], 12);
	f.set(GUEST_IP, 26);
	f.set(ROUTER_IP, 30);
	const ip = checksum(f, 14, 34);
	f[24] = ip >> 8;
	f[25] = ip & 0xff;
	f.set([port >> 8, port & 0xff, 0, 69, (8 + body.length) >> 8, (8 + body.length) & 0xff, 0, 0], 34);
	f.set(body, 42);
	return f;
}

test("adapter: TFTP names at the router are the machine's names in its room", () => {
	const read = (net: Adapter, file: string, mode = "octet") => {
		const got: Uint8Array[] = [];
		net.toGuest = (r) => got.push(r);
		net.transmit(tftpRequest(file, mode));
		assert.equal(got.length, 1);
		const r = got[0]!;
		assert.equal(checksum(r, 14, 34), 0);
		assert.deepEqual([...r.subarray(26, 30)], [...ROUTER_IP]);
		assert.deepEqual([...r.subarray(30, 34)], [...GUEST_IP]);
		assert.deepEqual([...r.subarray(34, 38)], [0, 69, 1033 >> 8, 1033 & 0xff]);
		const length = (r[38]! << 8) | r[39]!;
		return { op: r[43]!, block: r[45]!, text: new TextDecoder().decode(r.subarray(46, 34 + length)) };
	};
	const alone = new Adapter();
	assert.deepEqual(read(alone, "names"), { op: 3, block: 1, text: "player0\nm0\n" });
	const sw = new Switch();
	sw.player = 3;
	const m2 = new Adapter();
	sw.attach(m2, [192, 168, 60, 12]);
	assert.deepEqual(read(m2, "names", "netascii"), { op: 3, block: 1, text: "m2.player3\r\nm2\r\n" });
	assert.equal(read(m2, "passwd").op, 5);
	assert.equal(m2.counts.tftp, 2);
});

test("adapter: TFTP files the host serves come in 512-byte blocks, each on its ACK", () => {
	const net = new Adapter();
	const big = Uint8Array.from({ length: 1300 }, (_, i) => i & 0xff);
	const even = new Uint8Array(1024).fill(7);
	net.files = (name) => (name === "big" ? big : name === "even" ? even : null);
	const got: Uint8Array[] = [];
	net.toGuest = (r) => got.push(r);
	const last = () => {
		const r = got.at(-1)!;
		const length = (r[38]! << 8) | r[39]!;
		return { op: r[43]!, block: (r[44]! << 8) | r[45]!, data: r.slice(46, 34 + length) };
	};
	net.transmit(tftpRequest("big", "octet"));
	assert.deepEqual([last().op, last().block, last().data.length], [3, 1, 512]);
	net.transmit(tftpAck(1));
	assert.deepEqual([last().block, last().data.length], [2, 512]);
	// Block 2 lost: the client's ACK 1 again gets it again.
	net.transmit(tftpAck(1));
	assert.deepEqual([last().block, last().data.length], [2, 512]);
	net.transmit(tftpAck(2));
	assert.deepEqual([last().block, [...last().data]], [3, [...big.subarray(1024)]]);
	const sent = got.length;
	net.transmit(tftpAck(3));
	assert.equal(got.length, sent);
	// A file of whole blocks ends with an empty one.
	net.transmit(tftpRequest("even", "octet", 1040));
	net.transmit(tftpAck(1, 1040));
	net.transmit(tftpAck(2, 1040));
	assert.deepEqual([last().block, last().data.length], [3, 0]);
	net.transmit(tftpRequest("missing", "octet"));
	assert.equal(last().op, 5);
});

test("adapter: TFTP put from the guest, each block ACKed, kept, and got back as it was", () => {
	const net = new Adapter();
	const got: Uint8Array[] = [];
	net.toGuest = (r) => got.push(r);
	const heard: string[] = [];
	net.received = (name, bytes) => heard.push(`${name} ${bytes.length}`);
	const last = () => {
		const r = got.at(-1)!;
		const length = (r[38]! << 8) | r[39]!;
		return { op: r[43]!, block: (r[44]! << 8) | r[45]!, data: r.slice(46, 34 + length) };
	};
	const data = (n: number, bytes: Uint8Array, port = 1050) => tftpPacket(Uint8Array.of(0, 3, n >> 8, n & 0xff, ...bytes), port);
	const file = Uint8Array.from({ length: 700 }, (_, i) => (i * 7) & 0xff);
	net.transmit(tftpPacket(new TextEncoder().encode("\0\x02city.cty\0octet\0"), 1050));
	assert.deepEqual([last().op, last().block], [4, 0]);
	net.transmit(data(1, file.subarray(0, 512)));
	assert.deepEqual([last().op, last().block], [4, 1]);
	// Our ACK 1 lost: block 1 again is ACKed again, and kept once.
	net.transmit(data(1, file.subarray(0, 512)));
	assert.deepEqual([last().op, last().block], [4, 1]);
	net.transmit(data(2, file.subarray(512)));
	assert.deepEqual([last().op, last().block], [4, 2]);
	assert.deepEqual(heard, ["city.cty 700"]);
	assert.deepEqual([...net.stored.get("city.cty")!], [...file]);
	net.transmit(tftpRequest("city.cty", "octet", 1051));
	assert.deepEqual([last().block, last().data.length], [1, 512]);
	// Netascii: CR LF on the wire is a newline, CR NUL a CR.
	net.transmit(tftpPacket(new TextEncoder().encode("\0\x02note\0netascii\0"), 1052));
	net.transmit(data(1, new TextEncoder().encode("one\r\ntwo\r\0\r\n"), 1052));
	assert.equal(new TextDecoder().decode(net.stored.get("note")), "one\ntwo\r\n");
	net.transmit(tftpRequest("note", "netascii", 1053));
	assert.equal(new TextDecoder().decode(last().data), "one\r\ntwo\r\0\r\n");
});

test("Sun4c: a frame from the network arrives after its time on the wire, not at once", () => {
	const m = new Sun4c({ model: SS1, rom: new Uint8Array(4), epoch: 0 });
	const arrived: number[] = [];
	m.lance.receive = () => (arrived.push(m.cpu.cycles), true);
	const net = new Adapter();
	net.toGuest = (f) => m.receiveFrame(f);
	m.plug(net);
	m.lance.onTransmit(arpRequest(ROUTER_IP));
	assert.equal(net.counts.arp, 1);
	assert.equal(arrived.length, 0);
	// 60 bytes and the preamble, CRC and gap: 672 bits, 67.2 µs at 10 Mbit/s.
	const due = Math.ceil((672 * SS1.clock) / 10_000_000);
	const run = (m as unknown as { runEvents(now: number): void }).runEvents.bind(m);
	run(due - 1);
	assert.equal(arrived.length, 0);
	run(due);
	assert.equal(arrived.length, 1);
});

test("a TCP segment for a player not in the room is reset, as a restarted machine would", () => {
	const a = new Adapter();
	const back: Uint8Array[] = [];
	a.toGuest = (f) => back.push(f);
	const player2: Ip4 = [10, 0, 2, 10];
	const send = (flags: number, seq: number, ack: number, data = new Uint8Array(0), to: Ip4 = player2) => {
		const p = buildSegment({ src: GUEST_IP, dst: to, srcPort: 1032, dstPort: 6000, seq, ack, flags, window: 4096, data });
		const f = new Uint8Array(14 + p.length);
		f.set(ROUTER_MAC, 0);
		f.set(GUEST_MAC, 6);
		f[12] = 0x08;
		f.set(p, 14);
		a.transmit(f);
	};

	send(2, 1000, 0);
	const r1 = parseSegment(back[0]!.subarray(14));
	assert.ok(r1, "a SYN is answered with a segment whose checksums are right");
	assert.deepEqual([r1.src, r1.dst, r1.srcPort, r1.dstPort], [player2, GUEST_IP, 6000, 1032]);
	assert.equal(r1.flags, 4 | 16, "RST ACK");
	assert.equal(r1.ack, 1001, "acking the SYN");

	send(16 | 8, 5000, 7000, new Uint8Array(100));
	const r2 = parseSegment(back[1]!.subarray(14));
	assert.equal(r2?.flags, 4, "data on a connection gets a bare RST");
	assert.equal(r2?.seq, 7000, "at the sequence number the guest acked");

	send(4, 5100, 0);
	assert.equal(back.length, 2, "a reset is not answered");
	send(2, 1, 0, new Uint8Array(0), [8, 8, 8, 8]);
	assert.equal(back.length, 2, "nor is an address beyond the room");

	a.quiet = true;
	send(16 | 8, 6000, 7000, new Uint8Array(100));
	const r3 = parseSegment(back[2]!.subarray(14));
	assert.deepEqual([r3?.flags, r3?.seq, r3?.ack, r3?.window], [16, 7000, 6100, 8192], "quiet: data is acknowledged and thrown away");
	send(16, 6100, 7000);
	assert.equal(back.length, 3, "quiet: an ACK alone is not answered");
	send(2, 1000, 0);
	assert.equal(parseSegment(back[3]!.subarray(14))?.flags, 4 | 16, "quiet: a new connection is still refused");
});
