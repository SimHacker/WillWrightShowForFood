// Headless check of a SPARCstation with more than one screen (runs.screens) against the dev
// server: the NeWS workstation (a bwtwo and two cgthrees) shows only its first color screen, its
// console hidden in its node and not drawn;
// the console opened in its node; each screen in a window of its own, both at once, and back;
// a click on the console only gives it the keys, a click on the color screen is the mouse's.
// Then the power-on page shows the console and hides the color screen, and the two-screen SimCity
// shows both cgthrees, one desktop for the mouse. Screenshots go to OUT.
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
		if (msg?.type !== 'flush' && msg?.type !== 'moveTo') globalThis.__sent.push(msg.type === 'view' ? { type: 'view', slot: msg.slot, id: msg.id } : msg.type === 'start' ? { type: 'start', cards: msg.cards.map((c) => c.kind), desktop: msg.desktop } : msg);
		return post.call(this, msg, t);
	};
});
const errors = [];
const page = await context.newPage();
page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
const sent = async () => page.evaluate(() => globalThis.__sent);
const views = async () => (await sent()).filter((m) => m.type === 'view' || m.type === 'unview').map((m) => `${m.type} ${m.slot}#${m.id}`);
const ok = (what, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);

await page.goto(`${BASE}/machine/systems/news-workstation/desktop/`);
await page.waitForSelector('.stage canvas');
await page.waitForTimeout(12000);
const start = (await sent()).find((m) => m.type === 'start');
ok(`start with cards ${start?.cards}`, start?.cards?.join() === 'bwtwo,cgthree,cgthree');
ok(`no desktop: ${start?.desktop}`, start?.desktop?.length === 0);
ok(`one canvas on the page: ${await page.locator('canvas').count()}`, (await page.locator('canvas').count()) === 1);
ok(`only the color screen has a view: ${await views()}`, (await views()).join() === 'view 1#1');
const console0 = page.locator('section[data-outline="sparc-screen-bwtwo"]');
ok(`console node says hidden: ${await console0.locator('.summary').innerText()}`, (await console0.locator('.summary').innerText()) === 'hidden');
await page.screenshot({ path: `${OUT}/two-1-page.png` });

// The console opened in its node.
await console0.getByRole('button', { name: /Screen 1: bwtwo/ }).click();
await console0.locator('canvas').waitFor();
await page.waitForTimeout(1500);
ok(`console opened in its node: ${await views()}`, (await views()).at(-1)?.startsWith('view 0'));
await console0.locator('canvas').screenshot({ path: `${OUT}/two-2-console.png` });

// Mouse: a click on the console gives it the keys only; on the color screen it is the mouse's.
let n = (await sent()).length;
await console0.locator('canvas').click({ position: { x: 300, y: 300 } });
await page.waitForTimeout(300);
ok('a click on the console sends no button', !(await sent()).slice(n).some((m) => m.type === 'button'));
n = (await sent()).length;
await page.locator('.sparc > .stage canvas').click({ position: { x: 300, y: 60 } });
await page.waitForTimeout(300);
ok('a click on the color screen sends the button', (await sent()).slice(n).some((m) => m.type === 'button'));
// A click locks the pointer (the page's default); let it go, as Escape would.
await page.evaluate(() => document.exitPointerLock());
await page.waitForTimeout(300);

// Both screens in windows of their own.
const [w0] = await Promise.all([page.waitForEvent('popup'), console0.getByRole('button', { name: /Screen in its own tab/ }).click()]);
await w0.waitForSelector('.stage.own canvas');
const color = page.locator('section[data-outline="sparc-screen-cgthree"]');
await color.getByRole('button', { name: /Screen 2: cgthree/ }).click();
const [w1] = await Promise.all([page.waitForEvent('popup'), color.getByRole('button', { name: /Screen in its own tab/ }).click()]);
await w1.waitForSelector('.stage.own canvas');
await w0.waitForTimeout(2500);
ok(`two windows, titles "${await w0.title()}" and "${await w1.title()}"`, (await w0.title()).includes('Screen 1') && (await w1.title()).includes('Screen 2'));
ok(`tab addresses ${w0.url()} and ${w1.url()}`, /\/node-window\.html#sparc-screen-news-workstation[\w-]*-1$/.test(w0.url()) && /\/node-window\.html#sparc-screen-news-workstation[\w-]*-2$/.test(w1.url()));
ok(`no canvas left on the page: ${await page.locator('canvas').count()}`, (await page.locator('canvas').count()) === 0);
await w0.screenshot({ path: `${OUT}/two-3-window-console.png` });
await w1.screenshot({ path: `${OUT}/two-4-window-color.png` });
await w1.getByRole('button', { name: /Full screen/ }).click();
await w1.waitForTimeout(500);
ok('the color window full screen', await w1.evaluate(() => !!document.fullscreenElement));

// Back: the color screen above the toolbar, the console into its node.
await Promise.all([w1.waitForEvent('close'), w1.getByRole('button', { name: 'Back to the page' }).click()]);
await w0.close();
await page.waitForTimeout(1500);
ok(`back: ${await page.locator('.sparc > .stage canvas').count()} above the toolbar, ${await console0.locator('canvas').count()} in the console node`, (await page.locator('.sparc > .stage canvas').count()) === 1 && (await console0.locator('canvas').count()) === 1);
console.log('views', (await views()).join(', '));

// The power-on page, for a visitor who has opened nothing (what nodes keep is per id, not per page):
// the console shown, the color screen hidden.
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
await boot.goto(`${BASE}/machine/systems/news-workstation/booted/`);
await boot.waitForSelector('.stage canvas');
await boot.waitForTimeout(20000);
const bootViews = (await boot.evaluate(() => globalThis.__sent)).filter((m) => m.type === 'view').map((m) => m.slot);
ok(`power on: the console's view only: ${bootViews}`, bootViews.join() === '0');
await boot.screenshot({ path: `${OUT}/two-5-boot.png` });

// Two players, one on each color screen: both above the toolbar, one desktop for the mouse, the
// browser's cursor over the second screen sent 1152 pixels on.
const two = await browser.newContext({ viewport: { width: 1300, height: 1400 } });
await two.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (msg, t) {
		if (msg?.type === 'view') globalThis.__sent.push({ type: 'view', slot: msg.slot });
		else if (msg?.type === 'start') globalThis.__sent.push({ type: 'start', cards: msg.cards.map((c) => c.kind), desktop: msg.desktop });
		else if (msg?.type === 'moveTo') globalThis.__sent.push(msg);
		return post.call(this, msg, t);
	};
});
const sim = await two.newPage();
sim.on('pageerror', (e) => errors.push(`two: ${e.message}`));
await sim.goto(`${BASE}/machine/systems/news-workstation/simcity-x11/two-screens/`);
await sim.waitForSelector('.stage canvas');
await sim.waitForTimeout(15000);
const simSent = await sim.evaluate(() => globalThis.__sent);
const simStart = simSent.find((m) => m.type === 'start');
ok(`two: start with cards ${simStart?.cards} and desktop ${simStart?.desktop}`, simStart?.cards?.join() === 'bwtwo,cgthree,cgthree' && simStart?.desktop?.join() === '1,2');
const simViews = simSent.filter((m) => m.type === 'view').map((m) => m.slot);
ok(`two: views of the color screens: ${simViews}`, simViews.join() === '1,2');
const stages = sim.locator('.sparc > .stage canvas');
ok(`two: ${await stages.count()} screens above the toolbar`, (await stages.count()) === 2);
ok('two: the second cgthree has its own node', (await sim.locator('section[data-outline="sparc-screen-cgthree-2"]').count()) === 1);
const second = stages.nth(1);
await second.scrollIntoViewIfNeeded();
const box = await second.boundingBox();
if (box) {
	await sim.mouse.move(box.x + box.width / 4, box.y + box.height / 4);
	await sim.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
}
await sim.waitForTimeout(3000);
const moves = (await sim.evaluate(() => globalThis.__sent)).filter((m) => m.type === 'moveTo');
const last = moves.at(-1);
ok(`two: over the second screen the pointer goes to x ${last?.x}`, !!last && last.x >= 1152 + 500 && last.x <= 1152 + 650);
await sim.screenshot({ path: `${OUT}/two-6-simcity.png`, fullPage: true });

console.log('errors', errors.length ? errors : 'none');
await browser.close();
