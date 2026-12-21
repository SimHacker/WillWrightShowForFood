// Headless check of the catalog tree's snapshots against the dev server: a snapshot saved in
// OpenBoot's Snapshots panel is listed in the tree under SPARCstation OpenBoot, wherever that
// entry appears, and its link reloads the page with ?snapshot=, boots without the entry's own
// snapshot and loads the saved one from this browser's shelf.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/snapshot-tree-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b = await chromium.launch({ executablePath: exe, headless: true });
const ctx = await b.newContext({ viewport: { width: 1300, height: 1000 } });
await ctx.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
await ctx.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__msgs = [];
	Worker.prototype.postMessage = function (msg, t) { globalThis.__msgs.push(msg?.type === 'start' ? { type: 'start', snapshot: msg.snapshot } : { type: msg?.type }); return post.call(this, msg, t); };
});
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('page error', e.message));
const ok = (w, c) => console.log(`${c ? 'ok  ' : 'FAIL'} ${w}`);
await p.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
await p.waitForFunction(() => /emulated|s on the machine/.test(document.body.innerText), null, { timeout: 60000 }).catch(() => {});
await p.waitForTimeout(4000);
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
await openSnaps(p);
await p.getByLabel('Snapshot name').fill('Tree test');
await p.getByTitle('Save the machine now as a new snapshot', { exact: true }).click();
await p.waitForFunction(() => /Saved Tree test/.test(document.body.innerText), null, { timeout: 60000 });
ok('saved from the panel', true);
if (await p.getByLabel('Show the catalog').count()) await p.getByLabel('Show the catalog').click();
const link = p.locator('aside a.snap', { hasText: 'Tree test' });
await p.waitForTimeout(800);
ok(`listed in the tree (${await link.count()} places)`, (await link.count()) >= 1);
const href = await link.first().getAttribute('href');
console.log('href', href);
const leaf = await link.first().evaluate((a) => a.closest('ul.saved').parentElement.querySelector(':scope > a').textContent);
ok(`under ${leaf}`, /OpenBoot/.test(leaf));
await p.locator('aside a.snap:visible', { hasText: 'Tree test' }).first().click();
await p.waitForURL(/snapshot=tree-test/);
await p.waitForFunction(() => globalThis.__msgs.some((m) => m.type === 'restore'), null, { timeout: 90000 }).catch(() => {});
const msgs = await p.evaluate(() => globalThis.__msgs);
ok(`started without the entry's own snapshot (${JSON.stringify(msgs[0])})`, msgs[0]?.type === 'start' && msgs[0].snapshot === '');
ok('restored from the shelf', msgs.some((m) => m.type === 'restore'));
await p.waitForTimeout(1500);
if (await p.getByLabel('Show the catalog').count()) await p.getByLabel('Show the catalog').click();
ok('the snapshot link is current', (await p.locator('aside a.snap[aria-current="page"]').count()) >= 1);
console.log('phase/error:', await p.evaluate(() => [...document.querySelectorAll('.sparc p')].map((e) => e.textContent.trim()).filter((t) => /Loaded|rror|snapshot/i.test(t)).slice(0, 3)));
await b.close();
