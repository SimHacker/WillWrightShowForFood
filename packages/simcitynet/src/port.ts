/**
 * A byte port: characters out, characters in, each a byte (latin1). A SPARCstation's ttyb in the
 * page or in Node, a real serial port, a socket, or one end of a `cable`.
 */
export interface Port {
	write(text: string): void;
	/** Calls `fn` with what arrives, from now on; returns the function that stops it. */
	read(fn: (text: string) => void): () => void;
}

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
}

/** Two ends of a wire: what one writes, the other reads. */
export function cable(): [Port, Port] {
	const a = new Listeners();
	const b = new Listeners();
	return [
		{ write: (text) => b.hear(text), read: (fn) => a.add(fn) },
		{ write: (text) => a.hear(text), read: (fn) => b.add(fn) },
	];
}

/** Plugs two ports together, each one's arrivals written to the other; returns the unplug. */
export function plug(a: Port, b: Port): () => void {
	const offA = a.read((text) => b.write(text));
	const offB = b.read((text) => a.write(text));
	return () => {
		offA();
		offB();
	};
}
