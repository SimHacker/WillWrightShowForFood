/**
 * Titan as a recipe's device and port (VIRTUAL-NETWORK.md, "Titan on the network"): a transcript
 * of what Titan did on the network, which `wait: { console: ..., port: titan }` reads.
 *
 *   event: [titan, rsh, COMMAND]   runs COMMAND with /bin/sh as root on the guest: "rsh> COMMAND",
 *                                  its output, "rsh status N"
 *   event: [titan, connect, PORT]  opens a connection to the guest's PORT, the one written on:
 *                                  "connected PORT", then what it sends, then "closed PORT"
 *   event: [titan, listen, PORT]   answers PORT at Titan's address: "accepted PORT from ADDRESS";
 *                                  written on when nothing else is
 *   event: [titan, use, PORT]      writes on the latest open connection with PORT at either end
 *   event: [titan, close]          closes the one written on
 *   event: [titan, trace, on|off]  each TCP segment in and out, as a line
 *   serial: { text: ..., port: titan }   writes on it
 */
import { run } from "./rsh.js";
import type { Conn } from "./stack.js";
import { segmentText, type Tcp } from "./tcp.js";

export class TitanConsole {
	private said = "";
	private conn: Conn | null = null;
	private readonly open: Conn[] = [];
	private readonly stopListening = new Map<number, () => void>();

	constructor(
		readonly tcp: Tcp,
		readonly guest = "192.168.60.2",
	) {}

	text(): string {
		return this.said;
	}

	private note(s: string): void {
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
			case "close":
				this.conn?.close();
				return;
			case "trace":
				this.tcp.trace = args[0] === "off" ? null : (dir, seg) => this.note(`${dir === "in" ? "<" : ">"} ${segmentText(seg)}`);
				return;
			default:
				this.note(`titan: no ${kind}`);
		}
	}
}
