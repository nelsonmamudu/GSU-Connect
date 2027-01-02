/**
 * Chapter 08 · Moments, Notices & Clips — rows 195–219, at both widths and both themes.
 *
 *   node comparison/tools/moments/batch-moments.mjs 195 207
 *   node comparison/tools/moments/batch-moments.mjs all
 *
 * Every row opens through the chapter's own `?moments=<id>` door while signed in
 * as the mock's founder persona (Amina Bello Musa · Founder, Environmental Management).
 * Multi-state rows capture their extra states with `&state=` (204 failed/ended,
 * 214 loading) into `app/<row>-<id>-<state>-<width>[-dark].png`.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { chromium, launchOptions } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/ch08/app';
const BASE = process.env.BASE || 'http://127.0.0.1:3021/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54322';
const REPO = new URL('../../../', import.meta.url).pathname.replace(/\/$/, '');
const DEST = `${REPO}/comparison/design-vs-app/moments/app`;

/** row, atlas id */
const ROWS = [
  [195, 'moments-viewer'],
  [196, 'moment-reply'],
  [197, 'moment-menu'],
  [198, 'moments-mine'],
  [199, 'moment-mine-play'],
  [200, 'moment-noviewers'],
  [201, 'moment-reply-sent'],
  [202, 'moment-video'],
  [203, 'moments-history'],
  [204, 'moment-states'],
  [205, 'notice-story'],
  [206, 'notice-react'],
  [207, 'clips-viewer'],
  [208, 'clip-menu'],
  [209, 'sound-page'],
  [210, 'tip-sheet'],
  [211, 'tip-sent'],
  [212, 'tip-failed'],
  [213, 'clip-comment-box'],
  [214, 'clips-tabs-states'],
  [215, 'clips-intro'],
  [216, 'clips-how'],
  [217, 'clips-create'],
  [218, 'clips-publish'],
  [219, 'clips-comments'],
];

/** Extra states of multi-state rows (one state per screen). */
const EXTRA = [
  [204, 'moment-states', 'failed'],
  [204, 'moment-states', 'ended'],
  [214, 'clips-tabs-states', 'loading'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}
const extraPick = wanted.length === 0 || wanted[0] === 'all' ? EXTRA : EXTRA.filter((r) => wanted.includes(String(r[0])));
const allWanted = wanted.includes('all');

mkdirSync(OUT, { recursive: true });
mkdirSync(DEST, { recursive: true });
const browser = await chromium.launch(launchOptions());
const hashes = new Map();

async function session(width, theme) {
  const height = width <= 320 ? 640 : 844;
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem('gsu_theme', t);
    } catch {}
  }, theme);
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('gsu_recovery_verify_dismissed_until', String(Date.now() + 7 * 864e5));
      localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true }));
      localStorage.setItem(
        'gsu:feed-setup',
        JSON.stringify({
          version: 1,
          done: true,
          at: '2026-12-28T12:00:00.000Z',
          courses: ['CSC 301', 'CSC 205'],
          interests: ['tech', 'study'],
          hostel: 'a',
          connections: ['u-ibrahim', 'u-fatima', 'u-yusuf'],
        }),
      );
    } catch {}
  });
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await ctx.route('**/rest/v1/rpc/has_accepted_current_policy', (r) => r.fulfill({ json: true, headers: cors }));
  await ctx.route('**/rest/v1/rpc/accept_current_policy', (r) => r.fulfill({ json: null, headers: cors }));
  await fetch(`${MOCK}/__persona`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ persona: 'founder' }),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(`${BASE}?auth`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.locator('.gx-tabbar').first().waitFor({ timeout: 30000 }).catch(() => {});
  const gate = page.getByText('Terms and Privacy Policy').first();
  if (await gate.isVisible({ timeout: 6000 }).catch(() => false)) {
    for (const box of await page.locator('input[type=checkbox], [role=checkbox]').all()) {
      await box.check().catch(() => {});
    }
    await page.getByRole('button', { name: 'Continue', exact: true }).first().click().catch(() => {});
    await page.waitForTimeout(1800);
  }
  await page.waitForTimeout(800);
  for (let i = 0; i < 3; i += 1) {
    for (const label of ['Later', 'Not now', 'Dismiss']) {
      const b = page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first();
      if (await b.isVisible().catch(() => false)) {
        await b.click().catch(() => {});
        await page.waitForTimeout(300);
      }
    }
  }
  return { ctx, page };
}

async function shoot(page, row, id, state, width, theme, ctx) {
  const q = state ? `?moments=${id}&state=${state}` : `?moments=${id}`;
  await page.goto(`${BASE}${q}`, { waitUntil: 'domcontentloaded' });
  const pane = page.locator(`[data-moments-pane="${id}"]`);
  try {
    await pane.waitFor({ state: 'visible', timeout: 20000 });
  } catch {
    console.error(`row ${row} (${id}${state ? `/${state}` : ''}) did not open at ${width} ${theme}`);
    await ctx.close();
    process.exit(1);
  }
  await page.waitForTimeout(450);
  const stem = `${row}-${id}${state ? `-${state}` : ''}-${width}${theme === 'dark' ? '-dark' : ''}`;
  const file = `${OUT}/${stem}.png`;
  await page.screenshot({ path: file });
  copyFileSync(file, `${DEST}/${stem}.png`);
  if (!state && width === 375 && theme === 'light') {
    const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
    if (hashes.has(hash)) {
      console.error(`row ${row} (${id}) is byte-identical to row ${hashes.get(hash)}`);
      await ctx.close();
      process.exit(1);
    }
    hashes.set(hash, `${row} (${id})`);
  }
  console.log('shot', row, id, state || '', width, theme);
}

for (const width of [375, 320]) {
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await session(width, theme);
    for (const [row, id] of pick) await shoot(page, row, id, '', width, theme, ctx);
    if (allWanted || extraPick.length) {
      for (const [row, id, state] of extraPick) await shoot(page, row, id, state, width, theme, ctx);
    }
    await ctx.close();
  }
}

await browser.close();
