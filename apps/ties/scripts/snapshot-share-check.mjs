// Headless check of shared snapshots against the dev server. An Apple ][ and PIXIE are each marked,
// saved and downloaded from the Snapshots panel, published with snapshot-share.mjs --local, and the
// printed link opened in a browser that has never been here: the mark has to be there and the
// machine running, and a snapshot saved from there has to name the shared one as its parent. Then links that can't work: one not on the server, one altered there, and one
// of the wrong machine. Each has to say so and leave the machine running.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 node apps/ties/scripts/snapshot-share-check.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MemoryShelf, SnapshotLibrary } from '@wwsff/cabinet';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const SHARE = fileURLToPath(new URL('../../../packages/cabinet/scripts/snapshot-share.mjs', import.meta.url));
const SHARED = process.env.SHARED_SNAPS ?? fileURLToPath(new URL('../.shared-snaps', import.meta.url));
const APPLE = '/machine/systems/apple-dos-3-3/';
const PIXIE = '/machine/applications/pixie-symelec/';
const tmp = mkdtempSync(join(tmpdir(), 'share-'));
const made = [];
let bad = 0;
const ok = (what, good) => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`));

const b = await chromium.launch({ executablePath: exe, headless: true });
/** A page in a browser of its own, with nothing on its shelf. */
async function fresh(url) {
	const ctx = await b.newContext({ viewport: { width: 1300, height: 1000 }, acceptDownloads: true });
	// The clicks below land where they are aimed only with the pie's pointer lock off.
	await ctx.addInitScript(() => sessionStorage.getItem('pie-lock-test') || localStorage.setItem('pie-pointer-lock', 'off'));
	const p = await ctx.newPage();
	p.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
	await p.goto(url);
	return p;
}
const said = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.body.innerText), re.source, { timeout: 60000 }).then(() => true, () => false);
/** Snapshots starts put away: Places, then The machine, brings it out. */
const openSnaps = async (p) => {
	const twisty = p.locator('button.twisty', { has: p.locator('.title', { hasText: /^Snapshots$/ }) });
	const pick = async (label) => {
		const at = await p.locator('.pie .label', { hasText: label }).first().boundingBox();
		if (!at) throw new Error(`no ${label} in the pie: ${(await p.locator('.pie .label').allTextContents()).join(' | ')}`);
		await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
		await p.waitForTimeout(500);
	};
	if (!(await twisty.count())) {
		await p.locator('button.places:visible').first().click();
		await p.waitForTimeout(500);
		if (!(await p.locator('.pie .label', { hasText: 'Snapshots' }).count())) await pick(/machine/i);
		await pick('Snapshots');
	}
	if ((await twisty.getAttribute('aria-expanded')) !== 'true') await twisty.click();
};
function share(file) {
	const link = execFileSync('node', [SHARE, file, '--local'], { env: { ...process.env, BASE }, encoding: 'utf8' }).trim();
	made.push(join(SHARED, `${link.slice(-40)}.zip`));
	console.log('     ', link);
	return link;
}

const appleUp = (p) => p.waitForFunction(async () => (await import('/src/lib/apple.svelte.js')).apple.phase === 'running', null, { timeout: 60000 });
const appleText = (p) => p.evaluate(async () => (await import('/src/lib/apple.svelte.js')).apple.text());

let p = await fresh(BASE + APPLE);
await appleUp(p);
await p.waitForTimeout(8000);
await p.evaluate(async () => (await import('/src/lib/apple.svelte.js')).apple.type('REM SHARED BY LINK\r'));
await p.waitForTimeout(3000);
ok('Apple: marked', /SHARED BY LINK/.test(String(await appleText(p))));
await openSnaps(p);
await p.getByLabel('Snapshot name').fill('Share test');
let wait = p.waitForEvent('download');
await p.getByRole('button', { name: 'Save + Download' }).click();
const appleZip = join(tmp, 'apple.zip');
await (await wait).saveAs(appleZip);
const appleLink = share(appleZip);
ok('Apple: the link opens the entry it was saved from', appleLink.startsWith(BASE + APPLE));
p = await fresh(appleLink);
ok('Apple: the page says it opened', await said(p, /Opened the shared snapshot .Share test/));
ok('Apple: the mark is there', /SHARED BY LINK/.test(String(await appleText(p))));
await p.evaluate(async () => (await import('/src/lib/apple.svelte.js')).apple.type('REM AND RUNNING\r'));
await p.waitForTimeout(3000);
ok('Apple: it takes typing', /AND RUNNING/.test(String(await appleText(p))));

const cab = (p, f, arg) => p.evaluate(([src, a]) => new Function('c', 'a', src)([...document.querySelectorAll('canvas')].find((e) => e.cabinet)?.cabinet, a), [f, arg]);
const pixieUp = (p) => p.waitForFunction(() => [...document.querySelectorAll('canvas')].some((e) => e.cabinet?.t340.lastFrame), null, { timeout: 60000 });
const MARK = 0o17770;
p = await fresh(BASE + PIXIE);
await pixieUp(p);
await p.waitForTimeout(3000);
await cab(p, 'c.cpu.write(a, 0o525252)', MARK);
await openSnaps(p);
await p.getByLabel('Snapshot name').fill('PIXIE share test');
await p.getByRole('button', { name: 'Save', exact: true }).click();
ok('PIXIE: saved', await said(p, /Saved PIXIE share test/));
wait = p.waitForEvent('download');
await p.getByRole('button', { name: 'Download', exact: true }).click();
const pixieZip = join(tmp, 'pixie.zip');
await (await wait).saveAs(pixieZip);
const pixieLink = share(pixieZip);
p = await fresh(pixieLink);
ok('PIXIE: the page says it opened', await said(p, /Opened the shared snapshot .PIXIE share test/));
ok('PIXIE: the mark is there', (await cab(p, 'return c.cpu.read(a)', MARK)) === 0o525252);
const before = await cab(p, 'return c.box.cycles');
await p.waitForTimeout(1500);
ok('PIXIE: it runs on', (await cab(p, 'return c.box.cycles')) > before);
if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });

await openSnaps(p);
await p.getByLabel('Snapshot name').fill('My turn');
await p.getByRole('button', { name: 'Save', exact: true }).click();
await said(p, /Saved My turn/);
wait = p.waitForEvent('download');
await p.getByRole('button', { name: 'Download', exact: true }).click();
const turnZip = join(tmp, 'turn.zip');
await (await wait).saveAs(turnZip);
const infoOf = (file) => new SnapshotLibrary(new MemoryShelf()).importZip(new Uint8Array(readFileSync(file)));
const [shared, turn] = [await infoOf(pixieZip), await infoOf(turnZip)];
ok('PIXIE: a save names the snapshot it continued from', turn.from?.state === shared.state && turn.from?.shared === pixieLink.slice(-40) && turn.state !== shared.state);

const zeros = '0'.repeat(40);
p = await fresh(`${BASE}${PIXIE}?snapshot=sha1:${zeros}`);
ok('missing: says so', await said(p, /not on the server/));
ok('missing: PIXIE still runs', (await cab(p, 'return c.box.cycles')) > 0);
const altered = join(SHARED, `${'1'.repeat(40)}.zip`);
writeFileSync(altered, 'not the snapshot');
made.push(altered);
p = await fresh(`${BASE}${PIXIE}?snapshot=sha1:${'1'.repeat(40)}`);
ok('altered: refused', await said(p, /did not arrive whole/));
p = await fresh(BASE + APPLE + new URL(pixieLink).search);
ok('wrong machine: refused', await said(p, /is of symelec, not apple2plus/));

for (const f of made) rmSync(f, { force: true });
rmSync(tmp, { recursive: true });
await b.close();
process.exit(bad ? 1 : 0);
