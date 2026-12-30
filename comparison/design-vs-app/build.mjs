// Print the design-vs-app comparison HTML to PDF.
//
//   python3 comparison/design-vs-app/build.py /tmp/s.html
//   node comparison/design-vs-app/build.mjs /tmp/s.html /tmp/s.pdf
//
// Nothing here is tied to a scratch directory:
//   * playwright-core comes from this repo's node_modules (it is a devDependency,
//     so `npm ci` is enough). PLAYWRIGHT_CORE_PATH overrides that if another copy
//     is the one with a browser attached.
//   * The browser is resolved in order: CHROMIUM_PATH, then the kit's
//     comparison/tools/signup/chrome-launch.sh (which sets LD_LIBRARY_PATH for
//     the serverless build), then the sandbox's /tmp/chrome.sh, then a system
//     Chrome. Whichever wins is checked for existence first, so a stale path in
//     one session cannot silently stop the build in the next.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');
const LAUNCHER = join(REPO, 'comparison', 'tools', 'signup', 'chrome-launch.sh');

const require = createRequire(
  process.env.PLAYWRIGHT_CORE_PATH
    ? join(process.env.PLAYWRIGHT_CORE_PATH, 'package.json')
    : join(REPO, 'package.json'),
);
const { chromium } = require('playwright-core');

/** CHROMIUM_PATH → the kit's launcher → the sandbox helper → a system Chrome. */
function resolveExecutable() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    existsSync(LAUNCHER) ? LAUNCHER : null,
    '/tmp/chrome.sh',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (found) return found;
  // Nothing on disk: let Playwright use the browser it downloaded for itself.
  const own = chromium.executablePath();
  if (own && existsSync(own)) return own;
  throw new Error(
    'No browser for the PDF build. Run bash comparison/tools/signup/install-chromium.sh, ' +
      'or set CHROMIUM_PATH=/path/to/chrome.',
  );
}

/** A launcher script needs to stay a script; a real binary needs the library path. */
function launchEnv(executablePath) {
  const env = { ...process.env };
  if (executablePath.endsWith('.sh') || executablePath.endsWith('.cmd')) return env;
  if (!env.LD_LIBRARY_PATH) {
    const cache = join(REPO, 'comparison', 'tools', 'signup', '.cache', 'chromium.json');
    if (existsSync(cache)) {
      try {
        const { ldLibraryPath } = JSON.parse(readFileSync(cache, 'utf8'));
        if (ldLibraryPath) env.LD_LIBRARY_PATH = ldLibraryPath;
      } catch {
        // an unreadable cache is not fatal: the binary may not need a shim
      }
    }
  }
  return env;
}

const executablePath = resolveExecutable();
const launchOptions = { executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] };
if (!executablePath.endsWith('.sh')) launchOptions.env = launchEnv(executablePath);
if (process.env.CHROME_HEADLESS_SHELL) launchOptions.channel = process.env.CHROME_HEADLESS_SHELL;

const b = await chromium.launch(launchOptions);
const p = await b.newPage();
await p.goto('file://' + process.argv[2]);
await p.evaluate(() => document.fonts.ready);
await p.pdf({
  path: process.argv[3],
  format: 'A4',
  printBackground: true,
  outline: true,
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate:
    '<div style="width:100%;font:8px Roboto,sans-serif;color:#6b7280;padding:0 12mm;display:flex;justify-content:space-between"><span>GSU Connect · design against the app</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  /* Kept equal to @page in build.py, which is what Chromium actually honours;
     this copy is here so the two numbers are read side by side. */
  margin: { top: '13mm', bottom: '17mm', left: '12mm', right: '12mm' },
});
await b.close();
