import { chromium } from '/tmp/browser-tools/node_modules/playwright-core/index.mjs';
const ids = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/tmp/chrome.sh', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 780, height: 1688 }, deviceScaleFactor: 2 });
for (const id of ids) {
  await page.goto(`http://127.0.0.1:3111/shot.html?id=${encodeURIComponent(id)}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const el = await page.$('#root > *');
  await (el ?? page).screenshot({ path: `/tmp/ck/sg/design/${id}.png` });
  console.log('design', id);
}
await browser.close();
