/**
 * A tool: one operation with its arguments described as data (TOOLS.md). The command line, the MCP
 * server and the page are each a surface over the same list of these. A tool takes values and
 * returns a record; it never prints, and it touches files only through its context, so the same one
 * runs in a shell, in a server and in a browser tab.
 */

export interface Arg {
	name: string;
	about: string;
	type?: "string" | "number" | "boolean";
	/** The values it may have. */
	oneOf?: readonly string[];
	optional?: boolean;
	/** A `--name` on the command line instead of a word in order. Booleans always are. */
	flag?: boolean;
}

/** Where a tool's files are: paths under Node, a drive's disk or an upload in a page. "-" is the pipe. */
export interface ToolContext {
	read(ref: string): Promise<Uint8Array>;
	write(ref: string, bytes: Uint8Array): Promise<void>;
	exists(ref: string): Promise<boolean>;
}

export type ToolValues = Record<string, string | number | boolean | undefined>;

export interface Tool<R = unknown> {
	/** Group and verb: `disk ls`. MCP's name for it is `disk_ls`. */
	name: string;
	aliases?: string[];
	about: string;
	args: Arg[];
	/** It changes something: MCP says so to the client. */
	writes?: boolean;
	run(ctx: ToolContext, a: ToolValues): Promise<R>;
	/** The result as a person reads it. Bytes go out as they are. */
	text(r: R): string | Uint8Array;
}

/** Keeps each tool's result type between `run` and `text`, then forgets it for the list. */
export function tool<R>(t: Tool<R>): Tool {
	return t as unknown as Tool;
}

const isFlag = (a: Arg): boolean => a.flag === true || a.type === "boolean";

/** JSON Schema for the arguments, as MCP's `inputSchema` wants it. */
export function schemaOf(t: Tool): Record<string, unknown> {
	const properties: Record<string, unknown> = {};
	for (const a of t.args) properties[a.name] = { type: a.type ?? "string", description: a.about, ...(a.oneOf ? { enum: [...a.oneOf] } : {}) };
	return { type: "object", properties, required: t.args.filter((a) => !a.optional).map((a) => a.name), additionalProperties: false };
}

export function usageOf(t: Tool): string {
	const word = (a: Arg): string => {
		const v = a.oneOf ? a.oneOf.join("|") : a.name.toUpperCase();
		const s = !isFlag(a) ? v : a.type === "boolean" ? `--${a.name}` : `--${a.name} ${v}`;
		return a.optional ? `[${s}]` : s;
	};
	return [t.name, ...t.args.map(word)].join(" ");
}

/** A number as people write one here: 8192, 0x2000, $2000. */
export function numberOf(s: string): number {
	const n = s.startsWith("$") ? (/^\$[0-9a-f]+$/i.test(s) ? parseInt(s.slice(1), 16) : NaN) : s.trim() === "" ? NaN : Number(s);
	if (!Number.isFinite(n)) throw new Error(`${s} is not a number`);
	return n;
}

/** Checks values from any surface against the arguments, and turns number strings into numbers. */
export function checkValues(t: Tool, given: Record<string, unknown>): ToolValues {
	const out: ToolValues = {};
	for (const k of Object.keys(given)) if (!t.args.some((a) => a.name === k)) throw new Error(`${t.name} has no ${k}`);
	for (const a of t.args) {
		const v = given[a.name];
		if (v === undefined || v === null) {
			if (!a.optional) throw new Error(`${a.name} is missing: ${usageOf(t)}`);
			continue;
		}
		if (a.type === "boolean") {
			if (typeof v !== "boolean") throw new Error(`${a.name} is true or false`);
			out[a.name] = v;
		} else if (a.type === "number") out[a.name] = typeof v === "number" ? v : numberOf(String(v));
		else out[a.name] = String(v);
		if (a.oneOf && !a.oneOf.includes(String(v))) throw new Error(`${a.name} is one of ${a.oneOf.join(", ")}`);
	}
	return out;
}

/** Command line words to values. `--` ends the flags. */
export function parseWords(t: Tool, argv: string[]): ToolValues {
	const given: Record<string, unknown> = {};
	const inOrder = t.args.filter((a) => !isFlag(a));
	let n = 0;
	let flags = true;
	for (let i = 0; i < argv.length; i++) {
		const w = argv[i]!;
		if (flags && w === "--") flags = false;
		else if (flags && w.startsWith("--")) {
			const a = t.args.find((x) => isFlag(x) && x.name === w.slice(2));
			if (!a) throw new Error(`${t.name} has no ${w}: ${usageOf(t)}`);
			if (a.type === "boolean") given[a.name] = true;
			else if (i + 1 >= argv.length) throw new Error(`${w} needs a value`);
			else given[a.name] = argv[++i];
		} else {
			const a = inOrder[n++];
			if (!a) throw new Error(`too many words: ${usageOf(t)}`);
			given[a.name] = w;
		}
	}
	return checkValues(t, given);
}

/** The tool the first words name, and the words left for it. */
export function findTool(tools: Tool[], argv: string[]): { tool: Tool; rest: string[] } | undefined {
	const said = argv.slice(0, 2).join(" ");
	const t = tools.find((x) => x.name === said || x.aliases?.includes(said));
	return t && { tool: t, rest: argv.slice(2) };
}
