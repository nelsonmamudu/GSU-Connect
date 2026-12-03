// Renders pages of the tour PDF to PNG with pdf.js inside headless Chromium.
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { readFile } from 'node:fs/promises';

const pdfPath = process.argv[2] || 'GSU-Connect-interface-tour.pdf';
const pages = (process.argv[3] || '1,2,3,4,5').split(',').map(Number);
const pdfBase64 = (await readFile(pdfPath)).toString('base64');

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(), headless: true,
  args: [...chromium.args, '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1000, height: 1414, deviceScaleFactor: 1.4 });
page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 200)); });

// A blank page on the dev server origin, so the module import and base64 pass through.
await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
await page.evaluate(async (pdf) => {
  window.__READY__ = false;
  document.body.innerHTML = '<canvas id="c"></canvas>';
  document.body.style.margin = '0';
  document.body.style.background = '#888';
  const pdfjs = await import('/node_modules/pdfjs-dist/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.mjs';
  const raw = atob(pdf);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  window.__doc__ = await pdfjs.getDocument({ data: bytes }).promise;
  window.__READY__ = true;
}, pdfBase64);
await page.waitForFunction('window.__READY__ === true', { timeout: 60000 });
const total = await page.evaluate(() => window.__doc__.numPages);
console.log('total pages', total);

for (const n of pages) {
  if (n > total) continue;
  await page.evaluate(async (want) => {
    const p = await window.__doc__.getPage(want);
    const vp = p.getViewport({ scale: 1.35 });
    const c = document.getElementById('c');
    c.width = vp.width; c.height = vp.height;
    await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  }, n);
  await new Promise((r) => setTimeout(r, 400));
  const el = await page.$('#c');
  await el.screenshot({ path: `qa-tour/_page-${n}.png` });
  console.log('page', n);
}
await browser.close();
