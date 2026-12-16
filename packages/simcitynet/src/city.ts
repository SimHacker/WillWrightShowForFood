/**
 * SimCity for X11's city through its Tcl, as the API every SimCity supports (MicropolisCore
 * documentation/designs/one-simcity-api.md), for the angels, Snap! and anyone hacking. The guest
 * does the cheap part, simcitynet.tcl's SCNCity and SCNTiles returning what SimCity already has as
 * text; this side parses it into named values. The whole city comes and goes as SimCity's own city
 * file, 8 bits on the same line. `line` is any way to SimCity's Tcl: SimCityTcl over a port, or a
 * stand-in.
 */

import {
	type Capability,
	type CityEvaluation,
	type CityState,
	SaveFile,
	type Setting,
	type SettingValue,
	SETTINGS,
	type SimCity,
	settingNumber,
	type Tiles,
	World,
} from "@micropolis/city";
import type { CallOpts, CallResult } from "./tcl.js";

/** The elements of a Tcl list, as Tcl's own list parser reads them. */
export function tclList(s: string): string[] {
	const out: string[] = [];
	let i = 0;
	const space = (c: string | undefined) => c === " " || c === "\t" || c === "\n" || c === "\r";
	while (i < s.length) {
		while (space(s[i])) i++;
		if (i >= s.length) break;
		if (s[i] === "{") {
			let depth = 1;
			let j = i + 1;
			for (; j < s.length && depth; j++) {
				if (s[j] === "\\") j++;
				else if (s[j] === "{") depth++;
				else if (s[j] === "}") depth--;
			}
			out.push(s.slice(i + 1, j - 1));
			i = j;
		} else {
			const quoted = s[i] === '"';
			if (quoted) i++;
			let w = "";
			for (; i < s.length && (quoted ? s[i] !== '"' : !space(s[i])); i++) {
				if (s[i] === "\\" && i + 1 < s.length) w += unescape(s[++i] as string);
				else w += s[i];
			}
			if (quoted) i++;
			out.push(w);
		}
	}
	return out;
}

function unescape(c: string): string {
	return c === "n" ? "\n" : c === "t" ? "\t" : c;
}

/** `s` as one word of a Tcl command: in braces when that keeps it whole, else with backslashes. */
export function tclWord(s: string): string {
	if (s !== "" && !/[\s{}[\]$"\\;]/.test(s)) return s;
	let depth = 0;
	let ok = !s.endsWith("\\");
	for (const c of s) {
		if (c === "{") depth++;
		else if (c === "}" && --depth < 0) ok = false;
	}
	if (ok && depth === 0) return `{${s}}`;
	return s.replace(/[\s{}[\]$"\\;]/g, (c) => (c === "\n" ? "\\n" : `\\${c}`));
}

const int = (v: string | undefined): number | null => {
	if (v == null) return null;
	const n = Number(v.replace(/[$,%\s]/g, ""));
	return Number.isFinite(n) ? n : null;
};
const flag = (v: string | undefined): boolean | null => (v == null ? null : v !== "0");

/** The shared state, and every pair as SimCity gave it, for what is not parsed here. */
export type TclCityState = CityState & { raw: Record<string, string> };

/** SCNCity's name and value pairs, named. */
export function parseCity(text: string): TclCityState {
	const items = tclList(text);
	const raw: Record<string, string> = {};
	for (let i = 0; i + 1 < items.length; i += 2) raw[items[i] as string] = items[i + 1] as string;
	const args = (k: string) => (raw[k] == null ? null : tclList(raw[k] as string));
	const date = args("UISetDate");
	const demand = args("UISetDemand")?.map((v) => int(v) ?? 0);
	const ev = args("UISetEvaluation");
	const msg = args("UISetMessage");
	return {
		name: raw.CityName ?? "",
		year: int(raw.Year) ?? int(date?.[2]),
		date: date?.[0] ?? null,
		month: int(date?.[1]),
		funds: int(raw.Funds),
		tax: int(raw.TaxRate),
		speed: int(raw.Speed),
		level: int(raw.GameLevel),
		disasters: flag(raw.Disasters),
		autoBudget: flag(raw.AutoBudget),
		autoBulldoze: flag(raw.AutoBulldoze),
		autoGoto: flag(raw.AutoGoto),
		sound: flag(raw.Sound),
		funding: { fire: int(raw.FireFund), police: int(raw.PoliceFund), road: int(raw.RoadFund) },
		demand: demand && demand.length >= 3 ? { r: demand[0] as number, c: demand[1] as number, i: demand[2] as number } : null,
		evaluation: ev && ev.length >= 18 ? evaluation(ev) : null,
		message: msg?.[0] ?? null,
		raw,
	};
}

/** UISetEvaluation's 18 arguments: changed score ps0-3 pv0-3 pop delta assessed cityclass citylevel goodyes goodno title. */
function evaluation(a: string[]): CityEvaluation {
	const problems: CityEvaluation["problems"] = [];
	for (let k = 0; k < 4; k++) {
		const problem = (a[2 + k] ?? "").trim();
		if (problem) problems.push({ problem, percent: int(a[6 + k]) });
	}
	return {
		score: int(a[1]),
		problems,
		population: int(a[10]),
		delta: int(a[11]),
		assessed: int(a[12]),
		cityClass: (a[13] ?? "").trim(),
		level: (a[14] ?? "").trim(),
		approve: int(a[15]),
		disapprove: int(a[16]),
		title: (a[17] ?? "").trim(),
	};
}

/** SCNTiles' hex rows, four digits a tile. */
export function parseTiles(text: string, x: number, y: number, w: number, h: number): Tiles {
	const tiles = new Uint16Array(w * h);
	const rows = text.split("\n");
	for (let j = 0; j < h; j++) {
		const row = rows[j] ?? "";
		for (let i = 0; i < w; i++) tiles[j * w + i] = parseInt(row.slice(i * 4, i * 4 + 4), 16) || 0;
	}
	return { x, y, w, h, tiles };
}

/** The sim command that reads and sets each setting. */
export const SIM_COMMANDS: Record<Setting, string> = {
	name: "CityName",
	year: "Year",
	funds: "Funds",
	tax: "TaxRate",
	speed: "Speed",
	level: "GameLevel",
	disasters: "Disasters",
	autoBudget: "AutoBudget",
	autoBulldoze: "AutoBulldoze",
	autoGoto: "AutoGoto",
	sound: "Sound",
	fireFund: "FireFund",
	policeFund: "PoliceFund",
	roadFund: "RoadFund",
};

const clampRect = (x: number, y: number, w: number, h: number): [number, number, number, number] => {
	const x0 = Math.max(0, Math.min(World.WIDTH, Math.floor(x)));
	const y0 = Math.max(0, Math.min(World.HEIGHT, Math.floor(y)));
	return [x0, y0, Math.max(0, Math.min(World.WIDTH - x0, Math.floor(w))), Math.max(0, Math.min(World.HEIGHT - y0, Math.floor(h)))];
};

/** A way to SimCity's Tcl: SimCityTcl over a port, or a stand-in. */
export interface SimCityLine {
	call(command: string, opts?: CallOpts): Promise<CallResult>;
	onEvent?(fn: (kind: string, text: string) => void): () => void;
}

export class SimCityCity implements SimCity {
	readonly implementation = "simcity-x11";
	readonly can: ReadonlySet<Capability>;

	constructor(readonly line: SimCityLine) {
		this.can = new Set<Capability>(["state", "tiles", "tile", "set", "save", "load", "say", ...(line.onEvent ? (["events"] as const) : [])]);
	}

	/** Runs Tcl in SimCity at the top level; the result, or an Error with Tcl's message. */
	async tcl(code: string, timeoutMs?: number): Promise<string> {
		return (await this.line.call(code, timeoutMs == null ? {} : { timeoutMs })).result;
	}

	/** What SimCity tells as it happens, such as ("message", "Fire reported !"); returns the function that stops listening. */
	events(fn: (kind: string, text: string) => void): () => void {
		if (!this.line.onEvent) throw new Error("this SimCity's line carries no events");
		return this.line.onEvent(fn);
	}

	/** The city as SimCity saves it, a .cty file. The game's own file name and city name stay as they were. */
	async save(): Promise<Uint8Array> {
		const r = await this.line.call("SCNSaveCity", { timeoutMs: 120_000 });
		if (!r.bytes) throw new Error("SimCity answered without the file");
		return r.bytes;
	}

	/** Loads a .cty file into SimCity as the city called `name`, and plays it. Returns the city's name as SimCity has it. */
	async load(bytes: Uint8Array, name = "city"): Promise<string> {
		const n = SaveFile.STANDARD_FILE_SIZE;
		if (bytes.length !== n) throw new Error(`a city file is ${n} bytes; this is ${bytes.length}`);
		return (await this.line.call(`SCNLoadCity ${bytes.length} ${tclWord(name)}`, { upload: bytes, timeoutMs: 120_000 })).result;
	}

	async state(): Promise<TclCityState> {
		return parseCity(await this.tcl("SCNCity"));
	}

	/** Changes one setting; booleans are 1 and 0. Returns what SimCity says it is now. */
	async set(what: Setting, value: SettingValue): Promise<string> {
		if (!(what in SETTINGS)) throw new Error(`no setting ${what}; there are ${Object.keys(SETTINGS).join(", ")}`);
		if (what === "name") return this.tcl(`sim ${SIM_COMMANDS.name} ${tclWord(String(value))}`);
		return this.tcl(`sim ${SIM_COMMANDS[what]} ${settingNumber(what, value)}`);
	}

	/** A rectangle of the map. The whole map takes SimCity's Tcl about six seconds. */
	async tiles(x = 0, y = 0, w: number = World.WIDTH, h: number = World.HEIGHT): Promise<Tiles> {
		const r = clampRect(x, y, w, h);
		if (!r[2] || !r[3]) return { x: r[0], y: r[1], w: r[2], h: r[3], tiles: new Uint16Array(0) };
		const text = await this.tcl(`SCNTiles ${r.join(" ")}`, 60_000 + r[2] * r[3] * 2);
		return parseTiles(text, ...r);
	}

	/** One tile, or sets it when `value` is given; the tile's whole 16 bits. */
	async tile(x: number, y: number, value?: number): Promise<number> {
		const [cx, cy, w, h] = clampRect(x, y, 1, 1);
		if (!w || !h) throw new Error(`(${x}, ${y}) is off the map, ${World.WIDTH} by ${World.HEIGHT}`);
		const v = value == null ? "" : ` ${value | 0}`;
		return Number(await this.tcl(`sim Tile ${cx} ${cy}${v}`)) & 0xffff;
	}

	/** Says something on every player's Talk line, as a player does. */
	async say(text: string, from = "SimCity's angel"): Promise<void> {
		await this.tcl(`DoSendMessage ${tclWord(`${from}: ${text}`)}`);
	}
}
