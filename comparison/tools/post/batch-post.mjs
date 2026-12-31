/**
 * Chapter 05 · rows 115–121 — the comments flow, shot from the running app
 * against the local Supabase double.
 *
 *   node comparison/tools/post/batch-post.mjs 115 116 117
 *   node comparison/tools/post/batch-post.mjs all
 *
 * Every row names the state the `?ch05=<state>` door opens on the post, so no
 * row can be shot as another row's screen. The sheet is the spine (115); the
 * composer (116), the thread (117), the two menus (118/119), the delete
 * confirm (120) and the empty/error states (121) are states of the same
 * surface, each captured with its switch on and real mock data.
 *
 * The session is signed in once per width and theme; the one-time recovery
 * banner and push preprompt are answered the way a student who said "Later"
 * would, and the fill-my-feed flow is marked finished, because a bare reload
 * otherwise reopens the course picker instead of Home.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium, launchOptions, REPO } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/post';
const BASE = process.env.BASE || 'http://127.0.0.1:3021/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54322';
const POST_ID = '11111111-1111-4111-8111-1111111111c1';
const EMPTY_POST_ID = '11111111-1111-4111-8111-1111111111c2';

/** row, capture base name, ch05 state, post id, failReplies (121 error variant), wait selector */
const ROWS = [
  // Pass 1 (rows 115–121) — accepted, do not change
  [115, '115-comments-sheet', 'sheet', POST_ID, false, '.ch05-sheet'],
  [116, '116-comment-typing', 'typing', POST_ID, false, '.ch05-composer'],
  [117, '117-comment-thread', 'thread', POST_ID, false, '.ch05-sheet'],
  [118, '118-comment-menu-other', 'menu-other', POST_ID, false, '.ch05-menu'],
  [119, '119-comment-menu-own', 'menu-own', POST_ID, false, '.ch05-menu'],
  [120, '120-post-delete-comment', 'delete', POST_ID, false, '.ch05-sheet'],
  [121, '121-comments-empty', 'empty', EMPTY_POST_ID, false, '.ch05-sheet'],
  [121, '121-comments-error', 'error', EMPTY_POST_ID, true, '.ch05-sheet'],
  // Pass 2 (rows 112, 113, 114, 124, 125, 126, 127, 128)
  [112, '112-report-details', 'report-details', POST_ID, false, '.ch05-report'],
  [113, '113-post-detail', 'post-detail', POST_ID, false, '.ch05-post-detail'],
  [114, '114-photo-fullscreen', 'photo-fullscreen', POST_ID, false, '.ch05-photo-fs'],
  [124, '124-compose-suggest', 'compose-suggest', POST_ID, false, '.ch05-compose-suggest'],
  [125, '125-link-preview', 'link-preview', POST_ID, false, '.ch05-link-preview'],
  [126, '126-leaving-app', 'leaving-app', POST_ID, false, '.ch05-leaving-app'],
  [127, '127-reactions-list', 'reactions-list', POST_ID, false, '.ch05-reactions'],
  [128, '128-post-edit', 'post-edit', POST_ID, false, '.ch05-post-edit'],
  // Pass 3 (rows 98, 99, 100, 101, 122, 123)
  [98, '98-post-delete-confirm', 'post-delete-confirm', POST_ID, false, '.ch05-post-delete-confirm'],
  [99, '99-post-recently-deleted', 'post-recently-deleted', POST_ID, false, '.ch05-post-recently-deleted'],
  [100, '100-post-archived', 'post-archived', POST_ID, false, '.ch05-post-archived'],
  [101, '101-post-pinned', 'post-pinned', POST_ID, false, '.ch05-post-states'],
  [101, '101-post-comments-off', 'post-comments-off', POST_ID, false, '.ch05-post-states'],
  [101, '101-post-edited', 'post-edited', POST_ID, false, '.ch05-post-states'],
  [122, '122-post-held', 'post-held', POST_ID, false, '.ch05-post-held'],
  [123, '123-post-removed', 'post-removed', POST_ID, false, '.ch05-post-removed'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(launchOptions());
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const VARIANT = { row: 0, base: '', width: 375, theme: 'light' };
async function frame(page, tag) {
  const suffix = VARIANT.theme === 'dark' ? '-dark' : '';
  const name = `${VARIANT.base}-${VARIANT.width}${suffix}`;
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file });
  execFileSync('python3', [
    `${REPO}/comparison/tools/signup/png-tag.py`, file,
    `Capture-Theme=${VARIANT.theme}`, `Capture-Width=${VARIANT.width}`,
    `Capture-Row=${VARIANT.row}`, `Capture-Step=${VARIANT.base}+${tag}`,
  ]);
  copyFileSync(file, `${REPO}/comparison/design-vs-app/post/app/${name}.png`);
}

async function session(width, theme) {
  const height = width <= 320 ? 640 : 844;
  const ctx = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    colorScheme: theme, reducedMotion: 'reduce',
    permissions: ['camera', 'microphone', 'clipboard-read', 'clipboard-write'],
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem('gsu_theme', t);
      localStorage.setItem('gsu_recovery_verify_dismissed_until', String(Date.now() + 7 * 864e5));
      localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true }));
      const raw = JSON.parse(localStorage.getItem('gsu:feed-setup') || '{}');
      raw.done = true;
      raw.courses = raw.courses || [];
      raw.interests = raw.interests || [];
      raw.hostel = raw.hostel || '';
      raw.connections = raw.connections || [];
      localStorage.setItem('gsu:feed-setup', JSON.stringify(raw));
    } catch {}
  }, theme);
  await ctx.route('**/rest/v1/rpc/has_accepted_current_policy', (r) => r.fulfill({ json: true, headers: cors }));
  await ctx.route('**/rest/v1/rpc/accept_current_policy', (r) => r.fulfill({ json: null, headers: cors }));
  await fetch(`${MOCK}/__reset`);
  await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  /* Freeze the page clock to the fixture instant so the comment stamps read
     the design's 12m / 20m / 31m / 40m, not "2d" off a live clock. Same
     trick the Home rows use (GSU_HOME_ANCHOR). */
  await page.clock.install({ time: new Date('2026-12-28T12:10:05.704Z') });
  await page.goto(`${BASE}?auth`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.locator('.gx-tabbar').first().waitFor({ timeout: 30000 }).catch(() => {});
  const gate = page.getByText('Terms and Privacy Policy').first();
  if (await gate.isVisible({ timeout: 6000 }).catch(() => false)) {
    for (const box of await page.locator('input[type=checkbox], [role=checkbox]').all()) await box.check().catch(() => {});
    await page.getByRole('button', { name: 'Continue', exact: true }).first().click().catch(() => {});
    await page.waitForTimeout(1800);
  }
  for (const label of ['Later', 'Not now', 'Dismiss']) {
    const b = page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(250); }
  }
  return { ctx, page };
}

/** Open the post with the comments sheet in a pinned state. */
async function openPost(page, postId, state, failReplies = false, waitSelector = '.ch05-sheet') {
  if (failReplies) {
    /* Row 121's Error state: the replies read must fail so the sheet shows
       the "Couldn't load comments" block. Intercept the RPC for this page. */
    await page.route('**/rest/v1/rpc/list_post_replies**', (route) =>
      route.fulfill({ status: 500, json: { message: 'boom' }, headers: cors }),
    );
  }
  await page.goto(`${BASE}?post=${postId}&ch05=${state}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2600);
  // Wait for the target overlay to appear.
  await page.locator(waitSelector).first()
    .waitFor({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  /* Scroll the comment list to the top so the sheet header (drag handle +
     count) is visible in the capture, not scrolled past. */
  await page.evaluate(() => {
    const list = document.querySelector('.ch05-sheet .flex-1.overflow-y-auto');
    if (list) list.scrollTop = 0;
  }).catch(() => {});
  await page.waitForTimeout(200);
}

for (const width of [375, 320]) {
  for (const theme of ['light', 'dark']) {
    const { page } = await session(width, theme);
    for (const [row, base, state, postId, failReplies, waitSel] of pick) {
      VARIANT.row = row;
      VARIANT.base = base;
      VARIANT.width = width;
      VARIANT.theme = theme;
      await openPost(page, postId, state, failReplies, waitSel);
      await frame(page, base);
      console.log(`${row} ${base} ${width} ${theme} captured`);
    }
    await page.close().catch(() => {});
  }
}

await browser.close();
console.log('done');
