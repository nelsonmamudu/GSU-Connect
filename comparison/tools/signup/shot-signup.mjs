// Chapter 02 · screens 15–56. One app screen, one size, one theme.
//
//   node comparison/tools/signup/shot-signup.mjs <state> <out.png> [theme] [width]
//   node comparison/tools/signup/shot-signup.mjs role /tmp/ck/sg/21-role-375.png light 375
//
// Needs the app dev server on $BASE (default http://127.0.0.1:3002/); see the
// README's bootstrap. Chromium comes from chromium.mjs — no /tmp imports, no
// FONTCONFIG_PATH, so SF Pro is the font the captures actually get.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium, launchOptions } from './chromium.mjs';

const state = process.argv[2] || 'role';
const out = process.argv[3] || `/tmp/ck/sg/${state}.png`;
const theme = process.argv[4] === 'dark' ? 'dark' : 'light';
const width = Number(process.argv[5] || 375);
const height = width <= 320 ? 640 : 844;
const base = process.env.BASE || 'http://127.0.0.1:3002/';

mkdirSync(dirname(out), { recursive: true });

const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({
  viewport: { width, height }, deviceScaleFactor: 2, colorScheme: theme,
  isMobile: true, hasTouch: true, reducedMotion: 'reduce',
});

await page.route('**/auth/v1/**', (r) =>
  r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'invalid_grant', msg: 'no session' }) }));
await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await page.route('**/realtime/**', (r) => r.abort());

if (theme === 'dark') {
  await page.addInitScript(() => { try { window.localStorage.setItem('gsu_theme', 'dark'); } catch {} });
}
await page.addInitScript(() => {
  try {
    window.localStorage.setItem('gsu:launch-welcome-seen', '1');
  } catch {}
});

page.on('pageerror', (e) => console.log('PAGEERROR:', String(e).slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE:', m.text().slice(0, 200)); });
await page.goto(`${base}?signup=${state}`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(state === 'faceid-offer' || state === 'locked' ? 9000 : 8000);
await page.waitForTimeout(500);
await page.screenshot({ path: out });
const body = await page.evaluate(() => document.body.innerText.slice(0, 220));
console.log(state, '→', out, '|', body.replace(/\n+/g, ' · ').slice(0, 120));
await browser.close();
