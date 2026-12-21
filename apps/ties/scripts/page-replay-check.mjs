// Headless check that a PDP-7 recording keeps the page and a replay shows it, gives the viewer's
// page back at the end, saves nothing, and leaves the page alone when told to.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 node apps/ties/scripts/page-replay-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let bad = 0;
const ok = (what, good, more = '') => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}${good ? '' : ` ${more}`}`));
const b = await chromium.launch({ executablePath: exe, headless: true });
const c = await b.newContext({ viewport: { width: 1300, height: 1400 } });
await c.addInitScript(() => {
	if (localStorage.getItem('shelf:pdp7')) return;
	localStorage.setItem('shelf:pdp7', JSON.stringify({ 'pdp7-play': true, 'pdp7-mem': true, 'pdp7-regs': true }));
	localStorage.setItem('cabinet-panels', 'play');
});
const p = await c.newPage();
p.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
await p.goto(`${BASE}/machine/applications/pixie-symelec/`);
const btn = (name) => p.getByRole('button', { name, exact: true }).first();
const node = (id) => p.locator(`[data-outline="${id}"]`);
const open = (id) => node(id).locator('[aria-expanded]').first().getAttribute('aria-expanded').catch(() => null);
const toggle = (id) => node(id).locator('[aria-expanded]').first().click();
const kept = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^(outline:|shelf:|toolbar-|cabinet-panels|pdp7-outline)/.test(k)).sort()));
const until = async (f, ms = 8000) => {
	for (const t = Date.now(); Date.now() - t < ms; await p.waitForTimeout(60)) if (await f()) return true;
	return false;
};
const rec = btn('Record');
await rec.waitFor({ timeout: 60000 });
await until(() => rec.isEnabled(), 60000);
ok('memory starts closed', (await open('pdp7-mem')) === 'false', await open('pdp7-mem'));
await rec.click();
await btn('Stop recording').waitFor();
await p.waitForTimeout(1200);
await toggle('pdp7-mem');
await p.waitForTimeout(800);
await toggle('pdp7-regs');
await p.waitForTimeout(2500);
await btn('Stop recording').click();
const s = await p.evaluate(() => JSON.parse(localStorage.getItem('cabinet-session-pixie-symelec') ?? Object.entries(localStorage).find(([k]) => k.startsWith('cabinet-session-'))?.[1] ?? 'null'));
const pages = (s?.events ?? []).filter((e) => e[1] === 'page');
ok(`the recording has the page at the start (${pages.filter((e) => e[0] === 0).length} pieces) and its changes (${pages.filter((e) => e[0] > 0).length})`, pages.some((e) => e[0] === 0) && pages.some((e) => e[0] > 0 && e[2] === 'outline:pdp7-mem'));
await toggle('pdp7-mem');
await toggle('pdp7-regs');
await p.waitForTimeout(200);
const before = await kept();
const follow = p.getByRole('checkbox', { name: 'Replay page changes' }).first();
const ended = () => btn('Replay recording').isEnabled().catch(() => false);

await btn('Replay recording').click();
ok('replaying, memory opens by itself', await until(async () => (await open('pdp7-mem')) === 'true'));
ok('and the registers after it', await until(async () => (await open('pdp7-regs')) === 'true'));
ok('nothing of it is saved', (await kept()) === before);
await follow.uncheck();
ok('turned off in the middle, my page is back', await until(async () => (await open('pdp7-mem')) === 'false' && (await open('pdp7-regs')) === 'false', 1500));
await follow.check();
ok('turned on again, the recording shows', await until(async () => (await open('pdp7-mem')) === 'true', 1500));
ok('it ends', await until(ended, 40000));
ok('and my page is back', await until(async () => (await open('pdp7-mem')) === 'false' && (await open('pdp7-regs')) === 'false', 1500));
ok('with what I had kept', (await kept()) === before);

await follow.uncheck();
await btn('Replay recording').click();
let moved = false;
await p.waitForTimeout(300);
await until(async () => ((moved ||= (await open('pdp7-mem')) === 'true'), await ended()), 40000);
ok('off, a replay leaves my page alone', !moved);
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/page-replay.png` });
await b.close();
process.exit(bad ? 1 : 0);
