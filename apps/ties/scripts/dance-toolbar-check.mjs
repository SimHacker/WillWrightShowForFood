// Headless check that a new visitor's toolbar has DANCE and the dice on each machine that dances,
// with the dance's own panel still put away in Places and the music off; and that a credit pinned
// from About stays on the toolbar when About is put away.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5173 node apps/ties/scripts/dance-toolbar-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const PAGES = { 'pdp10': '/machine/games/zork/', 'pdp7': '/machine/applications/pixie-symelec/', 'apple': '/machine/systems/apple-dos-3-3/' };
let bad = 0;
const ok = (what, good) => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`));
const b = await chromium.launch({ executablePath: exe, headless: true });
for (const [name, path] of Object.entries(PAGES)) {
	const p = await (await b.newContext({ viewport: { width: 1300, height: 1300 } })).newPage();
	p.on('pageerror', (e) => ok(`${name}: page error: ${e.message}`, false));
	await p.goto(BASE + path);
	const bar = p.getByRole('toolbar').first();
	const play = bar.getByRole('button', { name: 'Play the dance', exact: true });
	ok(`${name}: DANCE is on the toolbar, and off`, await play.waitFor({ timeout: 60000 }).then(async () => (await play.getAttribute('aria-pressed')) === 'false', () => false));
	const die = bar.getByRole('button', { name: 'Jiggle', exact: true });
	ok(`${name}: so are the dice`, await die.waitFor({ timeout: 30000 }).then(() => true, () => false));
	ok(`${name}: the dance's panel is still put away`, !(await p.locator('.title', { hasText: /bus dance|^Dance$/i }).count()));
	await die.click();
	await play.click();
	const stop = bar.getByRole('button', { name: 'Stop the dance', exact: true });
	ok(`${name}: DANCE starts it`, await stop.waitFor({ timeout: 5000 }).then(() => true, () => false));
	if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/dance-${name}.png` });
	await stop.click();
	ok(`${name}: and stops it`, await play.waitFor({ timeout: 5000 }).then(() => true, () => false));
	await p.context().close();
}
/** With a control pinned and its panel off the outline, is it on the toolbar? @param {string} name @param {string} path @param {string} pin @param {string} label @param {string} panel @param {string} title */
async function behind(name, path, pin, label, panel, title) {
	const c = await b.newContext({ viewport: { width: 1300, height: 1300 } });
	await c.addInitScript(([key, id]) => localStorage.getItem(key) ?? localStorage.setItem(key, JSON.stringify({ [id]: { on: true, at: 50 } })), [`toolbar-${name}`, pin]);
	const p = await c.newPage();
	p.on('pageerror', (e) => ok(`${name}: page error: ${e.message}`, false));
	await p.goto(BASE + path);
	await p.getByRole('button', { name: 'Play the dance', exact: true }).first().waitFor({ timeout: 60000 });
	await p.waitForTimeout(3000);
	const away = p.getByRole('button', { name: `Put ${title} away`, exact: true });
	if (await away.count()) await away.first().click();
	await p.waitForTimeout(500);
	const gone = !(await p.locator(`[data-outline="${panel}"]`).count());
	const there = await p.locator(`[aria-label^="Move ${label}:"]`).count();
	ok(`${name}: ${label}, pinned, is on the toolbar with ${title} put away`, gone && there > 0);
	if (!gone || !there) console.log({ gone, there });
	await c.close();
}
await behind('pdp10', PAGES.pdp10, 'about-about', 'About Machine Room', 'pdp10-about', 'About Machine Room');
await behind('pdp7', PAGES.pdp7, 'about-about', 'About Machine Room', 'pdp7-about', 'About Machine Room');
await behind('apple', PAGES.apple, 'about-about', 'About Machine Room', 'apple-about', 'About Machine Room');
await behind('apple', '/machine/games/infocom/zork/', 'angel-on', 'The screen angel', 'apple-angel', 'Screen angel: what the game wants');
await b.close();
process.exit(bad ? 1 : 0);
