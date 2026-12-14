// Talks to a machine sparc-recipe.mjs --live is running: plays steps on it and prints what came
// back (done or failed, the log, and the console since the steps began).
//
//   node scripts/sparc-live.mjs DIR 'YAML steps'      e.g. '[{shot: a}, {type: "abc"}]'
//   node scripts/sparc-live.mjs DIR '{machine: m1, steps: [...]}'   on a peer, its shots m1-<name>
//   node scripts/sparc-live.mjs DIR --psh 'code'      PostScript run by psh, its output on ttya
//   node scripts/sparc-live.mjs DIR --psh -           the code from stdin
//
// DIR is the live run's out directory (/tmp/sparc-recipe/<recipe>). --psh runs the code in a new
// psh after the Lite package and LiteBegin, with curTrm the NeMACS terminal when emacs.ps put it
// in EmacsDict as DebugTrm, and waits for it to finish; the code's prints come back. --pre FILE
// puts FILE's PostScript before it instead. The shell line is typed at the keyboard, so --at X,Y
// first clicks the window with the shell when something else has the focus.

import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const dir = args.shift();
if (!dir || !args.length) {
	process.stderr.write("usage: node scripts/sparc-live.mjs DIR 'YAML steps' | --psh CODE|- [--pre FILE] [--at X,Y] [--within S]\n");
	process.exit(2);
}
const opt = (name, dflt) => {
	const i = args.indexOf(name);
	if (i < 0) return dflt;
	const v = args[i + 1];
	args.splice(i, 2);
	return v;
};
const within = Number(opt("--within", "120"));
const pre = opt("--pre", null);
const at = opt("--at", null);
const live = join(dir, "live");
if (!existsSync(live)) throw new Error(`${live} is missing: is sparc-recipe.mjs --live running there?`);
const id = `${Date.now().toString(36)}`;

let steps;
const psh = opt("--psh", null);
if (psh !== null) {
	const code = psh === "-" ? readFileSync(0, "utf8") : psh;
	const head = pre
		? readFileSync(pre, "utf8")
		: "/Lite 3 0 findpackage beginpackage LiteBegin\n/EmacsDict where { pop EmacsDict /DebugTrm known { /curTrm EmacsDict /DebugTrm get def } if } if\n";
	writeFileSync(join(live, `${id}.ps`), `${head}${code}\n(\\nLIVE-${id}) = flush\n`);
	steps = [
		...(at ? [{ click: at.split(",").map(Number) }, { wait: 1 }] : []),
		{ shell: `fetch live/${id}.ps /tmp/live.ps && /usr/openwin/bin/psh /tmp/live.ps >& /dev/ttya` },
		{ wait: { console: `LIVE-${id}`, within } },
	];
} else steps = args.join("\n");

const file = join(live, `${id}.yml`);
writeFileSync(`${file}.tmp`, typeof steps === "string" ? steps : JSON.stringify(steps));
renameSync(`${file}.tmp`, file);
const t0 = Date.now();
while (!existsSync(`${file}.out`)) {
	if (Date.now() - t0 > (within + 600) * 1000) throw new Error("no answer");
	await new Promise((r) => setTimeout(r, 100));
}
const outText = readFileSync(`${file}.out`, "utf8");
process.stdout.write(outText);
process.exit(outText.startsWith("done") ? 0 : 1);
