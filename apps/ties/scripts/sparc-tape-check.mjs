// Headless check of recording and replaying on the SPARCstation's page, on the OpenWindows desktop:
// record the mouse, a menu, keys and a change to the page, then replay, and see the machine end as
// it did, screen and all, and the page go back to how it was.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/sparc-tape-check.mjs
import { homedir } from 'node:os';
import { bringOut } from './bring-out.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const PAGE = process.env.PAGE ?? '/machine/systems/news-workstation/desktop/';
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
const canvas = () => p.locator('.sparc .screens .stage canvas').first();
await p.waitForSelector('.sparc .screens .stage canvas');
await p.waitForTimeout(Number(process.env.WAIT ?? 30000));
await bringOut(p, 'Record');
await bringOut(p, 'Disk');
await title('Disk').click();
ok('the disk is shut', !(await open('Disk')));
await p.getByRole('checkbox', { name: 'A click locks the pointer' }).first().uncheck().catch(() => {});
await p.locator('.tape button', { hasText: 'Record' }).click();
ok('it records', await until(/Recording what you do/, '.tape', 40000));
await canvas().scrollIntoViewIfNeeded();
const box = await canvas().boundingBox();
const at = (x, y) => [box.x + box.width * x, box.y + box.height * y];
await p.mouse.move(...at(0.3, 0.3), { steps: 5 });
await p.mouse.move(...at(0.85, 0.6), { steps: 10 });
await p.waitForTimeout(1500);
await p.mouse.down({ button: 'right' });
await p.waitForTimeout(1200);
await p.mouse.up({ button: 'right' });
await p.waitForTimeout(1000);
await title('Disk').click();
await canvas().focus();
await p.mouse.move(...at(0.6, 0.4), { steps: 10 });
await p.keyboard.type('ls', { delay: 80 });
await p.waitForTimeout(2000);
await p.locator('.tape button', { hasText: 'Stop recording' }).click();
ok('it stops', await until(/Recorded\. In hand/, '.tape', 20000));
console.log(`      ${await said()}`);
await canvas().scrollIntoViewIfNeeded();
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/sparc-tape.png` });
await title('Disk').click();
await p.locator('.tape button', { hasText: 'Replay' }).click();
ok('it replays', await until(/Replaying/, '.tape'));
ok('the disk opens by itself', await p.waitForFunction(() => [...document.querySelectorAll('button.twisty')].some((b) => b.querySelector('.title')?.textContent.trim() === 'Disk' && b.getAttribute('aria-expanded') === 'true'), null, { timeout: 60000 }).then(() => true, () => false));
const ended = await until(/ended exactly as it did|did not end|yours from here/, '.tape', 120000);
console.log(`      ${await said()}`);
ok('the machine ends exactly as it did', ended && /ended exactly/.test(await said()));
ok('the disk is shut again', !(await open('Disk')));
if (process.env.SHOTS) await canvas().scrollIntoViewIfNeeded().then(() => p.screenshot({ path: `${process.env.SHOTS}/sparc-tape-after.png` }));
await b.close();
process.exit(bad ? 1 : 0);
