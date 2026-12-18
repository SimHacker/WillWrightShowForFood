// Headless check of the SPARCstation page's input stack (packages/cabinet/INPUT-PROFILES.md)
// against the dev server, on a Mac: Command-C is the Sun's Copy and Command chords the stack does
// not name stay the browser's; the pointer resting on the screen sets the anchor, the marker shows
// once the pointer leaves, and Help pressed on the page goes back there first; with the trackpad
// layer chosen, Command-click is the middle button. On the NeWS workstation's OpenWindows desktop
// (ENTRY), where SunOS reads the mouse, so the page knows where the Sun pointer is; at the boot
// PROM nothing reads it, there is no anchor, and keys from the page go straight in.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/sparc-input-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const ENTRY = process.env.ENTRY ?? 'systems/news-workstation/desktop';
const WAIT = Number(process.env.WAIT ?? 30000);
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
let failed = 0;
const ok = (what, cond) => {
	if (!cond) failed++;
	console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const context = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
await context.addInitScript(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (msg, t) {
		if (msg?.type === 'key') globalThis.__sent.push(['key', msg.code, msg.down, !!msg.after]);
		else if (msg?.type === 'button') globalThis.__sent.push(['button', msg.n, msg.down]);
		else if (msg?.type === 'anchor') globalThis.__sent.push(['anchor', msg.op]);
		else if (msg?.type === 'mouse') globalThis.__sent.push(['mouse', msg.dx, msg.dy]);
		return post.call(this, msg, t);
	};
	Element.prototype.requestPointerLock = function () {
		return Promise.resolve();
	};
});
const page = await context.newPage();
// Pies tracked by position: the synthetic moves carry no movementX for a locked pie to follow.
await page.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
await page.goto(`${BASE}/machine/${ENTRY}/`);
await page.waitForSelector('.sparc .screens .stage canvas');
await page.waitForTimeout(WAIT);
const sent = () => page.evaluate(() => globalThis.__sent.splice(0));
const only = (list, kind) => list.filter((x) => x[0] === kind);

const screen = page.locator('.sparc .screens .stage canvas');
const toolbar = page.locator('[aria-label="The SPARCstation\'s toolbar"]');
const row = toolbar.locator('[aria-label="Sun keys"]');
await toolbar.getByRole('checkbox', { name: 'A click locks the pointer' }).uncheck();

await screen.focus();
await sent();
await page.keyboard.down('Meta');
await page.keyboard.press('KeyC');
await page.keyboard.up('Meta');
await page.waitForTimeout(200);
ok('Command-C is the Sun’s Copy, and Command goes nowhere', same(only(await sent(), 'key'), [['key', 0x33, true, false], ['key', 0x33, false, false]]));

await page.keyboard.down('Meta');
await page.keyboard.press('Digit9');
await page.keyboard.up('Meta');
await page.waitForTimeout(200);
ok('a Command chord the stack does not name stays the browser’s', only(await sent(), 'key').length === 0);

const box = await screen.boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
await page.waitForTimeout(1500);
ok('the pointer resting on the screen sets the anchor', only(await sent(), 'anchor').some((x) => x[1] === 'set'));
const help = row.getByRole('button', { name: 'Help', exact: true });
const hb = await help.boundingBox();
await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2, { steps: 3 });
await page.waitForTimeout(300);
ok('away from the screen, the marker shows where keys will go', (await page.locator('svg.anchor').count()) === 1);
await page.mouse.down();
await page.mouse.up();
await page.waitForTimeout(300);
const helped = (await sent()).filter((x) => x[0] !== 'button');
if (process.env.SHOW) console.log(JSON.stringify(helped));
ok('Help from the page goes back to the anchor, then is pressed there', same(helped, [['anchor', 'go'], ['key', 0x76, true, true], ['key', 0x76, false, true]]));

// The mouse on the page: its body moves the Sun pointer with no button; its buttons click, and
// their pies hold and let go.
const vmouse = toolbar.locator('.vmouse');
const vb = await vmouse.locator('.body').boundingBox();
await sent();
await page.mouse.move(vb.x + vb.width / 2, vb.y + vb.height / 2);
await page.mouse.down();
await page.mouse.move(vb.x + vb.width / 2 + 40, vb.y + vb.height / 2 + 10, { steps: 4 });
await page.mouse.up();
await page.waitForTimeout(200);
const dragged = await sent();
if (process.env.SHOW) console.log(JSON.stringify(dragged));
const moved = only(dragged, 'mouse').reduce((a, m) => [a[0] + m[1], a[1] + m[2]], [0, 0]);
ok('dragging the mouse’s body moves the Sun pointer, with no button', moved[0] === 40 && moved[1] === 10 && only(dragged, 'button').length === 0);
const left = vmouse.locator('.b').nth(0);
const lb = await left.boundingBox();
await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
await page.mouse.down();
await page.mouse.up();
await page.waitForTimeout(200);
ok('a click on its left button clicks the Sun’s', same(only(await sent(), 'button'), [['button', 0, true], ['button', 0, false]]));
const middle = vmouse.locator('.b').nth(1);
const mb = await middle.boundingBox();
const mx = mb.x + mb.width / 2;
const my = mb.y + mb.height / 2;
await page.mouse.move(mx, my);
await page.mouse.down();
await page.waitForTimeout(400);
await page.mouse.move(mx, my - 50, { steps: 5 });
await page.waitForTimeout(200);
ok('pressed and held, its pie shows', (await page.locator('.pie').count()) === 1);
await page.screenshot({ path: process.env.PIE_SHOT ?? '/tmp/sparc-pie.png', clip: { x: mx - 140, y: my - 140, width: 280, height: 280 } });
await page.mouse.up();
await page.waitForTimeout(200);
ok('flicked up, the middle button is held down', same(only(await sent(), 'button'), [['button', 1, true]]) && (await middle.getAttribute('aria-pressed')) === 'true');
await page.mouse.move(mx, my);
await page.mouse.down();
await page.waitForTimeout(400);
await page.mouse.move(mx, my + 50, { steps: 5 });
await page.mouse.up();
await page.waitForTimeout(200);
ok('flicked down, it is let go', same(only(await sent(), 'button'), [['button', 1, false]]));

await page.evaluate(() => localStorage.setItem('input-devices', JSON.stringify(['trackpad'])));
await page.reload();
await page.waitForSelector('.sparc .screens .stage canvas');
await page.waitForTimeout(WAIT);
const box2 = await page.locator('.sparc .screens .stage canvas').boundingBox();
await page.mouse.move(box2.x + 200, box2.y + 200);
await sent();
await page.keyboard.down('Meta');
await page.mouse.down();
await page.mouse.up();
await page.keyboard.up('Meta');
await page.waitForTimeout(300);
ok('with the trackpad layer, Command-click is the middle button', same(only(await sent(), 'button'), [['button', 1, true], ['button', 1, false]]));
await page.evaluate(() => localStorage.removeItem('input-devices'));

await browser.close();
process.exit(failed ? 1 : 0);
