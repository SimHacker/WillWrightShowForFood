// Headless check of Zork's map: walk to the troll room, partly by typing and partly by the map's own
// buttons, and compare the rooms drawn with the rooms walked through; then show the rest, and move
// a room.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/zork-map-check.mjs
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
await bringOut("Zork's map", /program/i);
const drawn = () => p.locator('.zork-map .room').evaluateAll((all) => all.map((e) => e.getAttribute('data-room')).sort().join(' '));
const at = (id) => p.waitForSelector(`.zork-map .room.here[data-room="${id}"]`, { state: 'attached', timeout: 30000 }).then(() => true, () => false);
const gate = () => p.locator('.zork-map .gate.door:not(.shut)').count();
const walked = new Set(['WHOUS']);
const came = async (how, id) => {
	const there = await at(id);
	walked.add(id);
	const want = [...walked].sort().join(' '), have = await drawn();
	ok(`${how}: at ${id}, and ${walked.size} rooms drawn${have === want ? '' : ` (wanted ${want}; drew ${have})`}`, there && have === want);
};
const say = async (line) => {
	await p.locator('.term .paper input').first().focus();
	await p.keyboard.type(`${line}\n`, { delay: 15 });
	await p.waitForTimeout(1500);
};
const press = (way) => p.locator('.zork-map .ways').getByRole('button', { name: way, exact: true }).click();
await came('the start', 'WHOUS');
await press('north');
await came('the map\'s north', 'NHOUS');
await press('east');
await came('the map\'s east', 'EHOUS');
await say('open window');
await say('enter');
await came('enter', 'KITCH');
ok('the kitchen window is drawn open', (await gate()) === 1);
await say('w');
await came('w', 'LROOM');
for (const c of ['take lamp', 'take sword', 'move rug', 'open trap door', 'turn on lamp']) await say(c);
await say('down');
await came('down', 'CELLA');
ok('the trap door is drawn shut behind you', (await p.locator('.zork-map .gate.door.shut').count()) === 1);
await say('e');
await came('e', 'MTROL');
ok('the troll\'s ways ask TROLL-FLAG: no', /TROLL-FLAG\): no/.test(await text('.zork-map .about')));
if (process.env.SHOTS) await p.locator('.zork-map').screenshot({ path: `${process.env.SHOTS}/zork-map-found.png` });
await p.getByLabel('Show everything').check();
ok('all 196 rooms', (await p.locator('.zork-map .room').count()) === 196);
await p.getByRole('button', { name: 'Whole map' }).click();
await p.waitForTimeout(300);
if (process.env.SHOTS) await p.locator('.zork-map').screenshot({ path: `${process.env.SHOTS}/zork-map-all.png` });
await p.getByLabel('Show everything').uncheck();
ok('and back to the ones you found', (await p.locator('.zork-map .room').count()) === walked.size);
await p.getByRole('button', { name: 'Find me' }).click();
await p.getByLabel('Move rooms').check();
const spot = () => p.locator('.zork-map .room.here').getAttribute('transform');
const before = await spot(), box = await p.locator('.zork-map .room.here').boundingBox();
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await p.mouse.down();
await p.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2 + 60, { steps: 6 });
await p.mouse.up();
const after = await spot();
ok('a room moves', after !== before);
ok('the move is kept in this browser', /MTROL/.test(await p.evaluate(() => localStorage.getItem('zork-map') ?? '')));
await p.getByRole('button', { name: 'Put them back' }).click();
ok('and can be put back', (await spot()) === before);
await b.close();
process.exit(bad ? 1 : 0);
