// Tar files (POSIX ustar, with the GNU long-name and pax path records read), as the way to carry an
// app onto a disk: a tree of files with their modes, owners and times, installed through the file
// system writer onto whatever image it goes on. Browser-safe.

export interface TarEntry {
	path: string;
	/** "file", "dir", "symlink", "link" (a hard link), "char", "block", "fifo". */
	type: "file" | "dir" | "symlink" | "link" | "char" | "block" | "fifo";
	mode: number;
	uid: number;
	gid: number;
	mtime: number;
	/** A symlink's target, or a hard link's other path. */
	link: string;
	major: number;
	minor: number;
	data: Uint8Array;
}

const TYPES: Record<string, TarEntry["type"]> = { "0": "file", "\0": "file", "7": "file", "5": "dir", "2": "symlink", "1": "link", "3": "char", "4": "block", "6": "fifo" };
const latin1 = new TextDecoder("latin1");
const field = (b: Uint8Array, at: number, n: number): string => {
	const s = b.subarray(at, at + n);
	const end = s.indexOf(0);
	return latin1.decode(end < 0 ? s : s.subarray(0, end));
};
const octal = (b: Uint8Array, at: number, n: number): number => parseInt(field(b, at, n).trim() || "0", 8);

export function readTar(bytes: Uint8Array): TarEntry[] {
	const out: TarEntry[] = [];
	let longName: string | null = null;
	let longLink: string | null = null;
	let paxPath: string | null = null;
	for (let at = 0; at + 512 <= bytes.length; ) {
		const h = bytes.subarray(at, at + 512);
		if (h.every((x) => x === 0)) break;
		const size = octal(h, 124, 12);
		const flag = latin1.decode(h.subarray(156, 157));
		const data = bytes.subarray(at + 512, at + 512 + size);
		at += 512 + Math.ceil(size / 512) * 512;
		if (flag === "L") {
			longName = field(data, 0, data.length);
			continue;
		}
		if (flag === "K") {
			longLink = field(data, 0, data.length);
			continue;
		}
		if (flag === "x") {
			for (const line of new TextDecoder().decode(data).split("\n")) {
				const m = /^\d+ path=(.*)$/.exec(line);
				if (m) paxPath = m[1]!;
			}
			continue;
		}
		if (flag === "g") continue;
		const type = TYPES[flag];
		if (!type) throw new Error(`tar entry type ${JSON.stringify(flag)} is not one this installs`);
		const prefix = latin1.decode(h.subarray(257, 263)).startsWith("ustar") ? field(h, 345, 155) : "";
		const name = paxPath ?? longName ?? (prefix ? `${prefix}/${field(h, 0, 100)}` : field(h, 0, 100));
		out.push({
			path: name.replace(/^\.\//, "").replace(/\/$/, ""),
			type,
			mode: octal(h, 100, 8) & 0o7777,
			uid: octal(h, 108, 8),
			gid: octal(h, 116, 8),
			mtime: octal(h, 136, 12),
			link: longLink ?? field(h, 157, 100),
			major: octal(h, 329, 8),
			minor: octal(h, 337, 8),
			data,
		});
		longName = longLink = paxPath = null;
	}
	return out;
}

export function writeTar(entries: readonly TarEntry[]): Uint8Array {
	const parts: Uint8Array[] = [];
	const enc = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
	const put = (h: Uint8Array, at: number, s: string): void => h.set(enc(s).subarray(0, s.length), at);
	const num = (h: Uint8Array, at: number, n: number, width: number): void => put(h, at, `${n.toString(8).padStart(width - 1, "0")}\0`);
	const flags = { file: "0", dir: "5", symlink: "2", link: "1", char: "3", block: "4", fifo: "6" } as const;
	for (const e of entries) {
		let name = e.type === "dir" ? `${e.path}/` : e.path;
		let prefix = "";
		if (name.length > 100) {
			const cut = name.lastIndexOf("/", 155);
			if (cut <= 0 || name.length - cut - 1 > 100) throw new Error(`${e.path}: too long for a ustar name`);
			prefix = name.slice(0, cut);
			name = name.slice(cut + 1);
		}
		const h = new Uint8Array(512);
		put(h, 0, name);
		num(h, 100, e.mode, 8);
		num(h, 108, e.uid, 8);
		num(h, 116, e.gid, 8);
		const size = e.type === "file" ? e.data.length : 0;
		num(h, 124, size, 12);
		num(h, 136, e.mtime, 12);
		put(h, 148, "        ");
		put(h, 156, flags[e.type]);
		put(h, 157, e.link);
		put(h, 257, "ustar\0");
		put(h, 263, "00");
		num(h, 329, e.major, 8);
		num(h, 337, e.minor, 8);
		put(h, 345, prefix);
		let sum = 0;
		for (const x of h) sum += x;
		put(h, 148, `${sum.toString(8).padStart(6, "0")}\0 `);
		parts.push(h);
		if (size) {
			const body = new Uint8Array(Math.ceil(size / 512) * 512);
			body.set(e.data);
			parts.push(body);
		}
	}
	parts.push(new Uint8Array(1024));
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of parts) {
		out.set(p, at);
		at += p.length;
	}
	return out;
}
