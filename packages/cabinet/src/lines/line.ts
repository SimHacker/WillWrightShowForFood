/**
 * A line: a character stream in two directions, seen from one end. A machine's serial port, a
 * socket, a modem's call, a cable between two machines, and an adaptor's channel are all lines,
 * and anything that speaks characters plugs into one: a terminal in the page, an emulated
 * terminal on another machine, a program, a language model (LINES.md).
 *
 * Characters are a string of codes 0 to 255, one per byte, as a serial port carries them.
 */
export interface Line {
	/** Sends characters out of this end. */
	write(text: string): void;
	/** Calls `fn` with the characters that arrive at this end, from now on; returns a function that stops it. */
	read(fn: (text: string) => void): () => void;
}

/** Listeners on one end of a line, which a port, a cable or an adaptor calls with what arrives. */
export class Listeners {
	private fns = new Set<(text: string) => void>();
	add(fn: (text: string) => void): () => void {
		this.fns.add(fn);
		return () => this.fns.delete(fn);
	}
	hear(text: string): void {
		if (!text) return;
		for (const fn of [...this.fns]) {
			try {
				fn(text);
			} catch (e) {
				console.error(e);
			}
		}
	}
	get size(): number {
		return this.fns.size;
	}
}

/**
 * The page's end of something that sends with `send` and calls `hear` with what it received:
 * a machine's serial port in a worker, a WebSocket, a WebSerial port.
 */
export function endOf(send: (text: string) => void): { line: Line; hear: (text: string) => void } {
	const heard = new Listeners();
	return { line: { write: (text) => text && send(text), read: (fn) => heard.add(fn) }, hear: (text) => heard.hear(text) };
}

/** A cable: two ends, what one writes the other reads. A null modem between two machines' ports. */
export function cable(): [Line, Line] {
	const a = new Listeners();
	const b = new Listeners();
	return [
		{ write: (text) => b.hear(text), read: (fn) => a.add(fn) },
		{ write: (text) => a.hear(text), read: (fn) => b.add(fn) },
	];
}

/** Plugs two lines together, each one's arrivals written to the other; returns the unplug. */
export function plug(a: Line, b: Line): () => void {
	const offA = a.read((text) => b.write(text));
	const offB = b.read((text) => a.write(text));
	return () => {
		offA();
		offB();
	};
}

/** Whole lines out of a stream of characters: `take` gets each, without its CR or LF. */
export class LineSplitter {
	private part = "";
	constructor(private readonly take: (line: string) => void) {}
	push(text: string): void {
		this.part += text;
		let nl;
		while ((nl = this.part.indexOf("\n")) >= 0) {
			const line = this.part.slice(0, nl).replace(/\r$/, "");
			this.part = this.part.slice(nl + 1);
			this.take(line);
		}
	}
	/** What has come since the last newline. */
	get partial(): string {
		return this.part;
	}
}
