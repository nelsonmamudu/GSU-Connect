/**
 * Chapter 15 · Profile & Identity — rows 450–485, at both widths and both themes.
 *
 *   node comparison/tools/profile/batch-profile.mjs 642 643
 *   node comparison/tools/profile/batch-profile.mjs all
 *
 * Every row opens through the chapter's own `?profile15=<id>` door while signed in
 * as the mock's lecturer persona (Amina Bello Musa · Founder, Environmental Management), so the
 * chapters' plates show one account and one role.
 *
 * Start the local Supabase double with:
 *   GSU_FIXTURE_NOW=2026-12-28T12:10:05.704Z node qa-harness/mock-supabase.mjs
 * and the app with VITE_SUPABASE_URL=http://127.0.0.1:54322.
 *
 * After the shots each row's 375-light PNG is hashed and two byte-identical
 * rows fail the run.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { chromium, launchOptions } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/profile15';
const BASE = process.env.BASE || 'http://127.0.0.1:3021/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54322';
const REPO = new URL('../../../', import.meta.url).pathname.replace(/\/$/, '');
const DEST = `${REPO}/comparison/design-vs-app/profile15/app`;

/** row, atlas id */
const ROWS = [
  [450, 'profile-me'],
  [451, 'profile-clips'],
  [452, 'profile-moments-tab'],
  [453, 'profile-photo-sheet'],
  [454, 'profile-about'],
  [455, 'edit-profile-more'],
  [456, 'person-menu'],
  [457, 'connect-states'],
  [458, 'connections-rest'],
  [459, 'profile-roles'],
  [460, 'profile-missing'],
  [461, 'saved-collections'],
  [462, 'profile-other'],
  [463, 'profile-private'],
  [464, 'profile-edit'],
  [465, 'profile-badges'],
  [466, 'profile-themes'],
  [467, 'theme-preview'],
  [468, 'profile-frames'],
  [469, 'plus-sheet'],
  [470, 'plus-pay'],
  [471, 'plus-paid'],
  [472, 'plus-failed'],
  [473, 'plus-manage'],
  [474, 'plus-cancel'],
  [475, 'profile-followers'],
  [476, 'profile-qr'],
  [477, 'profile-qr-back'],
  [478, 'connect-card-reset'],
  [479, 'connect-reset-confirm'],
  [480, 'card-scanned'],
  [481, 'card-styles'],
  [482, 'card-wallet'],
  [483, 'profile-lecturer'],
  [484, 'profile-saved'],
  [485, 'profile-requests'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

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

for (const width of [375, 320]) {
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await session(width, theme);
    for (const [row, id] of pick) {
      await page.goto(`${BASE}?profile15=${id}`, { waitUntil: 'domcontentloaded' });
      const pane = page.locator(`[data-profile15-pane="${id}"]`);
      try {
        await pane.waitFor({ state: 'visible', timeout: 20000 });
      } catch {
        console.error(`row ${row} (${id}) did not open at ${width} ${theme}`);
        await ctx.close();
        process.exit(1);
      }
      await page.waitForTimeout(450);
      const file = `${OUT}/${row}-${id}-${width}${theme === 'dark' ? '-dark' : ''}.png`;
      await page.screenshot({ path: file });
      copyFileSync(file, `${DEST}/${row}-${id}-${width}${theme === 'dark' ? '-dark' : ''}.png`);
      if (width === 375 && theme === 'light') {
        const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
        if (hashes.has(hash)) {
          console.error(`row ${row} (${id}) is byte-identical to row ${hashes.get(hash)}`);
          await ctx.close();
          process.exit(1);
        }
        hashes.set(hash, `${row} (${id})`);
      }
      console.log('shot', row, id, width, theme);
    }
    await ctx.close();
  }
}

await browser.close();
