/**
 * Chapter 12 · Campus Hub — rows 333–379 (44 rows, excludes 336–338 voice calls),
 * at both widths and both themes.
 *
 *   node comparison/tools/campus/batch-campus.mjs 333 334
 *   node comparison/tools/campus/batch-campus.mjs all
 *
 * Every row opens through the chapter's own `?campus12=<id>` door while signed in
 * as the mock's founder persona. After the shots each row's 375-light PNG is
 * hashed and two byte-identical rows fail the run. Design plates come from the
 * atlas renderer (/tmp/ck/ch12/design) and the six-panel sheets are rebuilt with
 * comparison/tools/signup/sheet.py.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium, launchOptions } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/ch12/app';
const BASE = process.env.BASE || 'http://127.0.0.1:3021/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54322';
const DESIGN_SRC = process.env.DESIGN_SRC || '/tmp/ck/ch12/design';
const REPO = new URL('../../../', import.meta.url).pathname.replace(/\/$/, '');
const ROOT = `${REPO}/comparison/design-vs-app/campus`;
const DEST_APP = `${ROOT}/app`;
const DEST_DESIGN = `${ROOT}/design`;
const DEST_SHEET = `${ROOT}/sheet`;

/** row, atlas id */
const ROWS = [
  [333, 'campus-today'],
  [334, 'class-radar'],
  [335, 'class-radar-post'],
  [339, 'campus-offline'],
  [340, 'timetable-day'],
  [341, 'class-add'],
  [342, 'timetable-free'],
  [343, 'calendar-month'],
  [344, 'deadline-detail'],
  [345, 'exam-clash'],
  [346, 'timetable-week'],
  [347, 'class-detail'],
  [348, 'class-page-menu'],
  [349, 'notices-list'],
  [350, 'notices-search'],
  [351, 'notice-actions'],
  [352, 'notice-attachment'],
  [353, 'emergency-student'],
  [354, 'my-submissions'],
  [355, 'notice-detail'],
  [356, 'pq-list'],
  [357, 'pq-course'],
  [358, 'pq-answers'],
  [359, 'pq-detail'],
  [360, 'gpa-calc'],
  [361, 'gpa-add-course'],
  [362, 'gpa-history'],
  [363, 'gpa-result'],
  [364, 'library-home'],
  [365, 'book-detail'],
  [366, 'library-upload'],
  [367, 'library-upload-done'],
  [368, 'library-mine'],
  [369, 'offline-files'],
  [370, 'focus-timer'],
  [371, 'focus-states'],
  [372, 'deals-list'],
  [373, 'deal-states'],
  [374, 'campus-map'],
  [375, 'map-places'],
  [376, 'office-student'],
  [377, 'office-student-page'],
  [378, 'library-states'],
  [379, 'timetable-exams'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
mkdirSync(DEST_APP, { recursive: true });
mkdirSync(DEST_DESIGN, { recursive: true });
mkdirSync(DEST_SHEET, { recursive: true });

for (const [row, id] of pick) {
  for (const suffix of ['', '-dark']) {
    const src = `${DESIGN_SRC}/${id}${suffix}.png`;
    if (existsSync(src)) copyFileSync(src, `${DEST_DESIGN}/${row}-${id}${suffix}.png`);
    else console.error(`design plate missing for ${row} (${id}${suffix})`);
  }
}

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
      await page.goto(`${BASE}?campus12=${id}`, { waitUntil: 'domcontentloaded' });
      const pane = page.locator(`[data-campus12-pane="${id}"]`);
      try {
        await pane.waitFor({ state: 'visible', timeout: 20000 });
      } catch {
        console.error(`row ${row} (${id}) did not open at ${width} ${theme}`);
        await ctx.close();
        process.exit(1);
      }
      await page.waitForTimeout(450);
      const suffix = width === 375 && theme === 'light' ? '' : `-${width}${theme === 'dark' ? '-dark' : ''}`;
      const name375 = `${row}-${id}-375${theme === 'dark' ? '-dark' : ''}.png`;
      const file = `${OUT}/${row}-${id}${suffix}.png`;
      await page.screenshot({ path: file });
      copyFileSync(file, `${DEST_APP}/${row}-${id}-${width}${theme === 'dark' ? '-dark' : ''}.png`);
      if (width === 375 && theme === 'light') {
        const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
        if (hashes.has(hash)) {
          console.error(`row ${row} (${id}) is byte-identical to row ${hashes.get(hash)}`);
          await ctx.close();
          process.exit(1);
        }
        hashes.set(hash, `${row} (${id})`);
      }
      void name375;
      console.log('shot', row, id, width, theme);
    }
    await ctx.close();
  }
}

await browser.close();

/* Rebuild the six-panel sheets for the rows captured this run. */
for (const [row, id] of pick) {
  const args = [
    `${DEST_DESIGN}/${row}-${id}.png`,
    `${DEST_DESIGN}/${row}-${id}-dark.png`,
    `${DEST_APP}/${row}-${id}-375.png`,
    `${DEST_APP}/${row}-${id}-375-dark.png`,
    `${DEST_APP}/${row}-${id}-320.png`,
    `${DEST_APP}/${row}-${id}-320-dark.png`,
    `${DEST_SHEET}/${row}-${id}-sheet.png`,
  ];
  if (args.slice(0, 6).every((p) => existsSync(p))) {
    execFileSync('python3', [`${REPO}/comparison/tools/signup/sheet.py`, ...args], { stdio: 'inherit' });
  } else {
    console.error(`sheet skipped for ${row} (${id}): missing one of its six plates`);
  }
}

writeFileSync(`${OUT}/.captured`, new Date().toISOString());
