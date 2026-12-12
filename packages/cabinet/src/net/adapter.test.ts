import { strict as assert } from "node:assert";
import { test } from "node:test";
import { Am7990 } from "../sparc/am7990.js";
import { SS1, Sun4c } from "../sparc/sun4c.js";
import { Adapter, GUEST_IP, ROUTER_IP, ROUTER_MAC, checksum, type Ip4 } from "./adapter.js";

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
	assert.deepEqual(net.counts, { fromGuest: 2, toGuest: 1, arp: 1, ping: 0, dropped: 1 });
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
