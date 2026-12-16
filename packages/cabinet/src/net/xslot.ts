/**
 * An X client slot on the guest's X server, held by Titan: a connection that asks for nothing
 * after its setup. An X server gives a new connection its lowest free slot, and the slot is the
 * high bits of every resource ID the client makes (its resource-id-base). Two workstations
 * resumed from like snapshots give a client the same slot on both, and a program with a
 * connection to each, as SimCity for X11 is with its players, makes the same IDs on both
 * displays. Tk 3's pixmap table is keyed by the ID alone (tkpixmap.c), so SimCity then mixes up
 * the two displays' icon sizes. Player p's machine holds p slots before SimCity dials in, and
 * SimCity's slot there is p further on (VIRTUAL-NETWORK.md, "Joining a game").
 */
import type { Conn } from "./stack.js";
import type { Tcp } from "./tcp.js";

/** A connection setup: big-endian, protocol 11.0, no authorization. */
const SETUP = "B\0\0\x0b\0\0\0\0\0\0\0\0";

/**
 * Opens a connection to the X server at `guest`:6000 and waits for its setup reply, up to
 * `wait` ms. `base` is the resource-id-base the server gave it, or -1 if the server refused.
 */
export async function holdXSlot(tcp: Tcp, guest: string, wait = 10000): Promise<{ conn: Conn; base: number }> {
	const conn = await tcp.connect(guest, 6000);
	const reply = new Promise<string>((done) => {
		let got = "";
		const off = conn.read((t) => {
			got += t;
			if (got.length < 16) return;
			off();
			done(got);
		});
		setTimeout(() => done(got), wait);
	});
	conn.write(SETUP);
	const r = await reply;
	const word = (i: number) => ((r.charCodeAt(i) << 24) | (r.charCodeAt(i + 1) << 16) | (r.charCodeAt(i + 2) << 8) | r.charCodeAt(i + 3)) >>> 0;
	return { conn, base: r.length >= 16 && r.charCodeAt(0) === 1 ? word(12) : -1 };
}
