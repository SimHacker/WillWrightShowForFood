// Publish a snapshot, and print the link that opens it in anyone's browser.
//
//   node packages/cabinet/scripts/snapshot-share.mjs <snapshot.zip> [--entry <id>]
//   node packages/cabinet/scripts/snapshot-share.mjs <snapshot.zip> --local
//   node packages/cabinet/scripts/snapshot-share.mjs --remove <sha1>
//
// The zip is what Download in a machine page's Snapshots panel saves. It goes on the data disk
// beside the packs, named by its sha1, and the page checks it against the hash in the link.
// Anyone with the link can open it, and it holds whatever was in the machine: core, disks, typing.
// --entry names the catalog entry to open when the snapshot doesn't say, or to choose another.
// --local puts it where the dev server serves it instead, and prints a link there.
// --remove takes one down; its link then says so.
//
// Build first (npx tsc -p tsconfig.json in packages/cabinet).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { parse } from "yaml";
import { launchUrl } from "@wwsff/catalog";
import { loadCatalog } from "@wwsff/catalog/node";
import { appEntries } from "../dist/apple2/disk-catalog.js";
import { MemoryShelf, SnapshotLibrary } from "../dist/index.js";

const cabinet = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(cabinet, "../..");
const DEST = "/data/releases/hyperties/packs/shared";
const SITE = process.env.SITE ?? "https://hyperties.org";
const DEV = process.env.BASE ?? "http://localhost:5173";

const { values: opts, positionals } = parseArgs({
	allowPositionals: true,
	options: { entry: { type: "string" }, local: { type: "boolean" }, remove: { type: "string" } }
});

function fail(message) {
	console.error(message);
	process.exit(1);
}

/** Run bash with the VM's names set and the gcloud account chosen. */
function onVm(script, env = {}) {
	const head = `set -euo pipefail
PROJECT="\${GCP_PROJECT:-ebike-safari}" ZONE="\${GCP_ZONE:-europe-west4-a}" INSTANCE="\${GCP_INSTANCE:-ebike-safari-1}"
source "${join(root, "scripts/gcloud-account.sh")}"
remote() { gcloud compute ssh "$INSTANCE" --zone="$ZONE" --project="$PROJECT" --command="$1"; }
`;
	const { status } = spawnSync("bash", ["-c", head + script], { stdio: ["inherit", 2, 2], env: { ...process.env, DEST, ...env } });
	if (status) fail("The server step failed; nothing was published or removed.");
}

function entryFor(info) {
	const catalog = loadCatalog([cabinet], { base: root });
	const read = (name) => parse(readFileSync(join(cabinet, "disks/apple2", name), "utf8"));
	catalog.add({ entries: appEntries(read("APPS.yml"), read("DISKS.yml")).entries }, "packages/cabinet/disks/apple2/APPS.yml");
	const id = opts.entry ?? info.entry;
	if (id) return catalog.entry(id) ?? fail(`The catalog has no entry ${id}.`);
	const program = catalog.entries.find((e) => e.runs?.machine === "pdp7" && e.runs.program === info.cartridge);
	return program ?? fail(`This ${info.cartridge} snapshot doesn't say which entry it came from. Name one with --entry.`);
}

if (opts.remove) {
	if (!/^[0-9a-f]{40}$/.test(opts.remove)) fail("--remove takes the 40-digit sha1 from the link.");
	onVm(`remote "sudo rm $DEST/$SUM.zip"`, { SUM: opts.remove });
	console.log(`Removed ${opts.remove}.`);
} else {
	const [zip] = positionals;
	if (!zip) fail("usage: snapshot-share.mjs <snapshot.zip> [--entry <id>] [--local] | --remove <sha1>");
	const bytes = new Uint8Array(readFileSync(zip));
	const info = await new SnapshotLibrary(new MemoryShelf()).importZip(bytes);
	const entry = entryFor(info);
	const sum = createHash("sha1").update(bytes).digest("hex");
	console.error(`${info.name}: ${entry.title}, ${Math.ceil(bytes.length / 1024)} KB`);
	if (info.from) console.error(`continues from ${info.from.name ?? info.from.state}${info.from.shared ? `, shared as ${info.from.shared}` : ""}`);
	if (opts.local) {
		const dir = process.env.SHARED_SNAPS ?? join(root, "apps/ties/.shared-snaps");
		mkdirSync(dir, { recursive: true });
		copyFileSync(zip, join(dir, `${sum}.zip`));
	} else {
		onVm(
			`gcloud compute scp "$ZIP" "$INSTANCE:/tmp/$SUM.zip" --zone="$ZONE" --project="$PROJECT"
remote "set -e; sudo mkdir -p $DEST && sudo cp /tmp/$SUM.zip $DEST/$SUM.new
	test \\"\\$(sha1sum $DEST/$SUM.new | cut -d' ' -f1)\\" = $SUM
	sudo chmod 644 $DEST/$SUM.new && sudo mv $DEST/$SUM.new $DEST/$SUM.zip && rm /tmp/$SUM.zip"`,
			{ ZIP: zip, SUM: sum }
		);
	}
	console.log(`${opts.local ? DEV : SITE}${launchUrl(entry)}?snapshot=sha1:${sum}`);
}
