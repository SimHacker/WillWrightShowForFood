/**
 * rsh's client (VIRTUAL-NETWORK.md, "Titan on the network": a root shell, for magic). Every guest
 * trusts every host as root (`+` in /.rhosts), so this is a root shell with nothing added to the
 * guest. rshd takes, from a client port below 1024: the port for errors ("0": none, errors come
 * on this connection), the client's user, the user to be, and the command, each ending in NUL.
 * It answers NUL and the command's output, or 1 and why not. The command's input is this
 * connection, so `run` sends a script to /bin/sh, whatever root's login shell is, and `put`
 * sends a file to `cat`. Bytes are latin1 text, 8 bits both ways.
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

/** A file of the guest's, by `cat`; an Error if it cannot be read. */
export async function get(tcp: Tcp, host: string, path: string, o: RshOptions = {}): Promise<Uint8Array> {
	const out = await rsh(tcp, host, `cat ${quote(path)} && echo -n ${GOT}`, o);
	if (!out.endsWith(GOT)) throw new Error(`get ${path}: ${out.trim() || "failed"}`);
	return bytesOf(out.slice(0, -GOT.length));
}

/** Writes `bytes` to `path` on the guest, by `cat`, with `mode` if given; an Error if it cannot. */
export async function put(tcp: Tcp, host: string, path: string, bytes: Uint8Array, mode?: string, o: RshOptions = {}): Promise<void> {
	const chmod = mode ? ` && chmod ${mode} ${quote(path)}` : "";
	const c = await rshOpen(tcp, host, `cat > ${quote(path)}${chmod} && echo ${OK}`, o);
	const done = collect(c);
	c.write(textOf(bytes));
	c.close();
	const out = await done;
	if (!out.includes(OK)) throw new Error(`put ${path}: ${out.trim() || "failed"}`);
}

const OK = "@titan-put-ok";
const GOT = "@titan-get-ok";

/** A word for /bin/sh and csh alike: in single quotes, with a quote as '\''. */
const quote = (s: string) => `'${s.replace(/'/g, "'\\''")}'`;

const textOf = (bytes: Uint8Array) => {
	let s = "";
	for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
	return s;
};

const bytesOf = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);
