/**
 * Titan's web (VIRTUAL-NETWORK.md, "Titan's web"): HTTP/1.0 on port 80 of Titan's address, for
 * the guests' browsers, `http://titan/`. Pages are one Svelte component rendered on the server
 * into the HTML of 1994 (old-html.ts), with no style sheets and no scripts.
 *
 *   GET /               the dashboard: each report's few lines, linked to its page
 *   GET /REPORT[/SUB]   a report's page, or one under it (report.ts)
 *   GET /files/NAME     a file of Titan's own (Adapter.stored), as put by TFTP or PUT
 *   PUT /files/NAME     stores one
 *
 * Titan's own reports are the network, TCP, its files and this web; whoever runs Titan adds
 * more with `add`: the machines and their screens (machines.ts), SunOS, SimCity.
 */
import type { Adapter } from "../net/adapter.js";
import { GUEST_IP, GUEST_MAC, ROUTER_IP, ROUTER_MAC, machineNames } from "../net/adapter.js";
import { errorPage, serveHttp, type HttpRequest, type HttpResponse } from "../net/http.js";
import { ipText } from "../net/tcp.js";
import { page } from "./old-html.js";
import Page from "./pages/Page.js";
import { columns, since, size, tableRows, type Block, type Report } from "./report.js";

export { columns, since, size, type Block, type Report, type Table } from "./report.js";
export { sunosReport, vmunixSymbols, type SunosView } from "./sunos-report.js";
export { frameBufferPicture, machinesReport, type Machine, type Screen } from "./machines.js";
export { encodeGif, encodeJpeg, rgba, shrink, type Indexed } from "./images.js";

/** What Page.svelte is given: a block's table already laid out as lines, a heading's link. */
export type PageProps = {
	title: string;
	here: string;
	nav: { href: string; title: string }[];
	blocks: (Omit<Block, "table"> & { href?: string; rows?: ReturnType<typeof tableRows> })[];
};

/** Well-known ports, as /etc/services names them, for the TCP page. */
const SERVICES: Record<number, string> = { 21: "ftp", 23: "telnet", 25: "smtp", 69: "tftp", 79: "finger", 80: "http", 513: "login", 514: "shell", 515: "printer", 2000: "news", 6000: "x11", 7777: "simcity" };

const TYPES: Record<string, string> = {
	html: "text/html",
	htm: "text/html",
	txt: "text/plain",
	md: "text/plain",
	ps: "application/postscript",
	pdf: "application/pdf",
	gif: "image/gif",
	jpg: "image/jpeg",
	png: "image/png",
	tcl: "text/plain",
	yml: "text/plain",
};

const typeOf = (name: string) => TYPES[name.slice(name.lastIndexOf(".") + 1).toLowerCase()] ?? "application/octet-stream";
const macText = (mac: Uint8Array) => [...mac].map((b) => b.toString(16).padStart(2, "0")).join(":");
const hostOf = (remote: string) => remote.replace(/:\d+$/, "");
/** What Titan runs in: a browser's User-Agent, or Node's version. */
const host = (() => {
	const g = globalThis as { navigator?: { userAgent?: string }; process?: { versions?: { node?: string } } };
	const node = g.process?.versions?.node;
	return node ? `Node.js ${node}` : (g.navigator?.userAgent ?? "a JavaScript host");
})();

/** The requests kept for the web's page. */
const LOGGED = 100;

type Logged = { at: number; from: string; method: string; path: string; status: number; bytes: number; agent: string };

export class TitanWeb {
	readonly started = Date.now();
	readonly stop: () => void;
	private readonly reports: Report[] = [];
	private readonly log: Logged[] = [];
	private requests = 0;
	private readonly agents = new Map<string, number>();

	constructor(
		readonly net: Adapter,
		port = 80,
	) {
		this.reports.push(this.networkReport(), this.tcpReport(), this.filesReport(), this.webReport());
		this.stop = serveHttp(net.tcp, port, async (req) => {
			let res: HttpResponse;
			try {
				res = await this.answer(req);
			} catch (e) {
				res = errorPage(500, (e as Error).message);
			}
			this.logged(req, res);
			return res;
		});
	}

	/** Adds a report: on the dashboard after those there, and in every page's links. Its path replaces one there. */
	add(r: Report): void {
		const i = this.reports.findIndex((x) => x.path === r.path);
		if (i >= 0) this.reports[i] = r;
		else this.reports.push(r);
	}

	/** The guest's names in the room, the first what it is called: player0, m1.player2. */
	get names(): string[] {
		return machineNames(this.net.address, this.net.player());
	}

	private nav() {
		return [{ href: "/", title: "Titan" }, ...this.reports.map((r) => ({ href: r.path, title: r.title }))];
	}

	private render(title: string, here: string, blocks: PageProps["blocks"]): string {
		return page(title, Page, { title, here, nav: this.nav(), blocks });
	}

	private laidOut(blocks: Block[]): PageProps["blocks"] {
		return blocks.map(({ table, ...b }) => (table ? { ...b, rows: tableRows(table) } : b));
	}

	/** The dashboard: who is asking, what Titan is, and each report's lines. */
	dashboard(from: string): string {
		const names = this.names;
		const blocks: PageProps["blocks"] = [
			{
				p: `Hello, ${from}. This is Titan, the cabinet's side of the network, at ${ipText(ROUTER_IP)}: a host written in TypeScript, running beside ${names[0]} in ${host}. It has been up ${since(Date.now() - this.started)}, and its clock says ${new Date().toUTCString()}.`,
			},
			{
				p: `Titan sees all of ${names[0]} from outside. Nothing on these pages runs on ${names[0]}: no ps, no netstat, no program of Titan's inside it. Titan lives in the emulator around the machine, so it reads the machine directly, the way a logic analyzer on the bus would, while the machine runs on without knowing.`,
			},
			{
				p: `The processes, the memory and the sockets come from the running kernel's own memory, found through the symbols in the boot disk's /vmunix. The screens are the frame buffers' memory, turned into pictures. The disks are their image files. The network counts are Titan's own, since every packet passes through it.`,
			},
			{ links: [{ href: `http://${names[0]}/`, text: names[0]!, note: "the machine's own site, served by its Apache" }] },
		];
		for (const r of this.reports) {
			let summary: string;
			try {
				summary = r.summary();
			} catch (e) {
				summary = `(${(e as Error).message})`;
			}
			blocks.push({ heading: r.title, href: r.path, pre: summary });
		}
		return this.render("Titan", "/", blocks);
	}

	answer(req: HttpRequest): HttpResponse | Promise<HttpResponse> {
		const file = /^\/files\/(.+)$/.exec(req.path)?.[1];
		if (file) {
			if (req.method === "PUT") {
				this.net.stored.set(file, req.body);
				this.net.received(file, req.body);
				return { status: 201, type: "text/plain", body: `${file}: ${req.body.length} bytes\n` };
			}
			if (req.method !== "GET" && req.method !== "HEAD") return errorPage(405, `${req.method} is not done here.`);
			const b = this.net.stored.get(file);
			return b ? { type: typeOf(file), body: b } : errorPage(404, `Titan has no file ${file}.`);
		}
		if (req.method !== "GET" && req.method !== "HEAD") return errorPage(405, `${req.method} is not done here.`);
		if (req.path === "/" || req.path === "/index.html") return { body: this.dashboard(hostOf(req.remote)) };
		const path = req.path.replace(/\/+$/, "");
		const r = this.reports.find((x) => path === x.path || path.startsWith(`${x.path}/`));
		if (!r) return errorPage(404, `Titan has no ${req.path}.`);
		const sub = path.slice(r.path.length + 1);
		const raw = r.file?.(sub);
		if (raw) return raw;
		let blocks: Block[] | null;
		try {
			blocks = r.blocks(sub);
		} catch (e) {
			return errorPage(500, `${r.title}: ${(e as Error).message}`);
		}
		if (!blocks) return errorPage(404, `${r.title} has no ${sub}.`);
		return { body: this.render(sub ? `${r.title}: ${sub}` : r.title, sub ? path : r.path, this.laidOut(blocks)) };
	}

	private logged(req: HttpRequest, res: HttpResponse): void {
		const agent = req.headers["user-agent"] ?? "(none said)";
		const body = res.body ?? "";
		this.requests++;
		this.agents.set(agent, (this.agents.get(agent) ?? 0) + 1);
		this.log.push({ at: Date.now(), from: hostOf(req.remote), method: req.method, path: req.path, status: res.status ?? 200, bytes: body.length, agent });
		if (this.log.length > LOGGED) this.log.shift();
	}

	private networkReport(): Report {
		const net = this.net;
		const counts = () => {
			const c = net.counts;
			return columns([
				["frames from the guest", c.fromGuest],
				["frames to the guest", c.toGuest],
				["ARP answered", c.arp],
				["pings answered", c.ping],
				["TFTP packets sent", c.tftp],
				["routed to the switch", c.routed],
				["dropped", c.dropped],
			]);
		};
		return {
			path: "/network",
			title: "Network",
			summary: () => {
				const c = net.counts;
				return `${this.names[0]}, player ${net.player()}, ${ipText(net.address)} in the room\n${c.fromGuest} frames in, ${c.toGuest} out, ${c.routed} routed, ${c.dropped} dropped`;
			},
			blocks: (sub) =>
				sub
					? null
					: [
							{
								heading: "Addresses",
								table: {
									head: ["", "IP", "Ethernet"],
									rows: [
										["Titan, the router", ipText(ROUTER_IP), macText(ROUTER_MAC)],
										["the guest", ipText(GUEST_IP), macText(GUEST_MAC)],
										["the guest, to the room", ipText(net.address), ""],
									],
									left: [0, 1, 2],
								},
							},
							{ p: `The guest is ${this.names[0]} to the room and ${this.names[1]} to its own fleet. Every snapshot calls itself tumtum inside; only Titan knows its names, and tells them by TFTP.` },
							{ heading: "Counts", pre: counts() },
							{
								heading: "What Titan does",
								p: "Answers ARP and pings for its address; serves TFTP, both ways; speaks TCP for its own ports; and passes the guest's packets to the other machines in the room, rewriting its address to the room's, one to one.",
							},
						],
		};
	}

	private tcpReport(): Report {
		const tcp = this.net.tcp;
		const service = (port: number) => SERVICES[port] ?? "";
		const portOf = (a: string) => Number(a.slice(a.lastIndexOf(":") + 1));
		return {
			path: "/tcp",
			title: "TCP",
			summary: () => {
				const { connections, listening } = tcp.list;
				return `listening on ${listening.join(" ") || "nothing"}\n${connections.length} connection${connections.length === 1 ? "" : "s"}, ${tcp.counts.in} segments in, ${tcp.counts.out} out`;
			},
			blocks: (sub) => {
				if (sub) return null;
				const { connections, listening } = tcp.list;
				const t = tcp.counts;
				return [
					{ heading: "Listening", table: { head: ["port", "service"], rows: listening.map((p) => [p, service(p)]), left: [1] } },
					connections.length
						? { heading: "Connections", table: { head: ["local", "remote", "state", "service"], rows: connections.map((k) => [k.local, k.remote, k.state, service(portOf(k.local)) || service(portOf(k.remote))]), left: [0, 1, 2, 3] } }
						: { heading: "Connections", p: "None." },
					{
						heading: "Counts",
						pre: columns([
							["segments in", t.in],
							["segments out", t.out],
							["bad", t.bad],
							["refused", t.refused],
						]),
					},
				];
			},
		};
	}

	private filesReport(): Report {
		const stored = this.net.stored;
		return {
			path: "/files",
			title: "Files",
			summary: () => {
				const total = [...stored.values()].reduce((n, b) => n + b.length, 0);
				return stored.size ? `${stored.size} file${stored.size === 1 ? "" : "s"}, ${size(total)}: ${[...stored.keys()].slice(0, 6).join(" ")}${stored.size > 6 ? " ..." : ""}` : "none yet";
			},
			blocks: (sub) =>
				sub
					? null
					: [
							stored.size ? { links: [...stored].map(([name, b]) => ({ href: `/files/${encodeURIComponent(name)}`, text: name, note: size(b.length) })) } : { p: "Titan has no files yet." },
							{ heading: "Putting and getting", p: "By TFTP from the Sun, both ways. In binary mode the bytes are kept as they are; in ASCII, as text with Unix newlines." },
							{ pre: "tftp titan\ntftp> binary\ntftp> put city.cty\ntftp> get city.cty" },
							{ p: "Or by HTTP: PUT /files/NAME stores one, and GET /files/NAME gets it back." },
						],
		};
	}

	private webReport(): Report {
		return {
			path: "/web",
			title: "Web",
			summary: () => {
				const last = this.log.at(-1);
				return `${this.requests} request${this.requests === 1 ? "" : "s"} from ${this.agents.size} kind${this.agents.size === 1 ? "" : "s"} of browser${last ? `\nlast: ${last.method} ${last.path} from ${last.from}, ${since(Date.now() - last.at)} ago` : ""}`;
			},
			blocks: (sub) => {
				if (sub) return null;
				const now = Date.now();
				return [
					{ heading: "Browsers", table: { head: ["requests", "User-Agent"], rows: [...this.agents].sort((a, b) => b[1] - a[1]).map(([a, n]) => [n, a]), left: [1] } },
					{
						heading: `The last ${this.log.length} requests`,
						table: { head: ["ago", "from", "", "path", "status", "bytes"], rows: [...this.log].reverse().map((l) => [since(now - l.at), l.from, l.method, l.path, l.status, l.bytes]), left: [1, 2, 3] },
					},
				];
			},
		};
	}
}
