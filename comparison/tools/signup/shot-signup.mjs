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
  r.fulfill({
    status: 400,
    contentType: 'application/json',
    /* The words GoTrue uses for a wrong password, so screen 11 shows the line
       the app writes for that case and not its generic failure line. */
    body: JSON.stringify({
      error: 'invalid_grant',
      error_description: 'Invalid login credentials',
      msg: 'Invalid login credentials',
    }),
  }));
await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
/* Registered after the catch-all, because Playwright matches the last
   registered route first. A registered matric, so the sign-in screen knows which half of the pair was
   wrong and can say so. Nothing here reaches the screen but the app's own copy. */
await page.route('**/rest/v1/rpc/resolve_login', (r) =>
  r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify('gsu.21.csc.1042@gsuconnect.invalid') }));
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
/* A bare word is a Chapter 02 state (`?signup=`); anything with an `=` in it is
   the whole query, which is how rows 1-14 open through the `?screen=` door. */
const door = process.env.DOOR || (state.includes('=') ? state : `signup=${state}`);
await page.goto(`${base}?${door}`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(state === 'faceid-offer' || state === 'locked' ? 9000 : 8000);
await page.waitForTimeout(500);

/* Optional interaction, so a screen that only exists after a tap can be shot:
   STEPS="focus:input[type=text];fill:input[type=text]|GSU/21/CSC/1042;press:button:has-text('Sign in');wait:1500" */
for (const step of (process.env.STEPS || '').split(';').map((x) => x.trim()).filter(Boolean)) {
  const [kind, ...rest] = step.split(':');
  const arg = rest.join(':');
  if (kind === 'wait') await page.waitForTimeout(Number(arg) || 500);
  else if (kind === 'blur') await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : null));
  else if (kind === 'fill') {
    const [sel, text] = arg.split('|');
    await page.fill(sel, text ?? '');
  } else if (kind === 'focus') await page.focus(arg);
  else if (kind === 'press') await page.click(arg);
  else throw new Error(`unknown step ${step}`);
}
if (process.env.STEPS) await page.waitForTimeout(400);

await page.screenshot({ path: out });
const body = await page.evaluate(() => document.body.innerText.slice(0, 220));
console.log(state, '→', out, '|', body.replace(/\n+/g, ' · ').slice(0, 120));
await browser.close();
