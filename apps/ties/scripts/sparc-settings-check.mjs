// Headless check of the SPARCstation page's own settings against the dev server: "Keys at real
// speed" in Run and "Escape goes to the Sun too" by the pointer lock are there, on at first, kept
// in this browser, and told to the worker; holding a key on the screen lights the first.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/sparc-settings-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const ok = (what, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);

const context = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await context.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (msg, t) {
		if (msg?.type === 'keyPace') globalThis.__sent.push(msg);
		return post.call(this, msg, t);
	};
});
const page = await context.newPage();
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
await page.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
await page.waitForSelector('.sparc > .stage canvas');
await page.waitForTimeout(12000);

const twisty = (title) => page.locator('button.twisty', { has: page.locator('.title', { hasText: new RegExp(`^${title}$`) }) });
for (const t of ['Run', 'The screen']) if ((await twisty(t).getAttribute('aria-expanded')) !== 'true') await twisty(t).click();
const keys = page.getByLabel('Keys at real speed').first();
const esc = page.getByLabel('Escape goes to the Sun too').first();
ok('Keys at real speed is there and on', await keys.isChecked());
ok('Escape goes to the Sun too is there and on', await esc.isChecked());
ok('the page told the worker keys keep the wall clock', (await page.evaluate(() => globalThis.__sent.at(-1)?.on)) === true);

await page.locator('.sparc > .stage canvas').click();
await page.keyboard.down('KeyX');
await page.waitForTimeout(600);
ok('a held key lights Keys at real speed', await page.locator('label.keypace.held').count() > 0);
await page.keyboard.up('KeyX');
await page.waitForTimeout(400);
ok('it goes out when the key is let go', (await page.locator('label.keypace.held').count()) === 0);

// A click from the script: Playwright's pointer lands on the guide while the outline scrolls.
await keys.evaluate((el) => el.click());
await esc.evaluate((el) => el.click());
ok('off, the worker is told', (await page.evaluate(() => globalThis.__sent.at(-1)?.on)) === false);
const kept = await page.evaluate(() => [localStorage.getItem('sparc-key-pace'), localStorage.getItem('sparc-escape-through')]);
ok(`both are kept in this browser (${kept})`, kept[0] === 'off' && kept[1] === 'off');
await page.reload();
await page.waitForSelector('.sparc > .stage canvas');
await page.waitForTimeout(3000);
for (const t of ['Run', 'The screen']) if ((await twisty(t).getAttribute('aria-expanded')) !== 'true') await twisty(t).click();
ok('after a reload they are still off', !(await page.getByLabel('Keys at real speed').first().isChecked()) && !(await page.getByLabel('Escape goes to the Sun too').first().isChecked()));
await browser.close();
