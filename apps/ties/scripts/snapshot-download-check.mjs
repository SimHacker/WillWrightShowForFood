// Headless check of the SPARCstation page's Save + Download against the dev server: OpenBoot is
// saved to the shelf and downloaded in one click, the zip is a snapshot sparc-prom.mjs --load
// takes (packages/cabinet/scripts/sparc-snap.mjs show OUT/download-check.zip), and it uploads
// and loads back into the page.
//
//   PLAYWRIGHT=…/playwright-core/index.mjs CHROME=… BASE=http://localhost:5199 node apps/ties/scripts/snapshot-download-check.mjs
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';

const { chromium } = await import(process.env.PLAYWRIGHT ?? `${homedir()}/.npm/_npx/6ddf87659f2ad8a4/node_modules/playwright-core/index.mjs`);
const BASE = process.env.BASE ?? 'http://localhost:5199';
const OUT = process.env.OUT ?? '/tmp';
const exe = process.env.CHROME ?? `${homedir()}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser = await chromium.launch({ executablePath: exe, headless: true });
const ok = (what, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`);

const context = await browser.newContext({ viewport: { width: 1300, height: 1100 }, acceptDownloads: true });
const page = await context.newPage();
page.on('pageerror', (e) => console.log(`page error: ${e.message}`));
await page.goto(`${BASE}/machine/systems/news-workstation/openboot/`);
await page.waitForSelector('.sparc > .stage canvas');
await page.waitForTimeout(12000);

const twisty = (title) => page.locator('button.twisty', { has: page.locator('.title', { hasText: new RegExp(`^${title}$`) }) });
if ((await twisty('Snapshots').getAttribute('aria-expanded')) !== 'true') await twisty('Snapshots').click();
const snaps = page.locator('.snaps');
const note = snaps.locator('p.note');
await snaps.getByLabel('Snapshot name').fill('download-check');
const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), snaps.getByRole('button', { name: 'Save + Download' }).click()]);
const zip = `${OUT}/${download.suggestedFilename()}`;
await download.saveAs(zip);
await page.waitForTimeout(500);
ok(`downloaded ${zip}: ${await note.innerText()}`, download.suggestedFilename() === 'download-check.zip');
ok('listed on the shelf', (await snaps.locator('.snap .title', { hasText: /^download-check$/ }).count()) === 1);
const names = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).split('\n');
ok('the zip is the machine snapshot itself', names.includes('SNAPSHOT.yml') && names.includes('cpus/sparc/state.yml') && names.includes('board/ram.bin'));
const yml = execFileSync('unzip', ['-p', zip, 'SNAPSHOT.yml'], { encoding: 'utf8' });
ok('SNAPSHOT.yml has the name and cartridge', /name: download-check/.test(yml) && /cartridge: sparc-newsws/.test(yml) && /cpu: sparc/.test(yml));

await snaps.locator('input[type=file]').setInputFiles(zip);
await page.waitForFunction(() => /Uploaded/.test(document.querySelector('.snaps p.note')?.textContent ?? ''), null, { timeout: 30000 });
ok(`uploaded: ${await note.innerText()}`, true);
await snaps.getByRole('button', { name: 'Load', exact: true }).click();
await page.waitForFunction(() => /Loaded|rror|not/.test(document.querySelector('.snaps p.note')?.textContent ?? ''), null, { timeout: 30000 });
const loaded = await note.innerText();
ok(`loaded: ${loaded}`, /Loaded/.test(loaded));
await page.waitForTimeout(3000);
await page.locator('.sparc > .stage canvas').first().screenshot({ path: `${OUT}/download-check.png` });
console.log(`${OUT}/download-check.png`);
await context.close();
await browser.close();
