/**
 * Titan's network stacks (VIRTUAL-NETWORK.md, "Titan on the network"): one per network it is on,
 * side by side as in MNEMOPOLIS.md. inet's TCP is the first; Chaosnet for ITS and the Lisp
 * machines, the ARPANET's NCP, and tiny-mabell's phone calls come later, behind the same
 * interface, so what runs over a connection (SimCity's Tcl, rsh, the link) never asks which.
 */

/**
 * A connection: a byte port (each character one byte, latin1), the same shape as ttyb's, so
 * anything written for a serial line runs over it, and closing.
 */
export interface Conn {
	write(text: string): void;
	/** Calls `fn` with what arrives, from now on; returns the function that stops it. */
	read(fn: (text: string) => void): () => void;
	/** Calls `fn` once when the connection ends; `why` is set when it was not a clean close. */
	closed(fn: (why?: string) => void): () => void;
	/** Says no more; what was written still goes. */
	close(): void;
	/** The two ends, in the network's own notation: `192.168.60.2:23`, `3150 FINGER`, `5551212`. */
	readonly local: string;
	readonly remote: string;
}

export interface Stack {
	/** Which network: "inet", later "chaos", "arpa", "phone". */
	readonly network: string;
	/** Answers connections to a service: a port number, a Chaosnet contact name, a phone number. */
	listen(service: number | string, fn: (c: Conn) => void): () => void;
	/** Opens a connection to a service at an address, in the network's notation. */
	connect(address: string, service: number | string): Promise<Conn>;
}

/** What a stack keeps for each connection's listeners, safe against one that throws. */
export class Hearers<A extends unknown[]> {
	private fns = new Set<(...a: A) => void>();
	add(fn: (...a: A) => void): () => void {
		this.fns.add(fn);
		return () => this.fns.delete(fn);
	}
	tell(...a: A): void {
		for (const fn of [...this.fns]) {
			try {
				fn(...a);
			} catch (e) {
				console.error(e);
			}
		}
	}
	clear(): void {
		this.fns.clear();
	}
}
