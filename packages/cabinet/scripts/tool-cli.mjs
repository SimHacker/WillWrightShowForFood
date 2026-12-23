// The command line over src/tools: `mx disk ls FORTH.dsk`. mx.mjs hands over when its first word is
// a tool's group. Files are paths, "-" is the pipe, --json and --yaml print the result as data.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { stringify } from "yaml";
import { TOOLS, findTool, parseWords, usageOf } from "../dist/tools/index.js";

const node = {
	read: async (ref) => new Uint8Array(readFileSync(ref === "-" ? 0 : ref)),
	async write(ref, bytes) {
		if (ref === "-") return void process.stdout.write(bytes);
		// Whole or not at all: a disk image is never left half written.
		const part = `${ref}.${process.pid}.part`;
		writeFileSync(part, bytes);
		renameSync(part, ref);
	},
	exists: async (ref) => existsSync(ref),
};

export const isToolGroup = (word) => TOOLS.some((t) => t.name.split(" ")[0] === word);

export async function toolCli(argv) {
	const format = argv.includes("--json") ? "json" : argv.includes("--yaml") ? "yaml" : "text";
	argv = argv.filter((w) => w !== "--json" && w !== "--yaml");
	const found = findTool(TOOLS, argv);
	if (!found || argv.includes("--help")) {
		const list = found ? [found.tool] : TOOLS.filter((t) => t.name.startsWith(`${argv[0]} `));
		const out = list.map((t) => `mx ${usageOf(t)}\n    ${t.about}${found ? t.args.map((a) => `\n    ${a.name}: ${a.about}`).join("") : ""}`).join("\n");
		(found ? process.stdout : process.stderr).write(`${out}\n`);
		return found ? 0 : 2;
	}
	try {
		const values = parseWords(found.tool, found.rest);
		const r = await found.tool.run(node, values);
		const note = values.to === "-" ? process.stderr : process.stdout;
		const said = r instanceof Uint8Array || format === "text" ? found.tool.text(r) : format === "json" ? JSON.stringify(r, null, 1) : stringify(r).trimEnd();
		note.write(typeof said === "string" ? `${said}\n` : said);
		return r && r.ok === false ? 1 : 0;
	} catch (e) {
		process.stderr.write(`mx ${found.tool.name}: ${e.message}\n`);
		return 1;
	}
}
