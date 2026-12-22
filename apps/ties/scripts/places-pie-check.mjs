// Headless check of the shelf, the places pie and the keyboard's ways in (apps/ties/WEBTOP.md,
// packages/cabinet/INPUT-PROFILES.md) against the dev server: a new visitor's outline has only
// this page's guide out; the toolbar's Places pressed and held shows at most eight items, the
// parts put away among them; choosing one brings its node out and into view, and its ✕ puts it
// away again; a side button and a right press on the background open the pie without the
// browser's own going back or menu; from the keyboard, Enter opens the pie, the arrows aim (two
// together between them) and what is current is spoken, Tab steps to a group, Enter opens it
// with its way back, Escape closes everything, and none of it is typed into the Sun; the mouse
// on the page moves by the arrow keys and clicks by Enter.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/places-pie-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const page = await browser.newPage({ viewport: { width: 1300, height: 1100 } });
// Pies tracked by position: the synthetic moves carry no movementX for a locked pie to follow.
await page.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
let failed = 0;
const ok = (what, cond) => {
	if (!cond) failed++;
	console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);
};
await page.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
await page.waitForSelector('.sparc .screens .stage canvas');
await page.waitForTimeout(6000);
await page.evaluate(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (m, t) {
		if (m?.type === 'key') globalThis.__sent.push(['key', m.code, m.down]);
		else if (m?.type === 'mouse') globalThis.__sent.push(['mouse', m.dx, m.dy]);
		else if (m?.type === 'button') globalThis.__sent.push(['button', m.n, m.down]);
		return post.call(this, m, t);
	};
});
const sent = () => page.evaluate(() => globalThis.__sent.splice(0));

const topNodes = () => page.evaluate(() => [...document.querySelectorAll('.sparc section.node')].filter((s) => !s.parentElement.closest('section.node')).map((s) => s.getAttribute('aria-label')));
ok('a new visitor\'s outline has only this page\'s guide out', JSON.stringify(await topNodes()) === JSON.stringify(['Guide: OpenBoot']));

const note = page.locator('.shelfnote');
ok('a line under the outline says what is put away and where it went', (await note.count()) === 1 && /\d+ more places are put away/.test(await note.textContent()) && (await note.locator('button.places').count()) === 1);

// By the pointer.
const btn = page.locator('.toolbar button.handle[aria-label^="Menu"]').first();
ok("the menu's pie is in the toolbar", (await btn.count()) === 1);
const b = await btn.boundingBox();
const cx = b.x + b.width / 2;
const cy = b.y + b.height / 2;
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.waitForTimeout(400);
const labels = await page.locator('.pie .label').allTextContents();
ok(`pressed and held, the places pie shows, at most eight (${labels.length})`, labels.length > 0 && labels.length <= 8);
ok(`plain short names, and the groups are there (${labels.join(' | ')})`, labels.some((l) => l.startsWith('Keyboard')) && labels.some((l) => l.startsWith('Advanced')) && !labels.some((l) => l.includes('＋') || l.length > 16));
const pick = page.locator('.pie .label', { hasText: 'Keyboard' });
const name = 'The Sun keyboard';
const pb = await pick.boundingBox();
await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2, { steps: 6 });
await page.waitForTimeout(150);
await page.mouse.up();
await page.waitForTimeout(1500);
const inView = await page.evaluate((n) => {
	const el = [...document.querySelectorAll('section.node')].find((s) => s.getAttribute('aria-label') === n);
	if (!el) return false;
	const r = el.getBoundingClientRect();
	return r.top >= -2 && r.top < innerHeight;
}, name);
ok(`chose ${name}: it is brought out, and its node is in view`, inView && (await topNodes()).includes(name));
await page.locator('section.node[aria-label="The Sun keyboard"] > .row button.away, section.node[aria-label="The Sun keyboard"] button.away').first().click();
await page.waitForTimeout(200);
ok('its ✕ puts it away again', !(await topNodes()).includes(name));
await page.mouse.move(1250, 1050);
await page.mouse.down({ button: 'right' });
await page.waitForTimeout(400);
ok('a right press on the background opens the pie', (await page.locator('.pie').count()) === 1);
await page.mouse.up({ button: 'right' });
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
const url = page.url();
await page.evaluate(() => document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 3, clientX: 400, clientY: 300 })));
await page.waitForTimeout(400);
ok('the back side button opens the pie at the pointer', (await page.locator('.pie').count()) === 1);
await page.keyboard.press('Escape');
ok('and the page stays where it is', page.url() === url);

// By the keyboard.
await sent();
await btn.focus();
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
ok('Enter on Places opens the pie, drawn at once', (await page.locator('.pie').count()) === 1);
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(100);
const east = await page.locator('.pie .label.current').allTextContents();
ok('the right arrow aims east, and it is spoken', east.length === 1 && (await page.locator('.pie .spoken').textContent()).startsWith(east[0]));
ok('and what it is shows beside the pie', (await page.locator('.pie .about').count()) === 1);
await page.keyboard.down('ArrowUp');
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(100);
const ne = await page.locator('.pie .label.current').allTextContents();
await page.keyboard.up('ArrowUp');
await page.keyboard.up('ArrowRight');
ok('up and right together aim north-east', ne.length === 1 && ne[0] !== east[0]);
let found = false;
for (let i = 0; i < 12 && !found; i++) {
	await page.keyboard.press('Tab');
	found = (await page.locator('.pie .label.current').allTextContents())[0]?.startsWith('Advanced');
}
ok('Tab steps round to Advanced', found);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
const more = await page.locator('.pie .label').allTextContents();
ok(`Enter opens it, with Back and its places put away (${more.join(' | ')})`, (await page.locator('.pie .title').textContent()) === 'Advanced' && more.includes('Back') && more.includes('Memory') && more.length <= 8);
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
ok('Escape closes it all', (await page.locator('.pie').count()) === 0);
ok('and none of it was typed into the Sun', (await sent()).length === 0);

// The whole outline at once, and back: in This page's submenu.
const pick2 = async (label) => {
	const l = await page.locator('.pie .label', { hasText: label }).first().boundingBox();
	await page.mouse.move(l.x + l.width / 2, l.y + l.height / 2, { steps: 5 });
	await page.waitForTimeout(100);
	await page.mouse.down();
	await page.mouse.up();
	await page.waitForTimeout(400);
};
await btn.focus();
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
await pick2('This page');
await pick2('Everything out');
const all = await topNodes();
ok(`Everything out brings the whole outline (${all.length} nodes), and the line goes`, all.length >= 12 && (await page.locator('.shelfnote').count()) === 0);
await btn.focus();
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
await pick2('This page');
await pick2('Back to the start');
ok('Back to the start puts it all away again', JSON.stringify(await topNodes()) === JSON.stringify(['Guide: OpenBoot']));

// A toolbar control's pie.
const slot = page.locator('[aria-label="The SPARCstation\'s toolbar"] [data-item][aria-label="Speed"]').first();
if (await slot.count()) {
	const sb = await slot.boundingBox();
	await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
	await page.mouse.down({ button: 'right' });
	await page.waitForTimeout(400);
	const tl = await page.locator('.pie .label').allTextContents();
	ok(`a right press on a toolbar control opens its pie (${tl.join(' | ')})`, tl.includes('Take out') && tl.includes('Move left') && tl.includes('Move right') && tl.includes('Find in the outline'));
	if (process.env.BAR_SHOT) await page.screenshot({ path: process.env.BAR_SHOT, clip: { x: Math.max(0, sb.x - 200), y: Math.max(0, sb.y - 170), width: 440, height: 360 } });
	const to = await page.locator('.pie .label', { hasText: 'Take out' }).boundingBox();
	await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 5 });
	await page.mouse.up({ button: 'right' });
	await page.waitForTimeout(300);
	ok('flicked down to Take out, it leaves the toolbar', (await slot.count()) === 0);
} else ok('the Speed control is in the toolbar to try its pie on', false);

// The row's pie: a right press on an outline row, and the Menu key on its title.
const guideRow = page.locator('section.node[aria-label="Guide: OpenBoot"] > .head');
const gr = await guideRow.boundingBox();
await page.mouse.move(gr.x + gr.width / 2, gr.y + gr.height / 2);
await page.mouse.down({ button: 'right' });
await page.waitForTimeout(400);
const rowLabels = await page.locator('.pie .label').allTextContents();
ok(`a right press on a row opens its pie (${rowLabels.join(' | ')})`, rowLabels.includes('Put away') && rowLabels.includes('Move up') && rowLabels.includes('Move down') && rowLabels.includes('A tab of its own'));
if (process.env.ROW_SHOT) await page.screenshot({ path: process.env.ROW_SHOT, clip: { x: gr.x + gr.width / 2 - 200, y: Math.max(0, gr.y - 170), width: 400, height: 360 } });
const put = await page.locator('.pie .label', { hasText: 'Put away' }).boundingBox();
await page.mouse.move(put.x + put.width / 2, put.y + put.height / 2, { steps: 5 });
await page.mouse.up({ button: 'right' });
await page.waitForTimeout(300);
ok('flicked left to Put away, the row is put away', !(await topNodes()).includes('Guide: OpenBoot'));
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('.sparc .screens .stage canvas');
await page.waitForTimeout(4000);
await page.evaluate(() => {
	const post = Worker.prototype.postMessage;
	globalThis.__sent = [];
	Worker.prototype.postMessage = function (m, t) {
		if (m?.type === 'key') globalThis.__sent.push(['key', m.code, m.down]);
		else if (m?.type === 'mouse') globalThis.__sent.push(['mouse', m.dx, m.dy]);
		else if (m?.type === 'button') globalThis.__sent.push(['button', m.n, m.down]);
		return post.call(this, m, t);
	};
});
ok('Preferences forgotten, the guide is out again', (await topNodes()).includes('Guide: OpenBoot'));
await page.locator('section.node[aria-label="Guide: OpenBoot"] > .head button.twisty').focus();
await page.keyboard.press('ContextMenu');
await page.waitForTimeout(300);
ok('the Menu key on a row\'s title opens its pie, drawn at once', (await page.locator('.pie .label', { hasText: 'Put away' }).count()) === 1);
await page.keyboard.press('Escape');
await page.waitForTimeout(200);

// The mouse on the page, from the keyboard.
await page.locator('.vmouse .body').focus();
await page.keyboard.press('ArrowRight');
await page.keyboard.press('Shift+ArrowDown');
await page.locator('.vmouse .b').first().focus();
await page.keyboard.press('Enter');
ok('the mouse on the page: arrows move it, Enter on a button clicks', JSON.stringify(await sent()) === JSON.stringify([['mouse', 8, 0], ['mouse', 0, 1], ['button', 0, true], ['button', 0, false]]));

await browser.close();
process.exit(failed ? 1 : 0);
