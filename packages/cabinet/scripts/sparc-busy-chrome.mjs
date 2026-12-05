// Times the SPARCstation busy-work benchmark (sparc-busy.mjs) in headless
// Chrome, in a worker the ties dev server serves (sparc-busy-worker.js), the way the page runs
// the machine. Needs that dev server (BASE) with /packs/sparc/ on the SPARCstation work directory.
//
//   node scripts/sparc-busy-chrome.mjs [runs] [seconds]
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const WORKER = `/@fs${fileURLToPath(new URL('./sparc-busy-worker.js', import.meta.url))}`;

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const runs = Number(process.argv[2] ?? 2);
const seconds = Number(process.argv[3] ?? 42);

const browser = await chromium.launch({ executablePath: exe, headless: true });
const page = await browser.newPage();
await page.goto(`${BASE}/node-window.html`);
console.log(`${browser.version()}, ${seconds} emulated s of OpenWindows starting from sunos413-shell.zip`);
page.on('console', (m) => console.log('page:', m.text()));
await page.exposeFunction('report', (r) => {
	if (r.error) console.log('error', r.error);
	else if (!r.done) console.log(`${r.run ? `run ${r.run}` : 'warm-up'}: ${(r.wall / 1000).toFixed(2)} s, ${r.mips.toFixed(1)} MIPS, ${r.times.toFixed(2)}× an SS1; ${(r.ran / 1e6).toFixed(0)} M instructions run, ${r.ranMips.toFixed(1)} MIPS; end ${r.hash}, ${(r.fetched / 1048576).toFixed(0)} MB fetched`);
});
await page.evaluate(
	({ runs, seconds, WORKER }) =>
		new Promise((done) => {
			const w = new Worker(WORKER, { type: 'module' });
			w.onerror = (e) => {
				globalThis.report({ error: e.message ?? 'worker failed to start' });
				done(null);
			};
			w.onmessage = (e) => {
				globalThis.report(e.data);
				if (e.data.done || e.data.error) done(null);
			};
			w.postMessage({ runs, seconds });
		}),
	{ runs, seconds, WORKER }
);
await browser.close();
