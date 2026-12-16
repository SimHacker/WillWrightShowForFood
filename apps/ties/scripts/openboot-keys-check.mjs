// Headless check that typing at OpenBoot's ok prompt, flat out, does not repeat keys: "words"
// typed with each key held 150 ms, as a person does, then x held for a second and a half, which
// a real machine repeats. The screen goes to OUT/openboot-keys.png.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/openboot-keys-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const OUT = process.env.OUT ?? '/tmp';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const context = await browser.newContext({ viewport: { width: 1300, height: 1100 } });
const page = await context.newPage();
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
await page.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
const canvas = page.locator('.sparc > .stage canvas').first();
await canvas.waitFor();
await page.waitForTimeout(15000);
await canvas.click();
for (const k of 'words ') {
	await page.keyboard.down(k === ' ' ? 'Space' : k);
	await page.waitForTimeout(150);
	await page.keyboard.up(k === ' ' ? 'Space' : k);
	await page.waitForTimeout(100);
}
await page.keyboard.down('x');
await page.waitForTimeout(1500);
await page.keyboard.up('x');
await page.waitForTimeout(2000);
await canvas.screenshot({ path: `${OUT}/openboot-keys.png` });
console.log(`${OUT}/openboot-keys.png`);
await context.close();
await browser.close();
