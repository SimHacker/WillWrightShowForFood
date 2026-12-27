/**
 * Host keys and buttons into a machine's keyboard and mouse, by the options of a resolved stack
 * (INPUT-PROFILES.md, "The options"). Pure: events in, device events out, so it runs in a page,
 * in Node and in tests alike.
 *
 * Options it reads, from any layer:
 *   host-keys  { map: { HostCode: DeviceKeyId | browser } }  a host key as another device key, or
 *              left to the browser. A host code that names one of the keyboard's keys is that key.
 *              A modifier left to the browser makes every chord with it the browser's.
 *   (chords)   any option with `chords: { "Mod+KeyC": Copy }`: a host chord as one device key, or as
 *              several pressed together, joined by + (`"Mod+KeyE": MetaLeft+KeyE`), pressed in
 *              order and let go in reverse. The
 *              chord's modifiers that were already sent to the machine are let go around it. A
 *              chord with Command (Meta) is a tap, pressed and let go at once: while Command is
 *              down, macOS sends the browser no key-up for the other key, so holding can't be told.
 *   (buttons)  any option with `buttons: { left: left, "Mod+left": middle }`: host buttons as
 *              device buttons. A plain name matches whatever modifiers are held; a chord matches
 *              exactly.
 * `Mod` is Command on a Mac and Control elsewhere.
 */
import type { Keyboard, Pointer } from "./devices.js";
import { isMap } from "./library.js";
import type { Resolved } from "./stack.js";

export interface HostKey {
	code: string;
	down: boolean;
	repeat?: boolean;
	shift: boolean;
	ctrl: boolean;
	alt: boolean;
	meta: boolean;
}

export interface HostButton {
	/** MouseEvent.button: 0 left, 1 middle, 2 right, 3 back, 4 forward. */
	button: number;
	down: boolean;
	shift: boolean;
	ctrl: boolean;
	alt: boolean;
	meta: boolean;
}

export type DeviceEvent = { type: "key"; code: number; down: boolean } | { type: "button"; n: number; down: boolean };

export interface Mapped {
	out: DeviceEvent[];
	/** Leave the host event to the browser: nothing was sent, and its default should happen. */
	browser: boolean;
}

const HOST_BUTTONS = ["left", "middle", "right", "back", "forward"];
const FLAGS = ["Shift", "Control", "Alt", "Meta"] as const;
type Flag = (typeof FLAGS)[number];
const flagOf: Record<string, Flag> = { ShiftLeft: "Shift", ShiftRight: "Shift", ControlLeft: "Control", ControlRight: "Control", AltLeft: "Alt", AltRight: "Alt", MetaLeft: "Meta", MetaRight: "Meta" };

const held = (e: { shift: boolean; ctrl: boolean; alt: boolean; meta: boolean }): Set<Flag> =>
	new Set(FLAGS.filter((f) => (f === "Shift" ? e.shift : f === "Control" ? e.ctrl : f === "Alt" ? e.alt : e.meta)));

/** `Mod+Shift+KeyC` as its modifiers and its key or button, `Mod` made the host's. */
function parseChord(chord: string, mac: boolean): { mods: Set<Flag>; name: string } {
	const parts = chord.split("+");
	const name = parts.pop()!;
	const mods = new Set<Flag>();
	for (const p of parts) {
		const f = p === "Mod" ? (mac ? "Meta" : "Control") : p === "Ctrl" ? "Control" : p === "Cmd" || p === "Command" ? "Meta" : p === "Option" ? "Alt" : (p as Flag);
		if (!FLAGS.includes(f)) throw new Error(`bad modifier ${p} in ${chord}`);
		mods.add(f);
	}
	return { mods, name };
}

const sameSet = (a: Set<Flag>, b: Set<Flag>) => a.size === b.size && [...a].every((x) => b.has(x));

export class InputMapper {
	private hostKeys: Record<string, string> = {};
	private chords: { mods: Set<Flag>; name: string; target: string }[] = [];
	private buttonChords: { mods: Set<Flag>; name: string; target: string }[] = [];
	private plainButtons: Record<string, string> = {};
	/** Host keys down and the device code each sent. */
	private sent = new Map<string, number>();
	/** Host keys whose device key was let go for a chord, to press again after it. */
	private suspended = new Set<string>();
	/** Host keys down as a chord, and what they pressed and let go. */
	private chording = new Map<string, { codes: number[]; suspended: string[] }>();
	/** Host keys tapped as a Command chord, whose key-up, if one comes, is not the browser's. */
	private tapped = new Set<string>();
	/** Host buttons down and the device button each pressed. */
	private pressed = new Map<number, { n: number; suspended: string[] }>();
	problems: string[] = [];

	constructor(
		readonly stack: Resolved,
		readonly keyboard: Keyboard,
		readonly mouse?: Pointer
	) {
		const mac = stack.host.os === "mac" || stack.host.os === "ios";
		for (const o of Object.values(stack.options)) {
			if (!o.on) continue;
			const p = o.params;
			if (o.name === "host-keys" && isMap(p.map)) for (const [k, v] of Object.entries(p.map)) if (v !== null && v !== undefined) this.hostKeys[k] = String(v);
			if (isMap(p.chords))
				for (const [chord, target] of Object.entries(p.chords)) {
					if (target === null) continue;
					for (const part of String(target).split("+")) if (!keyboard.keys[part]) this.problems.push(`${o.name}: ${chord} names ${part}, not a key of ${keyboard.id}`);
					this.chords.push({ ...parseChord(chord, mac), target: String(target) });
				}
			if (isMap(p.buttons))
				for (const [chord, target] of Object.entries(p.buttons)) {
					if (target === null) continue;
					if (mouse && !mouse.buttons[String(target)]) this.problems.push(`${o.name}: ${chord} names ${String(target)}, not a button of ${mouse.id}`);
					const c = parseChord(chord, mac);
					if (c.mods.size) this.buttonChords.push({ ...c, target: String(target) });
					else this.plainButtons[c.name] = String(target);
				}
		}
	}

	/** The device key a host key is, `browser`, or undefined for none. */
	keyFor(code: string): string | undefined {
		const m = this.hostKeys[code];
		if (m !== undefined) return m;
		return this.keyboard.keys[code] ? code : undefined;
	}

	/** Held modifiers the browser keeps: their left key is mapped to `browser`. */
	private browserFlags(e: HostKey | HostButton): boolean {
		for (const f of held(e)) if (this.hostKeys[`${f}Left`] === "browser") return true;
		return false;
	}

	/** Let go of the device keys sent for held modifiers named in `mods`. */
	private suspend(mods: Set<Flag>, out: DeviceEvent[]): string[] {
		const let_go: string[] = [];
		for (const [hostCode, code] of this.sent) {
			const f = flagOf[hostCode];
			if (!f || !mods.has(f) || this.suspended.has(hostCode)) continue;
			out.push({ type: "key", code, down: false });
			this.suspended.add(hostCode);
			let_go.push(hostCode);
		}
		return let_go;
	}

	private resume(hostCodes: string[], out: DeviceEvent[]): void {
		for (const h of hostCodes) {
			if (!this.suspended.delete(h)) continue;
			const code = this.sent.get(h);
			if (code !== undefined) out.push({ type: "key", code, down: true });
		}
	}

	key(e: HostKey): Mapped {
		const out: DeviceEvent[] = [];
		if (!e.down) {
			if (this.tapped.delete(e.code)) return { out, browser: false };
			const ch = this.chording.get(e.code);
			if (ch) {
				this.chording.delete(e.code);
				for (const code of [...ch.codes].reverse()) out.push({ type: "key", code, down: false });
				this.resume(ch.suspended, out);
				return { out, browser: false };
			}
			const code = this.sent.get(e.code);
			if (code === undefined) return { out, browser: true };
			this.sent.delete(e.code);
			if (!this.suspended.delete(e.code)) out.push({ type: "key", code, down: false });
			return { out, browser: false };
		}
		if (this.chording.has(e.code) || this.sent.has(e.code)) return { out, browser: false };
		if (e.repeat && this.tapped.has(e.code)) return { out, browser: false };
		const mods = held(e);
		const chord = this.chords.find((c) => c.name === e.code && sameSet(c.mods, mods));
		if (chord) {
			const keys = chord.target.split("+").map((id) => this.keyboard.keys[id]);
			if (!keys.length || keys.some((k) => !k)) return { out, browser: true };
			const codes = keys.map((k) => k!.code);
			const suspended = this.suspend(chord.mods, out);
			for (const code of codes) out.push({ type: "key", code, down: true });
			if (chord.mods.has("Meta")) {
				for (const code of [...codes].reverse()) out.push({ type: "key", code, down: false });
				this.resume(suspended, out);
				this.tapped.add(e.code);
			} else this.chording.set(e.code, { codes, suspended });
			return { out, browser: false };
		}
		// A plain press: any key-up owed from a Command chord on this key never came (macOS), and
		// this press's own key-up must go through.
		this.tapped.delete(e.code);
		const id = this.keyFor(e.code);
		if (id === undefined || id === "browser" || this.browserFlags(e)) return { out, browser: true };
		const key = this.keyboard.keys[id];
		if (!key) return { out, browser: true };
		if (e.repeat) return { out, browser: false };
		this.sent.set(e.code, key.code);
		out.push({ type: "key", code: key.code, down: true });
		return { out, browser: false };
	}

	button(e: HostButton): Mapped {
		const out: DeviceEvent[] = [];
		if (!e.down) {
			const p = this.pressed.get(e.button);
			if (!p) return { out, browser: false };
			this.pressed.delete(e.button);
			out.push({ type: "button", n: p.n, down: false });
			this.resume(p.suspended, out);
			return { out, browser: false };
		}
		const name = HOST_BUTTONS[e.button] ?? `button${e.button}`;
		const mods = held(e);
		const chord = this.buttonChords.find((c) => c.name === name && sameSet(c.mods, mods));
		const target = chord?.target ?? this.plainButtons[name];
		const n = target === undefined ? undefined : this.mouse ? this.mouse.buttons[target]?.n : HOST_BUTTONS.indexOf(target);
		if (n === undefined || n < 0) return { out, browser: false };
		const suspended = chord ? this.suspend(chord.mods, out) : [];
		this.pressed.set(e.button, { n, suspended });
		out.push({ type: "button", n, down: true });
		return { out, browser: false };
	}

	/** The buttons down let go, the keys left as they are: the pointer left the screen. */
	releaseButtons(): DeviceEvent[] {
		const out: DeviceEvent[] = [];
		for (const { n, suspended } of this.pressed.values()) {
			out.push({ type: "button", n, down: false });
			this.resume(suspended, out);
		}
		this.pressed.clear();
		return out;
	}

	/** Everything down let go: the focus went, the page closed. */
	reset(): DeviceEvent[] {
		const out: DeviceEvent[] = [];
		for (const { n } of this.pressed.values()) out.push({ type: "button", n, down: false });
		for (const { codes } of this.chording.values()) for (const code of [...codes].reverse()) out.push({ type: "key", code, down: false });
		for (const [h, code] of this.sent) if (!this.suspended.has(h)) out.push({ type: "key", code, down: false });
		this.pressed.clear();
		this.chording.clear();
		this.sent.clear();
		this.suspended.clear();
		this.tapped.clear();
		return out;
	}
}
