// Headless check of the SPARCstation screen in a window of its own (node-window.js), and of
// outline nodes in one, against the dev server: the screen out and drawn there, the keys and
// clicks from it reaching the worker with the letterboxed mapping, the page's keys going nowhere
// meanwhile, back by "Back to the page" and by closing the window, then Serial port A and a guide
// out and back. It prints what it saw and writes screenshots to OUT.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… URL=… node apps/ties/scripts/screen-window-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const URL = process.env.URL ?? 'http://localhost:5199/machine/systems/news-workstation/';
const OUT = process.env.OUT ?? '/tmp';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const context = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await context.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (msg, t) {
		if (msg?.type !== 'flush') globalThis.__sent.push(msg.type === 'view' ? { type: 'view', id: msg.id } : msg);
		return post.call(this, msg, t);
	};
});
const page = await context.newPage();
const sent = async (since) => (await page.evaluate(() => globalThis.__sent)).slice(since);
const errors = [];
page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
await page.goto(URL);
await page.waitForSelector('.stage canvas');
const pick = (p) => p.evaluate(() => {
	const c = document.querySelector('.stage canvas');
	return c ? { w: c.getBoundingClientRect().width, h: c.getBoundingClientRect().height } : null;
});
console.log('page canvas', await pick(page));
await page.waitForTimeout(15000);
await page.screenshot({ path: `${OUT}/sw-1-page.png` });

// Open "The screen" node if closed, then the window button.
const btn = page.getByRole('button', { name: /Screen in its own window/ }).first();
if (!(await btn.isVisible())) await page.getByRole('button', { name: 'The screen', exact: true }).click();
const [popup] = await Promise.all([page.waitForEvent('popup'), btn.click()]);
popup.on('pageerror', (e) => errors.push(`popup: ${e.message}`));
await popup.waitForSelector('.stage.own canvas');
await popup.setViewportSize({ width: 1000, height: 900 });
console.log('popup canvas', await pick(popup), 'page has canvas', !!(await page.$('.stage canvas')));
console.log('page says', await page.locator('.stage.away').innerText());
console.log('popup styles', await popup.evaluate(() => document.head.querySelectorAll('[data-from-page]').length));
await popup.waitForTimeout(5000);
await popup.screenshot({ path: `${OUT}/sw-2-popup.png` });

// Keys and the mouse in the window.
const n0 = (await sent(0)).length;
await popup.click('.stage.own canvas', { position: { x: 400, y: 400 } });
await popup.keyboard.type('hi');
await popup.waitForTimeout(4000);
const got = await sent(n0);
console.log('from the window:', JSON.stringify(got.filter((m) => m.type !== 'moveTo' || got.indexOf(m) < 3)));
// The page's keys go nowhere while the screen is away.
const n1 = (await sent(0)).length;
await page.keyboard.type('zz');
console.log('page keys while away:', (await sent(n1)).filter((m) => m.type === 'key').length);
await popup.screenshot({ path: `${OUT}/sw-3-popup-typed.png` });

// Back to the page with the window's own button.
await Promise.all([popup.waitForEvent('close'), popup.getByRole('button', { name: 'Back to the page' }).click()]);
await page.waitForSelector('.stage canvas');
await page.waitForTimeout(3000);
await page.screenshot({ path: `${OUT}/sw-4-back.png` });
console.log('back: page canvas', await pick(page));

// Out again, and closed by the window's own close: home again.
const [p2] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: /Screen in its own window/ }).first().click()]);
await p2.waitForSelector('.stage.own canvas');
await p2.close();
await page.waitForSelector('.stage canvas', { timeout: 5000 });
console.log('closed: page canvas again', !!(await page.$('.stage canvas')));

// An outline node: the serial port.
const serial = page.locator('section[data-outline="sparc-serial"]');
const [p3] = await Promise.all([page.waitForEvent('popup'), serial.getByRole('button', { name: /in a window of its own/ }).click()]);
await p3.waitForSelector('pre', { state: 'attached' });
console.log('serial window text', (await p3.locator('pre').innerText()).slice(-200).replace(/\n/g, ' | '));
console.log('serial row says', await serial.locator('.away').innerText());
await p3.screenshot({ path: `${OUT}/sw-5-serial.png` });
await serial.getByRole('button', { name: 'Bring it back here' }).click();
await page.waitForTimeout(500);
console.log('serial back, away line gone', !(await serial.locator('.away').count()), 'p3 closed', p3.isClosed());

// A guide, whose nested content is a markdown page.
const guide = page.locator('section[data-outline^="sparc-guide-"]').first();
const [p4] = await Promise.all([page.waitForEvent('popup'), guide.getByRole('button', { name: /in a window of its own/ }).click()]);
await p4.waitForTimeout(2000);
await p4.screenshot({ path: `${OUT}/sw-6-guide.png` });
console.log('guide window chars', (await p4.locator('body').innerText()).length);
await p4.close();
await page.waitForTimeout(500);
console.log('guide back, away line gone', !(await guide.locator('.away').count()));

console.log('views and unviews:', JSON.stringify((await sent(0)).filter((m) => m.type === 'view' || m.type === 'unview').map((m) => `${m.type} ${m.id}`)));
console.log('errors', errors.length ? errors : 'none');
await browser.close();
