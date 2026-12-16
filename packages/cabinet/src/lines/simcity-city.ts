/**
 * SimCity as a service (LINES.md, "SimCity as a service"): the city, read and set through
 * SimCity's Tcl, for the page, its screen angel, Snap! and anyone hacking. The guest does the
 * cheap part, simcitynet.tcl's SCNCity and SCNTiles returning what SimCity already has as text;
 * this side parses it into named values. `eval` is any way to run Tcl in SimCity: SimCityTcl's
 * on the page, or the link's `tcl` op from outside.
 */

export const WORLD_W = 120;
export const WORLD_H = 100;

/** A tile's bits: its number below, its flags above (SimCity's sim.h). */
export const TILE = {
	number: 0x03ff,
	zone: 0x0400,
	animated: 0x0800,
	bulldozable: 0x1000,
	burns: 0x2000,
	conducts: 0x4000,
	powered: 0x8000,
} as const;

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

export type CityEvaluation = {
	score: number | null;
	/** The worst problems and the share of people who say so, most first. */
	problems: { problem: string; percent: number | null }[];
	population: number | null;
	delta: number | null;
	assessed: number | null;
	/** VILLAGE, TOWN, CITY, CAPITAL, METROPOLIS, MEGALOPOLIS. */
	cityClass: string;
	level: string;
	/** Who thinks the mayor is doing a good job, and who not, in percent. */
	approve: number | null;
	disapprove: number | null;
	title: string;
};

export type CityState = {
	name: string;
	year: number | null;
	/** "Jan 1900", as the date window shows it; month 0 to 11. */
	date: string | null;
	month: number | null;
	funds: number | null;
	tax: number | null;
	/** 0 paused, up to 7. */
	speed: number | null;
	level: number | null;
	disasters: boolean | null;
	autoBudget: boolean | null;
	autoBulldoze: boolean | null;
	autoGoto: boolean | null;
	sound: boolean | null;
	/** Percent of what each department asks that it gets. */
	funding: { fire: number | null; police: number | null; road: number | null };
	/** Residential, commercial and industrial demand, as the valve shows them. */
	demand: { r: number; c: number; i: number } | null;
	/** Set once SimCity has evaluated the city; null before. */
	evaluation: CityEvaluation | null;
	message: string | null;
	/** Every pair as SimCity gave it, for what is not parsed here. */
	raw: Record<string, string>;
};

/** SCNCity's name and value pairs, named. */
export function parseCity(text: string): CityState {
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

export type Tiles = { x: number; y: number; w: number; h: number; tiles: Uint16Array };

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

/** What `set` changes, and the sim command and range for each. */
export const SETTINGS = {
	name: { sim: "CityName", text: true },
	year: { sim: "Year", min: 0, max: 100000 },
	funds: { sim: "Funds", min: 0, max: 2 ** 31 - 1 },
	tax: { sim: "TaxRate", min: 0, max: 20 },
	speed: { sim: "Speed", min: 0, max: 7 },
	level: { sim: "GameLevel", min: 0, max: 2 },
	disasters: { sim: "Disasters", min: 0, max: 1 },
	autoBudget: { sim: "AutoBudget", min: 0, max: 1 },
	autoBulldoze: { sim: "AutoBulldoze", min: 0, max: 1 },
	autoGoto: { sim: "AutoGoto", min: 0, max: 1 },
	sound: { sim: "Sound", min: 0, max: 1 },
	fireFund: { sim: "FireFund", min: 0, max: 100 },
	policeFund: { sim: "PoliceFund", min: 0, max: 100 },
	roadFund: { sim: "RoadFund", min: 0, max: 100 },
} as const;
export type Setting = keyof typeof SETTINGS;

const clampRect = (x: number, y: number, w: number, h: number): [number, number, number, number] => {
	const x0 = Math.max(0, Math.min(WORLD_W, Math.floor(x)));
	const y0 = Math.max(0, Math.min(WORLD_H, Math.floor(y)));
	return [x0, y0, Math.max(0, Math.min(WORLD_W - x0, Math.floor(w))), Math.max(0, Math.min(WORLD_H - y0, Math.floor(h)))];
};

export class SimCityCity {
	constructor(
		readonly tcl: (code: string, timeoutMs?: number) => Promise<string>,
		private readonly onEvent: ((fn: (kind: string, text: string) => void) => () => void) | null = null,
	) {}

	/** What SimCity tells as it happens, such as ("message", "Fire reported !"); returns the function that stops listening. */
	events(fn: (kind: string, text: string) => void): () => void {
		if (!this.onEvent) throw new Error("this SimCity's line carries no events");
		return this.onEvent(fn);
	}

	/** The city now. A simcitynet.tcl older than SCNCity gives only sim's settings, with no evaluation. */
	async state(): Promise<CityState> {
		return parseCity(await this.service("SCNCity", `set r {}; foreach k {${Object.values(SETTINGS).map((s) => s.sim).join(" ")}} {if {![catch {sim $k} v]} {lappend r $k $v}}; set r`));
	}

	/** One of simcitynet.tcl's procedures, or the same work in plain Tcl when the guest's copy is older. */
	private async service(code: string, plain: string, timeoutMs?: number): Promise<string> {
		try {
			return await this.tcl(code, timeoutMs);
		} catch (e) {
			if (!/invalid command name "SCN/.test(String(e instanceof Error ? e.message : e))) throw e;
			return this.tcl(plain, timeoutMs);
		}
	}

	/** Changes one setting; booleans are 1 and 0. Returns what SimCity says it is now. */
	async set(what: Setting, value: string | number | boolean): Promise<string> {
		const s = SETTINGS[what];
		if (!s) throw new Error(`no setting ${what}; there are ${Object.keys(SETTINGS).join(", ")}`);
		if ("text" in s) return this.tcl(`sim ${s.sim} ${tclWord(String(value))}`);
		const n = typeof value === "boolean" ? Number(value) : Number(value);
		if (!Number.isInteger(n) || n < s.min || n > s.max) throw new Error(`${what} is a whole number from ${s.min} to ${s.max}`);
		return this.tcl(`sim ${s.sim} ${n}`);
	}

	/** A rectangle of the map. The whole map takes SimCity's Tcl about six seconds. */
	async tiles(x = 0, y = 0, w = WORLD_W, h = WORLD_H): Promise<Tiles> {
		const r = clampRect(x, y, w, h);
		if (!r[2] || !r[3]) return { x: r[0], y: r[1], w: r[2], h: r[3], tiles: new Uint16Array(0) };
		const [x0, y0, w0, h0] = r;
		const plain = `set r {}; for {set j ${y0}} {$j < ${y0 + h0}} {incr j} {set row {}; for {set i ${x0}} {$i < ${x0 + w0}} {incr i} {append row [format %04x [expr {[sim Tile $i $j] & 65535}]]}; lappend r $row}; join $r "\\n"`;
		const text = await this.service(`SCNTiles ${r.join(" ")}`, plain, 60_000 + w0 * h0 * 2);
		return parseTiles(text, ...r);
	}

	/** One tile, or sets it when `value` is given; the tile's whole 16 bits. */
	async tile(x: number, y: number, value?: number): Promise<number> {
		const [cx, cy, w, h] = clampRect(x, y, 1, 1);
		if (!w || !h) throw new Error(`(${x}, ${y}) is off the map, ${WORLD_W} by ${WORLD_H}`);
		const v = value == null ? "" : ` ${value | 0}`;
		return Number(await this.tcl(`sim Tile ${cx} ${cy}${v}`)) & 0xffff;
	}

	/** Says something on every player's Talk line, as a player does. */
	async say(text: string, from = "SimCity's angel"): Promise<void> {
		await this.tcl(`DoSendMessage ${tclWord(`${from}: ${text}`)}`);
	}
}
