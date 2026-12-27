// scratch probe — row 98 soft delete, Recently deleted + Restore, row 81 sheet
import { chromium, launchOptions } from '../signup/chromium.mjs';

const BASE = 'http://127.0.0.1:3020/';
const MOCK = 'http://127.0.0.1:54321';
const browser = await chromium.launch(launchOptions());
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
await fetch(`${MOCK}/__reset`, { method: 'POST' });
await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });

const ctx = await browser.newContext({
  viewport: { width: 375, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  colorScheme: 'light', reducedMotion: 'reduce',
});
await ctx.addInitScript(() => {
  localStorage.setItem('gsu_theme', 'light');
  localStorage.setItem('gsu_recovery_verify_dismissed_until', String(Date.now() + 7 * 864e5));
  localStorage.setItem('gsu:push-preprompt', JSON.stringify({ dismissals: 2, lastDismissedAt: Date.now(), turnedOn: true, settingsOffered: true }));
  const raw = JSON.parse(localStorage.getItem('gsu:feed-setup') || '{}');
  raw.done = true; raw.courses = []; raw.interests = []; raw.hostel = ''; raw.connections = [];
  localStorage.setItem('gsu:feed-setup', JSON.stringify(raw));
});
await ctx.route('**/rest/v1/rpc/has_accepted_current_policy', (r) => r.fulfill({ json: true, headers: cors }));
await ctx.route('**/rest/v1/rpc/accept_current_policy', (r) => r.fulfill({ json: null, headers: cors }));
const page = await ctx.newPage();
page.setDefaultTimeout(12000);
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
await page.goto(`${BASE}?auth`, { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
await page.locator('#idNumber').fill('UG25/QAT/9101');
await page.locator('#password').fill('Campus123');
await page.locator('form button[type=submit]').click();
await page.locator('.gx-tabbar').first().waitFor({ timeout: 30000 }).catch(() => {});
const gate = page.getByText('Terms and Privacy Policy').first();
if (await gate.isVisible({ timeout: 4000 }).catch(() => false)) {
  for (const box of await page.locator('input[type=checkbox], [role=checkbox]').all()) await box.check().catch(() => {});
  await page.getByRole('button', { name: 'Continue', exact: true }).first().click().catch(() => {});
  await page.waitForTimeout(1200);
}
for (const label of ['Later', 'Not now', 'Dismiss']) {
  const b = page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first();
  if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await page.waitForTimeout(200); }
}
const cards = () => page.evaluate(() => [...document.querySelectorAll('[data-post-card]')].map((n) => n.getAttribute('data-post-card')));
const db = () => fetch(`${MOCK}/rest/v1/confessions?id=eq.p3&select=id,deleted_at,deleted_by,archived_at`).then((r) => r.json());
const mine = () => fetch(`${MOCK}/rest/v1/rpc/my_confessions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
  .then((r) => r.json()).then((d) => d.map((x) => `${x.id}:deleted=${x.deleted_at ? 'yes' : 'no'}`));

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2600);
const openOwnMenu = async () => {
  const c = page.locator('[data-post-card="p3"]').first();
  await c.scrollIntoViewIfNeeded();
  await c.getByRole('button', { name: 'Options for this post' }).first().click();
  await page.waitForTimeout(900);
};

console.log('--- Archive instead');
await openOwnMenu();
await page.getByRole('button', { name: /^Delete post$/ }).first().click();
await page.waitForTimeout(900);
console.log('confirm block:', await page.evaluate(() => {
  const t = document.body.innerText;
  return JSON.stringify({
    title: /Delete this post\?/.test(t),
    promise: /restore it from Recently deleted for 30 days/.test(t),
    archiveInstead: /Archive instead/.test(t),
  });
}));
await page.getByRole('button', { name: /^Archive instead$/ }).first().click();
await page.waitForTimeout(2200);
console.log('db after archive-instead:', JSON.stringify(await db()));
console.log('feed cards:', JSON.stringify(await cards()));

console.log('--- Delete (soft)');
await fetch(`${MOCK}/rest/v1/confessions?id=eq.p3`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ archived_at: null }) });
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2400);
await openOwnMenu();
await page.getByRole('button', { name: /^Delete post$/ }).first().click();
await page.waitForTimeout(900);
await page.getByRole('button', { name: /^Delete$/ }).last().click();
await page.waitForTimeout(1200);
console.log('toast:', await page.evaluate(() => (document.body.innerText.match(/[^\n]*Recently deleted[^\n]*/) || ['none'])[0]));
console.log('db:', JSON.stringify(await db()));
console.log('feed cards:', JSON.stringify(await cards()));
console.log('my_confessions:', JSON.stringify(await mine()));
console.log('public GET has p3:', await fetch(`${MOCK}/rest/v1/confessions?id=eq.p3&select=id`).then((r) => r.json()).then((d) => d.length > 0));

console.log('--- Settings › Recently deleted (reached the way a student does)');
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2400);
await page.locator('[aria-label^="Open your profile"]').first().click();
await page.waitForTimeout(2200);
await page.getByRole('button', { name: /^Settings$/ }).first().click();
await page.waitForTimeout(2400);
const row = page.getByRole('button', { name: /Recently deleted/ }).first();
console.log('settings row visible:', await row.isVisible().catch(() => false));
if (await row.isVisible().catch(() => false)) {
  await row.click();
  await page.waitForTimeout(2200);
  const t = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const i = t.indexOf('Posts are kept here');
  console.log('PAGE:', i >= 0 ? t.slice(i, i + 220) : t.slice(0, 220));
  const restore = page.getByRole('button', { name: /^Restore$/ }).first();
  console.log('restore visible:', await restore.isVisible().catch(() => false));
  if (await restore.isVisible().catch(() => false)) {
    await restore.click();
    await page.waitForTimeout(2400);
    console.log('after restore, page:', await page.evaluate(() => /Nothing deleted recently/.test(document.body.innerText)));
    console.log('db:', JSON.stringify(await db()));
  }
}
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2600);
console.log('feed cards after restore:', JSON.stringify(await cards()));

console.log('--- row 81 help card');
await page.locator('[data-post-card="p1"]').first().scrollIntoViewIfNeeded().catch(() => {});
await page.locator('[data-post-card="p1"]').first().getByRole('button', { name: 'Options for this post' }).first().click();
await page.waitForTimeout(900);
await page.getByRole('button', { name: /^Report post$/ }).first().click();
await page.waitForTimeout(900);
const reason = page.getByRole('button', { name: /Self-harm|Self harm/ }).first();
console.log('self-harm reason found:', await reason.isVisible().catch(() => false), (await reason.textContent().catch(() => '')) || '');
if (await reason.isVisible().catch(() => false)) {
  await reason.click();
  await page.waitForTimeout(1400);
}
console.log('help sheet:', await page.evaluate(() => {
  const t = document.body.innerText.replace(/\s+/g, ' ');
  return JSON.stringify({
    notAlone: /You’re not alone/.test(t),
    inventedTitle: /Talk to someone first/.test(t),
    helpBtn: /Get help now/.test(t),
    callRow: /Call campus counselling/.test(t),
    hours: /Mon–Fri/.test(t),
    continueTxt: /Continue with the report/.test(t),
    tail: t.slice(-260),
  });
}));
console.log('icons in help card:', await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button, a')].filter((b) => /Get help now|Call campus counselling/.test(b.textContent || ''));
  return JSON.stringify(btns.map((b) => `${(b.textContent || '').trim()} → svg=${b.querySelectorAll('svg').length} classes=${b.className.split(' ').filter((c) => /bg-|text-/.test(c) && c !== 'text-ink').join(',')}`));
}));
await ctx.close();
await browser.close();
