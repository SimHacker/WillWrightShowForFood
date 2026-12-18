// Headless check of the SPARCstation page's Sun keys against the dev server: the short row is in
// a new player's toolbar; so is "A click locks the pointer", checked, and a click on the screen
// locks the pointer until it is unchecked; Stop pressed on the page stays down until the next key, so Stop then
// A from the keyboard is L1-A; Option is the Sun's ◆ Meta; and the whole Type 5 opens in its
// node. Caps Lock's light is reported: at the PROM it stays off.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/sparc-keys-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const ok = (what, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);

const context = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await context.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__keys = [];
	globalThis.__locks = 0;
	Worker.prototype.postMessage = function (msg, t) {
		if (msg?.type === 'key') globalThis.__keys.push([msg.code, msg.down]);
		return post.call(this, msg, t);
	};
	const lock = Element.prototype.requestPointerLock;
	Element.prototype.requestPointerLock = function (...a) {
		globalThis.__locks++;
		return lock.apply(this, a);
	};
});
const page = await context.newPage();
// Pies tracked by position: the synthetic moves carry no movementX for a locked pie to follow.
await page.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
await page.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
await page.waitForSelector('.sparc .screens .stage canvas');
await page.waitForTimeout(12000);
const keys = () => page.evaluate(() => globalThis.__keys.splice(0));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const toolbar = page.locator('[aria-label="The SPARCstation\'s toolbar"]');
const row = toolbar.locator('[aria-label="Sun keys"]');
ok('the Sun keys are in a new player\'s toolbar', (await row.count()) === 1);
ok('with Esc, Stop, Copy, Paste and Help', (await Promise.all(['Esc', 'Stop', 'Copy', 'Paste', 'Help'].map((k) => row.getByRole('button', { name: k, exact: true }).count()))).every((n) => n === 1));

const screen = page.locator('.sparc .screens .stage canvas');
const clickLocks = toolbar.getByRole('checkbox', { name: 'A click locks the pointer' });
ok('"A click locks the pointer" is in a new player\'s toolbar, checked', (await clickLocks.count()) === 1 && (await clickLocks.isChecked()));
await screen.click();
await page.waitForTimeout(300);
ok('a click on the screen asks for pointer lock', (await page.evaluate(() => globalThis.__locks)) === 1);
await page.evaluate(() => document.exitPointerLock());
await clickLocks.uncheck();
await screen.click();
await page.waitForTimeout(300);
ok('unchecked, a click does not', (await page.evaluate(() => globalThis.__locks)) === 1);
await keys();

await row.getByRole('button', { name: 'Stop', exact: true }).click();
ok('Stop pressed on the page goes down', same(await keys(), [[0x01, true]]));
ok('and shows down', (await row.getByRole('button', { name: 'Stop', exact: true }).getAttribute('aria-pressed')) === 'true');
await page.keyboard.press('KeyA');
await page.waitForTimeout(200);
ok('A from the keyboard, then Stop up: L1-A', same(await keys(), [[0x4d, true], [0x4d, false], [0x01, false]]));
ok('and Stop shows up again', (await row.getByRole('button', { name: 'Stop', exact: true }).getAttribute('aria-pressed')) === null);

await row.getByRole('button', { name: 'Copy', exact: true }).click();
ok('Copy is pressed and let go', same(await keys(), [[0x33, true], [0x33, false]]));

await screen.focus();
await page.keyboard.down('Alt');
await page.keyboard.press('KeyX');
await page.keyboard.up('Alt');
await page.waitForTimeout(200);
ok('Option-x is ◆ Meta with x', same(await keys(), [[0x78, true], [0x65, true], [0x65, false], [0x78, false]]));

// The Sun keyboard's node starts put away (the shelf): Places brings it out, opened.
const places = toolbar.locator('button.places');
const pl = await places.boundingBox();
await page.mouse.move(pl.x + pl.width / 2, pl.y + pl.height / 2);
await page.mouse.down();
await page.waitForTimeout(400);
const kb = await page.locator('.pie .label', { hasText: 'The Sun keyboard' }).boundingBox();
await page.mouse.move(kb.x + kb.width / 2, kb.y + kb.height / 2, { steps: 5 });
await page.mouse.up();
await page.waitForTimeout(800);
const twisty = page.locator('button.twisty', { has: page.locator('.title', { hasText: /^The Sun keyboard$/ }) });
ok('Places brings the Sun keyboard\'s node out of the shelf', (await twisty.count()) === 1);
if ((await twisty.getAttribute('aria-expanded')) !== 'true') await twisty.evaluate((el) => el.click());
const board = page.locator('.outline [aria-label^="The Sun Type 5 keyboard"]');
await board.waitFor();
const n = await board.getByRole('button').count();
ok(`the whole Type 5 opens in its node (${n} keys)`, n >= 100);

const caps = board.getByRole('button', { name: 'Caps Lock', exact: true });
const before = await caps.evaluate((el) => el.classList.contains('lit'));
await caps.evaluate((el) => el.click());
await page.waitForTimeout(2500);
const after = await caps.evaluate((el) => el.classList.contains('lit'));
// The PROM sets no lights; under SunOS the light should change.
console.log(`info Caps Lock's light: ${before} then ${after}`);

await page.screenshot({ path: '/tmp/sparc-keys.png', fullPage: true });
await browser.close();
