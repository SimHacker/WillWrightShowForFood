// Headless check of recording and replaying on the Apple page: record keys and a change to the
// page, stop, go on, then replay, and see the machine and the page do it again, the machine end
// as it did, and the page go back to how it was.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/apple-tape-check.mjs
import { homedir } from 'node:os';
import { bringOut } from './bring-out.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const PAGE = process.env.PAGE ?? '/machine/systems/apple-dos-3-3/';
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
const run = async (label) => p.locator('.tape button', { hasText: label }).click();
const canvas = () => p.locator('canvas').first();
const say = async (line) => {
	await canvas().click();
	await p.keyboard.type(`${line}\n`, { delay: 60 });
	await p.waitForTimeout(1200);
};
const shot = async (name) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
await p.waitForSelector('canvas');
await p.waitForTimeout(6000);
await bringOut(p, 'Record');
await bringOut(p, 'Sound');
await title('Sound').click();
ok('the sound node is shut', !(await open('Sound')));
await run('Record');
ok('it records', await until(/Recording what you do/, '.tape'));
await say('PRINT 6*7');
await title('Sound').click();
await say('FOR I=1 TO 9:PRINT I*I;" ";:NEXT');
await p.locator('.tape button', { hasText: 'Stop recording' }).click();
ok('it stops', await until(/Recorded\. In hand/, '.tape', 20000));
console.log(`      ${await said()}`);
await title('Sound').click();
await say('HOME');
await run('Replay');
ok('it replays', await until(/Replaying/, '.tape'));
ok('the sound node opens by itself', await p.waitForFunction(() => [...document.querySelectorAll('button.twisty')].some((b) => b.querySelector('.title')?.textContent.trim() === 'Sound' && b.getAttribute('aria-expanded') === 'true'), null, { timeout: 30000 }).then(() => true, () => false));
ok('the machine ends exactly as it did', await until(/ended exactly as it did/, '.tape', 60000));
console.log(`      ${await said()}`);
ok('the sound node is shut again', !(await open('Sound')));
await shot('apple-tape');
await run('Replay');
await until(/Replaying/, '.tape');
await say('PRINT 1');
ok('typing takes over', await until(/You took over/, '.tape', 10000));
await run('Record');
await until(/Recording what you do/, '.tape');
await say('PRINT 2');
await p.locator('button[aria-label="Reboot"]').first().click();
ok('a reboot ends the recording and keeps it', await until(/Recorded\. In hand/, '.tape', 10000));
if (process.env.DISK) {
	await p.waitForTimeout(8000);
	await bringOut(p, 'Disks');
	await run('Record');
	await until(/Recording what you do/, '.tape');
	await p.locator('input[type="file"]').first().setInputFiles(process.env.DISK);
	await say('CATALOG');
	await p.locator('button[aria-label="Ctrl-Reset"]').first().click();
	await say('PRINT 3');
	await p.waitForTimeout(4000);
	await p.locator('.tape button', { hasText: 'Stop recording' }).click();
	await until(/Recorded\. In hand/, '.tape', 20000);
	console.log(`      ${await said()}`);
	await shot('apple-tape-disk');
	await run('Replay');
	ok('with a disk put in and Reset, it ends exactly as it did', await until(/ended exactly as it did/, '.tape', 60000));
	await shot('apple-tape-disk-replayed');
}
await run('Keep');
ok('it is kept', await until(/Kept as/, '.tape', 20000));
await b.close();
process.exit(bad ? 1 : 0);
