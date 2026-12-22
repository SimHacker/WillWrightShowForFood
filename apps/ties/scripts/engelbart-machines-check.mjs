// Engelbart's mouse and keyset plugged into each machine: "hi" by chords reaches its keyboard,
// and dragging the mouse with a button held reaches its pen, paddles or mouse. BASE, SHOTS, and
// ONLY=pdp7,pdp10,apple,sun to choose.
import { homedir } from 'node:os';
const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const only = process.env.ONLY?.split(',');
let bad = 0;
const ok = (what, good, more = '') => (good || (bad += 1), console.log(`${good ? 'ok  ' : 'FAIL'} ${what} ${good ? '' : more}`));
const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });

async function open(path, group) {
	const p = await (await b.newContext({ viewport: { width: 1300, height: 1700 } })).newPage();
	p.on('pageerror', (e) => ok(`${path}: page error: ${e.message}`, false));
	await p.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
	await p.goto(BASE + path);
	await p.waitForTimeout(4000);
	const twisty = p.locator('button.twisty', { has: p.locator('.title', { hasText: 'Mouse and Keyset' }) });
	const pick = async (label) => {
		const it = p.locator('.pie .label', { hasText: label }).first();
		const at = (await it.count()) && (await it.boundingBox());
		if (!at) throw new Error(`no ${label} in the pie: ${(await p.locator('.pie .label').allTextContents()).join(' | ')}`);
		await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
		await p.waitForTimeout(500);
	};
	if (!(await twisty.count())) {
		await p.locator('button.places:visible').first().click();
		await p.waitForTimeout(500);
		if (!(await p.locator('.pie .label', { hasText: /^Keyset/ }).count())) await pick(group);
		await pick(/^Keyset/);
	}
	if ((await twisty.getAttribute('aria-expanded')) !== 'true') await twisty.click();
	const canvas = p.locator('.engelbart canvas');
	await canvas.waitFor({ timeout: 10000 });
	await canvas.scrollIntoViewIfNeeded();
	await p.waitForTimeout(500);
	return { p, canvas };
}
const hi = async (p, canvas) => {
	await canvas.focus();
	for (const keys of [['KeyS'], ['KeyS', 'Space']]) {
		for (const k of keys) await p.keyboard.down(k);
		for (const k of keys) await p.keyboard.up(k);
		await p.waitForTimeout(150);
	}
};
/** Take hold of the mouse and slide it. */
const drag = async (p, canvas, dx, dy) => {
	const box = await canvas.boundingBox();
	const at = await p.evaluate(({ x, y, width, height }) => {
		const c = document.querySelector('.engelbart canvas');
		for (let j = y + height * 0.3; j < y + height; j += 6)
			for (let i = x + width / 2; i < x + width; i += 6) {
				c.dispatchEvent(new PointerEvent('pointermove', { clientX: i, clientY: j, pointerId: 99, bubbles: true }));
				if (c.style.cursor === 'grab') return { x: i + 14, y: j + 12 };
			}
		return null;
	}, box);
	if (!at) throw new Error('no mouse to take hold of');
	await p.mouse.move(at.x, at.y);
	await p.mouse.down();
	await p.mouse.move(at.x + dx, at.y + dy, { steps: 10 });
	await p.mouse.up();
};
const text = (p) => p.evaluate(() => document.body.innerText);
const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/engelbart-${n}.png` });
const wait = async (p, yes, ms = 15000) => {
	for (const end = Date.now() + ms; Date.now() < end; await p.waitForTimeout(250)) if (await yes()) return true;
	return false;
};
const count = async (p, re) => ((await text(p)).match(re) ?? []).length;

const TESTS = {
	async pdp7() {
		const { p, canvas } = await open('/machine/applications/pixie-symelec/', /computer/i);
		const down = () => p.locator('[aria-label^="Tool: light pen"]').first().getAttribute('aria-label');
		await canvas.focus();
		await p.keyboard.down('KeyJ');
		ok('PDP-7: a mouse button puts the light pen on the glass', await wait(p, async () => /down/.test((await down()) ?? ''), 4000), await down());
		await p.keyboard.up('KeyJ');
		ok('PDP-7: and lifts it', await wait(p, async () => /up/.test((await down()) ?? ''), 4000));
		const glass = p.locator('canvas').first();
		const was = await glass.screenshot();
		await p.keyboard.down('KeyJ');
		await drag(p, canvas, 40, -20);
		await p.waitForTimeout(400);
		await p.keyboard.up('KeyJ');
		ok('PDP-7: the pen moves with the mouse', !was.equals(await glass.screenshot()));
		await shot(p, 'pdp7');
	},
	async pdp10() {
		const { p, canvas } = await open('/machine/languages/maclisp/', /computer/i);
		await p.waitForTimeout(6000);
		const n = await count(p, /\bhi\b/g);
		await hi(p, canvas);
		ok('PDP-10: "hi" by chords reaches the console', await wait(p, async () => (await count(p, /\bhi\b/g)) > n));
		await shot(p, 'pdp10');
	},
	async apple() {
		const { p, canvas } = await open(process.env.APPLE ?? '/machine/games/infocom/zork/', /computer/i);
		await p.waitForTimeout(6000);
		await shot(p, 'apple-before');
		await hi(p, canvas);
		await p.waitForTimeout(1500);
		await drag(p, canvas, 40, -20);
		await shot(p, 'apple');
	},
	async sun() {
		const { p, canvas } = await open('/machine/systems/news-workstation/desktop/', /keyboard/i);
		await p.waitForTimeout(15000);
		await shot(p, 'sun-before');
		await drag(p, canvas, 50, -25);
		await p.waitForTimeout(2500);
		await shot(p, 'sun');
	}
};
for (const [name, run] of Object.entries(TESTS)) if (!only || only.includes(name)) await run().catch((e) => ok(`${name}: ${e.message.split('\n')[0]}`, false));
await b.close();
console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exit(bad ? 1 : 0);
