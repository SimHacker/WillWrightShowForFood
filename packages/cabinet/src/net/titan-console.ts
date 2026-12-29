/**
 * Titan as a recipe's device and port (VIRTUAL-NETWORK.md, "Titan on the network"): a transcript
 * of what Titan did on the network, which `wait: { console: ..., port: titan }` reads.
 *
 *   event: [titan, rsh, COMMAND]   runs COMMAND with /bin/sh as root on the guest: "rsh> COMMAND",
 *                                  its output, "rsh status N"
 *   event: [titan, put, FILE, PATH, MODE?]   writes the host's FILE to PATH on the guest, as root:
 *                                  "put PATH N bytes"
 *   event: [titan, get, PATH, FILE]   reads PATH from the guest into the host's FILE: "got PATH N bytes"
 *   event: [titan, connect, PORT]  opens a connection to the guest's PORT, the one written on:
 *                                  "connected PORT", then what it sends, then "closed PORT"
 *   event: [titan, listen, PORT]   answers PORT at Titan's address: "accepted PORT from ADDRESS";
 *                                  written on when nothing else is
 *   event: [titan, send, FILE]     writes the host's FILE on the connection written on
 *   event: [titan, use, PORT]      writes on the latest open connection with PORT at either end
 *   event: [titan, close]          closes the one written on
 *   event: [titan, trace, on|off]  each TCP segment in and out, as a line
 *   event: [titan, hold-x, N]      holds N X client slots on the guest's X server (xslot.ts):
 *                                  "holding X slot, IDs from 0xBASE" for each
 *   serial: { text: ..., port: titan }   writes on it
 */
import { get, put, run } from "./rsh.js";
import type { Conn } from "./stack.js";
import { segmentText, type Tcp } from "./tcp.js";
import { holdXSlot } from "./xslot.js";

/** The host's files, for put and get: in Node, paths beside the recipe and in its output. */
export interface TitanFiles {
	read(file: string): Uint8Array;
	write(file: string, bytes: Uint8Array): void;
}

export class TitanConsole {
	private said = "";
	private conn: Conn | null = null;
	private readonly open: Conn[] = [];
	private readonly stopListening = new Map<number, () => void>();
	/** X client slots held on the guest's server, kept open for the run. */
	private readonly held: Conn[] = [];

	constructor(
		readonly tcp: Tcp,
		readonly guest = "192.168.60.2",
		readonly files: TitanFiles | null = null,
	) {}

	text(): string {
		return this.said;
	}

	/** Adds a line to the transcript: what Titan heard or did besides its events. */
	note(s: string): void {
		this.said += s.endsWith("\n") ? s : `${s}\n`;
	}

	private use(c: Conn, said: string, port: number, current: boolean): void {
		if (current || !this.conn) this.conn = c;
		this.open.push(c);
		this.note(said);
		c.read((t) => (this.said += t));
		c.closed((why) => {
			this.open.splice(this.open.indexOf(c), 1);
			if (this.conn === c) this.conn = null;
			this.note(`closed ${port}${why ? ` (${why})` : ""}`);
		});
	}

	send(text: string): void {
		if (this.conn) this.conn.write(text);
		else this.note("titan: no connection to write on");
	}

	event(kind: string, args: (string | number)[]): void {
		switch (kind) {
			case "rsh": {
				const command = args.join(" ");
				this.note(`rsh> ${command}`);
				run(this.tcp, this.guest, command).then(
					(r) => this.note(`${r.output}${r.output ? "\n" : ""}rsh status ${r.status}`),
					(e: Error) => this.note(`rsh error: ${e.message}`),
				);
				return;
			}
			case "put":
			case "get": {
				const files = this.files;
				if (!files) return this.note(`titan: no files here to ${kind}`);
				const [a, b, mode] = args.map(String);
				if (!a || !b) return this.note(kind === "put" ? "titan: put FILE PATH MODE?" : "titan: get PATH FILE");
				const failed = (e: Error) => this.note(`${kind} error: ${e.message}`);
				const go = async () => {
					if (kind === "put") {
						const bytes = files.read(a);
						await put(this.tcp, this.guest, b, bytes, mode);
						this.note(`put ${b} ${bytes.length} bytes`);
					} else {
						const bytes = await get(this.tcp, this.guest, a);
						files.write(b, bytes);
						this.note(`got ${a} ${bytes.length} bytes`);
					}
				};
				go().catch(failed);
				return;
			}
			case "connect": {
				const port = Number(args[0]);
				this.tcp.connect(this.guest, port).then(
					(c) => this.use(c, `connected ${port}`, port, true),
					(e: Error) => this.note(`connect error: ${e.message}`),
				);
				return;
			}
			case "listen": {
				const port = Number(args[0]);
				this.stopListening.get(port)?.();
				this.stopListening.set(
					port,
					this.tcp.listen(port, (c) => this.use(c, `accepted ${port} from ${c.remote}`, port, false)),
				);
				return;
			}
			case "use": {
				const end = `:${args[0]}`;
				const c = [...this.open].reverse().find((o) => o.local.endsWith(end) || o.remote.endsWith(end));
				if (c) this.conn = c;
				else this.note(`titan: nothing open on ${args[0]}`);
				return;
			}
			case "send": {
				const files = this.files;
				if (!files) return this.note("titan: no files here to send");
				const bytes = files.read(String(args[0]));
				let text = "";
				for (const b of bytes) text += String.fromCharCode(b);
				this.send(text);
				return;
			}
			case "close":
				this.conn?.close();
				return;
			case "trace":
				this.tcp.trace = args[0] === "off" ? null : (dir, seg) => this.note(`${dir === "in" ? "<" : ">"} ${segmentText(seg)}`);
				return;
			case "hold-x": {
				const hold = async (n: number) => {
					for (let i = 0; i < n; i++) {
						const { conn, base } = await holdXSlot(this.tcp, this.guest);
						this.held.push(conn);
						this.note(base < 0 ? "X server refused the slot" : `holding X slot, IDs from 0x${base.toString(16)}`);
					}
				};
				hold(Number(args[0] ?? 1)).catch((e: Error) => this.note(`hold-x error: ${e.message}`));
				return;
			}
			default:
				this.note(`titan: no ${kind}`);
		}
	}
}
