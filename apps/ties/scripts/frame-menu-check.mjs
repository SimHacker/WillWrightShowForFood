// Headless check of the frames' view menus (WEBTOP.md, "The row's pie") against the dev server:
// every row has a handle; pressing it shows the frame's pie with Places down and left and the
// content's own submenu down and right; the PDP-7's Play row publishes its commands there, and
// picking one runs it; Places from a frame goes to a place; and no pie opens on a right press over
// a machine's screen, where the presses are the machine's.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/frame-menu-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const page = await browser.newPage({ viewport: { width: 1300, height: 1100 } });
// Pies tracked by position: the synthetic moves carry no movementX for a locked pie to follow.
await page.addInitScript(() => sessionStorage.getItem('pie-lock-test') || localStorage.setItem('pie-pointer-lock', 'off'));
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
let failed = 0;
const ok = (what, cond) => {
	if (!cond) failed++;
	console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);
};
const labels = () => page.locator('.pie .label').allTextContents();
const clickAt = async (loc) => {
	const b = await loc.boundingBox();
	await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};
const center = async (loc) => {
	const b = await loc.boundingBox();
	return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

await page.goto(`${BASE}/machine/applications/pixie-symelec/`);
await page.waitForSelector('section.node[data-outline="pdp7-play"]', { timeout: 30000 });
await page.waitForTimeout(4000);

const handles = await page.locator('section.node .head > button.handle').count();
const rows = await page.locator('section.node .head').count();
ok(`every row has a handle (${handles} of ${rows})`, handles > 0 && handles === rows);

// Press the Play row's handle and hold: the frame's pie.
const play = page.locator('section.node[data-outline="pdp7-play"] > .head > button.handle');
ok('the Play row\'s handle is its own emoji', (await play.textContent()) === '🎬');
const p = await center(play);
await page.mouse.move(p.x, p.y);
await page.mouse.down();
await page.waitForTimeout(400);
let l = await labels();
ok(`pressed, the frame's pie: ${l.join(' | ')}`, l.includes('Places…') && l.includes('Play…') && l.includes('Move up') && l.includes('Move down'));
// Flick down and right, to the content's submenu, and let go there: it opens.
const sub = await center(page.locator('.pie .label', { hasText: 'Play…' }));
await page.mouse.move(sub.x, sub.y, { steps: 6 });
await page.waitForTimeout(250);
await page.mouse.up();
await page.waitForTimeout(400);
l = await labels();
ok(`the Play node's own commands, as a submenu: ${l.join(' | ')}`, l.includes('Demo') && l.includes('Record') && l.includes('Replay'));
// Click Demo: the demo starts.
await clickAt(page.locator('.pie .label', { hasText: /^Demo$/ }));
await page.waitForTimeout(1500);
const summary = await page.locator('section.node[data-outline="pdp7-play"] > .head .summary').textContent().catch(() => '(none)');
ok(`Demo from the frame menu plays the demo (${summary})`, /playing the demo/.test(summary));
ok('and the pie has gone', (await page.locator('.pie').count()) === 0);

// Places from a frame: click the handle (a click leaves it up), then Places…, then a place.
await clickAt(page.locator('section.node[data-outline="pdp7-play"] > .head > button.handle'));
await page.waitForTimeout(300);
await clickAt(page.locator('.pie .label', { hasText: 'Places…' }));
await page.waitForTimeout(300);
l = await labels();
ok(`Places from the frame is the page's base menu: ${l.slice(0, 8).join(' | ')}`, l.includes('Back') && !l.includes('Move up'));
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
await page.keyboard.press('Escape');

// Keyboard: Enter on a handle opens the pie to be picked in.
await page.locator('section.node[data-outline="pdp7-play"] > .head > button.handle').focus();
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
ok('Enter on the handle opens the frame\'s pie', (await page.locator('.pie').count()) === 1);
await page.keyboard.press('Escape');
await page.waitForTimeout(200);

// With the preference on, a pie opened by a mouse press asks for the pointer, and one opened by a key doesn't.
await page.evaluate(() => {
	localStorage.setItem('pie-pointer-lock', 'on');
	sessionStorage.setItem('pie-lock-test', '1');
	globalThis.__locks = 0;
	Element.prototype.requestPointerLock = function () {
		globalThis.__locks++;
		return Promise.resolve();
	};
});
await page.reload();
await page.waitForSelector('section.node[data-outline="pdp7-play"]', { timeout: 30000 });
await page.waitForTimeout(3000);
await page.evaluate(() => {
	globalThis.__locks = 0;
	Element.prototype.requestPointerLock = function () {
		globalThis.__locks++;
		return Promise.resolve();
	};
});
const hp = await center(page.locator('section.node[data-outline="pdp7-play"] > .head > button.handle'));
await page.mouse.move(hp.x, hp.y);
await page.mouse.down();
await page.waitForTimeout(300);
ok('a pie opened by a mouse press asks for the pointer', (await page.evaluate(() => globalThis.__locks)) === 1);
await page.mouse.up();
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
await page.locator('section.node[data-outline="pdp7-play"] > .head > button.handle').focus();
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
ok('one opened by a key does not', (await page.evaluate(() => globalThis.__locks)) === 1);
await page.keyboard.press('Escape');
await page.evaluate(() => (sessionStorage.removeItem('pie-lock-test'), localStorage.setItem('pie-pointer-lock', 'off')));

// A right press on the machine's screen: no page pie. On the PDP-7 the screen is a canvas.
const canvas = page.locator('canvas').first();
const c = await center(canvas);
await page.mouse.move(c.x, c.y);
await page.mouse.down({ button: 'right' });
await page.waitForTimeout(300);
await page.mouse.up({ button: 'right' });
ok('a right press on the PDP-7\'s screen opens no pie', (await page.locator('.pie').count()) === 0);

// On the SPARCstation the screens are a row the pointer locks to: still no pie.
await page.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
await page.waitForSelector('.sparc .screens .stage canvas');
await page.waitForTimeout(4000);
const s = await center(page.locator('.sparc .screens'));
await page.mouse.move(s.x, s.y);
await page.mouse.down({ button: 'right' });
await page.waitForTimeout(300);
await page.mouse.up({ button: 'right' });
ok('a right press on the Sun\'s screens opens no pie', (await page.locator('.pie').count()) === 0);
await page.mouse.down({ button: 'back' }).catch(() => {});
ok('nor a side button over them', (await page.locator('.pie').count()) === 0);

await browser.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
