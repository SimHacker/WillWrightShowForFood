// Headless check of a SPARCstation with two screens (runs.screens) against the dev server: the
// NeWS workstation shows only its colour screen, its console hidden in its node and not drawn;
// the console opened in its node; each screen in a window of its own, both at once, and back;
// a click on the console only gives it the keys, a click on the colour screen is the mouse's.
// Then the power-on page shows the console and hides the colour screen. Screenshots go to OUT.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/screens-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const OUT = process.env.OUT ?? '/tmp';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const context = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await context.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (msg, t) {
		if (msg?.type !== 'flush' && msg?.type !== 'moveTo') globalThis.__sent.push(msg.type === 'view' ? { type: 'view', slot: msg.slot, id: msg.id } : msg.type === 'start' ? { type: 'start', cards: msg.cards.map((c) => c.kind) } : msg);
		return post.call(this, msg, t);
	};
});
const errors = [];
const page = await context.newPage();
page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
const sent = async () => page.evaluate(() => globalThis.__sent);
const views = async () => (await sent()).filter((m) => m.type === 'view' || m.type === 'unview').map((m) => `${m.type} ${m.slot}#${m.id}`);
const ok = (what, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);

await page.goto(`${BASE}/machine/systems/news-workstation-snapshotted/`);
await page.waitForSelector('.stage canvas');
await page.waitForTimeout(12000);
const start = (await sent()).find((m) => m.type === 'start');
ok(`start with cards ${start?.cards}`, start?.cards?.join() === 'bwtwo,cgthree');
ok(`one canvas on the page: ${await page.locator('canvas').count()}`, (await page.locator('canvas').count()) === 1);
ok(`only the colour screen has a view: ${await views()}`, (await views()).join() === 'view 1#1');
const console0 = page.locator('section[data-outline="sparc-screen-bwtwo"]');
ok(`console node says hidden: ${await console0.locator('.summary').innerText()}`, (await console0.locator('.summary').innerText()) === 'hidden');
await page.screenshot({ path: `${OUT}/two-1-page.png` });

// The console opened in its node.
await console0.getByRole('button', { name: /Screen 1: bwtwo/ }).click();
await console0.locator('canvas').waitFor();
await page.waitForTimeout(1500);
ok(`console opened in its node: ${await views()}`, (await views()).at(-1)?.startsWith('view 0'));
await console0.locator('canvas').screenshot({ path: `${OUT}/two-2-console.png` });

// Mouse: a click on the console gives it the keys only; on the colour screen it is the mouse's.
let n = (await sent()).length;
await console0.locator('canvas').click({ position: { x: 300, y: 300 } });
await page.waitForTimeout(300);
ok('a click on the console sends no button', !(await sent()).slice(n).some((m) => m.type === 'button'));
n = (await sent()).length;
await page.locator('.sparc > .stage canvas').click({ position: { x: 300, y: 60 } });
await page.waitForTimeout(300);
ok('a click on the colour screen sends the button', (await sent()).slice(n).some((m) => m.type === 'button'));

// Both screens in windows of their own.
const [w0] = await Promise.all([page.waitForEvent('popup'), console0.getByRole('button', { name: /Screen in its own tab/ }).click()]);
await w0.waitForSelector('.stage.own canvas');
const colour = page.locator('section[data-outline="sparc-screen-cgthree"]');
await colour.getByRole('button', { name: /Screen 2: cgthree/ }).click();
const [w1] = await Promise.all([page.waitForEvent('popup'), colour.getByRole('button', { name: /Screen in its own tab/ }).click()]);
await w1.waitForSelector('.stage.own canvas');
await w0.waitForTimeout(2500);
ok(`two windows, titles "${await w0.title()}" and "${await w1.title()}"`, (await w0.title()).includes('Screen 1') && (await w1.title()).includes('Screen 2'));
ok(`tab addresses ${w0.url()} and ${w1.url()}`, w0.url().endsWith('/node-window.html#sparc-screen-news-workstation-1') && w1.url().endsWith('/node-window.html#sparc-screen-news-workstation-2'));
ok(`no canvas left on the page: ${await page.locator('canvas').count()}`, (await page.locator('canvas').count()) === 0);
await w0.screenshot({ path: `${OUT}/two-3-window-console.png` });
await w1.screenshot({ path: `${OUT}/two-4-window-colour.png` });
await w1.getByRole('button', { name: /Full screen/ }).click();
await w1.waitForTimeout(500);
ok('the colour window full screen', await w1.evaluate(() => !!document.fullscreenElement));

// Back: the colour screen above the toolbar, the console into its node.
await Promise.all([w1.waitForEvent('close'), w1.getByRole('button', { name: 'Back to the page' }).click()]);
await w0.close();
await page.waitForTimeout(1500);
ok(`back: ${await page.locator('.sparc > .stage canvas').count()} above the toolbar, ${await console0.locator('canvas').count()} in the console node`, (await page.locator('.sparc > .stage canvas').count()) === 1 && (await console0.locator('canvas').count()) === 1);
console.log('views', (await views()).join(', '));

// The power-on page, for a visitor who has opened nothing (what nodes keep is per id, not per page):
// the console shown, the colour screen hidden.
const fresh = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await fresh.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (msg, t) {
		if (msg?.type === 'view') globalThis.__sent.push({ type: 'view', slot: msg.slot });
		return post.call(this, msg, t);
	};
});
const boot = await fresh.newPage();
boot.on('pageerror', (e) => errors.push(`boot: ${e.message}`));
await boot.goto(`${BASE}/machine/systems/news-workstation-booted/`);
await boot.waitForSelector('.stage canvas');
await boot.waitForTimeout(20000);
const bootViews = (await boot.evaluate(() => globalThis.__sent)).filter((m) => m.type === 'view').map((m) => m.slot);
ok(`power on: the console's view only: ${bootViews}`, bootViews.join() === '0');
await boot.screenshot({ path: `${OUT}/two-5-boot.png` });

console.log('errors', errors.length ? errors : 'none');
await browser.close();
