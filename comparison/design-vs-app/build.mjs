import { createRequire } from 'module';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const here = dirname(fileURLToPath(import.meta.url));

// playwright-core: repo-local first, then the two places a throwaway sandbox may
// keep it. No hard /tmp dependency, so a fresh session only needs `npm ci`.
function loadPlaywright() {
  const bases = [
    process.env.PLAYWRIGHT_CORE_PATH,
    join(here, '..', '..'),
    join(here, '..', '..', 'node_modules'),
    process.cwd(),
    '/tmp/browser-tools',
  ].filter(Boolean);
  for (const base of bases) {
    try {
      return createRequire(base.endsWith('/') ? base : base + '/')(`playwright-core`);
    } catch {}
  }
  throw new Error(
    'playwright-core not found. Run `npm ci` in the repo root, or install it next to this script, or set PLAYWRIGHT_CORE_PATH.',
  );
}

// Chromium: CHROMIUM_PATH, then the sandbox helper, then a system browser.
function findChromium() {
  // Launchers before raw binaries: a launcher can export LD_LIBRARY_PATH and the
  // font config that a stripped-down Chromium needs, a bare binary cannot.
  const candidates = [
    process.env.CHROMIUM_PATH,
    join(here, '..', 'tools', 'signup', 'chrome-launch.sh'),
    '/tmp/chrome.sh',
    '/tmp/chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) {
    throw new Error(
      'No Chromium found. Run `bash comparison/tools/signup/install-chromium.sh` or set CHROMIUM_PATH.',
    );
  }
  return found;
}

const { chromium } = loadPlaywright();
const b = await chromium.launch({ executablePath: findChromium(), args: ['--no-sandbox'] });
const p = await b.newPage();
await p.goto('file://' + process.argv[2]); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: process.argv[3], format: 'A4', printBackground: true, outline: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="width:100%;font:8px Roboto,sans-serif;color:#6b7280;padding:0 12mm;display:flex;justify-content:space-between"><span>GSU Connect · design against the app</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  margin: { top: '13mm', bottom: '17mm', left: '12mm', right: '12mm' } });
await b.close();
