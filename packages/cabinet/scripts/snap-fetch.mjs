// Snap!, as packages/cabinet/snap/SNAP.yml pins it, into apps/ties/static/snap/ (served at /snap/,
// gitignored): download the release's archive, check its SHA-256, unpack the parts Snap! runs from.
// No-op when that release is already in place (its KEY file).
//
//   node packages/cabinet/scripts/snap-fetch.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const cabinet = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(cabinet, "../..");
const pin = parse(readFileSync(join(cabinet, "snap/SNAP.yml"), "utf8"));
const web = join(repo, "apps/ties/static/snap");
const key = `${pin.version} ${pin.sha256}`;
const keyFile = join(web, "KEY");

if (existsSync(keyFile) && readFileSync(keyFile, "utf8").trim() === key) {
	console.log(`snap: ${pin.version} already in place`);
	process.exit(0);
}

console.log(`snap: fetching ${pin.version} from ${pin.archive}`);
const res = await fetch(pin.archive);
if (!res.ok) throw new Error(`snap: ${res.status} ${res.statusText} for ${pin.archive}`);
const bytes = Buffer.from(await res.arrayBuffer());
const sum = createHash("sha256").update(bytes).digest("hex");
if (sum !== pin.sha256) throw new Error(`snap: SHA-256 ${sum} is not the pinned ${pin.sha256}`);

const tmp = mkdtempSync(join(tmpdir(), "snap-"));
try {
	const archive = join(tmp, "snap.tgz");
	writeFileSync(archive, bytes);
	rmSync(web, { recursive: true, force: true });
	mkdirSync(web, { recursive: true });
	execFileSync("tar", ["xzf", archive, "-C", web, "--strip-components=1", ...pin.keep.map((p) => `${pin.folder}/${p}`)], { stdio: "inherit" });
	writeFileSync(keyFile, `${key}\n`);
	console.log(`snap: ${pin.version} in ${web}`);
} finally {
	rmSync(tmp, { recursive: true, force: true });
}
