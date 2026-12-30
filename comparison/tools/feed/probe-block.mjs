// scratch probe — row 83: Block from a post, the p.83 card, the feed filter, and
// the way back out through Settings › Blocked people.
import { chromium, launchOptions } from '../signup/chromium.mjs';

const BASE = 'http://127.0.0.1:3020/';
const MOCK = 'http://127.0.0.1:54321';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };

await fetch(`${MOCK}/__reset`, { method: 'POST' });
await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });

const browser = await chromium.launch(launchOptions());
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
const blocked = () => fetch(`${MOCK}/rest/v1/profiles?id=eq.u-me&select=blocked_users`).then((r) => r.json());
const openMenu = async (id) => {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2600);
  const c = page.locator(`[data-post-card="${id}"]`).first();
  await c.scrollIntoViewIfNeeded();
  await c.getByRole('button', { name: 'Options for this post' }).first().click();
  await page.waitForTimeout(900);
};
const rowTexts = () => page.evaluate(() => [...document.querySelectorAll('.gx-row')].map((n) => n.textContent.trim()));

console.log('feed at start:', (await cards()).join(','));

// --- a whisper offers no Block row, because the app is not given its author
await openMenu('w1');
const whisperRows = await rowTexts();
console.log('whisper menu:', JSON.stringify({ hasMute: whisperRows.some((t) => /^Mute /.test(t)), hasBlock: whisperRows.some((t) => /^Block /.test(t)) }));
await page.keyboard.press('Escape');
await page.waitForTimeout(500);

// --- named post: the menu row, then the card
await openMenu('p1');
const namedRows = await rowTexts();
console.log('named menu:', JSON.stringify(namedRows));
await page.getByRole('button', { name: /^Block Ibrahim Sani$/ }).first().click();
await page.waitForTimeout(700);
const card = await page.evaluate(() => {
  const alert = document.querySelector('[role="alertdialog"]');
  if (!alert) return { alert: false };
  const buttons = [...alert.querySelectorAll('button')].map((b) => b.textContent.trim());
  return {
    alert: true,
    heading: alert.querySelector('h2')?.textContent.trim(),
    body: alert.querySelector('p')?.textContent.trim(),
    buttons,
    width: Math.round(alert.getBoundingClientRect().width),
    flexDirection: getComputedStyle(alert.querySelector('.ab')).flexDirection,
  };
});
console.log('card:', JSON.stringify(card));

// --- Cancel writes nothing
await page.getByRole('button', { name: 'Cancel', exact: true }).first().click();
await page.waitForTimeout(600);
console.log('after cancel:', JSON.stringify({
  alertGone: !(await page.locator('[role="alertdialog"]').count()),
  feed: (await cards()).join(','),
  db: await blocked(),
}));

// --- Block really blocks
await openMenu('p1');
await page.getByRole('button', { name: /^Block Ibrahim Sani$/ }).first().click();
await page.waitForTimeout(600);
await page.locator('[role="alertdialog"]').getByRole('button', { name: 'Block', exact: true }).first().click();
await page.waitForTimeout(1400);
console.log('after block:', JSON.stringify({
  feed: (await cards()).join(','),
  toast: await page.evaluate(() => document.querySelector('[role="status"], .gx-toast')?.textContent.trim() ?? null),
  db: await blocked(),
}));

// --- reload: the server's truth, not a local list
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
console.log('after reload:', JSON.stringify({ feed: (await cards()).join(','), w1StillThere: (await cards()).includes('w1') }));

// --- the menu row on a blocked author's other post says Unblock
await openMenu('44444444-4444-4444-8444-444444444444').catch(() => {});
const still = await cards();
console.log('p1 gone everywhere?', JSON.stringify({ p1: still.includes('p1'), otherIbrahim: still.includes('44444444-4444-4444-8444-444444444444') }));

// --- Settings › Blocked people, and the way back
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2200);
await page.locator('.gx-tabbar').getByRole('button', { name: /Campus|Profile/ }).last().click().catch(() => {});
await page.waitForTimeout(900);
const gear = page.getByRole('button', { name: /^Open your profile/ }).first();
if (await gear.isVisible().catch(() => false)) { await gear.click(); await page.waitForTimeout(900); }
const settingsRow = page.getByRole('button', { name: /^Settings/ }).first();
if (await settingsRow.isVisible().catch(() => false)) { await settingsRow.click(); await page.waitForTimeout(1200); }
await page.getByText('Privacy & access', { exact: false }).first().click().catch(() => {});
await page.waitForTimeout(1100);
console.log('privacy page:', JSON.stringify((await page.evaluate(() => document.body.innerText)).split('\n').filter((l) => /block/i.test(l)).slice(0, 4)));
await page.getByText('Manage blocked people', { exact: false }).first().click().catch(() => {});
await page.waitForTimeout(1400);
const settingsText = await page.evaluate(() => document.body.innerText);
console.log('blocked page:', JSON.stringify({
  hasIbrahim: /Ibrahim/.test(settingsText),
  hasCount: /blocked/i.test(settingsText),
  excerpt: settingsText.split('\n').filter((l) => /Ibrahim|block/i.test(l)).slice(0, 6),
}));
const unblock = page.getByRole('button', { name: /^Unblock/ }).first();
if (await unblock.isVisible().catch(() => false)) {
  await unblock.click();
  await page.waitForTimeout(1500);
  console.log('after unblock:', JSON.stringify({ db: await blocked() }));
}
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
console.log('feed after unblock:', (await cards()).join(','));

await browser.close();
