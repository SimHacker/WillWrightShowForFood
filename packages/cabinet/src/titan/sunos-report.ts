/**
 * SunOS, as Titan's web tells it (report.ts): what `ps`, `vmstat` and `netstat -a` would say,
 * read from the running kernel's memory from outside (sparc/sunos.ts), with a page for each
 * process and its open files. Whoever has the machine gives Titan the way to look: its memory and
 * /vmunix's symbols, or why there are none yet.
 *
 *   /sunos         the kernel's counters and the processes
 *   /sunos/PID     one process: its fields, parent, children and open files
 *   /sunos/net     every socket, with the processes that have it open
 */
import { sunosFiles, sunosNames, sunosProcs, sunosStats, sunosString, ttyName, type Peek, type SunosProc, type SunosStats } from "../sparc/sunos.js";
import { aoutSymbolsRead, type Symbols } from "../sparc/symbols.js";
import { columns, since, type Block, type Report } from "./report.js";

/** The machine's memory and the kernel's symbols, or a note why there are no symbols. */
export type SunosView = { m: Peek; syms: Symbols | null; note: string } | null;

const k = (pages: number) => `${pages * 4}K`;
const hex = (n: number) => `0x${(n >>> 0).toString(16)}`;
const command = (p: SunosProc) => p.comm || "(swapped)";
/** Whether its u area, and so its open files, can be read: in memory, and found to be its own. */
const readable = (p: SunosProc) => p.loaded && !!p.comm && !p.system;

function cpu(s: SunosStats): string {
	const total = s.cpTime.reduce((a, b) => a + b, 0) || 1;
	const pc = (i: number) => `${Math.round((100 * s.cpTime[i]!) / total)}%`;
	return `${pc(0)} user, ${pc(1)} nice, ${pc(2)} system, ${pc(3)} idle`;
}

function kernel(s: SunosStats): Block[] {
	return [
		{
			heading: "The kernel",
			pre: columns(
				[
					["hostname", s.hostname],
					["version", s.version.split("\n")[0] ?? ""],
					["its clock", new Date(s.time * 1000).toUTCString()],
					["up", since(s.uptime * 1000)],
					["load", s.load.map((l) => l.toFixed(2)).join(" ")],
					["memory", `${k(s.freemem)} free of ${k(s.physmem)}`],
					["CPU since boot", cpu(s)],
					["disk transfers", s.diskXfers.join(" ")],
					["tty characters", `${s.ttyIn} in, ${s.ttyOut} out`],
				],
				[0, 1],
			),
		},
		{
			heading: "Since boot, and each second lately",
			table: {
				head: ["", "since boot", "a second"],
				rows: (["syscall", "trap", "intr", "swtch", "faults", "zfod", "pgin", "pgout", "scan"] as const).map((n) => [n, s.sum[n], s.rate[n]]),
			},
		},
	];
}

function processes(procs: SunosProc[]): Block {
	return {
		heading: `Processes (${procs.length})`,
		table: {
			head: ["PID", "PPID", "UID", "STAT", "PRI", "NI", "SZ", "RSS", "%CPU", "TT", "WCHAN", "COMMAND"],
			rows: procs.map((p) => [p.pid, p.ppid, p.uid, p.state, p.pri, p.nice, k(p.size), k(p.rss), (p.cpu * 100).toFixed(1), ttyName(p.tty), p.wchanName || (p.wchan ? hex(p.wchan) : ""), command(p)]),
			hrefs: procs.map((p) => `/sunos/${p.pid}`),
			left: [3, 9, 10, 11],
		},
	};
}

function oneProcess(view: NonNullable<SunosView>, procs: SunosProc[], pid: number): Block[] | null {
	const p = procs.find((x) => x.pid === pid);
	if (!p) return null;
	const parent = procs.find((x) => x.pid === p.ppid);
	const children = procs.filter((x) => x.ppid === p.pid && x !== p);
	const blocks: Block[] = [
		{
			heading: command(p),
			pre: columns(
				[
					["pid", p.pid],
					["parent", p.ppid],
					["uid", p.uid],
					["process group", p.pgrp],
					["session", p.sid],
					["terminal", ttyName(p.tty)],
					["state", `${p.state}${p.loaded ? "" : ", swapped out"}${p.system ? ", the kernel's" : ""}`],
					["priority, nice", `${p.pri}, ${p.nice}`],
					["size, resident", `${k(p.size)}, ${k(p.rss)}`],
					["CPU lately", `${(p.cpu * 100).toFixed(1)}%`],
					["asleep on", p.wchan ? p.wchanName || hex(p.wchan) : "nothing"],
					["struct proc", hex(p.addr)],
					["u area", hex(p.uarea)],
				],
				[0, 1],
			),
		},
	];
	const links = [...(parent && parent !== p ? [{ href: `/sunos/${parent.pid}`, text: `${parent.pid} ${command(parent)}`, note: "its parent" }] : []), ...children.map((c) => ({ href: `/sunos/${c.pid}`, text: `${c.pid} ${command(c)}`, note: "a child" }))];
	if (links.length) blocks.push({ heading: "Family", links });
	const files = view.syms && readable(p) ? sunosFiles(view.m, p, sunosNames(view.m, view.syms)) : null;
	if (!files) blocks.push({ heading: "Open files", p: "Not readable: its u area is swapped out, or it is the kernel's." });
	else
		blocks.push({
			heading: `Open files (${files.length})`,
			table: {
				head: ["FD", "MODE", "KIND", "OFFSET", "WHAT"],
				rows: files.map((f) => [f.fd, f.mode, f.kind, f.socket ? "" : f.offset, f.socket ? `${f.socket.family} ${f.socket.proto || f.socket.type} ${f.socket.local} ${f.socket.foreign} ${f.socket.state}`.trim() : f.path || (f.rdev ? ttyName(f.rdev) : f.ino ? `inode ${f.ino}` : "")]),
				left: [1, 2, 4],
			},
		});
	return blocks;
}

function sockets(view: NonNullable<SunosView>, procs: SunosProc[]): Block[] {
	const names = view.syms ? sunosNames(view.m, view.syms) : undefined;
	const seen = new Map<number, { row: (string | number)[]; pids: Set<number> }>();
	for (const p of procs.filter(readable)) {
		for (const f of sunosFiles(view.m, p, names) ?? []) {
			const s = f.socket;
			if (!s) continue;
			const had = seen.get(s.addr);
			if (had) had.pids.add(p.pid);
			else seen.set(s.addr, { row: [`${s.family}/${s.proto || s.type}`, s.local, s.foreign, s.state, s.rcv, s.snd], pids: new Set([p.pid]) });
		}
	}
	const all = [...seen.values()];
	return [
		{
			heading: `Sockets (${all.length})`,
			table: { head: ["PROTO", "LOCAL", "FOREIGN", "STATE", "RECV-Q", "SEND-Q", "PIDS"], rows: all.map((x) => [...x.row, [...x.pids].join(" ")]), hrefs: all.map((x) => `/sunos/${[...x.pids][0]}`), left: [0, 1, 2, 3, 6] },
		},
		{ p: "A socket open in more than one process is listed once, linked to the first. Processes swapped out are not counted: their open files are on the swap device." },
	];
}

/** /vmunix's symbols from a boot disk's root, or why there are none. */
export function vmunixSymbols(fs: { lookup(path: string, follow?: boolean): number | null; readRange(ino: number, at: number, n: number): Uint8Array }): Symbols | string {
	const ino = fs.lookup("/vmunix", true);
	if (ino == null) return "The boot disk has no /vmunix.";
	const syms = aoutSymbolsRead((at, n) => fs.readRange(ino, at, n));
	return syms?.get("_version") ? syms : "/vmunix has no symbols.";
}

/** The SunOS report, looking through `view` each time it is asked. Symbols count only for the kernel they came from. */
export function sunosReport(get: () => SunosView): Report {
	const view = (): SunosView => {
		const v = get();
		const version = v?.syms?.get("_version");
		if (v && version && !sunosString(v.m, version.value, 8).startsWith("SunOS")) return { ...v, syms: null, note: "The kernel running is not the boot disk's /vmunix, or has not started yet." };
		return v;
	};
	return {
		path: "/sunos",
		title: "SunOS",
		summary: () => {
			const v = view();
			if (!v?.syms) return v?.note || "No machine yet.";
			const s = sunosStats(v.m, v.syms);
			const procs = sunosProcs(v.m, v.syms);
			if (!s) return "The kernel is not running yet.";
			return `${s.hostname}: ${s.version.split("\n")[0]?.trim()}\nup ${since(s.uptime * 1000)}, load ${s.load.map((l) => l.toFixed(2)).join(" ")}, ${procs?.length ?? "?"} processes, ${k(s.freemem)} free of ${k(s.physmem)}`;
		},
		blocks: (sub) => {
			const v = view();
			if (!v?.syms) return sub ? null : [{ p: v?.note || "No machine yet." }];
			const procs = sunosProcs(v.m, v.syms) ?? [];
			if (sub === "net") return sockets(v, procs);
			if (/^\d+$/.test(sub)) return oneProcess(v, procs, Number(sub));
			if (sub) return null;
			const s = sunosStats(v.m, v.syms);
			return [{ p: "Read from outside: this is what ps, vmstat and netstat would say, but none of them ran. Titan reads the kernel's memory directly, through the symbols in the boot disk's /vmunix, while the machine runs." }, ...(s ? kernel(s) : [{ p: "The kernel is not running yet." }]), { links: [{ href: "/sunos/net", text: "Sockets", note: "netstat -a, with the processes that have each" }] }, processes(procs)];
		},
	};
}
