// The machine link for sparc-recipe.mjs --live (LINES.md, "mx, the machine x-ray CLI"): each
// machine of the run as a LinkMachine, served on DIR/link.sock to mx.mjs and anything else that
// speaks the link's lines of JSON. The socket is the owner's (mode 600).
//
// What SunOS knows is read from the kernel's memory through the MMU (src/sparc/sunos.ts), named
// with /vmunix's symbols, the /dev names and /etc/passwd off the machine's own boot disk, read
// through the same blocks the emulated disk writes, so a file the guest just wrote is seen.

import { chmodSync, existsSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { LineFramer, LinkHost } from "../dist/link/index.js";
import { SparcSlots, aoutSymbolsRead, devNames, slotStopped, sunosFiles, sunosNames, sunosProcs, sunosQueued, sunosStats, truss, trussLine, ttyName } from "../dist/sparc/index.js";
import { Ufs, partitionDevice, readLabel } from "../../sunos-ufs/dist/index.js";
import { hostAddress, machineNames } from "../dist/net/adapter.js";
import { httpFetch } from "../dist/net/http.js";
import { run as rshRun } from "../dist/net/rsh.js";

/** Serves a LinkHost on a Unix socket, one session per connection, each the owner's. */
export function serveLink(path, host, log = () => {}) {
	if (existsSync(path)) rmSync(path, { force: true });
	const server = createServer((sock) => {
		sock.setEncoding("utf8");
		const session = host.session("owner", (r) => {
			if (!sock.destroyed) sock.write(`${JSON.stringify(r)}\n`);
		});
		const framer = new LineFramer((msg) => void session.handle(msg));
		sock.on("data", (chunk) => framer.push(chunk));
		sock.on("close", () => session.end());
		sock.on("error", () => session.end());
	});
	server.on("error", (e) => log(`link: ${e.message}`));
	server.listen(path, () => {
		chmodSync(path, 0o600);
		log(`link ${path}`);
	});
	return server;
}

/** The boot disk's file system, from the disk's block device: /vmunix's symbols, device names, users. */
function diskView(blocks) {
	let fs;
	const open = () => {
		if (fs !== undefined) return fs;
		try {
			const device = { blocks: blocks.blocks, read: (lba, n, into) => blocks.read(lba, n, into), write: () => false };
			fs = new Ufs(partitionDevice(device, readLabel(device), "a"));
		} catch {
			fs = null;
		}
		return fs;
	};
	let syms;
	let devs;
	let users;
	let mounts;
	/** Each partition of the boot disk (sd0) as paths by inode, built when first asked. */
	const indexes = new Map();
	const indexOf = (letter) => {
		if (indexes.has(letter)) return indexes.get(letter);
		let index = null;
		try {
			const device = { blocks: blocks.blocks, read: (lba, n, into) => blocks.read(lba, n, into), write: () => false };
			const pfs = new Ufs(partitionDevice(device, readLabel(device), letter));
			index = new Map();
			const queue = [[2, ""]];
			while (queue.length && index.size < 400000) {
				const [dir, path] = queue.shift();
				for (const e of pfs.entries(dir)) {
					if (e.name === "." || e.name === ".." || index.has(e.ino)) continue;
					const p = `${path}/${e.name}`;
					index.set(e.ino, p);
					if ((pfs.inode(e.ino).mode & 0o170000) === 0o040000) queue.push([e.ino, p]);
				}
			}
		} catch {
			index = null;
		}
		indexes.set(letter, index);
		return index;
	};
	return {
		symbols() {
			if (syms !== undefined) return syms;
			const f = open();
			const ino = f?.lookup("/vmunix", true);
			syms = ino == null ? null : aoutSymbolsRead((at, n) => f.readRange(ino, at, n));
			return syms;
		},
		devs() {
			if (devs) return devs;
			const f = open();
			devs = f ? devNames(f) : { chr: new Map(), blk: new Map() };
			return devs;
		},
		/** A UFS file's path from the disk, by its file system's device and inode; "" if not the boot disk's or not found. */
		inodePath(dev, ino) {
			const minor = dev & 255;
			if (minor >> 3 !== 0) return "";
			const letter = "abcdefgh"[minor & 7];
			if (!mounts) {
				mounts = new Map();
				const f = open();
				const at = f?.lookup("/etc/fstab", true);
				if (at != null)
					for (const line of new TextDecoder().decode(f.read(at)).split("\n")) {
						const m = /^\/dev\/sd0([a-h])\s+(\S+)/.exec(line);
						if (m) mounts.set(m[1], m[2]);
					}
			}
			const rel = indexOf(letter)?.get(ino);
			if (!rel) return "";
			const mount = mounts.get(letter) ?? `(sd0${letter})`;
			return mount === "/" ? rel : `${mount}${rel}`;
		},
		users() {
			if (users) return users;
			users = new Map();
			const f = open();
			const ino = f?.lookup("/etc/passwd", true);
			if (ino != null)
				for (const line of new TextDecoder().decode(f.read(ino)).split("\n")) {
					const [name, , uid] = line.split(":");
					if (name && uid && !users.has(Number(uid))) users.set(Number(uid), name);
				}
			return users;
		},
	};
}

const hex = (n) => (n >>> 0).toString(16).padStart(8, "0");

/** A ps letter for each state, as BSD's ps: R, S, T, Z, then W swapped out, N niced, < raised. */
function statOf(p) {
	const s = { running: "R", sleeping: "S", waiting: "S", starting: "R", zombie: "Z", stopped: "T" }[p.state] ?? "?";
	return `${s}${p.loaded ? "" : "W"}${p.nice > 0 ? "N" : p.nice < 0 ? "<" : ""}`;
}

/** What SunOS says about itself, read from a running sun4c's kernel memory. */
function kernelView(m, disk) {
	const peek = { peek: (va) => m.peek(va) };
	const syms = () => {
		const s = disk.symbols();
		if (!s) throw new Error("the boot disk has no /vmunix with symbols");
		if (!sunosStats(peek, s)?.version.startsWith("SunOS")) throw new Error("SunOS is not running yet, or is not the boot disk's /vmunix");
		return s;
	};
	const procsOf = () => sunosProcs(peek, syms()) ?? [];
	/** Every process's open files, once per question. */
	const allFiles = (procs) => {
		const names = sunosNames(peek, syms());
		return procs.map((p) => ({ p, files: sunosFiles(peek, p, names) ?? [] }));
	};
	/** Who holds each socket, as pid/command:fd. */
	const holders = (all) => {
		const by = new Map();
		for (const { p, files } of all)
			for (const f of files) {
				if (!f.socket) continue;
				const list = by.get(f.socket.addr) ?? [];
				list.push(`${p.pid}/${p.comm || "?"}:${f.fd}`);
				by.set(f.socket.addr, list);
			}
		return by;
	};
	const sockText = (s, by) => {
		if (s.family === "inet") return `${s.proto} ${s.local} -> ${s.foreign}${s.state ? ` ${s.state}` : ""}`;
		const peer = s.peer ? (by.get(s.peer)?.join(",") ?? `socket ${hex(s.peer)}`) : "";
		return `unix${s.local ? ` ${s.local}` : ""}${peer ? ` -> ${peer}` : s.foreign ? ` -> ${s.foreign}` : ""}`;
	};
	return {
		ps() {
			const { chr } = disk.devs();
			const users = disk.users();
			return procsOf().map((p) => ({
				user: users.get(p.uid) ?? String(p.uid),
				pid: p.pid,
				ppid: p.ppid,
				pgrp: p.pgrp,
				sid: p.sid,
				cpu: Math.round(p.cpu * 1000) / 10,
				sz: p.size * 4,
				rss: p.rss * 4,
				tt: ttyName(p.tty, chr),
				stat: statOf(p),
				pri: p.pri,
				ni: p.nice,
				wchan: p.wchan ? p.wchanName : "",
				command: p.comm || (p.loaded ? "?" : "<swapped>"),
				proc: hex(p.addr),
			}));
		},
		stat() {
			const s = sunosStats(peek, syms());
			if (!s) return null;
			const total = s.cpTime.reduce((a, b) => a + b, 0) || 1;
			const pct = (i) => Math.round((s.cpTime[i] / total) * 1000) / 10;
			return {
				hostname: s.hostname,
				version: s.version,
				time: new Date(s.time * 1000).toISOString(),
				uptime: Math.round(s.uptime),
				load: s.load.map((x) => Math.round(x * 100) / 100),
				freeKB: s.freemem * 4,
				physKB: s.physmem * 4,
				cpu: { user: pct(0), nice: pct(1), system: pct(2), idle: pct(3) },
				sinceBoot: s.sum,
				rate: s.rate,
				diskXfers: s.diskXfers,
				ttyIn: s.ttyIn,
				ttyOut: s.ttyOut,
			};
		},
		files(pid) {
			const procs = procsOf();
			const p = procs.find((x) => x.pid === pid);
			if (!p) return null;
			const all = allFiles(procs);
			const mine = all.find((x) => x.p === p)?.files;
			if (!mine) return null;
			const { chr, blk } = disk.devs();
			const by = holders(all);
			return mine.map((f) => ({
				fd: f.fd,
				mode: f.mode,
				kind: f.kind,
				name: f.socket
					? sockText(f.socket, by)
					: f.rdev
						? `/dev/${(f.kind === "blk" ? blk : chr).get(f.rdev) ?? `${f.rdev >>> 8},${f.rdev & 255}`}`
						: (f.path && !f.path.startsWith("…") ? f.path : "") || (f.ino && disk.inodePath(f.dev, f.ino)) || f.path || (f.ino ? `inode ${f.ino} on ${f.dev >>> 8},${f.dev & 255}` : ""),
				offset: f.offset,
				...(f.ino ? { ino: f.ino } : {}),
				...(f.socket ? { socket: hex(f.socket.addr), rcv: f.socket.rcv, snd: f.socket.snd } : {}),
				file: hex(f.addr),
			}));
		},
		net() {
			const all = allFiles(procsOf());
			const by = holders(all);
			const seen = new Map();
			for (const { files } of all)
				for (const f of files) {
					const s = f.socket;
					if (!s || seen.has(s.addr)) continue;
					seen.set(s.addr, {
						proto: s.family === "inet" ? s.proto : "unix",
						type: s.type,
						local: s.local,
						foreign: s.family === "inet" ? s.foreign : s.peer ? (by.get(s.peer)?.join(",") ?? hex(s.peer)) : s.foreign,
						state: s.state,
						rcv: s.rcv,
						snd: s.snd,
						procs: by.get(s.addr)?.join(",") ?? "",
						socket: hex(s.addr),
					});
				}
			return [...seen.values()];
		},
		queued(socket, which) {
			return new TextDecoder("latin1").decode(sunosQueued(peek, socket, which));
		},
		/** truss from outside (src/sparc/truss.ts); each call as a record with its truss line. */
		trace(slots, opts, out) {
			const latin1 = new TextDecoder("latin1");
			return truss(slots, peek, syms(), opts, (c) =>
				out({
					pid: c.pid,
					comm: c.comm,
					call: c.name,
					text: c.text,
					result: c.result,
					errno: c.errno,
					...(c.data ? { data: latin1.decode(c.data) } : {}),
					fd: c.args[0],
					line: trussLine(c),
				}),
			);
		},
	};
}

/**
 * A machine of the live run as a LinkMachine. `run` holds what sparc-recipe.mjs has for it: the
 * board (m), its console (con, with text, textB, send and listeners), the port its SimCitys dial
 * (simcities), its boot disk's blocks, and functions to shoot, save and queue steps.
 */
export function sunLinkMachine(name, run) {
	const { m, con } = run;
	const kernel = run.bootDisk ? kernelView(m, diskView(run.bootDisk)) : null;
	const portKey = (p) => (p === "ttyb" ? "b" : "a");
	const slots = new SparcSlots(m.cpu);
	let traces = 0;
	// SimCity for X11 on the machine, on the connection it dials to Titan's 7777 (simcitynet.tcl's SCNDial).
	const simcity = () => run.simcities.city("x11");
	return {
		name,
		kind: "sun4c",
		ports: () => ["ttya", "ttyb"],
		text: (p) => (p === "ttyb" ? con.textB : con.text),
		write: (p, text) => con.sendRaw(text, portKey(p)),
		listen: (p, fn) => con.listen(portKey(p), fn),
		now: () => run.seconds(),
		screens: () => run.screens,
		shot: (screen, rect, shotName) => run.shot(shotName, screen, rect),
		type: async (text) => {
			const r = await run.play([{ type: text }]);
			if (!r.ok) throw new Error(r.error);
		},
		click: async (x, y, screen, button) => {
			const r = await run.play([{ click: { at: [x, y], button: Math.max(0, button - 1), ...(screen ? { screen } : {}) } }]);
			if (!r.ok) throw new Error(r.error);
		},
		play: (steps) => run.play(steps),
		save: (saveName) => run.save(saveName),
		peek: (addr, count) => Array.from({ length: count }, (_, i) => m.peek((addr + i * 4) >>> 0)),
		...(kernel ? { ps: kernel.ps, stat: kernel.stat, files: kernel.files, net: kernel.net, queued: kernel.queued } : {}),
		...(kernel ? { truss: (opts, out) => kernel.trace(slots, { ...opts, by: `truss/${++traces}` }, out) } : {}),
		watch: (fn) => slots.listen((e) => fn({ ...e, pc: hex(e.pc) })),
		slotAdd: (spec) => {
			if ("run" in spec) throw new Error("a slot over the link is data: do: stop, emit or count");
			slots.install(spec);
		},
		slotList: () => slots.list(),
		slotRemove: (by) => slots.remove(by),
		stopped: () => (slots.stopped && slotStopped(m.cpu) ? { ...slots.stopped, pc: hex(slots.stopped.pc) } : null),
		resume: () => slots.resume(),
		...(run.net
			? {
					http: (method, url, headers, body) => {
						const u = new URL(/^[a-z]+:\/\//i.test(url) ? url : url.startsWith("/") ? `http://titan${url}` : `http://${url}`);
						if (u.protocol !== "http:") throw new Error(`${u.protocol} is not spoken here: HTTP only, as in 1994`);
						const address = hostAddress(u.hostname, machineNames(run.net.address, run.net.player()));
						if (!address) throw new Error(`${u.hostname}: not a host this machine's Titan reaches (titan, tumtum, its room names, or an address)`);
						return httpFetch(run.net.tcp, address, Number(u.port) || 80, { method, path: `${u.pathname}${u.search}`, headers: { Host: u.host, ...headers }, body });
					},
					rsh: (host, script) => {
						const address = hostAddress(host, machineNames(run.net.address, run.net.player()));
						if (!address) throw new Error(`${host}: not a host this machine's Titan reaches (tumtum, its room names, or an address)`);
						return rshRun(run.net.tcp, address, script);
					},
				}
			: {}),
		simcity,
	};
}

export { LinkHost };
