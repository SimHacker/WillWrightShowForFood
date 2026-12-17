/**
 * The input stack (INPUT-PROFILES.md): layers from the machine up to the person, each a set of
 * option settings, merged bottom to top.
 *
 *   machine         the workstation: its devices (a Sun Type 5, a Sun mouse) and the options every
 *                   program on it shares
 *   window-system   SunView, NeWS 1.1, OpenWindows; ITS's terminals; the Apple's monitor
 *   toolkit         TNT, lite, XView, Tk, HyperLook
 *   app             one program
 *   devices         the person's own: a three-button wheel mouse, a trackpad, a phone
 *   user            the person's own settings, last
 *
 * Within a kind, layers keep the order they were named in. An option's `on` may depend on the
 * host: `on: { mac: true, else: false }`.
 */
import { isMap, merge, type Library, type Spec } from "./library.js";

export const LAYER_KINDS = ["machine", "window-system", "toolkit", "app", "devices", "user"] as const;
export type LayerKind = (typeof LAYER_KINDS)[number];

export type Os = "mac" | "windows" | "linux" | "ios" | "android" | "other";

export interface Host {
	os: Os;
	/** The pointer the person has, as far as anyone can tell: they can say. */
	pointer: "mouse" | "trackpad" | "touch";
	touch: boolean;
}

/**
 * The host from a browser's navigator. An iPad says it is a Mac, and gives itself away by having
 * touch points, which no Mac has.
 */
export function hostFrom(nav?: { platform?: string; userAgent?: string; maxTouchPoints?: number }): Host {
	const ua = `${nav?.platform ?? ""} ${nav?.userAgent ?? ""}`;
	const points = nav?.maxTouchPoints ?? 0;
	let os: Os = /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : /Mac/.test(ua) ? "mac" : /Win/.test(ua) ? "windows" : /Linux|X11/.test(ua) ? "linux" : "other";
	if (os === "mac" && points > 1) os = "ios";
	const touch = os === "ios" || os === "android";
	return { os, pointer: touch ? "touch" : "mouse", touch };
}

/**
 * Whether a condition holds on `host`. A boolean is itself. A map is read by the keys that apply
 * to the host (its os, its pointer, `touch`): false if any of them says false, true if any says
 * true, and otherwise its `else`, or false.
 */
export function holds(cond: unknown, host: Host): boolean {
	if (cond === undefined) return true;
	if (!isMap(cond)) return !!cond;
	const applies = [host.os, host.pointer, ...(host.touch ? ["touch"] : [])].filter((k) => k in cond).map((k) => !!cond[k]);
	if (applies.length) return applies.every(Boolean);
	return !!cond.else;
}

export interface Layer {
	id: string;
	kind: LayerKind;
	name?: string;
	about?: string;
	/** Machine layers: the devices of the machine, by role (`keyboard`, `mouse`, `pen`). */
	devices?: Record<string, string>;
	options: Record<string, Spec>;
}

export function layer(lib: Library, id: string): Layer {
	const spec = lib.resolve(id);
	const kind = String(spec.kind) as LayerKind;
	if (!LAYER_KINDS.includes(kind)) throw new Error(`${id}: kind ${String(spec.kind)} is not one of ${LAYER_KINDS.join(", ")}`);
	const options: Record<string, Spec> = {};
	for (const [k, v] of Object.entries(isMap(spec.options) ? spec.options : {})) if (isMap(v)) options[k] = v;
	return { ...(spec as object), id, kind, options } as Layer;
}

export interface ResolvedOption {
	name: string;
	on: boolean;
	/** The option's parameters, everything but `on`. */
	params: Spec;
	/** The layers that set it, bottom first. */
	from: string[];
}

export interface Resolved {
	host: Host;
	layers: Layer[];
	/** The machine's devices, by role, from the machine layers. */
	devices: Record<string, string>;
	options: Record<string, ResolvedOption>;
}

/**
 * The stack of the layers named (and the ones they extend, which come first), sorted by kind,
 * with `extra` layers given as data on top (the person's settings, an entry's overrides),
 * resolved for `host`.
 */
export function resolveStack(lib: Library, ids: string[], host: Host, extra: Layer[] = []): Resolved {
	const named = lib.lineage(ids).map((id) => layer(lib, id));
	const rank = (l: Layer) => LAYER_KINDS.indexOf(l.kind);
	const layers = [...named.map((l, i) => ({ l, i })).sort((a, b) => rank(a.l) - rank(b.l) || a.i - b.i).map((x) => x.l), ...extra];
	const devices: Record<string, string> = {};
	const merged: Record<string, { spec: Spec; from: string[] }> = {};
	for (const l of layers) {
		if (l.kind === "machine") Object.assign(devices, l.devices ?? {});
		// A layer in the library brings only its own options: its ancestors are in the stack too.
		const own = lib.has(l.id) ? lib.own(l.id) : undefined;
		const opts = own ? (isMap(own.options) ? own.options : {}) : l.options;
		for (const [name, setting] of Object.entries(opts)) {
			if (!isMap(setting)) continue;
			const m = (merged[name] ??= { spec: {}, from: [] });
			m.spec = merge(m.spec, setting) as Spec;
			m.from.push(l.id);
		}
	}
	const options: Record<string, ResolvedOption> = {};
	for (const [name, { spec, from }] of Object.entries(merged)) {
		const { on, ...params } = spec;
		options[name] = { name, on: holds(on, host), params, from };
	}
	return { host, layers, devices, options };
}

/** An option's parameters when it is on, else undefined. */
export function option(r: Resolved, name: string): Spec | undefined {
	const o = r.options[name];
	return o?.on ? o.params : undefined;
}
