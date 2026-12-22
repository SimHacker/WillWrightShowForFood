// Headless check of recording and replaying on the PDP-10 page: record keys and a change to the
// page, stop, go on, then replay, and see the machine and the page do it again, the machine end
// as it did, and the page go back to how it was.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/pdp10-tape-check.mjs
import { homedir } from 'node:os';
import { bringOut } from './bring-out.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const PAGE = process.env.PAGE ?? '/machine/games/zork/';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let bad = 0;
const ok = (what, good) => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`));
const b = await chromium.launch({ executablePath: exe, headless: true });
const p = await (await b.newContext({ viewport: { width: 1300, height: 1500 } })).newPage();
p.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
await p.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
await p.goto(BASE + PAGE);
const text = (sel) => p.locator(sel).first().innerText().catch(() => '');
const until = (re, sel = 'body', ms = 90000) =>
	p.waitForFunction(([s, r]) => new RegExp(r, 'i').test(document.querySelector(s)?.innerText ?? ''), [sel, re.source], { timeout: ms }).then(() => true, () => false);
const said = () => text('.tape .note');
const title = (t) => p.locator('button.twisty', { has: p.locator('.title', { hasText: new RegExp(`^\\s*${t}\\s*$`) }) }).first();
const open = async (t) => (await title(t).getAttribute('aria-expanded')) === 'true';
const paper = () => p.evaluate(() => document.querySelector('.term')?.innerText ?? '');
const say = async (line) => {
	await p.locator('.term .paper input').first().focus();
	await p.keyboard.type(`${line}\n`, { delay: 30 });
	await p.waitForTimeout(1500);
};
ok('Zork starts', await until(/West of House/));
await bringOut(p, 'Record');
await bringOut(p, 'Zork Dashboard', 'Dashboard');
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/pdp10-tape-out.png` });
await title('Zork Dashboard').click();
await p.waitForTimeout(500);
ok('the dashboard is shut', !(await open('Zork Dashboard')));
await p.getByRole('button', { name: 'Record', exact: false }).filter({ hasText: '⏺' }).click();
ok('it records', await until(/Recording what you do/, '.tape'));
await say('n');
await title('Zork Dashboard').click();
await p.waitForTimeout(700);
await say('e');
await p.getByRole('button', { name: 'Stop recording' }).click();
ok('it stops', await until(/Recorded\. In hand/, '.tape', 20000));
console.log(`      ${await said()}`);
const recorded = await paper();
ok('it walked to Behind House', /Behind House|behind the white house/i.test(recorded));
await title('Zork Dashboard').click();
await say('s');
await p.getByRole('button', { name: '▶ Replay' }).click();
ok('it replays', await until(/Replaying/, '.tape'));
ok('the dashboard opens by itself', await p.waitForFunction(() => [...document.querySelectorAll('button.twisty')].some((b) => /Zork Dashboard/.test(b.textContent) && b.getAttribute('aria-expanded') === 'true'), null, { timeout: 30000 }).then(() => true, () => false));
ok('the machine ends exactly as it did', await until(/ended exactly as it did/, '.tape', 60000));
console.log(`      ${await said()}`);
await p.waitForTimeout(1500);
ok('the paper says the same', (await paper()).trimEnd() === recorded.trimEnd());
ok('the dashboard is shut again', !(await open('Zork Dashboard')));
if (process.env.SHOTS) await p.locator('.tape').evaluate((e) => e.scrollIntoView({ block: 'center' })).then(() => p.screenshot({ path: `${process.env.SHOTS}/pdp10-tape.png` }));
await p.getByRole('button', { name: '▶ Replay' }).click();
await until(/Replaying/, '.tape');
await say('s');
ok('typing takes over', await until(/You took over/, '.tape', 10000));
await p.getByRole('button', { name: 'Keep', exact: true }).click();
ok('it is kept', await until(/Kept as/, '.tape', 20000));
await b.close();
process.exit(bad ? 1 : 0);
