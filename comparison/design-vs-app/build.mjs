import { createRequire } from 'module';
const { chromium } = createRequire('/tmp/browser-tools/')('playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/tmp/chrome.sh', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.goto('file://' + process.argv[2]); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: process.argv[3], format: 'A4', printBackground: true, outline: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="width:100%;font:8px Roboto,sans-serif;color:#6b7280;padding:0 12mm;display:flex;justify-content:space-between"><span>GSU Connect · design against the app</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  margin: { top: '13mm', bottom: '17mm', left: '12mm', right: '12mm' } });
await b.close();
