import type { Tty } from "./tty.js";

/**
 * The page's consoles by machine and name, for the link (LINES.md): each one's transcript since
 * the run began, what prints as it arrives, and typing on it as a person would. `machine(name)`
 * answers the port half of LinkMachine (link.ts), for a carrier to serve.
 *
 * The transcript is what the paper printed, the machine's output and the local copy of keys. It
 * keeps its last `most` characters; a mark from before that points into what is kept.
 */
export class ConsolePorts {
	private readonly all = new Map<string, Map<string, Port>>();
	private readonly changed = new Set<() => void>();

	constructor(readonly most = 1 << 22) {}

	/** Registers `tty` as `machine`'s port `name`, replacing one of the same name; returns the unregister. */
	add(machine: string, name: string, tty: Tty): () => void {
		this.all.get(machine)?.get(name)?.off();
		let ports = this.all.get(machine);
		if (!ports) this.all.set(machine, (ports = new Map()));
		const port: Port = { tty, text: "", fns: new Set(), off: () => {} };
		const off = tty.on((e) => {
			if (e.kind !== "heard" && e.kind !== "echo") return;
			port.text += e.text;
			// Trimmed with a quarter to spare, so a machine printing a character at a time does not copy the whole transcript each time.
			if (port.text.length > this.most + (this.most >> 2)) port.text = port.text.slice(-this.most);
			for (const fn of [...port.fns]) {
				try {
					fn(e.text);
				} catch (err) {
					console.error(err);
				}
			}
		});
		port.off = () => {
			off();
			if (ports.get(name) !== port) return;
			ports.delete(name);
			if (!ports.size) this.all.delete(machine);
			this.tell();
		};
		ports.set(name, port);
		this.tell();
		return port.off;
	}

	/** Forgets a port's transcript, as a machine starting again does. */
	reset(machine: string, name: string): void {
		const port = this.all.get(machine)?.get(name);
		if (port) port.text = "";
	}

	machines(): string[] {
		return [...this.all.keys()];
	}

	/** A machine's ports as LinkMachine has them, or null if it has none here. */
	machine(machine: string): PagePorts | null {
		if (!this.all.has(machine)) return null;
		const get = (name: string): Port => {
			const p = this.all.get(machine)?.get(name);
			if (!p) throw new Error(`${machine} has no port ${name}`);
			return p;
		};
		return {
			ports: () => [...(this.all.get(machine)?.keys() ?? [])],
			text: (name) => get(name).text.slice(-this.most),
			write: (name, text) => {
				const tty = get(name).tty;
				for (const ch of text) tty.key(ch);
			},
			listen: (name, fn) => {
				const p = get(name);
				p.fns.add(fn);
				return () => p.fns.delete(fn);
			},
		};
	}

	/** Called when a port comes or goes; returns the function that stops it. */
	onChange(fn: () => void): () => void {
		this.changed.add(fn);
		return () => this.changed.delete(fn);
	}

	private tell(): void {
		for (const fn of [...this.changed]) fn();
	}
}

/** The port half of LinkMachine. */
export type PagePorts = {
	ports(): string[];
	text(port: string): string;
	write(port: string, text: string): void;
	listen(port: string, fn: (text: string) => void): () => void;
};

type Port = { tty: Tty; text: string; fns: Set<(text: string) => void>; off: () => void };
