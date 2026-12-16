/**
 * Titan's web (VIRTUAL-NETWORK.md, "Titan's web"): HTTP/1.0 on port 80 of Titan's address, for
 * the guests' browsers, `http://titan/`. Pages are Svelte components rendered on the server into
 * the HTML of 1994 (old-html.ts), with no style sheets and no scripts.
 *
 *   GET /               Hello: what Titan is, its network's counts, its connections, its files
 *   GET /files/NAME     a file of Titan's own (Adapter.stored), as put by TFTP or PUT
 *   PUT /files/NAME     stores one
 */
import type { Adapter } from "../net/adapter.js";
import { machineNames } from "../net/adapter.js";
import { errorPage, serveHttp, type HttpRequest, type HttpResponse } from "../net/http.js";
import { ipText } from "../net/tcp.js";
import { page } from "./old-html.js";
import Hello from "./pages/Hello.js";

/** What the hello page shows. */
export type TitanStats = {
	names: string[];
	address: string;
	from: string;
	up: string;
	network: string;
	tcp: string;
	connections: string;
	listening: string;
	files: { name: string; href: string; size: number }[];
	sections: { title: string; text: string }[];
};

/** Rows as columns of text, the first left and the rest right, for a <PRE>. */
export function columns(rows: (string | number)[][]): string {
	const width: number[] = [];
	for (const r of rows) r.forEach((c, i) => (width[i] = Math.max(width[i] ?? 0, String(c).length)));
	return rows.map((r) => r.map((c, i) => (i === 0 ? String(c).padEnd(width[i]!) : String(c).padStart(width[i]!))).join("  ").trimEnd()).join("\n");
}

function since(ms: number): string {
	const s = Math.floor(ms / 1000);
	if (s < 60) return `${s} second${s === 1 ? "" : "s"}`;
	const m = Math.floor(s / 60);
	if (m < 60) return `${m} minute${m === 1 ? "" : "s"}`;
	const h = Math.floor(m / 60);
	return `${h} hour${h === 1 ? "" : "s"} ${m % 60} minute${m % 60 === 1 ? "" : "s"}`;
}

const TYPES: Record<string, string> = {
	html: "text/html",
	htm: "text/html",
	txt: "text/plain",
	md: "text/plain",
	ps: "application/postscript",
	gif: "image/gif",
	jpg: "image/jpeg",
	png: "image/png",
	tcl: "text/plain",
	yml: "text/plain",
};

const typeOf = (name: string) => TYPES[name.slice(name.lastIndexOf(".") + 1).toLowerCase()] ?? "application/octet-stream";

export class TitanWeb {
	readonly started = Date.now();
	/** More for the hello page, from whoever runs Titan: SimCitys on the line, players. */
	sections: () => { title: string; text: string }[] = () => [];
	readonly stop: () => void;

	constructor(
		readonly net: Adapter,
		port = 80,
	) {
		this.stop = serveHttp(net.tcp, port, (req) => this.answer(req));
	}

	stats(from: string): TitanStats {
		const { connections, listening } = this.net.tcp.list;
		const c = this.net.counts;
		const t = this.net.tcp.counts;
		return {
			names: machineNames(this.net.address, this.net.player()),
			address: ipText(this.net.tcp.address),
			from,
			up: since(Date.now() - this.started),
			network: columns([
				["frames from the guest", c.fromGuest],
				["frames to the guest", c.toGuest],
				["ARP answered", c.arp],
				["pings answered", c.ping],
				["TFTP packets sent", c.tftp],
				["routed to the switch", c.routed],
				["dropped", c.dropped],
			]),
			tcp: columns([
				["segments in", t.in],
				["segments out", t.out],
				["bad", t.bad],
				["refused", t.refused],
			]),
			connections: columns(connections.map((k) => [k.local, k.remote, k.state])),
			listening: listening.join(" "),
			files: [...this.net.stored].map(([name, b]) => ({ name, href: `/files/${encodeURIComponent(name)}`, size: b.length })),
			sections: this.sections(),
		};
	}

	answer(req: HttpRequest): HttpResponse {
		if (req.path.startsWith("/files/")) {
			const name = req.path.slice("/files/".length);
			if (req.method === "PUT") {
				this.net.stored.set(name, req.body);
				this.net.received(name, req.body);
				return { status: 201, type: "text/plain", body: `${name}: ${req.body.length} bytes\n` };
			}
			if (req.method !== "GET" && req.method !== "HEAD") return errorPage(405, `${req.method} is not done here.`);
			const b = this.net.stored.get(name);
			return b ? { type: typeOf(name), body: b } : errorPage(404, `Titan has no file ${name}.`);
		}
		if (req.method !== "GET" && req.method !== "HEAD") return errorPage(405, `${req.method} is not done here.`);
		if (req.path === "/" || req.path === "/index.html") return { body: page("Titan", Hello, { stats: this.stats(req.remote.replace(/:\d+$/, "")) }) };
		return errorPage(404, `Titan has no ${req.path}.`);
	}
}
