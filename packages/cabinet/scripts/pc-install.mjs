#!/usr/bin/env node
// Run a program's own installer in the Machine Room's IBM PC, as packages/cabinet/pc/INSTALLS.yml
// records it, and keep the files it writes (apps/ties/PCJS.md, "Disks rebuilt from their sources").
//
// It builds a disk with the program's files in C:\<files> and an AUTOEXEC.BAT that starts the
// installer, boots it in PCjs (Jeff Parsons's emulator, as the page runs it) with the original
// floppy in drive B:, types the recipe's keys, then reads the hard disk back out of PCjs, writes it
// as a PCjs disk image, and extracts the files the recipe says the installer writes into
// $PC_WORK/sources/<id>/installed/. pc-disks.sh puts them on the program's disk.
//
// Needs the dev server (apps/ties: npx vite --port 5173), PCjs checked out ($PCJS), and Chrome.
//
//   node packages/cabinet/scripts/pc-install.mjs simcity-dos
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { machineDocument } from '../../../apps/ties/src/lib/pcjs-machine.js';

const here = dirname(fileURLToPath(import.meta.url));
const PCJS = process.env.PCJS ?? join(homedir(), 'GroundUp/git/pcjs');
const W = process.env.PC_WORK ?? join(homedir(), 'GroundUp/git/pc-packs');
const BASE = process.env.BASE ?? 'http://localhost:5173';
const id = process.argv[2];
const recipes = /** @type {Record<string, any>} */ (parse(readFileSync(join(here, '../pc/INSTALLS.yml'), 'utf8')));
const r = recipes[id];
if (!r) throw new Error(`no recipe ${id} in INSTALLS.yml`);
const { chromium } = await import(process.env.PLAYWRIGHT ?? join(homedir(), '.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs'));

// The disk the installer runs on: the program's files, and AUTOEXEC.BAT starting it.
const from = join(W, 'sources', id, r.source_files ?? 'ia-1989/files');
const stage = join(PCJS, 'tools/pc/disks', `mr-${id}-install`);
rmSync(stage, { recursive: true, force: true });
mkdirSync(join(stage, r.files), { recursive: true });
cpSync(from, join(stage, r.files), { recursive: true });
writeFileSync(join(stage, 'AUTOEXEC.BAT'), `ECHO OFF\r\nCD \\${r.files}\r\n${r.run}\r\n`);
execFileSync('node', ['pc.js', 'ibm5170', `--dir=disks/mr-${id}-install`, '--system=pcdos:3.30', '--bare', `--save=mr-${id}-install.json`], { cwd: join(PCJS, 'tools/pc'), stdio: ['ignore', 'ignore', 'inherit'] });
const name = `${id}-install`;
const diskFile = join(W, 'disks', `${name}.json`);
cpSync(join(PCJS, 'tools/pc/disks', `mr-${id}-install.json`), diskFile);
rmSync(join(PCJS, 'tools/pc/disks', `mr-${id}-install.json`));
rmSync(stage, { recursive: true, force: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage({ viewport: { width: 1024, height: 800 } });
// A page of the dev server's own, so the machine's fetches of /pcjs/ and /packs/pc/ are same-origin.
await page.goto(`${BASE}/pcjs/LICENSE.txt`);
const doc = machineDocument({ disk: `/packs/pc/disks/${name}.json`, name: r.what, floppy: r.floppy && `/packs/pc/floppies/${r.floppy}.json`, lock: false });
await page.evaluate((html) => {
	document.open();
	document.write(html);
	document.close();
}, doc);
await page.waitForTimeout(25000);
await page.mouse.click(500, 400);
for (const k of r.keys) {
	const key = String(k);
	if (key.length > 1 && !/^[A-Z][a-zA-Z]+$/.test(key)) await page.keyboard.type(key, { delay: 80 });
	else await page.keyboard.press(key);
	await page.waitForTimeout(2500);
}
// Copying from the floppy, then writing its configuration.
await page.waitForTimeout(15000);
await page.screenshot({ path: join(W, 'sources', id, 'install-done.png') });

// The hard disk as PCjs has it now: its cylinders of heads of sectors, each { c, h, s, l, d }.
const diskData = await page.evaluate((path) => {
	const d = /** @type {any} */ (window).PCjs.components.find((c) => c.type === 'Disk' && Object.values(c).includes(path));
	const data = Object.values(d).find((v) => Array.isArray(v) && Array.isArray(v[0]) && Array.isArray(v[0][0]) && v[0][0][0] && 'd' in v[0][0][0]);
	return data.map((cyl) => cyl.map((head) => head.map((s) => ({ c: s.c, h: s.h, s: s.s, l: s.l, d: Array.from(s.d) }))));
}, `/packs/pc/disks/${name}.json`);
await browser.close();

const image = JSON.parse(readFileSync(diskFile, 'utf8'));
const after = join(W, 'sources', id, 'after-install.json');
writeFileSync(after, JSON.stringify({ imageInfo: image.imageInfo, diskData }));
const out = join(W, 'sources', id, 'installed');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of r.writes) {
	execFileSync('node', [join(PCJS, 'tools/diskimage/diskimage.js'), `--disk=${after}`, `--extract=${f}`, `--dest=${out}`], { cwd: dirname(after), stdio: 'ignore' });
	const got = [join(out, f), join(out, r.files, f)].find(existsSync);
	console.log(got ? `${f}: ${readFileSync(got).length} bytes` : `${f}: not written`);
	if (got && got !== join(out, f)) cpSync(got, join(out, f));
}
// Only the files themselves, not the directories DiskImage made around them.
rmSync(join(out, r.files), { recursive: true, force: true });
