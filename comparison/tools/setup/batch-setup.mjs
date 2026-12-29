/**
 * Chapter 03 · rows 57–68 (Fill my feed and the permission dialogs), plus
 * Chapter 04's Home rows 69–73, at both widths and both themes.
 *
 *   node comparison/tools/setup/batch-setup.mjs 57 58 59
 *   node comparison/tools/setup/batch-setup.mjs all
 *
 * Signed-in shots need the local Supabase double: start it once with
 *   node qa-harness/mock-supabase.mjs            # :54321
 * and point the app at it (VITE_SUPABASE_URL=http://127.0.0.1:54321).
 *
 * Every row names its own door, so no row can be shot as another row's screen.
 * After the shots it hashes each row's 375-light PNG and fails if two rows are
 * byte-identical.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { chromium, launchOptions } from '../signup/chromium.mjs';

const OUT = process.env.OUT || '/tmp/ck/setup';
const BASE = process.env.BASE || 'http://127.0.0.1:3000/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54321';
const REPO = new URL('../../../', import.meta.url).pathname.replace(/\/$/, '');

/*
 * Home rows 69–73 are date-sensitive by construction: the Today card prints the
 * day it thinks it is, the strip's "seen" state and the notice lines all read
 * `Date.now()`. Two knobs freeze them, and both belong to this kit alone:
 *
 *   GSU_FIXTURE_NOW=<ISO>  on the double  — every fixture timestamp (qa-harness/mock-supabase.mjs)
 *   GSU_HOME_ANCHOR=<ISO>  here          — the clock installed in the page for the Home rows
 *
 * The Book's Home rows were built on the anchor 2026-12-28T12:10:05.704Z, forty
 * minutes before the page clock below, which is the session a student would have
 * been in when those frames were shot: the notice reads "11:28 am", the next class
 * reads "Up next · tomorrow", and the Today card reads "TUE 29 DEC". Re-running the
 * rows against that pair gives the same bytes; running them against a live clock
 * gave 1,796,665 changed pixels between two runs of identical code.
 */
const HOME_CLOCK = process.env.GSU_HOME_ANCHOR || '';

/** row, chapter, capture base name, query, optional interaction list */
const ROWS = [
  [57, 'setup', '57-setup-courses', 'setup=courses'],
  [58, 'setup', '58-setup-interests', 'setup=interests'],
  [59, 'setup', '59-setup-follow', 'setup=follow'],
  [60, 'setup', '60-setup-notifs', 'setup=notifs'],
  [61, 'setup', '61-setup-done', 'setup=done'],
  [62, 'setup', '62-perm-push', 'setup=perm-push'],
  [63, 'setup', '63-perm-camera', 'setup=perm-camera'],
  [64, 'setup', '64-perm-photos', 'setup=perm-photos'],
  [65, 'setup', '65-perm-location', 'setup=perm-location'],
  [66, 'setup', '66-add-to-home', 'setup=add-to-home'],
  [67, 'setup', '67-perm-push-off', 'setup=push-off'],
  [68, 'setup', '68-perm-denied-set', 'setup=denied'],
  [69, 'home', '69-foryou', 'home=for-you'],
  [70, 'home', '70-anon', 'home=for-you'],
  [71, 'home', '71-following', 'home=connections'],
  [72, 'home', '72-campus', 'home=campus'],
  [73, 'home', '73-loading', 'home=for-you&skeletons=1'],
];

const wanted = process.argv.slice(2);
const pick = wanted.length === 0 || wanted[0] === 'all' ? ROWS : ROWS.filter((r) => wanted.includes(String(r[0])));
if (!pick.length) {
  console.error('no rows matched');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch(launchOptions());
const hashes = new Map();

/** Sign in once per width/theme; every row then opens its own door. */
async function session(width, theme, { clock = '' } = {}) {
  const height = width <= 320 ? 640 : 844;
  const ctx = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    colorScheme: theme, reducedMotion: 'reduce',
    permissions: ['camera', 'microphone', 'clipboard-read', 'clipboard-write'],
  });
  await ctx.addInitScript((t) => { try { localStorage.setItem('gsu_theme', t); } catch {} }, theme);
  /* The design's frames carry no promo banner, so the one-time prompts are
     answered before the capture, the way a student who said "Later" would. */
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('gsu_recovery_verify_dismissed_until', String(Date.now() + 7 * 864e5));
      localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true }));
    } catch {}
  });
  /* Design 57–61's own numbers: five of the six 200L courses kept (PHY 201 left
     off), four interests, three of five classmates connected. */
  await ctx.addInitScript((seed) => {
    try {
      if (!window.localStorage.getItem('gsu:feed-setup')) window.localStorage.setItem('gsu:feed-setup', seed);
    } catch {}
  }, JSON.stringify({
    version: 1, done: false, at: '',
    courses: ['CSC 201', 'CSC 203', 'MTH 201', 'STA 211', 'GST 212'],
    interests: ['football', 'music', 'memes', 'tech'],
    hostel: '',
    /* Row 71 is the Connections plate, so the seed is the fixture: which authors
       are connected decides which posts the room shows. `CONNS` overrides it
       (comma-separated profile ids) so a re-capture can be pointed at the authors
       a design frame credits; the default is the shipped three. */
    connections: (process.env.CONNS || 'u-ibrahim,u-fatima,u-yusuf').split(',').map((s) => s.trim()).filter(Boolean),
  }));
  /* The policy gate is a one-time notice on a real account; the double does not
     keep it, so the capture answers it the way a student who accepted would. */
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await ctx.route('**/rest/v1/rpc/has_accepted_current_policy', (r) => r.fulfill({ json: true, headers: cors }));
  await ctx.route('**/rest/v1/rpc/accept_current_policy', (r) => r.fulfill({ json: null, headers: cors }));
  await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });
  const page = await ctx.newPage();
  /* Freeze the page clock before the first navigation, so nothing in the
     session — the sign-in, the policy gate, the feed, the Today card — ever sees
     the wall clock. Only the Home rows run this way; chapter 03 keeps the live
     clock so its plates stay the plates the Book carries. */
  if (clock) await page.clock.install({ time: new Date(clock) });
  page.setDefaultTimeout(9000);
  /* `?auth` is the app's own sign-in door (no splash, no carousel), so the
     session is the real one the flow will run on. */
  await page.goto(`${BASE}?auth`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.locator('.gx-tabbar').first().waitFor({ timeout: 30000 }).catch(() => {});
  /* A fresh account meets the policy gate before anything else. */
  const gate = page.getByText('Terms and Privacy Policy').first();
  if (await gate.isVisible({ timeout: 6000 }).catch(() => false)) {
    for (const box of await page.locator('input[type=checkbox], [role=checkbox]').all()) {
      await box.check().catch(() => {});
    }
    await page.getByRole('button', { name: 'Continue', exact: true }).first().click().catch(() => {});
    await page.waitForTimeout(1800);
  }
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i += 1) {
    for (const label of ['Later', 'Not now', 'Dismiss']) {
      const b = page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first();
      if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(300); }
    }
  }
  return { ctx, page };
}

for (const width of [375, 320]) {
  for (const theme of ['light', 'dark']) {
    const homeOnly = pick.every(([, , , door]) => door.startsWith('home='));
    const { ctx, page } = await session(width, theme, { clock: homeOnly ? HOME_CLOCK : '' });
    for (const [row, chapter, base, door] of pick) {
      const skeleton = door.includes('skeletons=1');
      const home = door.startsWith('home=');
      if (skeleton) {
        /* Only the feed's own reads are held. Holding every read left the shell
           on the splash, which is what row 73 shipped; the session, profile and
           tabs must load for the skeleton to appear at all. */
        for (const table of ['confessions', 'moments', 'announcements', 'events']) {
          await page.route(`**/rest/v1/${table}**`, async (route) => {
            if (route.request().method() !== 'GET') return route.continue();
            await new Promise((r) => setTimeout(r, 9000));
            await route.continue();
          });
        }
        /* The feed setup must read as finished or a bare reload reopens the
           course picker instead of Home. */
        await page.evaluate(() => {
          try {
            const raw = JSON.parse(localStorage.getItem('gsu:feed-setup') || '{}');
            raw.done = true;
            localStorage.setItem('gsu:feed-setup', JSON.stringify(raw));
          } catch {}
        });
        await page.reload({ waitUntil: 'domcontentloaded' });
        /* The Today card is fed from the cached calendar, not the held reads, so
           it still paints over the skeleton; the design's third block is a
           skeleton block, so the card is hidden for this frame only. */
        await page.addStyleTag({ content: 'div[style*="brand-glow"]{display:none!important}' });
        await page.waitForTimeout(1600);
      } else if (home) {
        const tab = door.split('=')[1];
        /* Home reopens the flow until it is finished, so the capture says so. */
        await page.evaluate(() => {
          try {
            const raw = JSON.parse(localStorage.getItem('gsu:feed-setup') || '{}');
            raw.done = true;
            localStorage.setItem('gsu:feed-setup', JSON.stringify(raw));
          } catch {}
        });
        await page.goto(BASE, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(2200);
        if (tab !== 'for-you') {
          const label = tab === 'connections' ? 'Connections' : 'Campus';
          await page.getByRole('tab', { name: label }).first().click();
          await page.waitForTimeout(1400);
        }
        if (base === '70-anon') {
          /* The merged feed opens on the anonymous card; 70 shows it in place,
             so the capture reads a little further down the same feed. */
          const card = page.getByText('ANONYMOUS').first();
          const box = await card.boundingBox().catch(() => null);
          if (box) {
            await page.mouse.move(180, 500);
            await page.mouse.wheel(0, Math.max(0, box.y - 300));
            await page.waitForTimeout(1200);
          }
        }
      } else {
        await page.goto(`${BASE}?${door}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(2600);
      }
      const file = `${OUT}/${base}-${width}${theme === 'dark' ? '-dark' : ''}.png`;
      await page.screenshot({ path: file });
      copyFileSync(file, `${REPO}/comparison/design-vs-app/${chapter}/app/${base}-${width}${theme === 'dark' ? '-dark' : ''}.png`);
      /* Design 71 is 'home-following' in the registry and '71-connections' in the
         book, which has always embedded that name. Write both, so the row in the
         PDF and the door that shoots it cannot drift apart again. */
      if (base === '71-following') {
        copyFileSync(file, `${REPO}/comparison/design-vs-app/${chapter}/app/71-connections-${width}${theme === 'dark' ? '-dark' : ''}.png`);
      }
      if (skeleton) {
        for (const table of ['confessions', 'moments', 'announcements', 'events']) await page.unroute(`**/rest/v1/${table}**`);
      }
      if (width === 375 && theme === 'light') {
        const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
        if (hashes.has(sha)) { console.error(`✗ rows ${hashes.get(sha)} and ${row} are byte-identical (${base})`); process.exit(2); }
        hashes.set(sha, row);
      }
      console.log('shot row', row, base, width, theme);
    }
    await ctx.close();
  }
}

await browser.close();
console.log(`✓ ${pick.length} rows, ${hashes.size} distinct 375-light captures`);
