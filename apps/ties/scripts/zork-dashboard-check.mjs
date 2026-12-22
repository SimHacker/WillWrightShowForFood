// Headless check of the Zork Dashboard and MDL's globals and roots against the dev server or a live site: play
// to the troll room on the page's KA10, and compare what the panels read out of memory with what
// Zork printed; then kill the troll, and see TROLL-FLAG change.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/zork-dashboard-check.mjs
import { homedir } from 'node:os';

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
async function bringOut(title, group) {
	const twisty = p.locator('button.twisty', { has: p.locator('.title', { hasText: title }) });
	const pick = async (label) => {
		const at = await p.locator('.pie .label', { hasText: label }).first().boundingBox();
		if (!at) throw new Error(`no ${label} in the pie: ${(await p.locator('.pie .label').allTextContents()).join(' | ')}`);
		await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
		await p.waitForTimeout(500);
	};
	if (!(await twisty.count())) {
		await p.locator('button.places:visible').first().click();
		await p.waitForTimeout(500);
		if (!(await p.locator('.pie .label', { hasText: title }).count())) await pick(group);
		await pick(title);
	}
	if ((await twisty.getAttribute('aria-expanded')) !== 'true') await twisty.click();
}
ok('Zork starts', await until(/West of House/));
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/zork-start.png` });
await bringOut('Zork Dashboard', /program/i);
await bringOut('Lisp Data', /inside/i);
ok('the dashboard finds you at West of House', await until(/West of House\s*WHOUS/, '.zork'));
await p.locator('.term .paper input').first().focus();
const say = async (line, room) => {
	await p.keyboard.type(`${line}\n`, { delay: 15 });
	if (room) ok(`${line}: ${room}`, await until(new RegExp(room), '.zork'));
	else await p.waitForTimeout(1500);
};
await say('n', 'North of House');
await say('e', 'Behind House');
await say('open window');
await say('enter', 'Kitchen');
await say('w', 'Living Room');
for (const c of ['take lamp', 'take sword', 'move rug', 'open trap door', 'turn on lamp']) await say(c);
ok('you have the sword and the lamp', await until(/cretin, you.*sword.*lamp/, '.zork'));
await say('down', 'Cellar');
await say('e', 'MTROL');
ok('the troll is on guard and TROLL-FLAG is false', /on guard|fighting/.test(await text('.troll')) && /<>/.test(await text('.troll')) && /agree/.test(await text('.troll')));
await p.getByLabel('Find a global by name').fill('TROLL-FLAG');
ok('the browser has TROLL-FLAG', await until(/TROLL-FLAG\s*FALSE\s*<>/, '.globals'));
await p.getByLabel('Find a global by name').fill('VILLAINS');
await p.locator('.globals button', { hasText: 'VILLAINS' }).click();
ok('VILLAINS opens on the troll', await until(/1\s*OBJECT[\s\S]*troll/, '.globals'));
await p.locator('.roots button', { hasText: 'The stack' }).click();
ok('the stack has the reader waiting for a line', await until(/READST[\s\S]*RDCOM/, '.roots'));
if (process.env.SHOTS) await p.locator('.troll').evaluate((e) => e.scrollIntoView()).then(() => p.screenshot({ path: `${process.env.SHOTS}/zork-troll.png` }));
await p.getByLabel('Find a global by name').fill('TROLL-FLAG');
let gone = false;
for (let i = 0; i < 12 && !gone; i++) {
	await say('kill troll with sword');
	gone = /^the troll\s*(gone|out cold)/i.test(await text('.troll'));
	if (!/Troll Room/.test(await text('.zork'))) break;
}
// The fight is dice: losing it is Zork, not a fault here.
if (gone) {
	ok('the troll is beaten, and TROLL-FLAG is true', /\bT\b/.test(await text('.troll')) && /agree/.test(await text('.troll')));
	ok('the browser saw it change', await until(/TROLL-FLAG\s*ATOM\s*T/, '.globals'));
} else console.log('      the troll won this time');
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/zork-after.png` });
await b.close();
process.exit(bad ? 1 : 0);
