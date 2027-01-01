/**
 * Chapter 13 · Class Check-in — rows 380–395, at both widths and both themes.
 *
 *   node comparison/tools/checkin/batch-checkin.mjs 380 381
 *   node comparison/tools/checkin/batch-checkin.mjs all
 *
 * Every row opens through the chapter's own `?checkin=<id>` door while signed in
 * as the mock's founder persona (Amina Bello Musa · Founder, Environmental
 * Management), so the chapter's plates show one account and one role.
 *
 * Start the local Supabase double with:
 *   GSU_FIXTURE_NOW=2026-12-28T12:10:05.704Z node qa-harness/mock-supabase.mjs
 * and the app with VITE_SUPABASE_URL=http://127.0.0.1:54322.
 *
 * Each row writes four app plates (375 / 320, light / dark) into
 * comparison/design-vs-app/checkin/app/ and, when its design plates exist in
 * comparison/design-vs-app/checkin/design/, rebuilds its six-panel sheet in
 * comparison/design-vs-app/checkin/sheet/. After the shots each row's 375-light
 * PNG is hashed and two byte-identical rows fail the run.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { chromium, launchOptions } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/ch13/app';
const BASE = process.env.BASE || 'http://127.0.0.1:3021/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54322';
const REPO = new URL('../../../', import.meta.url).pathname.replace(/\/$/, '');
const CH = `${REPO}/comparison/design-vs-app/checkin`;
const DEST = `${CH}/app`;
const DESIGN = `${CH}/design`;
const SHEET = `${CH}/sheet`;
const SHEET_PY = `${REPO}/comparison/tools/signup/sheet.py`;

/** row, atlas id */
const ROWS = [
  [380, 'checkin-student'],
  [381, 'checkin-states'],
  [382, 'checkin-why'],
  [383, 'attendance-mine'],
  [384, 'lect-class-pick'],
  [385, 'roster-flagged'],
  [386, 'attendance-export'],
  [387, 'checkin-success'],
  [388, 'checkin-wrong'],
  [389, 'checkin-gps'],
  [390, 'checkin-lecturer-start'],
  [391, 'checkin-lecturer-code'],
  [392, 'checkin-end-confirm'],
  [393, 'checkin-roster'],
  [394, 'checkin-projector'],
  [395, 'checkin-summary'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
mkdirSync(DEST, { recursive: true });
mkdirSync(SHEET, { recursive: true });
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
      await page.goto(`${BASE}?checkin=${id}`, { waitUntil: 'domcontentloaded' });
      const pane = page.locator(`[data-checkin-pane="${id}"]`);
      try {
        await pane.waitFor({ state: 'visible', timeout: 20000 });
      } catch {
        console.error(`row ${row} (${id}) did not open at ${width} ${theme}`);
        await ctx.close();
        process.exit(1);
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(450);
      const suffix = `${width}${theme === 'dark' ? '-dark' : ''}.png`;
      const file = `${OUT}/${row}-${id}-${suffix}`;
      await page.screenshot({ path: file });
      copyFileSync(file, `${DEST}/${row}-${id}-${suffix}`);
      /* Row 381 is four separate single-state pages. Capture the other three
         variants beside the primary no-class plate. */
      if (id === 'checkin-states') {
        for (const variant of ['closed', 'checked-in', 'offline']) {
          await page.goto(`${BASE}?checkin=${id}&variant=${variant}`, { waitUntil: 'domcontentloaded' });
          await page.locator(`[data-checkin-pane="${id}"]`).waitFor({ state: 'visible', timeout: 20000 });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(450);
          const vfile = `${OUT}/${row}-${id}-${variant}-${suffix}`;
          await page.screenshot({ path: vfile });
          copyFileSync(vfile, `${DEST}/${row}-${id}-${variant}-${suffix}`);
        }
      }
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

/* Six-panel sheets: design light, design dark, 375, 375 dark, 320, 320 dark. */
for (const [row, id] of pick) {
  const designLight = `${DESIGN}/${row}-${id}.png`;
  const designDark = `${DESIGN}/${row}-${id}-dark.png`;
  if (!existsSync(designLight) || !existsSync(designDark)) {
    console.warn(`no design plates for row ${row} (${id}); sheet skipped`);
    continue;
  }
  const out = `${SHEET}/${row}-${id}-sheet.png`;
  const res = spawnSync('python3', [
    SHEET_PY,
    designLight,
    designDark,
    `${DEST}/${row}-${id}-375.png`,
    `${DEST}/${row}-${id}-375-dark.png`,
    `${DEST}/${row}-${id}-320.png`,
    `${DEST}/${row}-${id}-320-dark.png`,
    out,
  ], { stdio: 'inherit' });
  if (res.status !== 0) {
    console.error(`sheet failed for row ${row} (${id})`);
    process.exit(1);
  }
}
