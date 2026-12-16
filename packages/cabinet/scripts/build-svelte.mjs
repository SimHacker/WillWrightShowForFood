#!/usr/bin/env node
// Compiles every .svelte under src/ for the server, into dist/ beside what tsc made: X.svelte
// becomes X.js, which imports svelte/internal/server and is rendered with svelte/server's
// render. Titan's web pages are these (src/titan/web.ts). A hand-written X.d.ts in src/ gives
// tsc the component's props.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "svelte/compiler";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const dist = join(root, "dist");

function* walk(dir) {
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		const p = join(dir, e.name);
		if (e.isDirectory()) yield* walk(p);
		else if (e.name.endsWith(".svelte")) yield p;
	}
}

let n = 0;
for (const file of walk(src)) {
	const rel = relative(src, file);
	const { js, warnings } = compile(readFileSync(file, "utf8"), { generate: "server", filename: rel });
	for (const w of warnings) process.stderr.write(`${rel}: ${w.message}\n`);
	const out = join(dist, rel.replace(/\.svelte$/, ".js"));
	mkdirSync(dirname(out), { recursive: true });
	writeFileSync(out, js.code);
	const types = file.replace(/\.svelte$/, ".d.ts");
	if (existsSync(types)) copyFileSync(types, out.replace(/\.js$/, ".d.ts"));
	n++;
}
process.stderr.write(`build-svelte: ${n} component${n === 1 ? "" : "s"}\n`);
