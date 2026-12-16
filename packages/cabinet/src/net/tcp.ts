/**
 * Titan's TCP (VIRTUAL-NETWORK.md, "Titan on the network"): the inet stack, on IP packets with
 * no Ethernet header. Small on purpose, for a wire that loses nothing but a full queue:
 *
 * - opens and listens; in-order data, a segment out of order is dropped and ACKed again;
 * - go-back-N retransmission on a timer, doubling, giving up after `tries`;
 * - the peer's MSS (from its SYN) and window respected, a fixed window of our own, a probe when
 *   the peer's window is shut; no congestion control, no urgent data (taken inline);
 * - `close` sends FIN after what was written and keeps reading, as `shutdown(fd, 1)`; the
 *   peer's FIN closes this side too; no TIME_WAIT;
 * - a connection to its own address is a pair in memory, no packets.
 */
import { Hearers, type Conn, type Stack } from "./stack.js";

/** IPv4 addresses as four numbers. */
export type Ip4 = readonly [number, number, number, number];

const PROTO_TCP = 6;
const FIN = 1;
const SYN = 2;
const RST = 4;
const PSH = 8;
const ACK = 16;
const WINDOW = 16384;
const OUR_MSS = 1460;
const EPHEMERAL = 49152;

export type TcpOptions = {
	/** The first retransmission's wait, in ms; it doubles. */
	rto?: number;
	/** Retransmissions before giving up. */
	tries?: number;
};

export type Segment = {
	src: Ip4;
	dst: Ip4;
	srcPort: number;
	dstPort: number;
	seq: number;
	ack: number;
	flags: number;
	window: number;
	mss?: number | undefined;
	data: Uint8Array;
};

/** A segment as a line: who to whom, flags, sequence numbers, the window and the length. */
export function segmentText(s: Segment): string {
	const f = [s.flags & SYN ? "S" : "", s.flags & FIN ? "F" : "", s.flags & RST ? "R" : "", s.flags & PSH ? "P" : "", s.flags & ACK ? "." : ""].join("");
	return `${ipText(s.src)}:${s.srcPort} > ${ipText(s.dst)}:${s.dstPort} ${f} ${s.seq}${s.flags & ACK ? ` ack ${s.ack}` : ""} win ${s.window}${s.mss ? ` mss ${s.mss}` : ""} len ${s.data.length}`;
}

export function ipText(ip: Ip4): string {
	return ip.join(".");
}

export function parseIp(s: string): Ip4 {
	const p = s.split(".").map(Number);
	if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) throw new Error(`${s} is not an address`);
	return [p[0]!, p[1]!, p[2]!, p[3]!];
}

function sum16(b: Uint8Array, start: number, end: number, sum = 0): number {
	for (let i = start; i < end; i += 2) sum += (b[i]! << 8) | (i + 1 < end ? b[i + 1]! : 0);
	return sum;
}

function fold(sum: number): number {
	while (sum > 0xffff) sum = (sum & 0xffff) + (sum >>> 16);
	return ~sum & 0xffff;
}

/** The TCP checksum's pseudo-header: the addresses, the protocol and the length. */
function pseudo(p: Uint8Array, length: number): number {
	return sum16(p, 12, 20) + PROTO_TCP + length;
}

/** A TCP segment from an IP packet, or null if it is not one or its checksums are wrong. */
export function parseSegment(p: Uint8Array): Segment | null {
	if (p.length < 40 || p[0]! >> 4 !== 4 || p[9] !== PROTO_TCP) return null;
	const ihl = (p[0]! & 15) * 4;
	const total = Math.min((p[2]! << 8) | p[3]!, p.length);
	if (total < ihl + 20 || fold(sum16(p, 0, ihl)) !== 0) return null;
	const tcpLen = total - ihl;
	if (fold(sum16(p, ihl, total, pseudo(p, tcpLen))) !== 0) return null;
	const t = ihl;
	const off = (p[t + 12]! >> 4) * 4;
	if (off < 20 || off > tcpLen) return null;
	let mss: number | undefined;
	for (let i = t + 20; i < t + off; ) {
		const kind = p[i]!;
		if (kind === 0) break;
		if (kind === 1) {
			i++;
			continue;
		}
		const len = p[i + 1]!;
		if (len < 2) break;
		if (kind === 2 && len === 4) mss = (p[i + 2]! << 8) | p[i + 3]!;
		i += len;
	}
	const u32 = (i: number) => ((p[i]! << 24) | (p[i + 1]! << 16) | (p[i + 2]! << 8) | p[i + 3]!) >>> 0;
	return {
		src: [p[12]!, p[13]!, p[14]!, p[15]!],
		dst: [p[16]!, p[17]!, p[18]!, p[19]!],
		srcPort: (p[t]! << 8) | p[t + 1]!,
		dstPort: (p[t + 2]! << 8) | p[t + 3]!,
		seq: u32(t + 4),
		ack: u32(t + 8),
		flags: p[t + 13]! & 0x3f,
		window: (p[t + 14]! << 8) | p[t + 15]!,
		mss,
		data: p.slice(t + off, total),
	};
}

let ipId = 1;

/** An IP packet holding a segment, checksums made. */
export function buildSegment(s: Segment): Uint8Array {
	const opt = s.mss !== undefined ? 4 : 0;
	const tcpLen = 20 + opt + s.data.length;
	const p = new Uint8Array(20 + tcpLen);
	const id = ipId++ & 0xffff;
	p.set([0x45, 0, p.length >> 8, p.length & 0xff, id >> 8, id & 0xff, 0x40, 0, 64, PROTO_TCP, 0, 0]);
	p.set(s.src, 12);
	p.set(s.dst, 16);
	const h = fold(sum16(p, 0, 20));
	p[10] = h >> 8;
	p[11] = h & 0xff;
	const t = 20;
	const put32 = (i: number, v: number) => p.set([(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff], i);
	p.set([s.srcPort >> 8, s.srcPort & 0xff, s.dstPort >> 8, s.dstPort & 0xff], t);
	put32(t + 4, s.seq);
	put32(t + 8, s.ack);
	p[t + 12] = ((20 + opt) / 4) << 4;
	p[t + 13] = s.flags;
	p[t + 14] = s.window >> 8;
	p[t + 15] = s.window & 0xff;
	if (opt) p.set([2, 4, s.mss! >> 8, s.mss! & 0xff], t + 20);
	p.set(s.data, t + 20 + opt);
	const c = fold(sum16(p, t, p.length, pseudo(p, tcpLen)));
	p[t + 16] = c >> 8;
	p[t + 17] = c & 0xff;
	return p;
}

const add = (a: number, n: number) => (a + n) >>> 0;
const diff = (a: number, b: number) => (a - b) | 0;

const latin1 = (b: Uint8Array) => {
	let s = "";
	for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
	return s;
};
const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);

type State = "syn-sent" | "syn-rcvd" | "established" | "fin-wait-1" | "fin-wait-2" | "close-wait" | "closing" | "last-ack" | "closed";

class TcpConn implements Conn {
	state: State;
	readonly local: string;
	readonly remote: string;
	private readonly heard = new Hearers<[string]>();
	private readonly ended = new Hearers<[string | undefined]>();
	/** Bytes from sndUna on: sent and not yet acknowledged, then not yet sent. */
	private buf = new Uint8Array(0);
	private readonly iss = (Math.random() * 0x100000000) >>> 0;
	sndUna = this.iss;
	sndNxt = this.iss;
	/** The highest sequence number sent, which a late ACK may reach after a retransmission. */
	sndMax = this.iss;
	/** The FIN's sequence number, once sent. */
	private finSeq: number | undefined;
	sndWnd = 0;
	rcvNxt = 0;
	mss = 536;
	private finQueued = false;
	private finSent = false;
	private timer: ReturnType<typeof setTimeout> | undefined;
	private tries = 0;
	private why: string | undefined;

	constructor(
		private readonly tcp: Tcp,
		readonly ip: Ip4,
		readonly port: number,
		readonly localPort: number,
		state: State,
	) {
		this.state = state;
		this.local = `${ipText(tcp.address)}:${localPort}`;
		this.remote = `${ipText(ip)}:${port}`;
	}

	read(fn: (text: string) => void): () => void {
		return this.heard.add(fn);
	}

	closed(fn: (why?: string) => void): () => void {
		if (this.state === "closed") {
			queueMicrotask(() => fn(this.why));
			return () => {};
		}
		return this.ended.add(fn);
	}

	write(text: string): void {
		if (this.finQueued || this.state === "closed") return;
		const b = bytes(text);
		const n = new Uint8Array(this.buf.length + b.length);
		n.set(this.buf);
		n.set(b, this.buf.length);
		this.buf = n;
		this.output();
	}

	close(): void {
		if (this.state === "closed" || this.finQueued) return;
		if (this.state === "syn-sent") return this.end("closed before it opened");
		this.finQueued = true;
		this.output();
	}

	/** Sends a segment from this end. */
	send(flags: number, seq: number, data = new Uint8Array(0), mss?: number): void {
		this.tcp.emit({ src: this.tcp.address, dst: this.ip, srcPort: this.localPort, dstPort: this.port, seq, ack: flags & ACK ? this.rcvNxt : 0, flags, window: WINDOW, mss, data });
	}

	private advance(n: number): void {
		this.sndNxt = add(this.sndNxt, n);
		if (diff(this.sndNxt, this.sndMax) > 0) this.sndMax = this.sndNxt;
	}

	open(): void {
		this.sndNxt = this.sndMax = add(this.iss, 1);
		this.send(SYN, this.iss, undefined, OUR_MSS);
		this.arm();
	}

	answer(s: Segment): void {
		this.rcvNxt = add(s.seq, 1);
		this.mss = Math.min(s.mss ?? 536, OUR_MSS);
		this.sndWnd = s.window;
		this.sndNxt = this.sndMax = add(this.iss, 1);
		this.send(SYN | ACK, this.iss, undefined, OUR_MSS);
		this.arm();
	}

	private sentBytes(): number {
		let n = diff(this.sndNxt, this.sndUna);
		if (this.state === "syn-sent" || this.state === "syn-rcvd") n -= 1;
		if (this.finSent) n -= 1;
		return Math.max(0, n);
	}

	/** Sends what the peer's window takes, then FIN when it is all out and closing. */
	output(): void {
		if (this.state === "syn-sent" || this.state === "syn-rcvd" || this.state === "closed") return;
		let sent = this.sentBytes();
		while (sent < this.buf.length) {
			const room = this.sndWnd - sent;
			if (room <= 0) break;
			const n = Math.min(this.mss, room, this.buf.length - sent);
			this.send(ACK | PSH, this.sndNxt, this.buf.slice(sent, sent + n));
			this.advance(n);
			sent += n;
		}
		if (this.finQueued && !this.finSent && sent === this.buf.length) {
			this.send(FIN | ACK, this.sndNxt);
			this.finSeq = this.sndNxt;
			this.advance(1);
			this.finSent = true;
			if (this.state === "established") this.state = "fin-wait-1";
			else if (this.state === "close-wait") this.state = "last-ack";
		}
		if (diff(this.sndNxt, this.sndUna) > 0 || this.buf.length > sent) this.arm();
		else this.disarm();
	}

	private arm(): void {
		if (this.timer !== undefined) return;
		const wait = this.tcp.rto * 2 ** Math.min(this.tries, 5);
		this.timer = setTimeout(() => {
			this.timer = undefined;
			this.timeout();
		}, wait);
	}

	private disarm(): void {
		if (this.timer !== undefined) clearTimeout(this.timer);
		this.timer = undefined;
		this.tries = 0;
	}

	/** Nothing acknowledged in time: everything from sndUna goes again, or a byte probes a shut window. */
	private timeout(): void {
		if (this.state === "closed") return;
		if (++this.tries > this.tcp.tries) {
			this.send(RST | ACK, this.sndNxt);
			return this.end(this.state === "syn-sent" ? "no answer" : "timed out");
		}
		if (this.state === "syn-sent") {
			this.send(SYN, this.iss, undefined, OUR_MSS);
			return this.arm();
		}
		if (this.state === "syn-rcvd") {
			this.send(SYN | ACK, this.iss, undefined, OUR_MSS);
			return this.arm();
		}
		this.sndNxt = this.sndUna;
		if (this.finSent) {
			this.finSent = false;
			if (this.state === "fin-wait-1") this.state = "established";
			else if (this.state === "last-ack") this.state = "close-wait";
		}
		if (this.sndWnd === 0 && this.buf.length > 0) {
			this.send(ACK, this.sndNxt, this.buf.slice(0, 1));
			this.advance(1);
			return this.arm();
		}
		this.output();
		this.arm();
	}

	end(why?: string): void {
		if (this.state === "closed") return;
		this.state = "closed";
		this.why = why;
		if (this.timer !== undefined) clearTimeout(this.timer);
		this.timer = undefined;
		this.tcp.forget(this);
		this.ended.tell(why);
		this.ended.clear();
		this.heard.clear();
	}

	/** A segment for this connection. */
	segment(s: Segment): void {
		if (s.flags & RST) {
			if (this.state === "syn-sent" && !(s.flags & ACK && s.ack === this.sndNxt)) return;
			return this.end(this.state === "syn-sent" ? "refused" : "reset");
		}
		if (this.state === "syn-sent") {
			if (!(s.flags & ACK) || s.ack !== this.sndNxt) {
				if (s.flags & ACK) this.tcp.emit({ src: this.tcp.address, dst: this.ip, srcPort: this.localPort, dstPort: this.port, seq: s.ack, ack: 0, flags: RST, window: 0, data: new Uint8Array(0) });
				return;
			}
			if (!(s.flags & SYN)) return;
			this.rcvNxt = add(s.seq, 1);
			this.mss = Math.min(s.mss ?? 536, OUR_MSS);
			this.sndUna = s.ack;
			this.sndWnd = s.window;
			this.state = "established";
			this.disarm();
			this.send(ACK, this.sndNxt);
			this.tcp.opened(this);
			return this.output();
		}
		if (s.flags & SYN) {
			if (this.state === "syn-rcvd") this.send(SYN | ACK, this.iss, undefined, OUR_MSS);
			else this.send(ACK, this.sndNxt);
			return;
		}
		if (!(s.flags & ACK)) return;
		if (this.state === "syn-rcvd") {
			if (s.ack !== this.sndNxt) return;
			this.sndUna = s.ack;
			this.state = "established";
			this.disarm();
			this.tcp.opened(this);
		}
		if (diff(s.ack, this.sndUna) > 0 && diff(s.ack, this.sndMax) <= 0) {
			let acked = diff(s.ack, this.sndUna);
			const finAcked = this.finSeq !== undefined && diff(s.ack, this.finSeq) > 0;
			if (finAcked) {
				acked -= 1;
				if (!this.finSent) {
					this.finSent = true;
					if (this.state === "established") this.state = "fin-wait-1";
					else if (this.state === "close-wait") this.state = "last-ack";
				}
			}
			this.buf = this.buf.slice(Math.min(acked, this.buf.length));
			this.sndUna = s.ack;
			if (diff(this.sndNxt, s.ack) < 0) this.sndNxt = s.ack;
			this.tries = 0;
			if (this.timer !== undefined) clearTimeout(this.timer);
			this.timer = undefined;
			if (finAcked) {
				if (this.state === "fin-wait-1") this.state = "fin-wait-2";
				else if (this.state === "closing" || this.state === "last-ack") return this.end();
			}
		}
		this.sndWnd = s.window;

		let needAck = false;
		let data = s.data;
		let seq = s.seq;
		const before = diff(this.rcvNxt, seq);
		if (before > 0 && before <= data.length) {
			data = data.subarray(before);
			seq = this.rcvNxt;
		}
		if (data.length || s.flags & FIN) {
			if (seq !== this.rcvNxt || this.state === "closed") {
				this.send(ACK, this.sndNxt);
				return this.output();
			}
			if (data.length && this.state !== "close-wait" && this.state !== "last-ack" && this.state !== "closing") {
				this.rcvNxt = add(this.rcvNxt, data.length);
				needAck = true;
				this.heard.tell(latin1(data));
			}
			if (s.flags & FIN) {
				this.rcvNxt = add(this.rcvNxt, 1);
				needAck = true;
				if (this.state === "established") {
					this.state = "close-wait";
					this.finQueued = true;
				} else if (this.state === "fin-wait-1") this.state = "closing";
				else if (this.state === "fin-wait-2") {
					this.send(ACK, this.sndNxt);
					return this.end();
				}
			}
		}
		if (needAck) this.send(ACK, this.sndNxt);
		if (this.state !== "closed") this.output();
	}
}

/** Two ends of a connection in memory, for a stack connecting to its own address. */
function loopback(a: { local: string; remote: string }): [Conn, Conn] {
	const make = (local: string, remote: string) => ({ local, remote, heard: new Hearers<[string]>(), ended: new Hearers<[string | undefined]>(), done: false });
	const x = make(a.local, a.remote);
	const y = make(a.remote, a.local);
	const end = () => {
		for (const e of [x, y]) {
			if (e.done) continue;
			e.done = true;
			queueMicrotask(() => e.ended.tell(undefined));
		}
	};
	const conn = (me: typeof x, other: typeof x): Conn => ({
		local: me.local,
		remote: me.remote,
		write: (text) => {
			if (!me.done && text) queueMicrotask(() => other.heard.tell(text));
		},
		read: (fn) => me.heard.add(fn),
		closed: (fn) => me.ended.add(fn),
		close: () => queueMicrotask(end),
	});
	return [conn(x, y), conn(y, x)];
}

export class Tcp implements Stack {
	readonly network = "inet";
	readonly rto: number;
	readonly tries: number;
	private readonly conns = new Map<string, TcpConn>();
	private readonly listeners = new Map<number, (c: Conn) => void>();
	private readonly waiting = new Map<TcpConn, { ok(c: Conn): void; fail(e: Error): void }>();
	private nextPort = EPHEMERAL;
	readonly counts = { in: 0, out: 0, bad: 0, refused: 0 };
	/** Sees every segment in and out, for a trace. */
	trace: ((dir: "in" | "out", s: Segment) => void) | null = null;

	/** `out` takes each IP packet this stack sends. */
	constructor(
		readonly address: Ip4,
		private readonly out: (packet: Uint8Array) => void,
		options: TcpOptions = {},
	) {
		this.rto = options.rto ?? 1500;
		this.tries = options.tries ?? 8;
	}

	/** The connections open now, and the ports listened on, for a status page. */
	get list(): { connections: { local: string; remote: string; state: string }[]; listening: number[] } {
		return {
			connections: [...this.conns.values()].map((c) => ({ local: c.local, remote: c.remote, state: c.state })),
			listening: [...this.listeners.keys()].sort((a, b) => a - b),
		};
	}

	private key(ip: Ip4, port: number, localPort: number): string {
		return `${ipText(ip)}:${port}:${localPort}`;
	}

	emit(s: Segment): void {
		this.counts.out++;
		this.trace?.("out", s);
		this.out(buildSegment(s));
	}

	forget(c: TcpConn): void {
		this.conns.delete(this.key(c.ip, c.port, c.localPort));
		const w = this.waiting.get(c);
		if (w) {
			this.waiting.delete(c);
			c.closed((why) => w.fail(new Error(`${c.remote}: ${why ?? "closed"}`)));
		}
	}

	opened(c: TcpConn): void {
		const w = this.waiting.get(c);
		if (w) {
			this.waiting.delete(c);
			return w.ok(c);
		}
		const fn = this.listeners.get(c.localPort);
		if (fn) fn(c);
		else c.close();
	}

	/** An IP packet for this stack's address. */
	deliver(packet: Uint8Array): void {
		const s = parseSegment(packet);
		if (!s) {
			this.counts.bad++;
			return;
		}
		this.counts.in++;
		this.trace?.("in", s);
		const c = this.conns.get(this.key(s.src, s.srcPort, s.dstPort));
		if (c) return c.segment(s);
		if (s.flags & RST) return;
		if (s.flags & SYN && !(s.flags & ACK) && this.listeners.has(s.dstPort)) {
			const n = new TcpConn(this, s.src, s.srcPort, s.dstPort, "syn-rcvd");
			this.conns.set(this.key(s.src, s.srcPort, s.dstPort), n);
			return n.answer(s);
		}
		this.counts.refused++;
		const len = s.data.length + (s.flags & SYN ? 1 : 0) + (s.flags & FIN ? 1 : 0);
		this.emit(
			s.flags & ACK
				? { src: this.address, dst: s.src, srcPort: s.dstPort, dstPort: s.srcPort, seq: s.ack, ack: 0, flags: RST, window: 0, data: new Uint8Array(0) }
				: { src: this.address, dst: s.src, srcPort: s.dstPort, dstPort: s.srcPort, seq: 0, ack: add(s.seq, len), flags: RST | ACK, window: 0, data: new Uint8Array(0) },
		);
	}

	listen(service: number | string, fn: (c: Conn) => void): () => void {
		const port = Number(service);
		if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`${service} is not a port`);
		if (this.listeners.has(port)) throw new Error(`port ${port} is taken`);
		this.listeners.set(port, fn);
		return () => this.listeners.delete(port);
	}

	private inUse(port: number): boolean {
		if (this.listeners.has(port)) return true;
		for (const c of this.conns.values()) if (c.localPort === port) return true;
		return false;
	}

	/** A free port below 1024 from 1023 down, which rshd and rlogind trust as root's. */
	reservedPort(): number {
		for (let p = 1023; p >= 512; p--) if (!this.inUse(p)) return p;
		throw new Error("no reserved port is free");
	}

	private ephemeral(): number {
		for (let i = 0; i < 16384; i++) {
			const p = this.nextPort;
			this.nextPort = this.nextPort >= 65535 ? EPHEMERAL : this.nextPort + 1;
			if (!this.inUse(p)) return p;
		}
		throw new Error("no port is free");
	}

	/** Opens a connection; `from` picks the local port (`reservedPort()` for rsh). */
	connect(address: string, service: number | string, from?: number): Promise<Conn> {
		const ip = parseIp(address);
		const port = Number(service);
		if (!Number.isInteger(port) || port < 1 || port > 65535) return Promise.reject(new Error(`${service} is not a port`));
		const localPort = from ?? this.ephemeral();
		if (ip.every((v, i) => v === this.address[i])) {
			const fn = this.listeners.get(port);
			if (!fn) return Promise.reject(new Error(`${address}:${port}: refused`));
			const [mine, theirs] = loopback({ local: `${address}:${localPort}`, remote: `${address}:${port}` });
			queueMicrotask(() => fn(theirs));
			return Promise.resolve(mine);
		}
		const c = new TcpConn(this, ip, port, localPort, "syn-sent");
		this.conns.set(this.key(ip, port, localPort), c);
		return new Promise((ok, fail) => {
			this.waiting.set(c, { ok, fail });
			c.open();
		});
	}
}
