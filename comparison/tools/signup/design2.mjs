// Render one design screen from the atlas renderer, at the design's own size.
//
//   cd comparison/tools/signup/renderer && npm i && npx vite --port 3111 --host 0.0.0.0
//   node comparison/tools/signup/design2.mjs applock-offer su-role
//
// Writes 780x1688 PNGs (2x of 390x844) into $DESIGN_OUT, default
// /tmp/ck/sg/design. Thumbs for the PDF come from those PNGs via thumbs.py.
import { mkdirSync } from 'node:fs';
import { chromium, launchOptions } from './chromium.mjs';

const ids = process.argv.slice(2);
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
  await page.goto(`${BASE}/shot.html?id=${encodeURIComponent(id)}`, { waitUntil: 'networkidle' });
  // The renderer sets __ready once document.fonts settles; the extra beat is for
  // the mark that paints on the frame after it.
  await page.waitForFunction(() => window.__ready === true).catch(() => undefined);
  await page.waitForTimeout(400);
  const el = await page.$('#root > *');
  await (el ?? page).screenshot({ path: `${OUT}/${id}.png` });
  console.log('design', id, '→', `${OUT}/${id}.png`);
}

await browser.close();
