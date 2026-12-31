import type { M6502 } from "../../m6502/m6502.js";
import { D64, type D64Entry } from "../../c64/d64.js";

/**
 * A virtual 1541 on the serial bus, as the KERNAL sees it (KORZ-C64.md, stage 2). There is no
 * drive CPU here and no bits on the wire: the KERNAL's own serial entry points are traps, so
 * every file call a program makes through the KERNAL, LOAD, OPEN, CHKIN, CHRIN, GETIN, CLOSE and
 * the command channel, goes straight to the .d64 in the same instruction. VICE has done the same
 * with its virtual device traps for decades.
 *
 * The traps are the KERNAL's routines behind its jump table, revision 3 (901227-03):
 *
 *   TALK $ED09, LISTEN $ED0C, SECOND $EDB9, TKSA $EDC7, CIOUT $EDDD, UNTLK $EDEF, UNLSN $EDFE,
 *   ACPTR $EE13, and LOAD $F4A5 after its vector, which is the fastest: the whole file at once.
 *
 * Each trap does what the routine would have, sets the status byte at $90 as it would, and
 * returns with RTS. A trap fires only for device 8; for any other the KERNAL's own code runs and
 * finds nobody there. A program with its own fast loader talks to the drive's CPU directly, and
 * needs the real 1541 of stage 6.
 */

export const TALK = 0xed09;
export const LISTEN = 0xed0c;
export const SECOND = 0xedb9;
export const TKSA = 0xedc7;
export const CIOUT = 0xeddd;
export const UNTLK = 0xedef;
export const UNLSN = 0xedfe;
export const ACPTR = 0xee13;
export const LOAD = 0xf4a5;

/** Every trap address, for the run loop's quick test. */
export const TRAPS: ReadonlySet<number> = new Set([TALK, LISTEN, SECOND, TKSA, CIOUT, UNTLK, UNLSN, ACPTR, LOAD]);

type Channel = { data: Uint8Array; pos: number; name: string; write: number[] | null };

/** What a C64 board gives the drive: its RAM, for the status byte, the stack and file names. */
export type DriveHost = { ram: Uint8Array; peek(addr: number): number; cycles: number };

export class VirtualDrive {
	disk: D64 | null = null;
	readonly device = 8;
	/** The files it has handed over, last first: what the page shows, and what a screen angel says. */
	readonly loaded: { name: string; at: number; bytes: number; cycles: number }[] = [];
	/** Files written, by name, kept until a save puts them on the disk. */
	readonly written = new Map<string, Uint8Array>();
	private readonly channels: (Channel | null)[] = Array.from({ length: 16 }, () => null);
	/** The device the KERNAL last called with TALK or LISTEN, and which it is doing. */
	private addressed = -1;
	private listening = false;
	private talking = false;
	/** The channel the bus is on: SECOND's or TKSA's secondary address. */
	private channel = 0;
	/** A file name coming in after an OPEN's SECOND, until UNLSN. */
	private opening: number[] | null = null;
	/** The command channel's answer: the drive's last error. */
	private status = "00, OK,00,00";

	constructor(private readonly host: DriveHost) {}

	private get ours(): boolean {
		return this.addressed === this.device && this.disk !== null;
	}

	/** At a trap address with the KERNAL in: do the routine's work and return, or false to let the KERNAL run it. */
	trap(cpu: M6502): boolean {
		const pc = cpu.pc;
		switch (pc) {
			case LOAD: return this.load(cpu);
			case TALK:
			case LISTEN: {
				this.addressed = cpu.a & 0x1f;
				if (!this.ours) return false;
				this.listening = pc === LISTEN;
				this.talking = pc === TALK;
				return this.done(cpu, 0);
			}
		}
		if (!this.ours) return false;
		switch (pc) {
			case SECOND: return this.second(cpu);
			case TKSA:
				this.channel = cpu.a & 15;
				return this.done(cpu, 0);
			case CIOUT: {
				const v = cpu.a & 0xff;
				if (this.opening) this.opening.push(v);
				else this.channels[this.channel]?.write?.push(v);
				return this.done(cpu, 0);
			}
			case UNLSN: {
				if (this.opening) this.open(this.channel, petscii(this.opening));
				this.opening = null;
				this.listening = false;
				this.addressed = -1;
				return this.done(cpu, 0);
			}
			case UNTLK:
				this.talking = false;
				this.addressed = -1;
				return this.done(cpu, 0);
			case ACPTR: return this.acptr(cpu);
		}
		return false;
	}

	private second(cpu: M6502): boolean {
		const b = cpu.a & 0xff;
		this.channel = b & 15;
		const command = b & 0xf0;
		if (command === 0xf0) this.opening = [];
		else if (command === 0xe0) this.close(this.channel);
		return this.done(cpu, 0);
	}

	/** The next byte of the channel the drive is talking on; the last one carries EOI. */
	private acptr(cpu: M6502): boolean {
		const ch = this.channels[this.channel] ?? (this.channel === 15 ? this.commandChannel() : null);
		if (!ch || ch.pos >= ch.data.length) {
			// Nothing to send: a read timeout, as the KERNAL reports it, with a carriage return.
			cpu.a = 0x0d;
			return this.done(cpu, 0x42);
		}
		cpu.a = ch.data[ch.pos++]!;
		if (this.channel === 15 && ch.pos >= ch.data.length) this.channels[15] = null;
		return this.done(cpu, ch.pos >= ch.data.length ? 0x40 : 0);
	}

	private commandChannel(): Channel {
		const ch: Channel = { data: new Uint8Array([...this.status].map((c) => c.charCodeAt(0)).concat(0x0d)), pos: 0, name: "", write: null };
		this.channels[15] = ch;
		this.status = "00, OK,00,00";
		return ch;
	}

	private open(channel: number, text: string): void {
		const disk = this.disk!;
		if (channel === 15) {
			// A command: the drive does nothing a disk image needs, and answers OK.
			this.status = "00, OK,00,00";
			return;
		}
		const [name = "", ...opts] = text.replace(/^[0-9]?:/, "").split(",");
		const writing = channel === 1 || opts.some((o) => /^W/i.test(o));
		if (writing) {
			this.channels[channel] = { data: new Uint8Array(0), pos: 0, name, write: [] };
			return;
		}
		if (name === "$") {
			this.channels[channel] = { data: directory(disk), pos: 0, name, write: null };
			return;
		}
		const entry = findFile(disk, name);
		if (!entry) {
			this.status = "62,FILE NOT FOUND,00,00";
			this.channels[channel] = null;
			return;
		}
		this.channels[channel] = { data: disk.read(entry), pos: 0, name: entry.name, write: null };
		this.loaded.unshift({ name: entry.name, at: -1, bytes: entry.blocks * 254, cycles: this.host.cycles });
	}

	private close(channel: number): void {
		const ch = this.channels[channel];
		if (ch?.write) this.written.set(ch.name, new Uint8Array(ch.write));
		this.channels[channel] = null;
	}

	/** LOAD, whole: the file into memory where the KERNAL would put it, and the end address in X and Y. */
	private load(cpu: M6502): boolean {
		const r = this.host.ram;
		if (r[0xba] !== this.device || !this.disk) return false;
		const verify = cpu.a !== 0;
		const len = r[0xb7]!;
		const at = r[0xbb]! | (r[0xbc]! << 8);
		let name = "";
		for (let i = 0; i < len; i++) name += String.fromCharCode(this.host.peek((at + i) & 0xffff));
		const entry = name === "$" ? null : findFile(this.disk, name);
		const bytes = name === "$" ? directory(this.disk) : entry ? this.disk.read(entry) : null;
		if (!bytes) {
			// FILE NOT FOUND: the KERNAL's error 4, with the carry set.
			cpu.a = 4;
			return this.done(cpu, 0x42, true);
		}
		const own = bytes[0]! | (bytes[1]! << 8);
		const dest = r[0xb9] === 0 ? r[0xc3]! | (r[0xc4]! << 8) : own;
		const body = bytes.subarray(2);
		if (!verify) for (let i = 0; i < body.length; i++) r[(dest + i) & 0xffff] = body[i]!;
		const end = (dest + body.length) & 0xffff;
		r[0xae] = end & 0xff;
		r[0xaf] = end >> 8;
		cpu.x = end & 0xff;
		cpu.y = end >> 8;
		this.loaded.unshift({ name: entry?.name ?? "$", at: dest, bytes: body.length, cycles: this.host.cycles });
		return this.done(cpu, 0x40);
	}

	/** The routine's end: the status byte, the carry, and RTS. */
	private done(cpu: M6502, status: number, carry = false): boolean {
		const r = this.host.ram;
		r[0x90] = (r[0x90]! & ~0x42) | status;
		const lo = r[0x100 | ((cpu.s + 1) & 0xff)]!;
		const hi = r[0x100 | ((cpu.s + 2) & 0xff)]!;
		cpu.s = (cpu.s + 2) & 0xff;
		cpu.pc = (((hi << 8) | lo) + 1) & 0xffff;
		cpu.p = carry ? cpu.p | 1 : cpu.p & ~1;
		return true;
	}
}

function petscii(bytes: number[]): string {
	return String.fromCharCode(...bytes);
}

/** The file a name asks for: `*` the first program, `?` and a trailing `*` as wildcards. */
export function findFile(disk: D64, asked: string): D64Entry | undefined {
	const name = asked.replace(/^[0-9]?:/, "").replace(/,.*$/, "");
	const files = disk.entries.filter((e) => e.type !== "DEL");
	const match = (e: D64Entry) => {
		for (let i = 0; i < name.length; i++) {
			if (name[i] === "*") return true;
			if (name[i] !== "?" && name[i] !== e.name[i]) return false;
		}
		return name.length === e.name.length;
	};
	return name === "*" || name === "" ? files.find((e) => e.type === "PRG") : files.find(match);
}

/** The directory as `LOAD"$",8` gives it: a BASIC program whose lines are the disk's name and its files. */
export function directory(disk: D64): Uint8Array {
	const out: number[] = [0x01, 0x04];
	let addr = 0x0401;
	const line = (num: number, text: string) => {
		const body = [...text].map((c) => c.charCodeAt(0) & 0xff);
		const next = addr + 4 + body.length + 1;
		out.push(next & 0xff, next >> 8, num & 0xff, num >> 8, ...body, 0);
		addr = next;
	};
	line(0, `\x12"${disk.diskName.padEnd(16)}" ${disk.diskId}`);
	let used = 0;
	for (const e of disk.entries) {
		used += e.blocks;
		const pad = " ".repeat(e.blocks < 10 ? 3 : e.blocks < 100 ? 2 : 1);
		line(e.blocks, `${pad}"${e.name}"${" ".repeat(Math.max(1, 17 - e.name.length))}${e.type}`);
	}
	line(Math.max(0, 664 - used), "BLOCKS FREE.");
	out.push(0, 0);
	return new Uint8Array(out);
}
