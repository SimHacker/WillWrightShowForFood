// truss from outside: a trap slot on SunOS's system call trap (`ta 0`, tt 0x80, the call in %g1)
// records each call of the chosen processes as truss prints it, with the result from the trap's
// return. The guest runs no tracer and can't tell. Buffers and paths are read through the MMU in
// the calling process's context, which is the current one at the trap and at its return.

import type { SparcSlots } from "./slots.js";
import { SUNOS_CALLS, sunosBytes, sunosCurrent, sunosString, type Peek } from "./sunos.js";
import type { Symbols } from "./symbols.js";

export interface TrussCall {
	pid: number;
	comm: string;
	call: number;
	name: string;
	args: number[];
	/** The call as truss prints it, without the result. */
	text: string;
	/** null for a call that doesn't return: exit, or an exec that worked. */
	result: number | null;
	errno: string | null;
	/** What a read brought in or a write sent, up to `bytes`. */
	data: Uint8Array | null;
	cycles: number;
	ctx: number;
}

export interface TrussOptions {
	/** Only these processes; all when absent. */
	pids?: readonly number[];
	/** Only these calls, by number or name. */
	calls?: readonly (number | string)[];
	/** Only calls on these descriptors (read, write, ioctl, close...). */
	fds?: readonly number[];
	/** Bytes of a buffer to keep, 64 when absent. */
	bytes?: number;
	/** The slot's `by`; "truss" when absent. */
	by?: string;
}

const ERRNO: Record<number, string> = {
	1: "EPERM", 2: "ENOENT", 3: "ESRCH", 4: "EINTR", 5: "EIO", 6: "ENXIO", 7: "E2BIG", 8: "ENOEXEC",
	9: "EBADF", 10: "ECHILD", 11: "EAGAIN", 12: "ENOMEM", 13: "EACCES", 14: "EFAULT", 16: "EBUSY",
	17: "EEXIST", 18: "EXDEV", 19: "ENODEV", 20: "ENOTDIR", 21: "EISDIR", 22: "EINVAL", 23: "ENFILE",
	24: "EMFILE", 25: "ENOTTY", 26: "ETXTBSY", 27: "EFBIG", 28: "ENOSPC", 29: "ESPIPE", 30: "EROFS",
	32: "EPIPE", 35: "EWOULDBLOCK", 36: "EINPROGRESS", 37: "EALREADY", 38: "ENOTSOCK", 48: "EADDRINUSE",
	49: "EADDRNOTAVAIL", 54: "ECONNRESET", 56: "EISCONN", 57: "ENOTCONN", 60: "ETIMEDOUT",
	61: "ECONNREFUSED", 62: "ELOOP", 63: "ENAMETOOLONG", 66: "ENOTEMPTY", 90: "ENOSYS",
};

/** Calls whose first argument is a path; link, symlink and rename have two. */
const PATH1 = new Set(["open", "creat", "unlink", "execv", "execve", "chdir", "mknod", "chmod", "chown", "access", "stat", "lstat", "readlink", "chroot", "truncate", "mkdir", "rmdir", "utimes", "statfs", "pathconf", "acct", "swapon", "unmount"]);
const PATH2 = new Set(["link", "symlink", "rename"]);
/** Calls whose first argument is a descriptor. */
const FD1 = new Set(["read", "write", "close", "ioctl", "fstat", "lseek", "fcntl", "readv", "writev", "send", "recv", "sendto", "recvfrom", "sendmsg", "recvmsg", "getdents", "getdirentries", "fsync", "ftruncate", "fchmod", "fchown", "flock", "dup", "dup2", "accept", "bind", "connect", "listen", "shutdown", "getsockopt", "setsockopt", "getpeername", "getsockname", "fstatfs", "fchdir", "getmsg", "putmsg", "fpathconf"]);
/** Calls that bring bytes in at arg 1, as many as they return. */
const IN = new Set(["read", "recv", "recvfrom"]);
/** Calls that send arg 2 bytes from arg 1. */
const OUT = new Set(["write", "send", "sendto"]);
const NO_RETURN = new Set(["exit"]);
const ARGC: Record<string, number> = {
	exit: 1, fork: 0, read: 3, write: 3, open: 3, close: 1, wait4: 4, creat: 2, link: 2, unlink: 1, execv: 2,
	execve: 3, chdir: 1, lseek: 3, getpid: 0, access: 2, kill: 2, stat: 2, lstat: 2, dup: 1, pipe: 1,
	ioctl: 3, fstat: 2, dup2: 2, fcntl: 3, select: 5, socket: 3, connect: 3, accept: 3, send: 4, recv: 4,
	bind: 3, listen: 2, sigvec: 3, sigblock: 1, sigsetmask: 1, sigpause: 1, gettimeofday: 2, getrusage: 2,
	readv: 3, writev: 3, sendto: 6, recvfrom: 6, mkdir: 2, rmdir: 1, rename: 2, poll: 3, getdents: 3,
	mmap: 6, munmap: 2, setitimer: 3, getitimer: 2, readlink: 3, symlink: 2, umask: 1, sbrk: 1,
};

/** Bytes as a C string literal, cut at `max` with "..." after. */
export function cString(b: Uint8Array, max = b.length): string {
	let s = '"';
	for (let i = 0; i < Math.min(b.length, max); i++) {
		const c = b[i]!;
		if (c === 10) s += "\\n";
		else if (c === 13) s += "\\r";
		else if (c === 9) s += "\\t";
		else if (c === 34) s += '\\"';
		else if (c === 92) s += "\\\\";
		else if (c >= 32 && c < 127) s += String.fromCharCode(c);
		else s += `\\${c.toString(8).padStart(3, "0")}`;
	}
	return `${s}"${b.length > max ? "..." : ""}`;
}

const hex = (v: number) => (v >>> 0 < 4096 ? String(v | 0) : `0x${(v >>> 0).toString(16)}`);

/** The call as truss prints it, before the result. */
function callText(m: Peek, name: string, args: number[], bytes: number): string {
	const n = ARGC[name] ?? 4;
	const parts = args.slice(0, n).map(hex);
	if (PATH1.has(name) || PATH2.has(name)) parts[0] = JSON.stringify(sunosString(m, args[0]!, 256));
	if (PATH2.has(name)) parts[1] = JSON.stringify(sunosString(m, args[1]!, 256));
	if (OUT.has(name)) parts[1] = cString(sunosBytes(m, args[1]!, Math.min(args[2]! >>> 0, bytes + 1)), bytes);
	if (name === "open") parts[1] = `0${(args[1]! >>> 0).toString(8)}`;
	return `${name}(${parts.join(", ")})`;
}

/**
 * Traces system calls through a trap slot; `out` gets each call when it returns (or at once, for
 * calls that don't). Returns the function that removes the slot.
 */
export function truss(slots: SparcSlots, m: Peek, syms: Symbols, opts: TrussOptions, out: (c: TrussCall) => void): () => void {
	const by = opts.by ?? "truss";
	const bytes = opts.bytes ?? 64;
	const pids = opts.pids?.length ? new Set(opts.pids) : null;
	const fds = opts.fds?.length ? new Set(opts.fds) : null;
	const byName = new Map(Object.entries(SUNOS_CALLS).map(([k, v]) => [v, Number(k)]));
	const calls = opts.calls?.length
		? opts.calls.map((c) => {
				const n = typeof c === "number" ? c : /^\d+$/.test(c) ? Number(c) : byName.get(c);
				if (n == null) throw new Error(`no system call called ${c}`);
				return n;
			})
		: null;
	if (!syms.get("_masterprocp")) throw new Error("no _masterprocp in this kernel's symbols");
	slots.install({
		selector: "trap",
		by,
		guard: { tt: 0x80, s: 0, ...(calls ? { g1: calls } : {}) },
		doc: "truss from outside: system calls with their results",
		run: (c) => {
			const me = sunosCurrent(m, syms);
			if (!me || (pids && !pids.has(me.pid))) return;
			const call = c.g1;
			const name = SUNOS_CALLS[call] ?? `syscall${call}`;
			const args = [0, 1, 2, 3, 4, 5].map(c.arg);
			if (fds && (!FD1.has(name) || !fds.has(args[0]!))) return;
			const record: TrussCall = { pid: me.pid, comm: me.comm, call, name, args, text: callText(m, name, args, bytes), result: null, errno: null, data: OUT.has(name) ? sunosBytes(m, args[1]!, Math.min(args[2]! >>> 0, bytes)) : null, cycles: c.cycles, ctx: c.ctx };
			if (NO_RETURN.has(name)) {
				out(record);
				return;
			}
			c.onReturn((r) => {
				if (r.carry) {
					record.result = -1;
					record.errno = ERRNO[r.o0] ?? String(r.o0);
				} else {
					record.result = r.o0;
					if (IN.has(name) && r.o0 > 0) {
						record.data = sunosBytes(m, args[1]!, Math.min(r.o0, bytes));
						record.text = `${name}(${hex(args[0]!)}, ${cString(sunosBytes(m, args[1]!, Math.min(r.o0, bytes + 1)), bytes)}, ${hex(args[2]!)})`;
					}
				}
				record.cycles = r.cycles;
				out(record);
			});
		},
	});
	return () => slots.remove(by, "trap");
}

/** One line, as truss prints it: `  92 sh: read(0, "ls\n", 1024) = 3`. */
export function trussLine(c: TrussCall): string {
	const result = c.result == null ? "" : c.errno ? ` Err#${c.errno}` : ` = ${hex(c.result)}`;
	return `${String(c.pid).padStart(5)} ${c.comm}: ${c.text}${result}`;
}
