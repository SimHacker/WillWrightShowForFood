import assert from "node:assert/strict";
import { test } from "node:test";
import { Adapter, GUEST_IP, GUEST_MAC, ROUTER_MAC } from "./adapter.js";
import { get, put, rsh, run } from "./rsh.js";
import type { Conn } from "./stack.js";
import { Tcp, parseSegment, type Ip4 } from "./tcp.js";

const A: Ip4 = [192, 168, 60, 1];
const B: Ip4 = [192, 168, 60, 2];

/** Two stacks on a wire; `drop` sees each packet and may lose it. */
function pair(drop: (p: Uint8Array, from: "a" | "b") => boolean = () => false, rto = 20) {
	let a: Tcp;
	let b: Tcp;
	a = new Tcp(A, (p) => !drop(p, "a") && setTimeout(() => b.deliver(p)), { rto });
	b = new Tcp(B, (p) => !drop(p, "b") && setTimeout(() => a.deliver(p)), { rto });
	return { a, b };
}

function all(c: Conn): Promise<string> {
	return new Promise((ok) => {
		let s = "";
		c.read((t) => (s += t));
		c.closed(() => ok(s));
	});
}

function echo(t: Tcp, port: number) {
	t.listen(port, (c) => {
		c.read((x) => c.write(x.toUpperCase()));
	});
}

test("a connection opens, carries both ways, and closes on both ends", async () => {
	const { a, b } = pair();
	echo(b, 7);
	const c = await a.connect("192.168.60.2", 7);
	assert.match(c.remote, /^192\.168\.60\.2:7$/);
	const got = all(c);
	c.write("hello, ");
	c.write("sun");
	await new Promise((r) => setTimeout(r, 30));
	c.close();
	assert.equal(await got, "HELLO, SUN");
});

test("a megabyte goes through the peer's window in order, every byte", async () => {
	const { a, b } = pair();
	const sent = Array.from({ length: 1 << 20 }, (_, i) => String.fromCharCode((i * 7 + (i >> 9)) & 0xff)).join("");
	const at = new Promise<string>((ok) =>
		b.listen(9, (c) => {
			let s = "";
			c.read((t) => (s += t));
			c.closed(() => ok(s));
		}),
	);
	const c = await a.connect("192.168.60.2", 9);
	c.write(sent);
	c.close();
	const got = await at;
	assert.equal(got.length, sent.length);
	assert.ok(got === sent);
});

test("lost segments, a lost SYN-ACK and a lost FIN are sent again", async () => {
	let n = 0;
	const lose = new Set([1, 4, 7, 9]);
	const { a, b } = pair((_, from) => from === "b" && lose.has(++n));
	echo(b, 7);
	const c = await a.connect("192.168.60.2", 7);
	const got = all(c);
	for (const w of ["one ", "two ", "three ", "four"]) {
		c.write(w);
		await new Promise((r) => setTimeout(r, 5));
	}
	await new Promise((r) => setTimeout(r, 300));
	c.close();
	assert.equal(await got, "ONE TWO THREE FOUR");
});

test("nobody listening is refused; its own address is a pair in memory", async () => {
	const { a } = pair();
	await assert.rejects(a.connect("192.168.60.2", 99), /refused/);
	echo(a, 7);
	const c = await a.connect("192.168.60.1", 7);
	const got = all(c);
	c.write("me");
	await new Promise((r) => setTimeout(r, 5));
	c.close();
	assert.equal(await got, "ME");
});

/** rshd as SunOS's answers: a reserved port, four NUL-ended fields, NUL, then the command's output. */
function fakeRshd(t: Tcp, shell: (command: string, user: string, input: string) => string | null) {
	t.listen(514, (c) => {
		const port = Number(c.remote.split(":")[1]);
		let got = "";
		let started = false;
		let ran = "";
		let as = "";
		c.read((x) => {
			got += x;
			const f = got.split("\0");
			if (!started && f.length >= 5) {
				started = true;
				if (port >= 1024 || port < 512) {
					c.write("\x01permission denied\n");
					return c.close();
				}
				const [, , user, command] = f;
				ran = command!;
				as = user!;
				c.write("\0");
				got = f.slice(4).join("\0");
				const out = shell(command!, user!, "");
				if (out !== null) {
					c.write(out);
					c.close();
				}
				return;
			}
			if (started) {
				const out = shell(ran, as, got);
				if (out !== null) {
					c.write(out);
					c.close();
				}
			}
		});
	});
}

test("rsh runs a command as root from a reserved port; run sends a script and reads its status", async () => {
	const { a, b } = pair();
	fakeRshd(b, (command, user, input) => {
		if (command !== "/bin/sh") return `${user} ran ${command}\n`;
		if (!input.includes("@titan-status")) return null;
		return "tumtum\n@titan-status 3\n";
	});
	assert.equal(await rsh(a, "192.168.60.2", "hostname"), "root ran hostname\n");
	assert.deepEqual(await run(a, "192.168.60.2", "hostname\nexit 3"), { status: 3, output: "tumtum" });
});

test("get and put carry 8 bits both ways, a last newline included, and say when they fail", async () => {
	const { a, b } = pair();
	const files = new Map<string, string>([["/etc/x", "a\0b\xff\n"]]);
	const putting = "\0\x01\xfe\xff\n";
	fakeRshd(b, (command, _user, input) => {
		let m = /^cat '([^']*)' && echo -n (@\S+)$/.exec(command);
		if (m) return files.has(m[1]!) ? files.get(m[1]!)! + m[2] : `cat: ${m[1]}: No such file or directory\n`;
		m = /^cat > '([^']*)' && chmod 755 '[^']*' && echo (@\S+)$/.exec(command);
		if (m && input === putting) {
			files.set(m[1]!, input);
			return `${m[2]}\n`;
		}
		return null;
	});
	assert.deepEqual([...(await get(a, "192.168.60.2", "/etc/x"))], [97, 0, 98, 255, 10]);
	await assert.rejects(get(a, "192.168.60.2", "/nope"), /No such file/);
	await put(a, "192.168.60.2", "/tmp/y", Uint8Array.from(putting, (c) => c.charCodeAt(0)), "755");
	assert.equal(files.get("/tmp/y"), putting);
});

test("the adapter gives Titan's TCP what the guest sends to .1, and frames Titan's packets for the guest", async () => {
	const net = new Adapter();
	const guest = new Tcp(GUEST_IP, (p) => {
		const f = new Uint8Array(14 + p.length);
		f.set(ROUTER_MAC, 0);
		f.set(GUEST_MAC, 6);
		f[12] = 8;
		f.set(p, 14);
		setTimeout(() => net.transmit(f));
	});
	net.toGuest = (f) => {
		assert.deepEqual([...f.subarray(0, 6)], [...GUEST_MAC]);
		const p = f.slice(14);
		assert.ok(parseSegment(p));
		setTimeout(() => guest.deliver(p));
	};
	echo(guest, 7777);
	const c = await net.tcp.connect("192.168.60.2", 7777);
	const got = all(c);
	c.write("sim Speed");
	await new Promise((r) => setTimeout(r, 30));
	c.close();
	assert.equal(await got, "SIM SPEED");
	echo(net.tcp, 23);
	const d = await guest.connect("192.168.60.1", 23);
	const back = all(d);
	d.write("titan");
	await new Promise((r) => setTimeout(r, 30));
	d.close();
	assert.equal(await back, "TITAN");
});
