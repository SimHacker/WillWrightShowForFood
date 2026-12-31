import type { M6502 } from "../../m6502/m6502.js";
import type { Nes, NesSnapshot } from "./board.js";

/**
 * Snapshots as files, and demos: a snapshot and the controllers' changes after it, by frame. The
 * Korz NES is deterministic, so a demo replays exactly what was played, frame for frame, as long
 * as the buttons change only between frames, which is where the page applies them.
 */

/** A snapshot as JSON: the byte arrays as base64. */
export function snapshotToJson(s: NesSnapshot): string {
	return JSON.stringify(s, (_k, v) => (v instanceof Uint8Array ? { b64: toB64(v) } : v));
}

export function snapshotFromJson(text: string): NesSnapshot {
	return JSON.parse(text, (_k, v) => (v && typeof v === "object" && typeof v.b64 === "string" && Object.keys(v).length === 1 ? fromB64(v.b64) : v)) as NesSnapshot;
}

/** A demo: where it starts, and each change of the two controllers, at the frame it happened. */
export type NesDemo = { machine: "nes"; version: 1; cart: string; title: string; start: NesSnapshot; inputs: [frame: number, pad0: number, pad1: number][]; frames: number; pokes?: [frame: number, addr: number, value: number][] };

export class Recorder {
	readonly inputs: [number, number, number][] = [];
	/** Bytes a screen angel wrote into RAM, by frame, so a replay writes them too. */
	readonly pokes: [number, number, number][] = [];
	private last = [-1, -1];
	readonly start: NesSnapshot;
	readonly startFrame: number;
	constructor(nes: Nes, cpu: M6502, cart: string) {
		this.start = nes.snapshot(cpu, cart);
		this.startFrame = nes.ppu.frame;
	}
	/** At a frame boundary: note the controllers if they changed. */
	frame(nes: Nes): void {
		const [a, b] = [nes.pads[0]!, nes.pads[1]!];
		if (a === this.last[0] && b === this.last[1]) return;
		this.last = [a, b];
		this.inputs.push([nes.ppu.frame - this.startFrame, a, b]);
	}
	/** A byte written into RAM between frames, as a screen angel does. */
	poke(nes: Nes, addr: number, value: number): void {
		this.pokes.push([nes.ppu.frame - this.startFrame, addr, value]);
	}
	demo(nes: Nes, title: string): NesDemo {
		return { machine: "nes", version: 1, cart: this.start.cart, title, start: this.start, inputs: this.inputs.slice(), pokes: this.pokes.slice(), frames: nes.ppu.frame - this.startFrame };
	}
}

export class Player {
	private next = 0;
	private nextPoke = 0;
	private readonly startFrame: number;
	constructor(
		nes: Nes,
		cpu: M6502,
		readonly demo: NesDemo,
	) {
		nes.restore(cpu, demo.start);
		this.startFrame = nes.ppu.frame;
	}
	/** At a frame boundary: set the controllers as the demo had them. False once it is over. */
	frame(nes: Nes): boolean {
		const at = nes.ppu.frame - this.startFrame;
		const inputs = this.demo.inputs;
		while (this.next < inputs.length && inputs[this.next]![0] <= at) {
			const [, a, b] = inputs[this.next++]!;
			nes.pads[0] = a;
			nes.pads[1] = b;
		}
		const pokes = this.demo.pokes ?? [];
		while (this.nextPoke < pokes.length && pokes[this.nextPoke]![0] <= at) {
			const [, addr, value] = pokes[this.nextPoke++]!;
			nes.ram[addr & 0x7ff] = value;
		}
		return at < this.demo.frames;
	}
	get progress(): number {
		return this.demo.frames ? Math.min(1, this.next / Math.max(1, this.demo.inputs.length)) : 1;
	}
}

export function demoToJson(d: NesDemo): string {
	return JSON.stringify({ ...d, start: JSON.parse(snapshotToJson(d.start)) });
}

export function demoFromJson(text: string): NesDemo {
	const d = JSON.parse(text);
	return { ...d, start: snapshotFromJson(JSON.stringify(d.start)) } as NesDemo;
}

function toB64(b: Uint8Array): string {
	let s = "";
	for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
	return btoa(s);
}

function fromB64(s: string): Uint8Array {
	const bin = atob(s);
	const out = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
	return out;
}

/** An NES and its CPU as one restorable machine, for tangent runs (../tangent.ts). */
export class NesMachine {
	constructor(
		readonly nes: Nes,
		readonly cpu: M6502,
		readonly cart = "",
	) {}
	save(): NesSnapshot {
		return this.nes.snapshot(this.cpu, this.cart);
	}
	load(s: NesSnapshot): void {
		this.nes.restore(this.cpu, s);
	}
	/** Another machine's state taken in place, read straight from it (Nes.pull), for a tangent run. */
	pull(from: NesMachine): void {
		this.nes.pull(this.cpu, from.nes, from.cpu);
	}
	/** Run whole frames, with the controller as `pads` says for each (by default, nothing held). */
	frames(n: number, pads: (frame: number) => number = () => 0): void {
		for (let i = 0; i < n; i++) {
			this.nes.pads[0] = pads(i);
			const f = this.nes.ppu.frame;
			while (this.nes.ppu.frame === f) this.cpu.step();
		}
		this.nes.pads[0] = 0;
	}
}
