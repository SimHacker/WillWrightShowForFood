// The card pictures of the HyperCard library: each stack opened in HC-Web in headless Chrome, its
// first card taken from the page's canvas, the grey around it trimmed (ImageMagick), and saved as
// cards/<id>.png beside hc-web/ in the work directory, where /packs/hypercard/cards/ serves it.
// Stacks that wait for a click before they play sound (Pluie, cheminee) get their Open button pressed.
//
//   node packages/cabinet/scripts/hypercard-cards.mjs [id ...]      all stacks, or only these
//
// HYPERCARD_WORK (~/GroundUp/git/hypercard-packs), PLAYWRIGHT (playwright-core's index.mjs) and
// CHROME (the browser) as in the other headless checks.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const W = process.env.HYPERCARD_WORK ?? join(homedir(), 'GroundUp/git/hypercard-packs');
const site = join(W, 'hc-web');
const out = join(W, 'cards');
const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const exe = process.env.CHROME ?? readdirSync(`${homedir()}/Library/Caches/ms-playwright`).filter((d) => d.startsWith('chromium-')).sort().map((d) => `${homedir()}/Library/Caches/ms-playwright/${d}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`).find(existsSync);

const lib = join(here, '../hypercard/stacks');
const want = process.argv.slice(2);
const stacks = readdirSync(lib).filter((id) => !want.length || want.includes(id)).map((id) => parse(readFileSync(join(lib, id, 'STACK.yml'), 'utf8')));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.wav': 'audio/wav', '.mp4': 'video/mp4' };
const server = createServer((req, res) => {
	const f = join(site, decodeURIComponent(new URL(req.url, 'http://x').pathname));
	if (!existsSync(f)) return res.writeHead(404).end();
	res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f));
}).listen(0);
const base = `http://localhost:${server.address().port}`;

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: exe, headless: true });
for (const s of stacks) {
	const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 } })).newPage();
	await page.goto(`${base}/index.html?stack=${encodeURIComponent(s.file)}`);
	await page.waitForTimeout(4000);
	const open = page.getByRole('button', { name: 'Open' });
	if (await open.count()) (await open.first().click(), await page.waitForTimeout(8000));
	const canvas = (await page.evaluateHandle(() => [...document.querySelectorAll('canvas')].filter((c) => c.offsetWidth > 0).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0])).asElement();
	const file = join(out, `${s.id}.png`);
	if (canvas) {
		await canvas.screenshot({ path: file });
		execFileSync('magick', [file, '-bordercolor', 'rgb(192,192,192)', '-border', '1', '-fuzz', '1%', '-trim', '+repage', file]);
	}
	console.log(`${canvas ? 'ok  ' : 'none'} ${s.id}`);
	await page.close();
}
await browser.close();
server.close();
