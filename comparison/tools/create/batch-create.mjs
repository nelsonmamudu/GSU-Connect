/**
 * Chapter 07 · rows 153–185 — the camera, the edit studio and the post
 * details, shot from the running app against the local Supabase double.
 *
 *   node comparison/tools/create/batch-create.mjs 153 154
 *   node comparison/tools/create/batch-create.mjs all
 *
 * Every row opens on its own door state (`?create07=<id>`), so no row can be
 * shot as another row's screen. Each row is written at 375 and 320, light and
 * dark, into comparison/design-vs-app/create/app/.
 *
 * The capture runs in headless Chromium with no camera and no microphone.
 * The viewfinder is drawn with the design's own photo asset (never
 * `getUserMedia`); that departure is logged in comparison/design-vs-app/create/README.md.
 *
 * Pass 1 (rows 153–169) is Always-dark: the screens paint dark in both
 * themes, like row 114, so the light and dark plates of each row show the
 * same dark surface. Pass 2 (rows 170–185) is theme-aware except the
 * always-dark voice-review, details-anon-on and meme-edit rows.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium, launchOptions, REPO } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/create';
const BASE = process.env.BASE || 'http://127.0.0.1:3023/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54322';

/** row, capture base name, design screen id (the door) */
const ROWS = [
  // Pass 1 · the camera and the edit studio (rows 153–169)
  [153, '153-create-camera', 'create-camera'],
  [154, '154-cam-tools', 'cam-tools'],
  [155, '155-edit-text', 'edit-text'],
  [156, '156-edit-stickers', 'edit-stickers'],
  [157, '157-edit-draw', 'edit-draw'],
  [160, '160-edit-music', 'edit-music'],
  [161, '161-edit-crop', 'edit-crop'],
  [162, '162-create-multi', 'create-multi'],
  [163, '163-gallery-albums', 'gallery-albums'],
  [164, '164-video-trim', 'video-trim'],
  [165, '165-clip-tools', 'clip-tools'],
  [166, '166-clip-recording', 'clip-recording'],
  [167, '167-clip-review', 'clip-review'],
  [168, '168-create-video', 'create-video'],
  [169, '169-create-captured', 'create-captured'],
  // Pass 2 · the post details, audience and fun tools (rows 170–185)
  [170, '170-create-share', 'create-share'],
  [171, '171-place-search', 'place-search'],
  [172, '172-tag-people', 'tag-people'],
  [173, '173-close-friends', 'close-friends'],
  [174, '174-class-group-pick', 'class-group-pick'],
  [175, '175-moment-audience', 'moment-audience'],
  [176, '176-voice-review', 'voice-review'],
  [177, '177-drafts', 'drafts'],
  [178, '178-upload-failed', 'upload-failed'],
  [179, '179-details-anon-on', 'details-anon-on'],
  [180, '180-event-create-2', 'event-create-2'],
  [181, '181-topic-pick', 'topic-pick'],
  [182, '182-quick-poll', 'quick-poll'],
  [183, '183-meme-templates', 'meme-templates'],
  [184, '184-meme-edit', 'meme-edit'],
  [185, '185-create-audience', 'create-audience'],
  // Pass 3 · the composers, the posting lifecycle and the create menu (rows 186–194)
  [186, '186-create-text', 'create-text'],
  [187, '187-create-poll', 'create-poll'],
  [188, '188-create-voice', 'create-voice'],
  [189, '189-create-gallery', 'create-gallery'],
  [190, '190-create-uploading', 'create-uploading'],
  [191, '191-create-posted', 'create-posted'],
  [192, '192-create-discard', 'create-discard'],
  [193, '193-content-types', 'content-types'],
  [194, '194-create-menu', 'create-menu'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
mkdirSync(`${REPO}/comparison/design-vs-app/create/app`, { recursive: true });
const browser = await chromium.launch(launchOptions());
const hashes = new Map();

const VARIANT = { row: 0, base: '', width: 375, theme: 'light' };

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

async function session(width, theme) {
  const height = 844;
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

for (const width of [375, 320]) {
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await session(width, theme);
    for (const [row, base, screen] of pick) {
      try {
        await fetch(`${MOCK}/__reset`);
        await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });
        VARIANT.row = row;
        VARIANT.base = base;
        VARIANT.width = width;
        VARIANT.theme = theme;

        /* Every row opens on its own door state: `?create07=<id>` renders the
           screen directly, so the plate is the screen as the door paints it. */
        await page.goto(`${BASE}?create07=${screen}`, { waitUntil: 'domcontentloaded' });
        /* Wait for the chapter view to mount and paint. The lazy chunk loads
           on demand, so give it a beat, then wait for the screen's root. */
        await page.locator('.c07-root').first().waitFor({ timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(900);

        const file = `${OUT}/${base}-${width}${theme === 'dark' ? '-dark' : ''}.png`;
        await page.screenshot({ path: file });
        execFileSync('python3', [
          `${REPO}/comparison/tools/signup/png-tag.py`, file,
          `Capture-Theme=${theme}`, `Capture-Width=${width}`, `Capture-Row=${row}`, `Capture-Step=${screen}`,
        ]);
        copyFileSync(file, `${REPO}/comparison/design-vs-app/create/app/${base}-${width}${theme === 'dark' ? '-dark' : ''}.png`);
        if (width === 375 && theme === 'light') {
          const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
          if (hashes.has(sha)) {
            console.error(`✗ rows ${hashes.get(sha)} and ${row} are byte-identical (${base})`);
            process.exit(2);
          }
          hashes.set(sha, row);
        }
        console.log('shot row', row, base, width, theme);
      } catch (error) {
        console.error(`✗ row ${row} ${base} ${width} ${theme}: ${String(error).split('\n')[0].slice(0, 600)}`);
        process.exitCode = 4;
      }
    }
    await ctx.close();
  }
}

await browser.close();
console.log('done');
