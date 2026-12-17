// Headless check of the places pie and the keyboard's ways in (apps/ties/WEBTOP.md,
// packages/cabinet/INPUT-PROFILES.md) against the dev server: the toolbar's Places pressed and
// held shows at most eight places, a choice brings its node into view, and a side button opens
// the pie without the browser going back; from the keyboard, Enter opens the pie, the arrows
// aim (two together between them) and what is current is spoken, Tab steps to More…, Enter
// opens it with its way back, Escape closes everything, and none of it is typed into the Sun;
// the mouse on the page moves by the arrow keys and clicks by Enter.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/places-pie-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const page = await browser.newPage({ viewport: { width: 1300, height: 1100 } });
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
let failed = 0;
const ok = (what, cond) => {
	if (!cond) failed++;
	console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);
};
await page.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
await page.waitForSelector('.sparc .screens .stage canvas');
await page.waitForTimeout(6000);
await page.evaluate(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (m, t) {
		if (m?.type === 'key') globalThis.__sent.push(['key', m.code, m.down]);
		else if (m?.type === 'mouse') globalThis.__sent.push(['mouse', m.dx, m.dy]);
		else if (m?.type === 'button') globalThis.__sent.push(['button', m.n, m.down]);
		return post.call(this, m, t);
	};
});
const sent = () => page.evaluate(() => globalThis.__sent.splice(0));

// By the pointer.
const btn = page.locator('button.places').first();
ok('the Places button is in the toolbar', (await btn.count()) === 1);
const b = await btn.boundingBox();
const cx = b.x + b.width / 2;
const cy = b.y + b.height / 2;
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.waitForTimeout(400);
const labels = await page.locator('.pie .label').allTextContents();
ok(`pressed and held, the places pie shows, at most eight (${labels.length})`, labels.length > 0 && labels.length <= 8);
const pick = page.locator('.pie .label').filter({ hasNotText: 'More…' }).first();
const name = (await pick.textContent()).trim();
const pb = await pick.boundingBox();
await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2, { steps: 6 });
await page.waitForTimeout(150);
await page.mouse.up();
await page.waitForTimeout(1500);
const inView = await page.evaluate((n) => {
	const el = [...document.querySelectorAll('section.node')].find((s) => s.getAttribute('aria-label') === n);
	if (!el) return false;
	const r = el.getBoundingClientRect();
	return r.top >= -2 && r.top < innerHeight;
}, name);
ok(`chose ${name}: its node is in view`, inView);
const url = page.url();
await page.evaluate(() => document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 3, clientX: 400, clientY: 300 })));
await page.waitForTimeout(400);
ok('the back side button opens the pie at the pointer', (await page.locator('.pie').count()) === 1);
await page.keyboard.press('Escape');
ok('and the page stays where it is', page.url() === url);

// By the keyboard.
await sent();
await btn.focus();
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
ok('Enter on Places opens the pie, drawn at once', (await page.locator('.pie').count()) === 1);
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(100);
const east = await page.locator('.pie .label.current').allTextContents();
ok('the right arrow aims east, and it is spoken', east.length === 1 && (await page.locator('.pie .spoken').textContent()) === east[0]);
await page.keyboard.down('ArrowUp');
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(100);
const ne = await page.locator('.pie .label.current').allTextContents();
await page.keyboard.up('ArrowUp');
await page.keyboard.up('ArrowRight');
ok('up and right together aim north-east', ne.length === 1 && ne[0] !== east[0]);
let found = false;
for (let i = 0; i < 12 && !found; i++) {
	await page.keyboard.press('Tab');
	found = (await page.locator('.pie .label.current').allTextContents())[0] === 'More…';
}
ok('Tab steps round to More…', found);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
const more = await page.locator('.pie .label').allTextContents();
ok(`Enter opens More of Places, with Back, eight at most (${more.length})`, (await page.locator('.pie .title').textContent()) === 'More of Places' && more.includes('Back') && more.length <= 8);
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
ok('Escape closes it all', (await page.locator('.pie').count()) === 0);
ok('and none of it was typed into the Sun', (await sent()).length === 0);

// The mouse on the page, from the keyboard.
await page.locator('.vmouse .body').focus();
await page.keyboard.press('ArrowRight');
await page.keyboard.press('Shift+ArrowDown');
await page.locator('.vmouse .b').first().focus();
await page.keyboard.press('Enter');
ok('the mouse on the page: arrows move it, Enter on a button clicks', JSON.stringify(await sent()) === JSON.stringify([['mouse', 8, 0], ['mouse', 0, 1], ['button', 0, true], ['button', 0, false]]));

await browser.close();
process.exit(failed ? 1 : 0);
