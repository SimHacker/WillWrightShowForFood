/**
 * A tool: one operation with its arguments described as data (TOOLS.md). The command line, the MCP
 * server and the page are each a surface over the same list of these. A tool takes values and
 * returns a record; it never prints, and it touches files only through its context, so the same one
 * runs in a shell, in a server and in a browser tab.
 */

import {
	checkArgs,
	numberOf,
	parseWords as parseArgWords,
	schemaOf as schemaOfArgs,
	usageOf as usageOfArgs,
	type Arg,
	type ArgValues,
	type Command,
	type CommandContext,
} from "@micropolis/commands";

export { numberOf, type Arg };

/** Where a tool's files are: paths under Node, a drive's disk or an upload in a page. "-" is the pipe. */
export interface ToolContext {
	read(ref: string): Promise<Uint8Array>;
	write(ref: string, bytes: Uint8Array): Promise<void>;
	exists(ref: string): Promise<boolean>;
}

export type ToolValues = ArgValues;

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

// Arguments are described, checked and parsed by @micropolis/commands, the command bus Micropolis
// and the Machine Room share; these take a tool where those take a name and its arguments.

/** JSON Schema for the arguments, as MCP's `inputSchema` wants it. */
export const schemaOf = (t: Tool): Record<string, unknown> => schemaOfArgs(t.args);

export const usageOf = (t: Tool): string => usageOfArgs(t.name, t.args);

/** Checks values from any surface against the arguments, and turns number strings into numbers. */
export const checkValues = (t: Tool, given: Record<string, unknown>): ToolValues => checkArgs(t.name, t.args, given);

/** Command line words to values. `--` ends the flags. */
export const parseWords = (t: Tool, argv: string[]): ToolValues => parseArgWords(t.name, t.args, argv);

/** A tool's command id: its words dotted, `disk ls` as `disk.ls`. */
export const toolId = (t: Tool): string => t.name.replace(/ /g, ".");

/**
 * A tool as a command on a command bus: the same arguments, checked on dispatch; its spoken
 * names as aliases; a tool that writes is `reversible`, one that reads is `safe`.
 */
export function commandOf(t: Tool, ctx: ToolContext): Command {
	return {
		id: toolId(t),
		aliases: [t.name, ...(t.aliases ?? [])],
		label: t.name,
		description: t.about,
		args: t.args,
		policy: { risk: t.writes ? "reversible" : "safe" },
		run: async (c: CommandContext) => {
			const result = await t.run(ctx, (c.args ?? {}) as ToolValues);
			const shown = t.text(result);
			return { handled: true, data: result, ...(typeof shown === "string" ? { message: shown } : {}) };
		},
	};
}

/** The tool the first words name, and the words left for it. */
export function findTool(tools: Tool[], argv: string[]): { tool: Tool; rest: string[] } | undefined {
	const said = argv.slice(0, 2).join(" ");
	const t = tools.find((x) => x.name === said || x.aliases?.includes(said));
	return t && { tool: t, rest: argv.slice(2) };
}
