// Headless check of the object browser and the Lisp duel, against the dev server or a live site:
// MacLisp's globals and GC roots with a value typed in; a second Lisp summoned on TTY 1; each
// Lisp's place in the menu kept while the other is looked at; spells, read back out of memory.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/lisps-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const PAGE = process.env.PAGE ?? '/machine/languages/maclisp/';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let bad = 0;
const ok = (what, good) => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`));
const b = await chromium.launch({ executablePath: exe, headless: true });
const p = await (await b.newContext({ viewport: { width: 1300, height: 1500 } })).newPage();
p.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
await p.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
await p.goto(BASE + PAGE);
const until = (re, sel = 'body', ms = 60000) =>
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
await bringOut('Lisp Data', /inside/i);
await bringOut('Lisp Duel', /program/i);
ok('the console’s MacLisp is found', await until(/GUEST LISP: MacLisp on the console/));
ok('its bases are read', await until(/IBASE\s*10\.\s*BASE\s*10\./, '.objects'));
await p.locator('.term .paper input').first().focus();
await p.keyboard.type("(setq spell '(abra (cadabra . 3) 4.5))\n", { delay: 15 });
const find = p.getByLabel('Find a global by name');
await find.fill('SPELL');
ok('a value typed in shows', await until(/SPELL\s*LIST\s*\(ABRA \(CADABRA \. 3\.\) 4\.5\)/, '.globals'));
await p.locator('.globals button', { hasText: /SPELL$/ }).click();
await p.locator('.globals button', { hasText: 'value' }).click();
ok('and opens', await until(/1\s*LIST\s*\(CADABRA \. 3\.\)/, '.globals'));
for (const root of ['The stack', 'Bindings', 'Obarrays', 'Interrupt functions']) ok(`root: ${root}`, (await p.locator('.roots button', { hasText: root }).count()) === 1);
await p.locator('.roots button', { hasText: 'The stack' }).click();
ok('the stack opens', await until(/return to \d+/, '.roots'));
if (process.env.SHOTS) await p.locator('.objects').screenshot({ path: `${process.env.SHOTS}/lisps.png` });

await p.getByRole('button', { name: /Summon a second Lisp/ }).click();
const [guest, merlin] = [p.getByRole('region', { name: 'GUEST' }), p.getByRole('region', { name: 'MERLIN' })];
const cast = async (side, name) => side.getByRole('button', { name, exact: true }).click({ timeout: 120000 });
const reads = async (side, re) => {
	for (let i = 0; i < 60; i++) {
		if (re.test(await side.innerText())) return true;
		await p.waitForTimeout(250);
	}
	return console.log(await side.innerText()), false;
};
await p.getByRole('button', { name: /they take turns/ }).isEnabled();
await cast(guest, 'Octal ears');
ok('GUEST puts MERLIN in octal', await reads(merlin, /IBASE\s*8\s*you type 10, it reads eight/));
ok('and is not itself', await reads(guest, /IBASE\s*10\b/));
await cast(merlin, '(setq ibase 10 base 10)');
await p.waitForTimeout(4000);
ok('10 without a point does not lift it', await reads(merlin, /IBASE\s*8\b/));
await cast(merlin, '(setq ibase 10. base 10.)');
ok('10. does', await reads(merlin, /IBASE\s*10\b/));
await cast(merlin, 'Roman tongue');
ok('MERLIN makes GUEST Roman', await reads(guest, /BASE\s*ROMAN\s*ten prints as X/));
await cast(guest, '(+ 10 10)');
ok('GUEST says twenty as XX', await until(/\(\+ 10 10\)\s*XX/, '.console'));

const menu = p.locator('label.which select');
const merlinJob = await menu.locator('option', { hasText: 'MERLIN' }).getAttribute('value');
const guestJob = await menu.locator('option', { hasText: 'GUEST' }).getAttribute('value');
await menu.selectOption(merlinJob);
ok('MERLIN has a search of its own', await find.inputValue().then((v) => v === '', () => false) || (await p.waitForTimeout(1500), (await find.inputValue()) === ''));
await menu.selectOption(guestJob);
await p.waitForTimeout(1500);
ok('GUEST is as it was left', (await find.inputValue()) === 'SPELL' && (await until(/1\s*LIST\s*\(CADABRA/, '.globals', 5000)));

await cast(guest, '(setq ibase 10. base 10.)');
await reads(guest, /ten prints as 10/);
await p.getByRole('button', { name: /they take turns/ }).click();
ok('the duel runs to its end', await until(/Babel[\s\S]*they take turns|they take turns[\s\S]*Babel on/, 'body', 90000));
ok('and leaves both in decimal', (await reads(guest, /IBASE\s*10\b[\s\S]*BASE\s*10\b/)) && (await reads(merlin, /IBASE\s*10\b[\s\S]*BASE\s*10\b/)));
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/duel.png`, fullPage: true });
await b.close();
process.exit(bad ? 1 : 0);
