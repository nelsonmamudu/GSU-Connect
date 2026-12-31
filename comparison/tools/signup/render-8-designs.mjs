import { readFileSync } from 'node:fs';
import { chromium, launchOptions } from './chromium.mjs';

const ids = readFileSync('/tmp/design-ids-8.txt', 'utf8').trim().split('\n');
const OUT = '/tmp/ck/sg/design';
const BASE = 'http://127.0.0.1:3111';

for (const dark of [false, true]) {
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 780, height: 1688 }, deviceScaleFactor: 2 });
  for (const id of ids) {
    const q = `id=${encodeURIComponent(id)}${dark ? '&dark' : ''}`;
    try {
      await page.goto(`${BASE}/shot.html?${q}`, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForFunction(() => window.__ready === true).catch(() => undefined);
      await page.waitForTimeout(300);
      const el = await page.$('#root > *');
      const file = `${OUT}/${id}${dark ? '-dark' : ''}.png`;
      await (el ?? page).screenshot({ path: file });
      console.log(`${dark ? 'dark' : 'light'}: ${id}`);
    } catch (e) {
      console.error(`ERROR ${dark ? 'dark' : 'light'} ${id}: ${e.message}`);
    }
  }
  await browser.close();
}
console.log('ALL 8 DESIGN RENDERING COMPLETE');
