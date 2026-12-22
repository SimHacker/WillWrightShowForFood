// Opens every pie menu and submenu on each kind of machine page and prints each label with its
// description. A label fails when it is over MOST characters a line, or no shorter than its description.
//
//   BASE=http://localhost:5173 PAGES=games/zork,duel node apps/ties/scripts/pie-audit.mjs
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5173';
const MOST = Number(process.env.MOST ?? 14);
const PAGES = (process.env.PAGES ?? 'games/zork,languages/macsyma,systems/tops-10,applications/pixie-symelec,games/duel,systems/apple-dos-3-3,games/little-computer-people,systems/news-workstation/desktop,systems/news-workstation/simcity-x11/two-screens').split(',');
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b = await chromium.launch({ executablePath: exe, headless: true });
const seen = new Set();
let bad = 0;
/** @param {string} label @param {string} about @param {string} where */
function judge(label, about, where) {
	const wide = Math.max(...label.split('\n').map((l) => l.length));
	const wrong = wide > MOST || (about && label.length >= about.length);
	if (wrong) bad++;
	console.log(`${wrong ? 'LONG' : 'ok  '} ${wide}\t${JSON.stringify(label)}\t${about.slice(0, 90)}\t${where}`);
}

async function audit(page) {
	const p = await (await b.newContext({ viewport: { width: 1500, height: 1800 } })).newPage();
	await p.addInitScript(() => localStorage.setItem('pie-pointer-lock', 'off'));
	await p.goto(`${BASE}/machine/${page}/`);
	await p.waitForTimeout(9000);
	const labels = () => p.locator('.pie .label').evaluateAll((es) => es.map((e) => e.innerText.trim()));
	const shut = async () => {
		for (let i = 0; i < 6 && (await p.locator('.pie .label').count()); i++) (await p.keyboard.press('Escape'), await p.waitForTimeout(120));
	};
	const openers = p.locator('button.places:visible, button[aria-label$=": its menu"]:visible, button[title^="🥧"]:visible');
	const n = await openers.count();
	for (let i = 0; i < n; i++) {
		const name = (await openers.nth(i).getAttribute('aria-label')) ?? (await openers.nth(i).innerText());
		const paths = [[]];
		while (paths.length) {
			const path = paths.shift();
			await shut();
			await openers.nth(i).click({ timeout: 3000 }).catch(() => {});
			await p.waitForTimeout(250);
			let at = true;
			for (const step of path) {
				const box = await p.locator('.pie .label').filter({ hasText: step }).first().boundingBox().catch(() => null);
				if (!box) { at = false; break; }
				await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
				await p.waitForTimeout(300);
			}
			if (!at) continue;
			const all = await labels();
			for (let k = 0; k < all.length; k++) {
				const box = await p.locator('.pie .label').nth(k).boundingBox().catch(() => null);
				if (!box) continue;
				await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
				await p.waitForTimeout(60);
				const about = await p.locator('.pie .note, .pie .about, .pie .description').allInnerTexts().catch(() => []);
				const label = all[k].replace('🥧', '').trim();
				const key = `${label}\t${about.join(' ').trim()}`;
				if (!seen.has(key)) {
					seen.add(key);
					judge(label, about.join(' ').trim(), `${page} › ${[name, ...path].join(' › ')}`);
				}
				if (all[k].includes('🥧') && path.length < 3 && !path.includes(label) && label !== 'Places') paths.push([...path, label]);
			}
		}
		await shut();
	}
	await p.context().close();
}
const failed = [];
await Promise.all(PAGES.map((page) => audit(page).catch((e) => failed.push(`${page}: ${e.message.split('\n')[0]}`))));
await b.close();
for (const f of failed) console.log('FAIL', f);
console.log(`${seen.size} items, ${bad} too long`);
process.exit(bad || failed.length ? 1 : 0);
