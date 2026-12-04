// The image and snapshot commands of the CLI: whole disk images, layers over them, snapshots, and
// putting an image where the page fetches it.
//
// The usual round: boot an image, work, save a snapshot (its disk writes ride in the snapshot);
// `flush` moves those writes into a new image and leaves the snapshot naming that image; `push`
// puts the image on the server, sending only what changed when the server has the image it came from.

import { spawnSync } from "node:child_process";
import { createReadStream, createWriteStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { createGzip } from "node:zlib";
import {
	type BlockDevice,
	type Delta,
	FileBlocks,
	OverlayBlocks,
	SunDisk,
	applyDelta,
	cloneImage,
	compose,
	copyImage,
	createImage,
	diffDevices,
	dropSame,
	packDisk,
	readOverlay,
	readSnapshot,
	rewriteSnapshot,
	runs,
	sha1Device,
	sha1File,
	unusedSectors,
	writeOverlay,
	writeSha1Sidecar,
} from "./node.js";

export const IMAGE_USAGE = `image and snapshot commands:

  sha1 <image>                      the image's sha1 (through --overlay if given)
  diff <base> <new> <out.spov>      the sectors <new> changed, as a layer
  apply <image> <layer>... --out <new>
                                    a copy (a clone, on APFS) with the layers written on it;
                                    a layer is a .spov overlay or a snapshot .zip's disk writes.
                                    --in-place writes <image> itself
  build <image> [<layer>...] --out <new>
                                    a fresh sparse image of <image> with the layers, leaving out
                                    zero sectors, and with
          --zero-swap               swap left out
          --zero-free               free space of clean file systems left out
          --pack                    each file system rebuilt with everything at the front
                                    (all three only for images that boot fresh, not for one a
                                    snapshot runs on: its kernel remembers swap and its maps)
  snapshot <snapshot.zip> [--image <image>]
                                    its disks, their writes, and the image it needs
  flush <snapshot.zip> <image> --out <new image> --snapshot-out <new.zip> [--name <file>]
                                    the snapshot's disk writes moved into a new image; the new
                                    snapshot has none and names the new image in scsi/N/disk.yml
  push <image> <dest> [--from <old image> --from-dest <dest>] [--go]
                                    put the image at packs/sparc/<dest> on the server; with
                                    --from, send only the change when the server has the old one.
                                    Without --go it prints what it would do.
`;

export const IMAGE_COMMANDS = new Set(["sha1", "diff", "apply", "build", "snapshot", "flush", "push"]);

type Opts = Record<string, string>;

async function layer(path: string, base: FileBlocks, verify: boolean, target?: number): Promise<Delta> {
	const bytes = readFileSync(path);
	if (path.endsWith(".spov")) return readOverlay(bytes);
	const snap = await readSnapshot(bytes);
	const disks = snap.disks.filter((d) => (target === undefined ? d.written.size > 0 : d.id === target));
	if (disks.length !== 1) throw new Error(`${path}: ${disks.length} disks with writes; say which with --target`);
	const d = disks[0]!;
	if (d.blocks !== null && d.blocks !== base.blocks) throw new Error(`${path} needs a disk of ${d.blocks} sectors, ${base.path} has ${base.blocks}`);
	if (d.disk && verify) {
		const sum = sha1File(base.path);
		if (sum !== d.disk.sha1) throw new Error(`${path} runs on ${d.disk.name ?? d.disk.sha1}, and ${base.path} is not it (sha1 ${sum})`);
	}
	return d.written;
}

const mb = (sectors: number): string => `${((sectors * 512) / 2 ** 20).toFixed(1)} MB`;

export async function imageCommand(cmd: string, a: string[], opts: Opts, flags: Set<string>): Promise<number> {
	const need = (n: number, what: string): void => {
		if (a.length < n) throw new Error(`${cmd} needs ${what}\n\n${IMAGE_USAGE}`);
	};
	const out = (): string => {
		if (!opts.out) throw new Error(`${cmd} needs --out`);
		if (existsSync(opts.out)) throw new Error(`${opts.out} is already there`);
		return opts.out;
	};
	const target = opts.target === undefined ? undefined : Number(opts.target);
	switch (cmd) {
		case "sha1": {
			need(1, "an image");
			const file = new FileBlocks(a[0]!);
			console.log(opts.overlay ? sha1Device(new OverlayBlocks(file, readOverlay(readFileSync(opts.overlay)))) : sha1File(a[0]!));
			return 0;
		}
		case "diff": {
			need(3, "<base> <new> <out.spov>");
			const d = diffDevices(new FileBlocks(a[0]!), new FileBlocks(a[1]!));
			writeFileSync(a[2]!, writeOverlay(d));
			console.log(`${d.size} sectors (${mb(d.size)}) in ${runs(d).length} runs`);
			return 0;
		}
		case "apply": {
			need(2, "an image and at least one layer");
			const base = new FileBlocks(a[0]!);
			const delta = dropSame(base, compose(...(await Promise.all(a.slice(1).map((p) => layer(p, base, !flags.has("no-verify"), target))))));
			if (flags.has("in-place")) {
				applyDelta(new FileBlocks(a[0]!, true), delta);
				console.log(`${delta.size} sectors written to ${a[0]}, sha1 ${writeSha1Sidecar(a[0]!)}`);
				return 0;
			}
			const to = out();
			applyDelta(cloneImage(a[0]!, to), delta);
			console.log(`${to}: ${delta.size} sectors (${mb(delta.size)}) changed in ${runs(delta).length} runs, sha1 ${writeSha1Sidecar(to)}`);
			return 0;
		}
		case "build": {
			need(1, "an image");
			const base = new FileBlocks(a[0]!);
			const layers = await Promise.all(a.slice(1).map((p) => layer(p, base, !flags.has("no-verify"), target)));
			const view: BlockDevice = layers.length ? new OverlayBlocks(base, compose(...layers)) : base;
			const to = out();
			const dst = createImage(to, base.blocks);
			const time = opts.time ? Number(opts.time) : undefined;
			if (flags.has("pack")) {
				const r = packDisk(new SunDisk(view), dst, { ...(time === undefined ? {} : { time }), swap: flags.has("keep-swap") ? [] : ["b"] });
				for (const f of r.filesystems) console.log(`${f.mount}: ${f.files} files, ${f.directories} directories, packed`);
				console.log(`the last sector in use is ${r.last} (${mb(r.last + 1)} of ${mb(base.blocks)})`);
			} else {
				const zeroSwap = flags.has("zero-swap");
				const zeroFree = flags.has("zero-free");
				let skip;
				if (zeroSwap || zeroFree) {
					const u = unusedSectors(new SunDisk(view), { free: zeroFree, swap: zeroSwap ? ["b"] : [] });
					for (const n of u.notes) console.log(n);
					skip = u.set;
				}
				const r = copyImage(view, dst, skip);
				console.log(`${r.written} sectors (${mb(r.written)}) written; the last is ${r.last}`);
			}
			console.log(`${to}: sha1 ${writeSha1Sidecar(to)}`);
			return 0;
		}
		case "snapshot": {
			need(1, "a snapshot");
			const s = await readSnapshot(readFileSync(a[0]!));
			console.log(`${s.id}: ${statSync(a[0]!).size} bytes`);
			const base = opts.image ? new FileBlocks(opts.image) : null;
			for (const d of s.disks) {
				const real = base ? `, ${dropSame(base, d.written).size} of them different from ${basename(base.path)}` : "";
				console.log(`  SCSI ${d.id}: ${d.blocks ?? "?"} sectors, ${d.written.size} written (${mb(d.written.size)})${real}`);
				console.log(d.disk ? `    runs on ${d.disk.name ?? "?"}, sha1 ${d.disk.sha1}` : "    runs on the image the page gives it (no disk.yml)");
			}
			return 0;
		}
		case "flush": {
			need(2, "<snapshot.zip> <image>");
			const to = out();
			const snapOut = opts["snapshot-out"];
			if (!snapOut) throw new Error("flush needs --snapshot-out");
			if (existsSync(snapOut)) throw new Error(`${snapOut} is already there`);
			const s = await readSnapshot(readFileSync(a[0]!));
			const disks = s.disks.filter((d) => (target === undefined ? d.written.size > 0 : d.id === target));
			if (disks.length !== 1) throw new Error(`${a[0]}: ${disks.length} disks with writes; say which with --target`);
			const d = disks[0]!;
			const base = new FileBlocks(a[1]!);
			if (d.blocks !== null && d.blocks !== base.blocks) throw new Error(`the snapshot's disk is ${d.blocks} sectors, ${a[1]} is ${base.blocks}`);
			if (d.disk) {
				const sum = sha1File(a[1]!);
				if (sum !== d.disk.sha1) throw new Error(`the snapshot runs on ${d.disk.name ?? d.disk.sha1}, and ${a[1]} is not it`);
			}
			const delta = dropSame(base, d.written);
			applyDelta(cloneImage(a[1]!, to), delta);
			const sha1 = writeSha1Sidecar(to);
			const bytes = await rewriteSnapshot(s, new Map([[d.id, { written: new Map(), disk: { sha1, name: opts.name ?? basename(to), blocks: base.blocks } }]]));
			writeFileSync(snapOut, bytes);
			writeSha1Sidecar(snapOut);
			console.log(`${to}: ${delta.size} of the snapshot's ${d.written.size} written sectors changed the image; sha1 ${sha1}`);
			console.log(`${snapOut}: ${statSync(a[0]!).size} bytes before, ${bytes.length} now; runs on ${opts.name ?? basename(to)}`);
			return 0;
		}
		case "push":
			need(2, "<image> <dest>");
			return push(a[0]!, a[1]!, opts, flags.has("go"));
	}
	return 2;
}

/** Puts an image under packs/sparc/ on the VM, as packages/cabinet/scripts/sparc-packs-upload.sh does. */
async function push(image: string, dest: string, opts: Opts, go: boolean): Promise<number> {
	const project = opts.project ?? process.env.GCP_PROJECT ?? "ebike-safari";
	const zone = opts.zone ?? process.env.GCP_ZONE ?? "europe-west4-a";
	const instance = opts.instance ?? process.env.GCP_INSTANCE ?? "ebike-safari-1";
	const account = opts.account ?? process.env.GCP_ACCOUNT ?? "simhacker@gmail.com";
	const root = opts.root ?? "/data/releases/hyperties/packs/sparc";
	const at = (rel: string): string => `${root}/${rel}`;
	const where = ["--zone", zone, "--project", project, "--account", account];
	const ssh = (command: string): string[] => ["compute", "ssh", instance, ...where, "--command", command];
	const scp = (from: string, to: string): string[] => ["compute", "scp", from, `${instance}:${to}`, ...where];
	const run = (args: string[], capture = false): string => {
		console.log(`$ gcloud ${args.map((x) => (/^[\w@./:=,-]+$/.test(x) ? x : `'${x.replace(/'/g, "'\\''")}'`)).join(" ")}`);
		if (!go) return "";
		const r = spawnSync("gcloud", args, { stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit", encoding: "utf8" });
		if (r.status !== 0) throw new Error(`gcloud exited ${r.status}`);
		return capture ? r.stdout : "";
	};
	const sum = writeSha1Sidecar(image);
	console.log(`${image}: sha1 ${sum}${go ? "" : "  (a plan: nothing is sent without --go)"}`);
	const have = run(ssh(`sudo cat '${at(dest)}.sha1' 2>/dev/null || true`), true).trim();
	if (go && have === sum) {
		console.log(`${dest}: the server has it`);
		return 0;
	}
	const tmp = mkdtempSync(join(tmpdir(), "sunos-ufs-push-"));
	const remoteTmp = `/tmp/sunos-ufs-push-${sum.slice(0, 12)}`;
	const finish = `test "$(sudo sha1sum '${at(dest)}.new' | cut -d' ' -f1)" = ${sum}
		sudo chmod 644 '${at(dest)}.new' && sudo mv '${at(dest)}.new' '${at(dest)}'
		printf '%s\\n' ${sum} | sudo tee '${at(dest)}.sha1' >/dev/null && sudo chmod 644 '${at(dest)}.sha1'
		rm -rf ${remoteTmp}`;
	try {
		let viaDelta = false;
		if (opts.from && opts["from-dest"]) {
			const fromSum = sha1File(opts.from);
			const theirs = run(ssh(`sudo cat '${at(opts["from-dest"])}.sha1' 2>/dev/null || true`), true).trim();
			const hasNode = run(ssh("command -v node >/dev/null && echo yes || true"), true).trim();
			if (!go || (theirs === fromSum && hasNode === "yes")) {
				const delta = diffDevices(new FileBlocks(opts.from), new FileBlocks(image));
				const spov = join(tmp, "change.spov.gz");
				await gzipTo(writeOverlay(delta), spov);
				const tool = join(tmp, "sunos-ufs.tgz");
				const dist = dirname(fileURLToPath(import.meta.url));
				spawnSync("tar", ["-czf", tool, "-C", dirname(dist), "dist", "package.json"], { stdio: "inherit" });
				console.log(`sending the change: ${delta.size} sectors, ${statSync(spov).size} bytes gzipped${go ? "" : " (if the server has the old image and node)"}`);
				run(ssh(`mkdir -p ${remoteTmp}`));
				run(scp(spov, `${remoteTmp}/change.spov.gz`));
				run(scp(tool, `${remoteTmp}/sunos-ufs.tgz`));
				run(
					ssh(`set -e
						cd ${remoteTmp} && tar -xzf sunos-ufs.tgz && gunzip change.spov.gz
						sudo cp --reflink=auto --sparse=always '${at(opts["from-dest"])}' '${at(dest)}.new'
						sudo node dist/cli.js apply '${at(dest)}.new' change.spov --in-place --no-verify
						${finish}`),
				);
				viaDelta = true;
			} else console.log(`the server's ${opts["from-dest"]} is ${theirs || "missing"}, not ${fromSum}${hasNode === "yes" ? "" : ", or it has no node"}: sending the whole image`);
		}
		if (!viaDelta) {
			const gz = join(tmp, "image.gz");
			if (go) await pipeline(createReadStream(image), createGzip({ level: 6 }), createWriteStream(gz));
			console.log(`sending the whole image${go ? `, ${statSync(gz).size} bytes gzipped` : ""}`);
			run(ssh(`mkdir -p ${remoteTmp} && sudo mkdir -p '${dirname(at(dest))}'`));
			run(scp(gz, `${remoteTmp}/image.gz`));
			run(ssh(`set -e
				gunzip -c ${remoteTmp}/image.gz | sudo dd of='${at(dest)}.new' bs=1M conv=sparse status=none
				sudo truncate -s ${statSync(image).size} '${at(dest)}.new'
				${finish}`));
		}
	} finally {
		rmSync(tmp, { recursive: true, force: true });
	}
	return 0;
}

async function gzipTo(data: Uint8Array, path: string): Promise<void> {
	const { Readable } = await import("node:stream");
	await pipeline(Readable.from([Buffer.from(data.buffer, data.byteOffset, data.length)]), createGzip({ level: 9 }), createWriteStream(path));
}
