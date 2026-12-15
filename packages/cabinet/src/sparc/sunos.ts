// What `ps` and `vmstat` would say, read from a running SunOS 4.1 kernel's memory with no help from
// it: the panels peek through the MMU (Sun4c.peek), and /vmunix's symbols say where to look.
// struct proc offsets are from the disk's own <sys/proc.h> (4.1.4, sparc; uid_t is a short).
// The command name is u_comm, after the u area's struct pcb (868 bytes on a sun4c: label_t is two
// ints, 12 saved windows, no STD_REF_MMU), u_procp and u_ar0. u_procp has to point back at the
// proc, which is how a u area that is not the one expected shows.

import type { Symbols } from "./symbols.js";

export interface Peek {
	peek(va: number): number | null;
}

const P_NXT = 8;
const P_UAREA = 28;
const P_PRI = 33;
const P_STAT = 35;
const P_NICE = 37;
const P_FLAG = 56;
const P_UID = 60;
const P_PID = 68;
const P_PPID = 70;
const P_TSIZE = 84;
const P_DSIZE = 88;
const P_SSIZE = 92;
const P_RSSIZE = 96;
const P_WCHAN = 108;
const P_PCTCPU = 112;
const P_PGRP = 66;
const P_SESSP = 152;
const S_SID = 0;
const S_TTYD = 12;
const SLOAD = 0x1;
const SSYS = 0x2;
const FSCALE = 256;
const MAXCOMLEN = 16;
const U_PROCP = 868;
const U_COMM = U_PROCP + 8;
/** What ps calls the kernel's own processes, whose u areas are not where p_uarea says. */
const SYSTEM_NAMES: Record<number, string> = { 0: "swapper", 2: "pagedaemon" };
const STATES = ["", "sleeping", "waiting", "running", "starting", "zombie", "stopped"];

export interface SunosProc {
	addr: number;
	pid: number;
	ppid: number;
	uid: number;
	state: string;
	flag: number;
	pri: number;
	nice: number;
	/** What it is asleep on, 0 if nothing. */
	wchan: number;
	/** That as symbol+offset, when the symbols name it. */
	wchanName: string;
	/** Empty when its u area is swapped out, as ps would show it in brackets from the swap. */
	comm: string;
	/** Text, data and stack, and resident, in 4 KB pages. */
	size: number;
	rss: number;
	/** Recent share of the CPU, 0 to 1. */
	cpu: number;
	loaded: boolean;
	system: boolean;
	pgrp: number;
	/** The session's id, and its controlling terminal as a device number (major << 8 | minor), 0 for none. */
	sid: number;
	tty: number;
	/** The u area's address, for the files. */
	uarea: number;
}

export interface SunosStats {
	hostname: string;
	version: string;
	/** Seconds on the machine's clock, and since it booted. */
	time: number;
	uptime: number;
	load: [number, number, number];
	/** Pages of 4 KB. */
	freemem: number;
	physmem: number;
	/** Clock ticks in user, nice, system and idle. */
	cpTime: [number, number, number, number];
	/** Since boot (the kernel's sum; its cnt starts again each second) and over the last few (rate). */
	sum: Vm;
	rate: Vm;
	/** Transfers per disk drive since boot. */
	diskXfers: number[];
	ttyIn: number;
	ttyOut: number;
}

export interface Vm {
	swtch: number;
	trap: number;
	syscall: number;
	intr: number;
	pgin: number;
	pgout: number;
	faults: number;
	zfod: number;
	scan: number;
}

/** A word-at-a-time reader of kernel memory; null for anything not mapped. */
class Reader {
	constructor(private m: Peek) {}
	word(va: number): number | null {
		const w = this.m.peek(va & ~3);
		return w == null ? null : w >>> 0;
	}
	half(va: number): number | null {
		const w = this.word(va);
		return w == null ? null : (va & 2 ? w : w >>> 16) & 0xffff;
	}
	byte(va: number): number | null {
		const w = this.word(va);
		return w == null ? null : (w >>> (24 - (va & 3) * 8)) & 0xff;
	}
	signedByte(va: number): number | null {
		const b = this.byte(va);
		return b == null ? null : (b << 24) >> 24;
	}
	string(va: number, max: number): string {
		let s = "";
		for (let i = 0; i < max; i++) {
			const b = this.byte(va + i);
			if (!b) break;
			s += String.fromCharCode(b);
		}
		return s;
	}
}

function named(syms: Symbols, va: number): string {
	if (!va) return "";
	const at = syms.at(va);
	if (!at || at.offset > 0x10000) return va.toString(16).padStart(8, "0");
	return at.offset ? `${at.symbol.name}+${at.offset.toString(16)}` : at.symbol.name;
}

/** The command name, or null when the u area is not in memory (swapped out) or not this proc's. */
function commOf(r: Reader, proc: number, uarea: number): string | null {
	if (!uarea || r.word(uarea + U_PROCP) !== proc) return null;
	return r.string(uarea + U_COMM, MAXCOMLEN);
}

/** The processes, in the kernel's allproc order; null if the kernel's tables can't be read. */
export function sunosProcs(m: Peek, syms: Symbols, limit = 1024): SunosProc[] | null {
	const allproc = syms.get("_allproc");
	if (!allproc) return null;
	const r = new Reader(m);
	const out: SunosProc[] = [];
	let p = r.word(allproc.value);
	if (p == null) return null;
	while (p && out.length < limit) {
		const flag = r.word(p + P_FLAG);
		const pid = r.half(p + P_PID);
		if (flag == null || pid == null) break;
		const uarea = r.word(p + P_UAREA) ?? 0;
		const tsize = r.word(p + P_TSIZE) ?? 0;
		const dsize = r.word(p + P_DSIZE) ?? 0;
		const ssize = r.word(p + P_SSIZE) ?? 0;
		const wchan = r.word(p + P_WCHAN) ?? 0;
		const system = !!(flag & SSYS);
		const sess = r.word(p + P_SESSP) ?? 0;
		out.push({
			addr: p,
			pid,
			ppid: r.half(p + P_PPID) ?? 0,
			uid: r.half(p + P_UID) ?? 0,
			state: STATES[r.byte(p + P_STAT) ?? 0] ?? "?",
			flag,
			pri: r.signedByte(p + P_PRI) ?? 0,
			nice: (r.signedByte(p + P_NICE) ?? 20) - 20,
			wchan,
			wchanName: named(syms, wchan),
			comm: commOf(r, p, uarea) || (system ? (SYSTEM_NAMES[pid] ?? "") : ""),
			size: tsize + dsize + ssize,
			rss: r.word(p + P_RSSIZE) ?? 0,
			cpu: (r.word(p + P_PCTCPU) ?? 0) / FSCALE,
			loaded: !!(flag & SLOAD),
			system,
			pgrp: r.half(p + P_PGRP) ?? 0,
			sid: sess ? (r.word(sess + S_SID) ?? 0) : 0,
			tty: sess ? (r.half(sess + S_TTYD) ?? 0) : 0,
			uarea,
		});
		p = r.word(p + P_NXT);
	}
	return out;
}

function vm(r: Reader, at: number | undefined): Vm {
	const w = (i: number) => (at == null ? 0 : (r.word(at + i * 4) ?? 0));
	return {
		swtch: w(0),
		trap: w(1),
		syscall: w(2),
		intr: w(3),
		pgin: w(7),
		pgout: w(8),
		zfod: w(16),
		faults: w(22),
		scan: w(23),
	};
}

/** The kernel's counters; null if it isn't running yet (no hostname, no clock). */
export function sunosStats(m: Peek, syms: Symbols): SunosStats | null {
	const r = new Reader(m);
	const at = (name: string) => syms.get(name)?.value;
	const w = (name: string, i = 0) => {
		const a = at(name);
		return a == null ? 0 : (r.word(a + i * 4) ?? 0);
	};
	const time = at("_time");
	if (time == null || r.word(time) == null) return null;
	const now = w("_time") + w("_time", 1) / 1e6;
	const booted = w("_boottime") + w("_boottime", 1) / 1e6;
	const ndrive = Math.min(8, w("_dk_ndrive") || 4);
	return {
		hostname: at("_hostname") == null ? "" : r.string(at("_hostname")!, 64),
		version: at("_version") == null ? "" : r.string(at("_version")!, 160).trim(),
		time: now,
		uptime: booted ? now - booted : 0,
		load: [w("_avenrun") / FSCALE, w("_avenrun", 1) / FSCALE, w("_avenrun", 2) / FSCALE],
		freemem: w("_freemem"),
		physmem: w("_physmem"),
		cpTime: [w("_cp_time"), w("_cp_time", 1), w("_cp_time", 2), w("_cp_time", 3)],
		sum: vm(r, at("_sum")),
		rate: vm(r, at("_rate")),
		diskXfers: Array.from({ length: ndrive }, (_, i) => w("_dk_xfer", i)),
		ttyIn: w("_tk_nin"),
		ttyOut: w("_tk_nout"),
	};
}
