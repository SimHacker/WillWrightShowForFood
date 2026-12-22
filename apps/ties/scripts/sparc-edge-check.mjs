// Headless check of the Sun's cursor at the edges, against the dev server, with the pointer
// locked: "Keep pushing" starts only once the Sun's own cursor, found in the picture, is against
// the edge; on the two-screen SimCity, going off the right side of the left screen puts it at the
// left of the right one, and back. Also takes pictures of the toolbar at three widths.
//
//   BASE=http://localhost:5173 node apps/ties/scripts/sparc-edge-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const OUT = process.env.OUT ?? '/tmp';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
let failed = 0;
const ok = (what, cond) => (cond || failed++, console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`));

async function open(path, viewport = { width: 1300, height: 1200 }) {
	const context = await browser.newContext({ viewport });
	await context.addInitScript(() => {
		globalThis.__cursor = null;
		const Real = Worker;
		globalThis.Worker = class extends Real {
			constructor(...a) {
				super(...a);
				this.addEventListener('message', (e) => {
					if (e.data?.type !== 'cursor') return;
					// Gone from where it was last seen, as when an edge cuts it off: that place is kept.
					if (e.data.lost) globalThis.__cursor = globalThis.__cursor && { ...globalThis.__cursor, lost: true };
					else globalThis.__cursor = { slot: e.data.slot, x: e.data.x, y: e.data.y };
				});
			}
		};
	});
	const page = await context.newPage();
	page.on('pageerror', (e) => ok(`no page error: ${e.message}`, false));
	await page.goto(`${BASE}${path}`);
	await page.waitForSelector('.stage canvas');
	await page.waitForTimeout(15000);
	return page;
}
const cursor = (page) => page.evaluate(() => globalThis.__cursor);
const says = (page) => page.evaluate(() => document.querySelector('.push')?.textContent ?? '');
/** Motion as the locked pointer gives it, a step a frame, until `stop` or the steps run out. */
async function push(page, dx, dy, steps, stop = async () => false) {
	for (let i = 0; i < steps; i++) {
		await page.evaluate(([x, y]) => {
			const t = document.pointerLockElement;
			t?.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: x, movementY: y }));
		}, [dx, dy]);
		await page.waitForTimeout(16);
		if (await stop()) return i;
	}
	return -1;
}
async function lock(page) {
	const box = await page.locator('.screens .stage canvas').first().boundingBox();
	await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
	await page.waitForTimeout(1500);
	ok('the click locks the pointer', await page.evaluate(() => !!document.pointerLockElement));
}

for (const width of [1300, 760, 390]) {
	const page = await open('/machine/systems/news-workstation/simcity-x11/play/', { width, height: 1300 });
	const bar = page.locator('.toolbar').first();
	await bar.scrollIntoViewIfNeeded();
	await bar.screenshot({ path: `${OUT}/bar-${width}.png` });
	if (width === 1300) {
		await lock(page);
		for (const [name, dx, dy] of [['bottom', 0, 6], ['top', 0, -6], ['right', 6, 0], ['left', -6, 0]]) {
			const was = await cursor(page);
			const at = await push(page, dx, dy, 400, async () => !!(await says(page)));
			const c = await cursor(page);
			const gap = c && { bottom: 899 - c.y, top: c.y, right: 1151 - c.x, left: c.x }[name];
			ok(`${name}: "${await says(page)}" after ${at} steps from ${JSON.stringify(was)}, the cursor seen at ${JSON.stringify(c)}`, at >= 0 && gap !== null && gap <= (c.lost ? 40 : 12));
			await page.screenshot({ path: `${OUT}/edge-${name}.png` });
			await page.waitForTimeout(900);
			await push(page, -dx * 3, -dy * 3, 20);
			await page.waitForTimeout(400);
		}
	}
	await page.context().close();
}

const two = await open('/machine/systems/news-workstation/simcity-x11/two-screens/', { width: 1300, height: 1400 });
await lock(two);
const start = await cursor(two);
console.log('     two screens, from', JSON.stringify(start));
await push(two, 8, 0, 400, async () => (await cursor(two))?.slot === 2);
await two.waitForTimeout(600);
let c = await cursor(two);
ok(`off the right: the Sun's cursor is at ${JSON.stringify(c)}`, c?.slot === 2 && c.x < 100 && Math.abs(c.y - start.y) < 20);
await two.screenshot({ path: `${OUT}/edge-crossed.png` });
await push(two, 8, 0, 20);
await push(two, -8, 0, 400, async () => (await cursor(two))?.slot === 1);
await two.waitForTimeout(600);
c = await cursor(two);
ok(`back off the left: the Sun's cursor is at ${JSON.stringify(c)}`, c?.slot === 1 && c.x > 1110);
await browser.close();
process.exit(failed ? 1 : 0);
