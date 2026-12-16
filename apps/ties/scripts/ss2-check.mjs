// Headless check of the SPARCstation 2 pages against the dev server: the NeWS workstation's
// snapshots (the desktop, Self 4.0, SimCity for X11, SimCity HyperLook, OpenBoot), all made on an
// SS2 with 64 MB, start one; the power-on page starts an SS2 with 64 MB, its PROM and NVRAM,
// whose self-test passes and boots SunOS by itself. Screenshots go to OUT.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/ss2-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const OUT = process.env.OUT ?? '/tmp';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const ok = (what, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);

async function open(path) {
	const context = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
	await context.addInitScript(() => {
		const post = Worker.prototype.postMessage;
		globalThis.__start = null;
		Worker.prototype.postMessage = function (msg, t) {
			if (msg?.type === 'start') globalThis.__start = { model: msg.model, ram: msg.ram, prom: msg.prom, nvram: msg.nvram };
			return post.call(this, msg, t);
		};
	});
	const page = await context.newPage();
	page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
	await page.goto(`${BASE}/machine/${path}/`);
	await page.waitForSelector('.stage canvas');
	return { context, page, start: async () => page.evaluate(() => globalThis.__start) };
}

for (const path of ['systems/news-workstation/desktop', 'systems/news-workstation/self-4', 'systems/news-workstation/simcity-x11/play', 'systems/news-workstation/simcity-hyperlook', 'systems/news-workstation/openboot']) {
	const { context, page, start } = await open(path);
	await page.waitForTimeout(20000);
	const s = await start();
	ok(`${path} starts ${s?.model} with ${s?.ram} MB from ${s?.prom}`, s?.model === 'ss2' && s?.ram === 64 && s?.prom?.endsWith('ss2-29.rom'));
	await page.locator('.stage canvas').last().screenshot({ path: `${OUT}/ss2-${path.split('/')[1]}.png` });
	const run = page.locator('button.twisty', { has: page.locator('.title', { hasText: /^Run$/ }) });
	if ((await run.getAttribute('aria-expanded')) !== 'true') await run.click();
	await page.waitForTimeout(2000);
	const text = await page.locator('body').innerText();
	ok(`${path} says it runs at so many times a real SPARCstation 2`, text.includes('a real SPARCstation 2'));
	await context.close();
}

{
	const { context, page, start } = await open('systems/news-workstation/booted');
	const s = await start();
	ok(`power on starts ${s?.model} with ${s?.ram} MB from ${s?.prom}, ${s?.nvram}`, s?.model === 'ss2' && s?.ram === 64 && s?.prom?.endsWith('ss2-29.rom') && s?.nvram?.endsWith('sun4_75/timekpr'));
	await page.waitForTimeout(20000);
	const canvas = page.locator('.sparc > .stage canvas');
	await canvas.screenshot({ path: `${OUT}/ss2-1-banner.png` });
	await page.waitForTimeout(60000);
	await canvas.screenshot({ path: `${OUT}/ss2-2-booted.png` });
	const run = page.locator('button.twisty', { has: page.locator('.title', { hasText: /^Run$/ }) });
	if ((await run.getAttribute('aria-expanded')) !== 'true') await run.click();
	await page.waitForTimeout(2000);
	const text = await page.locator('body').innerText();
	ok('the page says it runs at so many times a real SPARCstation 2', text.includes('a real SPARCstation 2'));
	await context.close();
}
await browser.close();
