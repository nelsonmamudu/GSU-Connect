/* Design p.82 'Report submitted' — behaviour probe, run against the local double as
 * ground truth (qa-harness/mock-supabase.mjs on MOCK_URL, default 54321) rather than
 * against the app's own memory:
 *
 *   1. the sheet only opens once report_confession resolves, and the post's menu row
 *      flips to a disabled 'Reported' behind it;
 *   2. Mute on the sheet writes the same device mute store the menu row uses
 *      (localStorage gsu:muted-authors), takes BOTH of that author's posts out of the
 *      feed, flips its own label to Unmute, and putting it back returns the feed;
 *   3. Block on the sheet opens p.83's card, and confirming it writes
 *      profiles.blocked_users and removes the author's posts for real;
 *   4. Done closes the sheet and writes nothing.
 *
 * Run: BASE=http://127.0.0.1:3020/ MOCK_URL=http://127.0.0.1:54321 \
 *        LD_LIBRARY_PATH=/tmp/al2023/lib node comparison/tools/feed/probe-report-done.mjs
 */
import { chromium, launchOptions } from '../signup/chromium.mjs';

const BASE = process.env.BASE || 'http://127.0.0.1:3020/';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:54321';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

const db = async (table, params = '') => {
  const res = await fetch(`${MOCK}/rest/v1/${table}?${params}`, { headers: { Accept: 'application/json' } });
  return res.json();
};
const feed = (page) => page.evaluate(() =>
  [...document.querySelectorAll('[data-post-card]')].map((n) => n.getAttribute('data-post-card')));
const blocked = async () => (((await db('profiles', 'id=eq.u-me&select=blocked_users'))[0] || {}).blocked_users);
const muted = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('gsu:muted-authors') || '[]'));
const sheet = (page) => page.evaluate(() => {
  const h = [...document.querySelectorAll('h3')].find((n) => /^Thanks for looking out$/.test((n.textContent || '').trim()));
  if (!h) return null;
  const col = h.parentElement;
  const names = [...col.querySelectorAll('button')].map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim());
  return { names, copy: (col.querySelector('p')?.textContent || '').replace(/\s+/g, ' ').trim() };
});
const settle = (page) => page.waitForFunction(() => {
  const open = [...document.querySelectorAll('.gx-sheet, [role="alertdialog"]')]
    .some((n) => n.getBoundingClientRect().height > 0);
  return !open;
}, { timeout: 6000 }).catch(() => undefined);

/* The sheet is closed the way a student closes it — the Done button, or Escape for the
   post menu, which has no Done of its own — and then the harness waits for the overlay to
   really be gone. Tapping into a scrim that is still animating out was the first version
   of this probe's failure, and it would have been read as a bug in the sheet. */
const closeSheet = async (page, { via = 'done' } = {}) => {
  for (let i = 0; i < 3; i += 1) {
    if (via === 'done') {
      const done = page.getByRole('button', { name: 'Done', exact: true }).filter({ visible: true }).first();
      if (await done.isVisible().catch(() => false)) await done.click().catch(() => {});
      else break;
    } else {
      await page.keyboard.press('Escape').catch(() => {});
    }
    await page.waitForTimeout(500);
    if (await settle(page)) break;
  }
  await page.keyboard.press('Escape').catch(() => {});
  await settle(page);
  await page.waitForTimeout(300);
};

const report = async (page, postId, reason) => {
  const card = page.locator(`[data-post-card="${postId}"]`).first();
  if (!(await card.count())) throw Error(`post ${postId} is not in the feed`);
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('button', { name: 'Options for this post' }).first().click();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /^Report post$/ }).first().click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: new RegExp('^' + reason) }).first().click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /^Send report$/ }).first().click();
  await page.waitForSelector('text=Thanks for looking out', { timeout: 6000 }).catch(() => undefined);
  await page.waitForTimeout(600);
};

const browser = await chromium.launch(launchOptions());
const ctx = await browser.newContext({
  viewport: { width: 375, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  colorScheme: 'light', reducedMotion: 'reduce',
});
await ctx.addInitScript(() => {
  localStorage.setItem('gsu_theme', 'light');
  localStorage.setItem('gsu_recovery_verify_dismissed_until', String(Date.now() + 7 * 864e5));
  localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true }));
  const r = JSON.parse(localStorage.getItem('gsu:feed-setup') || '{}');
  r.done = true; r.courses = r.courses || []; r.interests = r.interests || []; r.hostel = r.hostel || ''; r.connections = r.connections || [];
  localStorage.setItem('gsu:feed-setup', JSON.stringify(r));
});
await ctx.route('**/rest/v1/rpc/has_accepted_current_policy', (r) => r.fulfill({ json: true, headers: cors }));
await ctx.route('**/rest/v1/rpc/accept_current_policy', (r) => r.fulfill({ json: null, headers: cors }));

const page = await ctx.newPage();
page.setDefaultTimeout(9000);
await page.goto(`${BASE}?auth`, { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
await page.locator('#idNumber').fill('UG25/QAT/9101');
await page.locator('#password').fill('Campus123');
await page.locator('form button[type=submit]').click();
await page.locator('.gx-tabbar').first().waitFor({ timeout: 30000 }).catch(() => undefined);
const gate = page.getByText('Terms and Privacy Policy').first();
if (await gate.isVisible({ timeout: 6000 }).catch(() => false)) {
  for (const b of await page.locator('input[type=checkbox], [role=checkbox]').all()) await b.check().catch(() => {});
  await page.getByRole('button', { name: 'Continue', exact: true }).first().click().catch(() => {});
  await page.waitForTimeout(1500);
}
for (const label of ['Later', 'Not now', 'Dismiss']) {
  const b = page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first();
  if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(250); }
}

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3200);
console.log('feed at start:', await feed(page));

/* 1 — the whisper's sheet has no follow-ups, and Done writes nothing */
await report(page, 'w1', 'Harassment or bullying');
const wSheet = await sheet(page);
console.log('whisper sheet:', JSON.stringify(wSheet));
await closeSheet(page);
console.log('after Done: muted=', JSON.stringify(await muted(page)), 'blocked=', JSON.stringify(await blocked()), 'feed=', await feed(page));

/* 2 — the menu now reads Reported and is disabled, on the post that was reported */
const p1 = page.locator('[data-post-card="w1"]').first();
await p1.scrollIntoViewIfNeeded();
await p1.getByRole('button', { name: 'Options for this post' }).first().click();
await page.waitForTimeout(800);
const rows = await page.evaluate(() => [...document.querySelectorAll('.gx-row')].map((n) => ({
  t: n.textContent.replace(/\s+/g, ' ').trim(), dis: n.hasAttribute('disabled') || n.getAttribute('aria-disabled') === 'true',
})));
const reportedRow = rows.filter((r) => /Report/i.test(r.t));
console.log('w1 menu after a report:', JSON.stringify(reportedRow));
if (reportedRow.length !== 1 || !/^Reported$/.test(reportedRow[0].t) || !reportedRow[0].dis) {
  throw Error('the reported post is not marked Reported+disabled: ' + JSON.stringify(reportedRow));
}
await closeSheet(page, { via: 'escape' });

/* 3 — Mute from the sheet: same store as the menu row, both posts leave the feed */
await report(page, 'p1', 'Spam or scam');
const nSheet = await sheet(page);
console.log('named sheet:', JSON.stringify(nSheet));
await page.getByRole('button', { name: /^Mute Ibrahim Sani$/ }).first().click();
await page.waitForTimeout(1200);
console.log('after Mute:', JSON.stringify({
  store: await muted(page),
  feed: await feed(page),
  label: (await sheet(page))?.names,
}));
await page.getByRole('button', { name: /^Unmute Ibrahim Sani$/ }).first().click();
await page.waitForTimeout(1200);
console.log('after Unmute:', JSON.stringify({ store: await muted(page), feed: await feed(page) }));
await closeSheet(page);

/* 4 — Block from the sheet reaches p.83's card and the database */
await report(page, 'p2', 'Spam or scam');
await page.getByRole('button', { name: /^Block Yusuf Adamu$/ }).first().click();
await page.waitForSelector('[role="alertdialog"]', { timeout: 4000 }).catch(() => undefined);
const card = await page.evaluate(() => {
  const el = document.querySelector('[role="alertdialog"]');
  return el ? { h2: (el.querySelector('h2')?.textContent || '').trim(), buttons: [...el.querySelectorAll('button')].map((b) => (b.textContent || '').trim()) } : null;
});
console.log('card from the sheet:', JSON.stringify(card));
await page.locator('[role="alertdialog"]').getByRole('button', { name: 'Block', exact: true }).click();
await page.waitForTimeout(2200);
console.log('after Block:', JSON.stringify({ blocked: await blocked(), feed: await feed(page) }));

/* 5 — reload: the block is still applied, and no sheet reappears */
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3200);
console.log('after reload:', JSON.stringify({ blocked: await blocked(), feed: await feed(page), sheet: await sheet(page) }));

await browser.close();
