// The mouse and keyset by themselves: chords from the keyboard and from pressing the 3D keys,
// shifts from the mouse's buttons, the wheels turning as the mouse is dragged and stopping at the
// ends, and the view from under. BASE for another server, SHOTS for a folder for pictures.
import { homedir } from 'node:os';
const { chromium } = await import(`${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const chrome = `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b = await chromium.launch({ executablePath: chrome, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 1000, height: 700 } })).newPage();
let bad = 0;
const ok = (what, yes, more = '') => {
	console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : more);
	if (!yes) bad++;
};
p.on('pageerror', (e) => ok('no page errors', false, e.message));
await p.goto(`${BASE}/machine/engelbart/`);
const canvas = p.locator('.engelbart canvas');
await canvas.waitFor({ timeout: 20000 });
await p.waitForTimeout(800);
const shot = (n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
await shot('engelbart');
await canvas.focus();
const chord = async (...codes) => {
	for (const c of codes) await p.keyboard.down(c);
	for (const c of codes) await p.keyboard.up(c);
};
const typed = async () => ((await p.locator('.engelbart pre').count()) ? p.locator('.engelbart pre').innerText() : '');
await chord('KeyS');
await chord('KeyS', 'Space');
ok('h and i from the keyboard', (await typed()) === 'hi', await typed());
await p.keyboard.down('KeyK');
await chord('KeyD');
await p.keyboard.up('KeyK');
ok('the middle button makes a capital', (await typed()) === 'hiD', await typed());
await chord('KeyJ');
ok('the left button alone backspaces', (await typed()) === 'hi', await typed());
const box = await canvas.boundingBox();
const find = (want) =>
	p.evaluate(
		([want, x0, y0, w, h]) => {
			const c = document.querySelector('.engelbart canvas');
			for (let y = y0 + 6; y < y0 + h; y += 8)
				for (let x = x0 + 6; x < x0 + w; x += 8) {
					c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerId: 99, bubbles: true }));
					if (c.style.cursor === want) return { x, y };
				}
			return null;
		},
		[want, box.x, box.y, box.width, box.height]
	);
const key = await find('pointer');
const grip = await find('grab');
ok('the pointer finds keys or buttons, and the mouse', !!key && !!grip);
const read = async () => (await p.locator('.engelbart .pots').innerText()).split(',').map(Number);
const at = { x: grip.x + 30, y: grip.y + 60 };
await p.mouse.move(at.x, at.y);
await p.mouse.down();
await p.mouse.move(at.x + 60, at.y, { steps: 6 });
const right = await read();
ok('dragged right, the x wheel turns and the y wheel hardly does', right[0] > 135 && Math.abs(right[1] - 128) < 3, String(right));
await p.mouse.move(at.x + 60, at.y - 40, { steps: 6 });
const away = await read();
ok('pushed away, the y wheel turns', away[1] > right[1] + 5, String(away));
await p.mouse.up();
await shot('engelbart-moved');
await p.getByRole('button', { name: 'Under' }).click();
await p.waitForTimeout(200);
await shot('engelbart-under');
await b.close();
console.log(bad ? `${bad} FAILED` : 'ALL OK');
process.exit(bad ? 1 : 0);
