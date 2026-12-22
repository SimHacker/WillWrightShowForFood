// Headless check of recording and replaying Sketchpad: draw, constrain, solve, drag, and use the
// menus while it records; go on and spoil the drawing; replay, and see it end exactly as it did.
// Then again in a window of another size and on a slower computer, keep it as a snapshot and load it back, and take
// over in the middle of a replay.
//
//   BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/sketchpad-tape-check.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let bad = 0;
const ok = (what, good) => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`));
const b = await chromium.launch({ executablePath: exe, headless: true });
const p = await (await b.newContext({ viewport: { width: 1300, height: 1100 } })).newPage();
p.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
await p.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
await p.goto(`${BASE}/machine/applications/sketchpad/`);
await p.getByText('Nothing drawn yet').waitFor({ timeout: 20000 });
const shot = async (name) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
const at = async (x, y) => {
	const s = await p.locator('.screen iframe').boundingBox();
	return [s.x + x, s.y + y];
};
const move = async (x, y, steps = 4) => p.mouse.move(...(await at(x, y)), { steps });
const inFrame = (fn, arg) => p.frames().find((f) => f !== p.mainFrame() && f.url().startsWith('about:srcdoc')).evaluate(fn, arg);
const shape = () => inFrame(() => JSON.stringify([...app.drawing().things].map((t) => (t.a ? [t.a.x, t.a.y, t.b.x, t.b.y] : [t.x, t.y, t.size, t.angle]))));
const count = (title) => p.getByRole('region', { name: title }).locator('li').count();
const open = async (title) => {
	const twisty = p.locator('button.twisty', { has: p.locator('.title', { hasText: new RegExp(`^${title}$`) }) }).first();
	if ((await twisty.getAttribute('aria-expanded')) !== 'true') await twisty.click();
	return twisty;
};
const run = async (label) => (await p.locator('.tape button', { hasText: label }).click(), await p.evaluate(() => scrollTo(0, 0)));
const said = () => p.locator('.tape .note').first().innerText();
const until = (re, ms = 60000) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('.tape .note')?.textContent ?? ''), re.source, { timeout: ms }).then(() => true, () => false);
const draw = async (points) => {
	await p.keyboard.down('Meta');
	for (const [x, y] of points) (await move(x, y), await p.waitForTimeout(60), await p.mouse.down(), await p.waitForTimeout(40), await p.mouse.up(), await p.waitForTimeout(60));
	await p.keyboard.up('Meta');
};
await open('Record');
await p.evaluate(() => scrollTo(0, 0));

await move(80, 80);
await draw([[120, 120], [200, 140]]);
await p.waitForTimeout(300);
await run('Record');
ok('it records', await until(/Recording what you do/));
ok('and what was drawn already is still there', (await count('Lines')) === 1);
await move(90, 90);
await draw([[250, 200], [520, 230], [500, 480], [250, 200]]);
await move(385, 215);
await p.keyboard.press('h');
await p.keyboard.press('Shift+S'); // solve all the time
await move(500, 480);
await p.mouse.down();
await move(420, 420, 10);
await p.mouse.up();
await p.waitForTimeout(700);
// Two menu commands: misremember a line, recollect.
const member = async (dx, dy) => {
	const r = await p.getByRole('region', { name: 'Lines' }).locator('li button').first().boundingBox();
	const [x, y] = [r.x + 60, r.y + r.height / 2];
	await p.mouse.move(x, y);
	await p.mouse.down({ button: 'right' });
	await p.waitForTimeout(400);
	await p.mouse.move(x - 45, y + 45, { steps: 6 });
	await p.waitForTimeout(100);
	await p.mouse.up({ button: 'right' });
	await p.waitForTimeout(700);
	await p.mouse.move(x - 45 + dx, y + 45 + dy, { steps: 6 });
	await p.mouse.down();
	await p.mouse.up();
	await p.waitForTimeout(500);
};
await member(-45, 45);
await member(45, -45);
await p.getByRole('button', { name: 'Live Data', exact: true }).click();
await p.waitForTimeout(500);
await p.mouse.wheel(0, 0);
await move(600, 300);
await p.mouse.wheel(40, 25);
await p.waitForTimeout(400);
await p.getByRole('button', { name: 'Live Data', exact: true }).click();
await p.waitForTimeout(300);
await run('Stop recording');
ok(`it stops: ${await said()}`, await until(/Recorded/));
const made = await shape();
const events = Number((await said()).match(/, (\d+) for the machine/)?.[1]);
ok(`with everything drawn while it recorded: ${await count('Lines')} lines, ${await count('Constraints')} constraint, ${events} events`, (await count('Lines')) === 4 && (await count('Constraints')) === 1 && events > 60);
await shot('sketchpad-recorded');
await move(300, 300);
await p.keyboard.press('Shift+S');
await draw([[100, 400], [300, 500]]);
await p.waitForTimeout(300);
ok('drawing on changes it', (await shape()) !== made);

const replay = async (what) => {
	const t = Date.now();
	await run('Replay');
	await until(/Replaying/);
	await p.waitForTimeout(2500);
	await shot('sketchpad-replaying');
	ok(`${what}: ${await until(/^Replayed/)}, ${((Date.now() - t) / 1000).toFixed(1)} s, ${await said()}`, /exactly as it did/.test(await said()) && (await shape()) === made);
};
await replay('it replays');
ok('and the drawing from before can be put back', (await p.getByRole('button', { name: 'Put My Drawings Back' }).click(), await p.waitForTimeout(300), await shape()) !== made);
await p.setViewportSize({ width: 1000, height: 900 });
await p.waitForTimeout(300);
await replay('in a smaller window');
const cdp = await p.context().newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
await replay('on a computer six times slower');
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
await p.setViewportSize({ width: 1300, height: 1100 });

await run('Keep');
ok(`it is kept: ${await said()}`, await until(/Kept as/));
await p.reload();
await p.getByText('Nothing drawn yet').waitFor({ timeout: 20000 });
await open('Record');
if (!(await p.locator('.title', { hasText: /^Snapshots$/ }).count())) await p.evaluate(() => (localStorage.setItem('shelf:sketchpad', JSON.stringify({ 'sketchpad-snaps': true })), location.reload()));
await p.waitForTimeout(3000);
await open('Record');
await open('Snapshots');
await p.getByRole('button', { name: 'Load', exact: true }).click();
ok(`and comes back with its recording: ${await said()}`, await until(/has a recording/));
await replay('which replays');

await run('Replay');
await until(/Replaying/);
await p.waitForTimeout(1500);
await p.evaluate(() => scrollTo(0, 0));
await move(150, 450);
await p.mouse.down();
await p.mouse.up();
ok(`a press takes over: ${await said()}`, await until(/You took over/, 3000));
const lines = await count('Lines');
await draw([[100, 500], [160, 540]]);
await p.waitForTimeout(400);
ok('and it is the person’s to draw in', (await count('Lines')) === lines + 1);
await b.close();
console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exit(bad ? 1 : 0);
