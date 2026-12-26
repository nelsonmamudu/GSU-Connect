// The one place the kit decides which Chromium to drive and how.
//
// playwright-core is a devDependency of the repo, so it is imported from the
// repo's own package.json rather than from a /tmp path nothing creates.
//
// The binary is resolved in this order, and whatever wins is checked for real:
//
//   1. CHROMIUM_PATH in the environment (what a session that already installs
//      its own browser passes);
//   2. comparison/tools/signup/.cache/chromium.json, written by
//      install-chromium.sh — { executablePath, ldLibraryPath? };
//   3. Playwright's own download (`npx playwright install chromium`).
//
// Nothing here exports FONTCONFIG_PATH or FONTCONFIG_FILE: pointing fontconfig
// at a scratch directory hides SF Pro and renders type ~7% wide, which is how
// a whole chapter of captures ended up with the wrong text widths. A
// ldLibraryPath is passed through only when the binary needs it.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO = join(HERE, '..', '..', '..');

const require = createRequire(join(REPO, 'package.json'));
export const { chromium } = require('playwright-core');

const CACHE = join(HERE, '.cache', 'chromium.json');

function readCache() {
  if (!existsSync(CACHE)) return {};
  try {
    return JSON.parse(readFileSync(CACHE, 'utf8'));
  } catch {
    return {};
  }
}

/** { executablePath, args } for chromium.launch(), or throws with what to run. */
export function launchOptions() {
  const cached = readCache();
  const executablePath = process.env.CHROMIUM_PATH || cached.executablePath || chromium.executablePath();
  const ldLibraryPath = process.env.LD_LIBRARY_PATH || cached.ldLibraryPath || '';

  if (!existsSync(executablePath)) {
    throw new Error(
      `No Chromium at ${executablePath}.\n` +
        'Run: bash comparison/tools/signup/install-chromium.sh\n' +
        'or pass CHROMIUM_PATH=/path/to/chrome',
    );
  }
  if (ldLibraryPath) process.env.LD_LIBRARY_PATH = ldLibraryPath;

  return { executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] };
}
