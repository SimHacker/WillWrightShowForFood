/**
 * rsh's client (VIRTUAL-NETWORK.md, "Titan on the network": a root shell, for magic). Every guest
 * trusts every host as root (`+` in /.rhosts), so this is a root shell with nothing added to the
 * guest. rshd takes, from a client port below 1024: the port for errors ("0": none, errors come
 * on this connection), the client's user, the user to be, and the command, each ending in NUL.
 * It answers NUL and the command's output, or 1 and why not. The command's input is this
 * connection, so `run` sends a script to /bin/sh, whatever root's login shell is.
 */
import { Hearers, type Conn } from "./stack.js";
import type { Tcp } from "./tcp.js";

export type RshOptions = { user?: string; from?: string; port?: number };

/** A connection whose arrivals wait until someone reads, starting with `first`. */
function held(c: Conn, first: string): Conn {
	let queue = first ? [first] : [];
	let hearing = false;
	const fns = new Hearers<[string]>();
	c.read((text) => (hearing ? fns.tell(text) : queue.push(text)));
	return {
		local: c.local,
		remote: c.remote,
		write: (text) => c.write(text),
		closed: (fn) => c.closed(fn),
		close: () => c.close(),
		read(fn) {
			const off = fns.add(fn);
			if (!hearing) {
				hearing = true;
				const q = queue;
				queue = [];
				for (const t of q) fn(t);
			}
			return off;
		},
	};
}

/** Opens rsh to `host` and starts `command`; the connection carries its input and output. */
export async function rshOpen(tcp: Tcp, host: string, command: string, o: RshOptions = {}): Promise<Conn> {
	const user = o.user ?? "root";
	const c = await tcp.connect(host, o.port ?? 514, tcp.reservedPort());
	return new Promise((ok, fail) => {
		let answered = false;
		let said = "";
		const stop = c.read((text) => {
			if (answered) return;
			said += text;
			if (said[0] === "\0") {
				answered = true;
				stop();
				ok(held(c, said.slice(1)));
			} else if (said.includes("\n")) {
				answered = true;
				stop();
				c.close();
				fail(new Error(`rsh ${host}: ${said.slice(1).trim()}`));
			}
		});
		c.closed((why) => {
			if (!answered) fail(new Error(`rsh ${host}: ${said.slice(1).trim() || why || "closed"}`));
		});
		c.write(`0\0${o.from ?? user}\0${user}\0${command}\0`);
	});
}

/** Runs `command` by rsh and gives back everything it printed. */
export async function rsh(tcp: Tcp, host: string, command: string, o: RshOptions = {}): Promise<string> {
	return collect(await rshOpen(tcp, host, command, o));
}

function collect(c: Conn): Promise<string> {
	return new Promise((ok) => {
		let out = "";
		c.read((text) => (out += text));
		c.closed(() => ok(out));
	});
}

const STATUS = "\n@titan-status ";

/** Runs a script with /bin/sh on `host` as root (or `o.user`): its output, and its exit status. */
export async function run(tcp: Tcp, host: string, script: string, o: RshOptions = {}): Promise<{ status: number; output: string }> {
	const c = await rshOpen(tcp, host, "/bin/sh", o);
	const done = collect(c);
	c.write(`${script}\necho "${STATUS.slice(1)}$?"\n`);
	c.close();
	const out = await done;
	const at = out.lastIndexOf(STATUS.slice(1));
	if (at < 0) return { status: -1, output: out };
	return { status: Number(out.slice(at + STATUS.length - 1).trim()), output: out.slice(0, at).replace(/\n$/, "") };
}
