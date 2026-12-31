import { readFileSync } from 'node:fs';
import { chromium, launchOptions } from './chromium.mjs';

const ids = readFileSync('/tmp/design-ids.txt', 'utf8').trim().split('\n');
const OUT = '/tmp/ck/sg/design';
const BASE = 'http://127.0.0.1:3111';

// Render light first, then dark
for (const dark of [false, true]) {
  const browser = await chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: { width: 780, height: 1688 }, deviceScaleFactor: 2 });
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const q = `id=${encodeURIComponent(id)}${dark ? '&dark' : ''}`;
    try {
      await page.goto(`${BASE}/shot.html?${q}`, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForFunction(() => window.__ready === true).catch(() => undefined);
      await page.waitForTimeout(300);
      const el = await page.$('#root > *');
      const file = `${OUT}/${id}${dark ? '-dark' : ''}.png`;
      await (el ?? page).screenshot({ path: file });
      if ((i + 1) % 50 === 0) console.log(`${dark ? 'dark' : 'light'}: ${i+1}/${ids.length} (${id})`);
    } catch (e) {
      console.error(`ERROR ${dark ? 'dark' : 'light'} ${id}: ${e.message}`);
    }
  }
  await browser.close();
  console.log(`Done ${dark ? 'dark' : 'light'}: ${ids.length} screens`);
}
console.log('ALL DESIGN RENDERING COMPLETE');
