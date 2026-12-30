// Render one design screen from the atlas renderer, at the design's own size.
//
//   cd comparison/tools/signup/renderer && npm i && npx vite --port 3111 --host 0.0.0.0
//   node comparison/tools/signup/design2.mjs applock-offer su-role
//   DESIGN_DARK=1 node comparison/tools/signup/design2.mjs guest-home   # Device dark
//
// Writes 780x1688 PNGs (2x of 390x844) into $DESIGN_OUT, default
// /tmp/ck/sg/design. Thumbs for the PDF come from those PNGs via thumbs.py.
import { mkdirSync } from 'node:fs';
import { chromium, launchOptions } from './chromium.mjs';

const ids = process.argv.slice(2);
const DARK = process.env.DESIGN_DARK === '1';
const OUT = process.env.DESIGN_OUT || '/tmp/ck/sg/design';
const BASE = process.env.DESIGN_BASE || 'http://127.0.0.1:3111';

if (ids.length === 0) {
  console.error('usage: node design2.mjs <design-id> [more ids...]');
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: { width: 780, height: 1688 }, deviceScaleFactor: 2 });

for (const id of ids) {
  const q = `id=${encodeURIComponent(id)}${DARK ? '&dark' : ''}`;
  await page.goto(`${BASE}/shot.html?${q}`, { waitUntil: 'networkidle' });
  // The renderer sets __ready once document.fonts settles; the extra beat is for
  // the mark that paints on the frame after it.
  await page.waitForFunction(() => window.__ready === true).catch(() => undefined);
  await page.waitForTimeout(400);
  const el = await page.$('#root > *');
  const file = `${OUT}/${id}${DARK ? '-dark' : ''}.png`;
  await (el ?? page).screenshot({ path: file });
  console.log('design', DARK ? 'dark' : 'light', id, '→', file);
}

await browser.close();
