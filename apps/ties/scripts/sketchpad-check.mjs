// Headless check of Sketchpad with its live data (/machine/applications/sketchpad/): lines drawn with the mouse
// show up in the list and the map, a constraint shows and solves, a dragged point's numbers follow,
// a number typed in moves the point, nothing in the panel moves when things are picked, the pie
// menus act on what was pressed in the list and in the drawing, and a file saved and opened again gives the same drawing.
//
//   BASE=http://localhost:5173 SHOTS=/tmp node apps/ties/scripts/sketchpad-check.mjs
import { homedir } from 'node:os';
import { readFileSync } from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
let bad = 0;
const ok = (what, good) => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what}`));
const b = await chromium.launch({ executablePath: exe, headless: true });
const p = await (await b.newContext({ viewport: { width: 1300, height: 850 }, acceptDownloads: true })).newPage();
p.on('pageerror', (e) => ok(`page error: ${e.message}`, false));
await p.goto(`${BASE}/machine/sketchpad/`);
await p.getByText('Nothing drawn yet').waitFor({ timeout: 20000 });
ok('the old address goes to the catalog\'s', p.url().includes('/machine/applications/sketchpad'));
const box = await p.locator('.screen iframe').boundingBox();
const at = (x, y) => [box.x + x, box.y + y];
const count = (title) => p.getByRole('region', { name: title }).locator('li').count();
await p.mouse.click(...at(80, 80));
await p.keyboard.down('Meta');
for (const [x, y] of [[250, 200], [520, 230], [500, 480], [250, 200]]) (await p.mouse.move(...at(x, y), { steps: 4 }), await p.waitForTimeout(80), await p.mouse.down(), await p.waitForTimeout(60), await p.mouse.up(), await p.waitForTimeout(80));
await p.keyboard.up('Meta');
await p.waitForTimeout(400);
ok('three lines drawn are three lines listed', (await count('Lines')) === 3);
ok('and share three points', (await count('Points')) === 3);
await p.mouse.move(...at(385, 215), { steps: 3 });
await p.keyboard.press('h');
await p.waitForTimeout(400);
ok('H on a line lists a constraint', (await count('Constraints')) === 1);
const off = () => p.getByRole('region', { name: 'Constraints' }).locator('li').innerText();
const was = await off();
await p.keyboard.down('Space');
await p.waitForTimeout(1500);
await p.keyboard.up('Space');
await p.waitForTimeout(300);
ok(`solving satisfies it (${was} → ${await off()})`, !/off by 0$/.test(was) && /off by 0$/.test(await off()));
const rows = () => p.getByRole('region', { name: 'Points' }).locator('li').allInnerTexts();
const r0 = await rows();
await p.mouse.move(...at(500, 480), { steps: 3 });
await p.mouse.down();
await p.mouse.move(...at(420, 560), { steps: 8 });
await p.waitForTimeout(150);
const mid = await rows();
await p.mouse.up();
ok('a point’s numbers follow while it is dragged', mid.join() !== r0.join());
await p.getByRole('region', { name: 'Points' }).locator('li button').first().click();
await p.locator('.details input').first().fill('33');
await p.locator('.details input').first().press('Enter');
await p.waitForTimeout(300);
ok('a number typed in moves the point', (await rows())[0].includes('33.0,'));
// Where every part of the panel is, whatever is picked.
const places = () => p.evaluate(() => JSON.stringify([...document.querySelectorAll('.data .bar, .mapbox, .list, .details')].map((e) => Object.values(e.getBoundingClientRect().toJSON()))));
const before = await places();
const moved = [];
for (const title of ['Lines', 'Points', 'Constraints']) {
	await p.getByRole('region', { name: title }).locator('li button').first().click();
	await p.waitForTimeout(150);
	if ((await places()) !== before) moved.push(title);
}
ok(`nothing in the panel moves when things are picked ${moved}`, !moved.length);
/** Right press at a place, move that way, let go. */
const pieUp = async (x, y, dx, dy, shot) => {
	await p.mouse.move(x, y);
	await p.mouse.down({ button: 'right' });
	await p.waitForTimeout(500);
	if (shot && process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${shot}.png` });
	await p.mouse.move(x + dx, y + dy, { steps: 6 });
	await p.waitForTimeout(100);
	await p.mouse.up({ button: 'right' });
	await p.waitForTimeout(300);
};
const row = await p.getByRole('region', { name: 'Lines' }).locator('li button').first().boundingBox();
await pieUp(row.x + 60, row.y + row.height / 2, 45, 45, 'pie-list');
ok('a pie on a line in the list fixes its length', (await count('Constraints')) === 2);
const [lx, ly] = await (async () => {
	await p.locator('.data .row:has(b.line)').nth(1).hover();
	await p.waitForTimeout(200);
	const c = await p.locator('.over circle.line').first().boundingBox();
	return [c.x + c.width / 2, c.y + c.height / 2];
})();
await pieUp(lx, ly, 45, 45, 'pie-drawing');
ok('and on a line in the drawing', (await count('Constraints')) === 3);
ok('with nothing dragged or drawn by it', (await count('Lines')) === 3 && (await count('Points')) === 3);
await pieUp(lx, ly, 0, -60);
ok('up selects', (await p.locator('.row.chosen').count()) === 1);
await pieUp(...at(60, 520), 0, -60, 'pie-root');
ok('the background has one too, and no menu is left up', (await p.locator('.row.chosen').count()) === 1 && (await count('Lines')) === 3);
const con = await p.getByRole('region', { name: 'Constraints' }).locator('li button').first().boundingBox();
await pieUp(con.x + 60, con.y + con.height / 2, 0, 60);
await p.waitForTimeout(300);
ok('down deletes a constraint', (await count('Constraints')) === 2);
// Remember two of the three lines as one thing, and dismember it again.
const inFrame = (fn, arg) => p.frames().find((f) => f !== p.mainFrame() && f.url().startsWith('about:srcdoc')).evaluate(fn, arg);
const shape = () => inFrame(() => JSON.stringify([...app.drawing().things].filter((t) => t.a).map((t) => [t.a, t.b].map((h) => `${Math.round(h.x)},${Math.round(h.y)}`).sort().join(' ')).sort()));
/** A thing's Members menu, from its row, then that way. */
const memberPie = async (title, dx, dy, shot, which) => {
	const r = await p.getByRole('region', { name: title }).locator('li button').first().boundingBox();
	const [x, y] = [r.x + 60, r.y + r.height / 2];
	await pieUp(x, y, -45, 45);
	await p.waitForTimeout(400);
	if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${shot}.png` });
	await p.mouse.move(x - 45 + dx, y + 45 + dy, { steps: 6 });
	if (which) {
		await p.mouse.down();
		await p.mouse.up();
		await p.waitForTimeout(500);
		if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${shot}-which.png` });
		await p.mouse.move(x - 45 + dx + which[0], y + 45 + dy + which[1], { steps: 6 });
	}
	await p.mouse.down();
	await p.mouse.up();
	await p.waitForTimeout(500); // the pie keeps a stray click from the page for 400 ms
};
const lineRows = p.getByRole('region', { name: 'Lines' }).locator('li button');
for (let i = 0; i < 2; i++) if (!(await lineRows.nth(i).evaluate((e) => e.classList.contains('chosen')))) await lineRows.nth(i).click({ modifiers: ['Meta'] });
if (await lineRows.nth(2).evaluate((e) => e.classList.contains('chosen'))) await lineRows.nth(2).click({ modifiers: ['Meta'] });
const whole = await shape();
await memberPie('Lines', 0, -60, 'pie-members', [0, -60]); // in drawing 2
ok('remember makes two lines an instance', (await count('Lines')) === 1 && (await count('Instances')) === 1);
ok('joined to the third at both ends', await inFrame(() => { const [i, l] = ['master', 'isGuide'].map((k) => [...app.drawing().things].find((t) => k in t)); return [l.a, l.b].every((h) => [...i.attachers].includes(h)); }));
// Turn and Resize show what they would do on the instance itself, notch by notch, and cancelling puts it back.
{
	const posed = () => inFrame(() => { const i = [...app.drawing().things].find((t) => 'master' in t); return [(i.angle * 180) / Math.PI, i.size, ...[...i.attachers].flatMap((h) => [h.x, h.y])]; });
	const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
	const turned = (a, b) => Math.round((((b[0] - a[0]) % 360) + 540) % 360) - 180;
	const r = await p.getByRole('region', { name: 'Instances' }).locator('li button').first().boundingBox();
	const [x, y] = [r.x + 60, r.y + r.height / 2];
	/** Its submenu at (dx, dy), then the pointer out `d` that way. */
	const openAt = async (dx, dy) => (await pieUp(x, y, dx, dy), await p.waitForTimeout(400));
	const out = async (dx, dy, deg, d) => (await p.mouse.move(x + dx + d * Math.sin((deg * Math.PI) / 180), y + dy - d * Math.cos((deg * Math.PI) / 180), { steps: 5 }), await p.waitForTimeout(80), posed());
	const shotOf = async (name) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
	const w0 = await posed();
	await openAt(60, 0);
	const one = await out(60, 0, 252, 80);
	const two = await out(60, 0, 252, 170);
	await shotOf('pie-turn');
	const flip = await out(60, 0, 180, 76);
	ok(`turn shows each notch as it is pulled (${[one, two, flip].map((q) => turned(w0, q))})`, turned(w0, one) === 45 && turned(w0, two) > 45 && turned(w0, two) % 45 === 0 && Math.abs(turned(w0, flip)) === 180);
	await p.keyboard.press('Escape');
	await p.waitForTimeout(500);
	ok('and cancelling puts it all back', same(w0, await posed()));
	await openAt(45, 45);
	const big = await out(45, 45, 0, 170);
	await shotOf('pie-resize');
	const near = [];
	for (const d of [30, 33, 36, 140, 143]) near.push((await out(45, 45, 0, d))[1] / w0[1]);
	ok(`bigger grows with every few pixels (${near.map((v) => v.toFixed(3))})`, near.every((v, i) => v > (near[i - 1] ?? 1)));
	const small = await out(45, 45, 180, 76);
	const twice = [];
	for (const d of [80, 170, 215]) twice.push((await out(45, 45, 90, d))[1] / w0[1]);
	ok(`double goes by doubling (${twice})`, twice.every((v) => Math.abs(Math.log2(v) - Math.round(Math.log2(v))) < 1e-9) && twice[2] > twice[0]);
	ok(`bigger and smaller pull out (${[big, small].map((q) => (q[1] / w0[1]).toFixed(2))})`, big[1] > w0[1] * 1.3 && small[1] < w0[1]);
	await out(45, 45, 0, 76);
	const kept = await posed();
	await p.mouse.down();
	await p.mouse.up();
	await p.waitForTimeout(500);
	ok('choosing keeps what is shown', same(kept, await posed()) && kept[1] > w0[1]);
	await openAt(45, 45);
	await out(45, 45, 180, 76);
	await p.mouse.down();
	await p.mouse.up();
	await p.waitForTimeout(500);
	ok('and smaller by as much undoes it', Math.abs((await posed())[1] / w0[1] - 1) < 0.08);
	await inFrame((v) => { const i = [...app.drawing().things].find((t) => 'master' in t); i.size = v[1]; [...i.attachers].forEach((h, k) => Object.assign(h, { x: v[2 + 2 * k], y: v[3 + 2 * k] })); }, w0);
}
await memberPie('Instances', 0, -60, 'pie-members-instance', [45, -45]); // in drawing 3
ok('an instance can be remembered too, and is still joined', await inFrame(() => { const [i, l] = ['master', 'isGuide'].map((k) => [...app.drawing().things].find((t) => k in t)); const inner = [...i.master.things][0]; return !!inner.master && [...i.master.constraints.constraints].length === 2 && [l.a, l.b].every((h) => [...i.attachers].includes(h)); }));
await memberPie('Instances', 0, 60, 'pie-members-instance');
await memberPie('Instances', 0, 60, 'pie-members-instance');
ok('and dismember, twice, gives the same three lines back', (await count('Lines')) === 3 && (await count('Instances')) === 0 && (await shape()) === whole);
const offBy = async () => Number((await p.getByRole('region', { name: 'Constraints' }).locator('.count').innerText()).match(/off by ([\d.]+)/)[1]);
await memberPie('Lines', -45, 45, 'pie-members');
const astray = await offBy();
await memberPie('Lines', 45, -45, 'pie-members');
await p.waitForTimeout(1500);
ok(`misremember puts it out, and recollect puts it right (off by ${astray}, then ${await offBy()})`, astray > 1 && (await offBy()) < 0.5 && (await count('Lines')) === 3);
const inFive = () => inFrame(() => [...app.drawings['5'].things].length);
await memberPie('Lines', 60, 0, 'pie-copy', [45, 45]); // to drawing 5
const first = await inFive();
await memberPie('Lines', 60, 0, 'pie-copy', [45, 45]);
ok(`copy to puts a line in another drawing, and the next beside it (${first}, ${await inFive()})`, first === 1 && (await inFive()) === 2 && (await count('Lines')) === 3);
await memberPie('Lines', -60, 0, 'pie-copy-from', [45, 45]);
ok('copy from brings them both here', (await count('Lines')) === 5 && (await count('Instances')) === 0);
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/sketchpad.png` });
ok('leaving a drawing with an instance of an emptied one keeps its points', await inFrame(() => {
	const D = app.drawings;
	D['8'].addLine({ x: -50, y: 0 }, { x: 50, y: 20 });
	D['9'].addLine({ x: 0, y: 0 }, { x: 100, y: 100 });
	D['9'].addInstance(D['8'], { x: 30, y: 30 }, 60, 0);
	D['8'].clear();
	const here = app.drawingId(app.drawing());
	app.switchToDrawing('9');
	app.switchToDrawing(here);
	const good = [...D['9'].things].filter((t) => t.a).every((t) => [t.a.x, t.a.y, t.b.x, t.b.y].every(Number.isFinite));
	D['9'].clear();
	return good;
}));
const [saved, lines] = [await count('Constraints'), await count('Lines')];
const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Export' }).click()]);
const file = await d.path();
ok('the file has the drawing', JSON.parse(readFileSync(file, 'utf8')).drawings['1'].things.length === lines);
await p.reload();
await p.getByText('Nothing drawn yet').waitFor({ timeout: 20000 });
await p.locator('.file input').setInputFiles({ name: 'sketchpad.json', mimeType: 'application/json', buffer: readFileSync(file) });
await p.waitForTimeout(500);
ok('and opens again, constraint and all', (await count('Lines')) === lines && (await count('Constraints')) === saved);
const panel = p.locator('.series');
ok('the videos are all listed', (await panel.locator('li').count()) === 11);
await panel.locator('li button').nth(4).click();
ok('and the one picked is in the player', /RZbovHCTwMc.*list=PLMogI9O83LiI/.test((await panel.locator('iframe').getAttribute('src')) ?? ''));
ok('the guide is there', await p.getByText('Your first drawing').first().waitFor({ timeout: 8000 }).then(() => true, () => false));
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/sketchpad-page.png`, fullPage: true });
if (process.env.PICTURE) {
	// The catalog's picture: a hexagon as a master, and a field of it.
	await p.reload();
	await p.getByText('Nothing drawn yet').waitFor({ timeout: 20000 });
	await p.getByRole('button', { name: 'Live Data' }).click();
	await p.waitForTimeout(500);
	const s = await p.locator('.screen').boundingBox();
	const [cx, cy, r] = [s.x + s.width / 2, s.y + s.height / 2, 90];
	const corner = (i) => [cx + r * Math.cos((i * Math.PI) / 3), cy + r * Math.sin((i * Math.PI) / 3)];
	await p.mouse.move(cx, cy);
	await p.keyboard.down('Meta');
	for (let i = 0; i <= 6; i++) (await p.mouse.move(...corner(i % 6), { steps: 4 }), await p.waitForTimeout(80), await p.mouse.down(), await p.waitForTimeout(60), await p.mouse.up());
	await p.keyboard.up('Meta');
	await p.keyboard.press('2');
	const h = r / 2; // an instance comes in at half size
	for (let q = -4; q <= 4; q++)
		for (let k = -3; k <= 3; k++) {
			await p.mouse.move(cx + q * h * 1.5, cy + (k + (q % 2 ? 0.5 : 0)) * h * Math.sqrt(3), { steps: 3 });
			await p.keyboard.press('Shift+Digit1');
			await p.waitForTimeout(50);
		}
	await p.mouse.move(s.x + 8, s.y + 8);
	await p.waitForTimeout(4000);
	await p.screenshot({ path: process.env.PICTURE, clip: { x: cx - 320, y: cy - 240, width: 640, height: 480 } });
}
await b.close();
console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exit(bad ? 1 : 0);
