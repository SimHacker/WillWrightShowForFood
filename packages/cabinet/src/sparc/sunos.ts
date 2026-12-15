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

/** SunOS 4.1.4's system calls by number, from the disk's <sys/syscall.h>. `ta 0` with the number in %g1. */
export const SUNOS_CALLS: Readonly<Record<number, string>> = {
	1: "exit", 2: "fork", 3: "read", 4: "write", 5: "open", 6: "close", 7: "wait4", 8: "creat",
	9: "link", 10: "unlink", 11: "execv", 12: "chdir", 14: "mknod", 15: "chmod", 16: "chown",
	19: "lseek", 20: "getpid", 24: "getuid", 26: "ptrace", 33: "access", 36: "sync", 37: "kill",
	38: "stat", 40: "lstat", 41: "dup", 42: "pipe", 44: "profil", 47: "getgid", 51: "acct",
	53: "mctl", 54: "ioctl", 55: "reboot", 57: "symlink", 58: "readlink", 59: "execve", 60: "umask",
	61: "chroot", 62: "fstat", 64: "getpagesize", 65: "msync", 69: "sbrk", 70: "sstk", 71: "mmap",
	72: "vadvise", 73: "munmap", 74: "mprotect", 75: "madvise", 76: "vhangup", 78: "mincore",
	79: "getgroups", 80: "setgroups", 81: "getpgrp", 82: "setpgrp", 83: "setitimer", 85: "swapon",
	86: "getitimer", 87: "gethostname", 88: "sethostname", 89: "getdtablesize", 90: "dup2",
	91: "getdopt", 92: "fcntl", 93: "select", 94: "setdopt", 95: "fsync", 96: "setpriority",
	97: "socket", 98: "connect", 99: "accept", 100: "getpriority", 101: "send", 102: "recv",
	104: "bind", 105: "setsockopt", 106: "listen", 108: "sigvec", 109: "sigblock", 110: "sigsetmask",
	111: "sigpause", 112: "sigstack", 113: "recvmsg", 114: "sendmsg", 115: "vtrace",
	116: "gettimeofday", 117: "getrusage", 118: "getsockopt", 120: "readv", 121: "writev",
	122: "settimeofday", 123: "fchown", 124: "fchmod", 125: "recvfrom", 126: "setreuid",
	127: "setregid", 128: "rename", 129: "truncate", 130: "ftruncate", 131: "flock", 133: "sendto",
	134: "shutdown", 135: "socketpair", 136: "mkdir", 137: "rmdir", 138: "utimes", 140: "adjtime",
	141: "getpeername", 142: "gethostid", 144: "getrlimit", 145: "setrlimit", 146: "killpg",
	150: "getsockname", 151: "getmsg", 152: "putmsg", 153: "poll", 155: "nfssvc",
	156: "getdirentries", 157: "statfs", 158: "fstatfs", 159: "unmount", 160: "async_daemon",
	161: "getfh", 162: "getdomainname", 163: "setdomainname", 165: "quotactl", 166: "exportfs",
	167: "mount", 168: "ustat", 169: "semsys", 170: "msgsys", 171: "shmsys", 172: "auditsys",
	173: "rfssys", 174: "getdents", 175: "setsid", 176: "fchdir", 177: "fchroot", 178: "vpixsys",
	179: "aioread", 180: "aiowrite", 181: "aiowait", 182: "aiocancel", 183: "sigpending",
	185: "setpgid", 186: "pathconf", 187: "fpathconf", 188: "sysconf", 189: "uname",
};

/** The process the kernel is running now (`masterprocp`): its proc, pid and command name. */
export function sunosCurrent(m: Peek, syms: Symbols): { proc: number; pid: number; comm: string } | null {
	const at = syms.get("_masterprocp");
	if (!at) return null;
	const r = new Reader(m);
	const proc = r.word(at.value);
	if (!proc) return null;
	const pid = r.half(proc + P_PID);
	if (pid == null) return null;
	return { proc, pid, comm: commOf(r, proc, r.word(proc + P_UAREA) ?? 0) ?? SYSTEM_NAMES[pid] ?? "" };
}

/** Bytes of user memory, through the current context; stops at the first unmapped word. */
export function sunosBytes(m: Peek, va: number, n: number): Uint8Array {
	const r = new Reader(m);
	const out = new Uint8Array(n);
	for (let i = 0; i < n; i++) {
		const b = r.byte(va + i);
		if (b == null) return out.subarray(0, i);
		out[i] = b;
	}
	return out;
}

/** A NUL-terminated string of user memory. */
export function sunosString(m: Peek, va: number, max = 256): string {
	return new Reader(m).string(va, max);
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

// A process's open files and what they lead to, as lsof and netstat would say, with offsets from the
// disk's own headers: <sys/user.h> (u_ofile after the signal state), <sys/file.h>, <sys/vnode.h>,
// <ufs/inode.h>, <sys/socketvar.h>, <sys/protosw.h>, <netinet/in_pcb.h>, <netinet/tcp_var.h>,
// <sys/unpcb.h>, <sys/mbuf.h> and <sys/dnlc.h>. Pipes in SunOS 4 are AF_UNIX socket pairs, so a
// pipe's other end is found through unp_conn.
const U_OFILE = 1248;
const U_LASTFILE = 1576;
const F_FLAG = 0;
const F_TYPE = 4;
const F_COUNT = 6;
const F_DATA = 16;
const F_OFFSET = 20;
const DTYPE_VNODE = 1;
const DTYPE_SOCKET = 2;
const V_FLAG = 0;
const VROOT = 0x01;
const V_OP = 12;
const V_VFSP = 20;
const VFS_VNODECOVERED = 8;
const V_SOCKET = 16;
const V_TYPE = 24;
const V_RDEV = 28;
const V_DATA = 36;
const VTYPES = ["none", "file", "dir", "blk", "chr", "link", "socket", "bad", "fifo"];
const I_NUMBER = 56;
const I_DEV = 54;
const SO_TYPE = 0;
const SO_STATE = 6;
const SO_PCB = 8;
const SO_PROTO = 12;
const SO_RCV = 44;
const SO_SND = 76;
const SB_CC = 0;
const SB_MB = 20;
const PR_DOMAIN = 4;
const PR_PROTOCOL = 8;
const INP_FADDR = 12;
const INP_FPORT = 16;
const INP_LADDR = 20;
const INP_LPORT = 24;
const INP_PPCB = 32;
const T_STATE = 8;
const UNP_SOCKET = 0;
const UNP_VNODE = 4;
const UNP_CONN = 12;
const UNP_ADDR = 24;
const M_NEXT = 0;
const M_OFF = 4;
const M_LEN = 8;
const NC_SIZE = 44;
const NC_VP = 16;
const NC_DP = 20;
const NC_NAMLEN = 24;
const NC_NAME = 25;
const SOCK_TYPES = ["", "stream", "dgram", "raw", "rdm", "seqpacket"];
const FAMILIES: Record<number, string> = { 1: "unix", 2: "inet" };
const PROTOCOLS: Record<number, string> = { 6: "tcp", 17: "udp", 1: "icmp" };
const TCP_STATES = ["CLOSED", "LISTEN", "SYN_SENT", "SYN_RCVD", "ESTABLISHED", "CLOSE_WAIT", "FIN_WAIT_1", "CLOSING", "LAST_ACK", "FIN_WAIT_2", "TIME_WAIT"];

export interface SunosSocket {
	addr: number;
	type: string;
	family: string;
	proto: string;
	/** TCP's state; empty for others. */
	state: string;
	/** inet: address.port; unix: the bound path, if any. */
	local: string;
	foreign: string;
	/** Bytes queued to be read, and to be sent. */
	rcv: number;
	snd: number;
	/** The protocol control block. */
	pcb: number;
	/** unix: the socket at the other end, 0 if none. */
	peer: number;
}

export interface SunosFile {
	fd: number;
	addr: number;
	/** file, dir, chr, blk, link, fifo, socket, or what the type number was. */
	kind: string;
	/** r, w or rw. */
	mode: string;
	flag: number;
	offset: number;
	count: number;
	vnode: number;
	/** A device's number (major << 8 | minor); 0 for others. */
	rdev: number;
	/** A UFS file's inode number and file system device; 0 when not UFS. */
	ino: number;
	dev: number;
	/** From the kernel's name cache; "" when it has forgotten the name. */
	path: string;
	socket: SunosSocket | null;
}

/** The kernel's directory name cache, as names by vnode, for paths. */
export interface SunosNames {
	root: number;
	byVnode: Map<number, { dp: number; name: string }>;
	/** For the root vnode of a mounted file system, the directory it is mounted on; 0 for any other vnode. */
	covered(vp: number): number;
	/** UFS's vnode operations: a vnode with these has an inode as its v_data. */
	ufsOps: number;
}

export function sunosNames(m: Peek, syms: Symbols): SunosNames {
	const r = new Reader(m);
	const byVnode = new Map<number, { dp: number; name: string }>();
	const at = syms.get("_ncache");
	const size = syms.get("_ncsize");
	const root = syms.get("_rootdir");
	const base = at ? (r.word(at.value) ?? 0) : 0;
	const n = size ? Math.min(r.word(size.value) ?? 0, 8192) : 0;
	for (let i = 0; i < n && base; i++) {
		const e = base + i * NC_SIZE;
		const vp = r.word(e + NC_VP);
		const len = r.byte(e + NC_NAMLEN) ?? 0;
		if (!vp || !len || len > 15) continue;
		let name = "";
		for (let j = 0; j < len; j++) name += String.fromCharCode(r.byte(e + NC_NAME + j) ?? 63);
		if (name === "." || name === "..") continue;
		if (!byVnode.has(vp)) byVnode.set(vp, { dp: r.word(e + NC_DP) ?? 0, name });
	}
	const covered = (vp: number) => {
		if (!((r.half(vp + V_FLAG) ?? 0) & VROOT)) return 0;
		const vfs = r.word(vp + V_VFSP) ?? 0;
		return vfs ? (r.word(vfs + VFS_VNODECOVERED) ?? 0) : 0;
	};
	return { root: root ? (r.word(root.value) ?? 0) : 0, byVnode, covered, ufsOps: syms.get("_ufs_vnodeops")?.value ?? 0 };
}

/** A vnode's path from the name cache; a part the cache has forgotten is "…". */
export function sunosPath(names: SunosNames, vp: number): string {
	if (vp === names.root) return "/";
	const parts: string[] = [];
	for (let v = vp, i = 0; v && v !== names.root && i < 64; i++) {
		const e = names.byVnode.get(v);
		const up = e ? 0 : names.covered(v);
		if (up) {
			v = up;
			continue;
		}
		if (!e) {
			parts.push("…");
			break;
		}
		parts.push(e.name);
		v = e.dp;
	}
	if (!parts.length) return "";
	const path = parts.reverse().join("/");
	return parts[0] === "…" ? path : `/${path}`;
}

/** The bytes queued in a socket buffer's mbuf chain, up to `max`. */
function mbufBytes(r: Reader, mb: number, max: number): Uint8Array {
	const out: number[] = [];
	for (let m = mb, i = 0; m && out.length < max && i < 4096; i++) {
		const off = r.word(m + M_OFF) ?? 0;
		const len = r.half(m + M_LEN) ?? 0;
		for (let j = 0; j < len && out.length < max; j++) out.push(r.byte(m + off + j) ?? 0);
		m = r.word(m + M_NEXT) ?? 0;
	}
	return Uint8Array.from(out);
}

const inet = (a: number, port: number) => (a ? `${a >>> 24}.${(a >>> 16) & 255}.${(a >>> 8) & 255}.${a & 255}` : "*") + `.${port || "*"}`;

function unixName(r: Reader, unp: number): string {
	const m = r.word(unp + UNP_ADDR) ?? 0;
	if (!m) return "";
	const off = r.word(m + M_OFF) ?? 0;
	const len = r.half(m + M_LEN) ?? 0;
	let s = "";
	for (let j = 2; j < len && j < 110; j++) {
		const b = r.byte(m + off + j) ?? 0;
		if (!b) break;
		s += String.fromCharCode(b);
	}
	return s;
}

export function sunosSocket(m: Peek, so: number): SunosSocket | null {
	const r = new Reader(m);
	const type = r.half(so + SO_TYPE);
	if (type == null) return null;
	const pcb = r.word(so + SO_PCB) ?? 0;
	const proto = r.word(so + SO_PROTO) ?? 0;
	const domain = proto ? (r.word(proto + PR_DOMAIN) ?? 0) : 0;
	const family = domain ? (r.word(domain) ?? 0) : 0;
	const protocol = proto ? (r.half(proto + PR_PROTOCOL) ?? 0) : 0;
	const s: SunosSocket = {
		addr: so,
		type: SOCK_TYPES[type] ?? String(type),
		family: FAMILIES[family] ?? String(family),
		proto: family === 1 ? "" : (PROTOCOLS[protocol] ?? String(protocol)),
		state: "",
		local: "",
		foreign: "",
		rcv: r.word(so + SO_RCV + SB_CC) ?? 0,
		snd: r.word(so + SO_SND + SB_CC) ?? 0,
		pcb,
		peer: 0,
	};
	if (!pcb) return s;
	if (family === 2) {
		s.local = inet(r.word(pcb + INP_LADDR) ?? 0, r.half(pcb + INP_LPORT) ?? 0);
		s.foreign = inet(r.word(pcb + INP_FADDR) ?? 0, r.half(pcb + INP_FPORT) ?? 0);
		const tp = protocol === 6 ? (r.word(pcb + INP_PPCB) ?? 0) : 0;
		if (tp) s.state = TCP_STATES[r.half(tp + T_STATE) ?? 0] ?? "?";
	} else if (family === 1) {
		s.local = unixName(r, pcb);
		const conn = r.word(pcb + UNP_CONN) ?? 0;
		if (conn) {
			s.peer = r.word(conn + UNP_SOCKET) ?? 0;
			s.foreign = unixName(r, conn);
		}
		if (!s.local && (r.word(pcb + UNP_VNODE) ?? 0)) s.local = "(bound)";
	}
	return s;
}

/** What is queued in a socket to be read (`rcv`) or sent (`snd`), as bytes, up to `max`. */
export function sunosQueued(m: Peek, so: number, which: "rcv" | "snd", max = 65536): Uint8Array {
	const r = new Reader(m);
	return mbufBytes(r, r.word(so + (which === "rcv" ? SO_RCV : SO_SND) + SB_MB) ?? 0, max);
}

/** A process's open files; null when its u area is not in memory (swapped out) or not its own. */
export function sunosFiles(m: Peek, proc: SunosProc, names?: SunosNames): SunosFile[] | null {
	const r = new Reader(m);
	const u = proc.uarea;
	if (!u || r.word(u + U_PROCP) !== proc.addr) return null;
	const table = r.word(u + U_OFILE) ?? 0;
	const last = Math.min(r.word(u + U_LASTFILE) ?? -1, 255);
	if (!table || last < 0) return [];
	const out: SunosFile[] = [];
	for (let fd = 0; fd <= last; fd++) {
		const fp = r.word(table + fd * 4);
		if (!fp) continue;
		const flag = r.word(fp + F_FLAG) ?? 0;
		const ftype = r.half(fp + F_TYPE) ?? 0;
		const data = r.word(fp + F_DATA) ?? 0;
		const f: SunosFile = {
			fd,
			addr: fp,
			kind: "?",
			mode: `${flag & 1 ? "r" : ""}${flag & 2 ? "w" : ""}`,
			flag,
			offset: r.word(fp + F_OFFSET) ?? 0,
			count: r.half(fp + F_COUNT) ?? 0,
			vnode: 0,
			rdev: 0,
			ino: 0,
			dev: 0,
			path: "",
			socket: null,
		};
		if (ftype === DTYPE_SOCKET) {
			f.kind = "socket";
			f.socket = sunosSocket(m, data);
		} else if (ftype === DTYPE_VNODE && data) {
			const vtype = r.word(data + V_TYPE) ?? 0;
			f.vnode = data;
			f.kind = VTYPES[vtype] ?? String(vtype);
			if (vtype === 3 || vtype === 4) f.rdev = r.half(data + V_RDEV) ?? 0;
			if (vtype === 6) f.socket = sunosSocket(m, r.word(data + V_SOCKET) ?? 0);
			const ufs = !names?.ufsOps || r.word(data + V_OP) === names.ufsOps;
			if (ufs && (vtype === 1 || vtype === 2 || vtype === 5)) {
				const ip = r.word(data + V_DATA) ?? 0;
				if (ip) {
					f.ino = r.word(ip + I_NUMBER) ?? 0;
					f.dev = r.half(ip + I_DEV) ?? 0;
				}
			}
			if (names) f.path = sunosPath(names, data);
		}
		out.push(f);
	}
	return out;
}

/** The smallest file system the device names need: sunos-ufs's Ufs has it. */
export interface DevDir {
	lookup(path: string, follow?: boolean): number | null;
	entries(ino: number): { ino: number; name: string }[];
	inode(ino: number): { mode: number; db: number[] };
}

/** Each character and block device's name in /dev, by its number (major << 8 | minor), the first name found. */
export function devNames(fs: DevDir): { chr: Map<number, string>; blk: Map<number, string> } {
	const chr = new Map<number, string>();
	const blk = new Map<number, string>();
	const dir = fs.lookup("/dev", true);
	if (dir == null) return { chr, blk };
	for (const e of fs.entries(dir)) {
		if (e.name === "." || e.name === "..") continue;
		const ino = fs.inode(e.ino);
		const kind = ino.mode & 0o170000;
		const rdev = (ino.db[0] ?? 0) & 0xffff;
		const map = kind === 0o020000 ? chr : kind === 0o060000 ? blk : null;
		if (map && !map.has(rdev)) map.set(rdev, e.name);
	}
	return { chr, blk };
}

/** A device number as ps prints a terminal: its /dev name less "tty", or major,minor. */
export function ttyName(rdev: number, chr?: Map<number, string>): string {
	if (!rdev) return "?";
	const name = chr?.get(rdev);
	if (name) return name === "console" ? "co" : name.replace(/^tty/, "");
	return `${rdev >>> 8},${rdev & 255}`;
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
