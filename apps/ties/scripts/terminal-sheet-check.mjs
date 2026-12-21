// Headless check that a terminal's settings are out of sight until its pie asks for them, come as a
// sheet that folds and is dismissed, and that the view buttons stand apart.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 node apps/ties/scripts/terminal-sheet-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let bad = 0;
const ok = (what, good) => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`));
const b = await chromium.launch({ executablePath: exe, headless: true });
const p = await (await b.newContext({ viewport: { width: 1300, height: 1300 } })).newPage();
await p.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
p.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
await p.goto(`${BASE}/machine/games/zork/`);
const handle = p.getByRole('button', { name: 'The console teletype: its menu', exact: true });
await handle.waitFor({ timeout: 60000 });
await p.getByRole('button', { name: '▶ Play Zork' }).click({ timeout: 20000 }).catch(() => {});
await p.waitForTimeout(1500);
const each = p.getByRole('radio', { name: 'Each key' });
ok('no settings on the page', (await each.count()) === 0);
await handle.click();
await p.waitForTimeout(500);
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/terminal-pie.png` });
// A pie picks by the pointer's direction: go to the item, then press.
const at = await p.getByText('Settings…', { exact: true }).last().boundingBox();
await p.mouse.move(at.x + at.width / 2, at.y + at.height / 2, { steps: 6 });
await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
ok('the pie brings the sheet', await each.waitFor({ timeout: 3000 }).then(() => true, () => false));
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/terminal-sheet.png` });
const sheet = p.getByRole('region', { name: 'The console teletype: settings', exact: true });
await sheet.locator('[aria-expanded]').first().click();
ok('it folds', (await each.count()) === 0 && (await sheet.count()) === 1);
await sheet.locator('[aria-expanded]').first().click();
ok('and unfolds', (await each.count()) === 1);
await sheet.getByRole('button', { name: /^Dismiss/ }).click();
ok('and is dismissed', (await sheet.count()) === 0);
const gaps = await p.locator('.views').first().evaluate((el) => [...el.children].map((c) => c.getBoundingClientRect()).map((r, i, a) => (i ? r.left - a[i - 1].right : 99)));
ok(`the view buttons stand apart (${gaps.slice(1).map((g) => g.toFixed(1)).join(', ')} px)`, gaps.every((g) => g >= 4));
await b.close();
process.exit(bad ? 1 : 0);
