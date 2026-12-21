// Batch 5 (Explore, Directory, Market & Rides, Search, Notifications, Profile, Settings, Saved & Verification)
// 5-way capture across:
//   Original A  -> http://127.0.0.1:4101/original-a.html
//   Original B  -> http://127.0.0.1:4101/original-b.html
//   Refined     -> http://127.0.0.1:4102/
//   Final       -> http://127.0.0.1:4103/?app=native#app
//   Current App -> http://127.0.0.1:3000/

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('/tmp/browser-tools/package.json');
const { chromium } = require('playwright-core');

const ROOT = '/home/user/GSU-Connect';
const OUT = path.join(ROOT, 'comparison/shots/batch5');
fs.mkdirSync(OUT, { recursive: true });

const BUILDS = [
  { id: 'origA', label: 'Original A', sub: 'Static HTML v1' },
  { id: 'origB', label: 'Original B', sub: 'Early React v1' },
  { id: 'refined', label: 'Refined', sub: 'React + Tailwind' },
  { id: 'final', label: 'Final Prototype', sub: 'Pre-implementation' },
  { id: 'current', label: 'Current App', sub: 'Live repo build' },
];
for (const b of BUILDS) fs.mkdirSync(path.join(OUT, b.id), { recursive: true });

const SCENARIOS = [
  {
    id: '01-explore-people',
    title: 'Explore Root: People & Study Buddies',
    diffSummary: 'All 5 builds open Explore on the People directory with Search/Filters, Study Buddies, and People/Market/Rides switching.',
  },
  {
    id: '02-explore-people-filter',
    title: 'Explore: Directory Filters (Sheet vs Chips)',
    diffSummary: 'Orig A & Orig B filter inline via directory chips; Refined & Final open a dedicated Filters bottom sheet; Current App toggles an inline Faculty & Role filter sheet.',
  },
  {
    id: '03-explore-market',
    title: 'Explore: Campus Market (Live vs Launch Gate)',
    diffSummary: 'Orig A, Orig B & Refined render full student marketplace listings; Final & Current App replace Market with a "Coming soon" launch gate + Notify me.',
  },
  {
    id: '04-explore-rides',
    title: 'Explore: Rides & Errands (Live vs Launch Gate)',
    diffSummary: 'Orig A, Orig B & Refined render live carpool/errand requests; Final & Current App replace Rides with a "Coming soon" launch gate.',
  },
  {
    id: '05-person-profile',
    title: 'Person Profile Screen',
    diffSummary: 'Orig A, Orig B, Refined & Final push a full classmate profile; Current App opens a Contact info sheet from Explore People (PersonProfileScreen is pushed from Search/Posts).',
  },
  {
    id: '06-search-empty',
    title: 'Global Search (Recents & Suggestions)',
    diffSummary: 'Orig A, Refined, Final & Current push a dedicated Search screen with recent queries; Orig B triggers a toast placeholder on Search tap.',
  },
  {
    id: '07-search-results',
    title: 'Global Search: Live Query ("CSC")',
    diffSummary: 'Orig A, Refined, Final & Current return grouped matches across people, notices, chats, posts & files; absent in Orig B.',
  },
  {
    id: '08-notifications-centre',
    title: 'Notifications Centre',
    diffSummary: 'Orig A, Refined, Final & Current push a grouped Notifications screen with Mark all read; Orig B presents notifications inside a bottom sheet.',
  },
  {
    id: '09-notifications-mark-read',
    title: 'Notifications: Mark All Read',
    diffSummary: 'Orig A, Refined, Final & Current clear unread indicators via Mark all read; absent in Orig B.',
  },
  {
    id: '10-profile-me',
    title: 'Own Profile ("Me" + Stats & Badges)',
    diffSummary: 'All 5 builds show own identity, department/level, stats, badges, and Settings access (Orig B embeds Settings directly below Department League).',
  },
  {
    id: '11-profile-member-card-flip',
    title: 'Profile: Member Card Flip (QR Back)',
    diffSummary: 'Orig B, Refined, Final & Current feature a 3D-flipping GSU Connect Member Card revealing a QR code; Orig A renders a static Member card without flip.',
  },
  {
    id: '12-profile-edit-sheet',
    title: 'Profile: Edit Profile Sheet',
    diffSummary: 'Orig A, Final & Current open an Edit Profile sheet for name/bio/study courses; Refined confirms via toast; absent in Orig B.',
  },
  {
    id: '13-settings-root',
    title: 'Settings Root',
    diffSummary: 'Orig A, Refined, Final & Current push a grouped iOS-style Settings screen; Orig B embeds Settings rows at the bottom of Profile.',
  },
  {
    id: '14-settings-appearance',
    title: 'Settings: Appearance & Liquid Glass',
    diffSummary: 'Orig A, Refined, Final & Current push an Appearance screen (theme, text size, Liquid Glass tint/transparency); Orig B uses an inline Dark appearance switch.',
  },
  {
    id: '15-settings-notifications',
    title: 'Settings: Notifications & Quiet Hours',
    diffSummary: 'Orig A, Refined, Final & Current push granular Notification & Quiet Hours controls; absent as a dedicated screen in Orig B.',
  },
  {
    id: '16-settings-privacy-security',
    title: 'Settings: Privacy & Account Security',
    diffSummary: 'Orig A, Refined, Final & Current provide dedicated Privacy / Account Security pages (recovery email, password, sessions); absent in Orig B.',
  },
  {
    id: '17-settings-data-storage',
    title: 'Settings: Data Saver & Offline Storage',
    diffSummary: 'Orig A, Refined, Final & Current expose Lite mode & offline storage management; absent as a dedicated screen in Orig B.',
  },
  {
    id: '18-saved-content',
    title: 'Saved Posts & Starred Messages',
    diffSummary: 'Orig A, Refined, Final & Current open a dedicated Saved screen; Orig B displays an inline toast summary.',
  },
  {
    id: '19-verification-admin-queue',
    title: 'Verification Queue & Admin Workspace',
    diffSummary: 'Orig A, Refined, Final & Current unlock a Staff/Founder Verification Queue (Current App adds full Admin Workspace); absent in Orig B.',
  },
  {
    id: '20-connect-card-sheet',
    title: 'My Connect Card / Share Sheet',
    diffSummary: 'Final & Current open a dedicated "My connect card" sheet with QR flip & Share card CTA; Refined opens the Share sheet from Profile; absent in Orig A & Orig B.',
  },
];

const results = {};
for (const s of SCENARIOS) {
  results[s.id] = { id: s.id, title: s.title, diffSummary: s.diffSummary, summary: s.diffSummary, hasDifferences: true, cells: {} };
}

async function shot(page, buildId, scenId, target, status = 'ok', note = '') {
  const file = path.join(OUT, buildId, `${scenId}.jpg`);
  const rel = `shots/batch5/${buildId}/${scenId}.jpg`;
  if (target) {
    await target.screenshot({ path: file, type: 'jpeg', quality: 86 });
    results[scenId].cells[buildId] = { status, image: rel, note };
  } else {
    results[scenId].cells[buildId] = { status, image: null, note };
  }
}

async function waitStable(page, ms = 380) {
  await page.waitForTimeout(ms);
}

// -----------------------------------------------------------------------------
// 1) ORIGINAL A
// -----------------------------------------------------------------------------
async function captureOrigA(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4101/original-a.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => { st.account = 'approved'; applyAccount(); });
  await waitStable(page, 400);

  const phone = page.locator('.phone');
  await page.locator('.tabbar button[data-tab="explore"]').click();
  await waitStable(page, 450);

  // 01 Explore People
  await shot(page, 'origA', '01-explore-people', phone);

  // 02 Explore People filter (inline My dept chip)
  await page.locator('[data-set="dirFilter:dept"]:visible').first().click();
  await waitStable(page, 320);
  await shot(page, 'origA', '02-explore-people-filter', phone, 'diff', 'Filters inline via directory chips instead of a dedicated Filters bottom sheet.');
  await page.locator('[data-set="dirFilter:all"]:visible').first().click();
  await waitStable(page, 250);

  // 03 Explore Market
  await page.locator('[data-set="exploreTab:market"]:visible').first().click();
  await waitStable(page, 380);
  await shot(page, 'origA', '03-explore-market', phone);

  // 04 Explore Rides
  await page.locator('[data-set="exploreTab:rides"]:visible').first().click();
  await waitStable(page, 380);
  await shot(page, 'origA', '04-explore-rides', phone);

  await page.locator('[data-set="exploreTab:people"]:visible').first().click();
  await waitStable(page, 300);

  // 05 Person profile
  await page.locator('[data-go^="user:"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '05-person-profile', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 06 Search empty & 07 Search results
  await page.locator('.tabbar button[data-tab="pulse"]').click();
  await waitStable(page, 350);
  await page.locator('button[data-go="search"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '06-search-empty', phone);

  await page.locator('#sq:visible').fill('CSC');
  await waitStable(page, 320);
  await shot(page, 'origA', '07-search-results', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 08 Notifications & 09 Mark all read
  await page.locator('button[data-go="notifications"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '08-notifications-centre', phone);

  await page.locator('[data-act="readAll"]:visible').click();
  await waitStable(page, 320);
  await shot(page, 'origA', '09-notifications-mark-read', phone);
  await page.evaluate(() => { document.querySelectorAll('#toast,.toast').forEach((t) => { t.innerHTML = ''; t.classList.remove('on'); }); });
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 10 Own Profile
  await page.locator('button[data-go="profile"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '10-profile-me', phone);

  // 11 Member card flip (static card in Orig A)
  await shot(page, 'origA', '11-profile-member-card-flip', null, 'missing', 'Member card is static in Original A; does not flip to a QR back.');

  // 12 Edit profile sheet
  await page.locator('[data-sheet="editprofile"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '12-profile-edit-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);

  // 13 Settings root (enable Dept Admin so Staff tools appear too or capture standard Settings first)
  await page.locator('button[data-go="settings"]:visible').last().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '13-settings-root', phone);

  // 14 Appearance
  await page.locator('[data-go="appearance"]:visible').first().click();
  await waitStable(page, 400);
  await shot(page, 'origA', '14-settings-appearance', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 320);

  // 15 Notifications settings
  await page.locator('[data-go="notifsettings"]:visible').first().click();
  await waitStable(page, 400);
  await shot(page, 'origA', '15-settings-notifications', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 320);

  // 16 Privacy / Security
  await page.locator('[data-go="security"]:visible').first().click();
  await waitStable(page, 400);
  await shot(page, 'origA', '16-settings-privacy-security', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 320);

  // 17 Data & Storage
  await page.locator('[data-go="datastorage"]:visible').first().click();
  await waitStable(page, 400);
  await shot(page, 'origA', '17-settings-data-storage', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 320);

  // 18 Saved
  await page.locator('[data-go="saved"]:visible').first().click();
  await waitStable(page, 400);
  await shot(page, 'origA', '18-saved-content', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 320);

  // 19 Verification queue (Dept Admin)
  await page.evaluate(() => { PEOPLE.me.role = 'Dept Admin'; rerender(); });
  await waitStable(page, 300);
  await page.locator('[data-go="review"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '19-verification-admin-queue', phone);

  // 20 Connect card sheet (missing in Orig A)
  await shot(page, 'origA', '20-connect-card-sheet', null, 'missing', 'No My connect card sheet in Original A.');

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 2) ORIGINAL B
// -----------------------------------------------------------------------------
async function captureOrigB(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4101/original-b.html', { waitUntil: 'networkidle' });
  await waitStable(page, 500);

  const phone = page.locator('[class*="rounded-[52px]"]').first();
  await page.locator('aside').getByRole('button', { name: 'Explore', exact: true }).first().click();
  await waitStable(page, 450);

  // 01 Explore People
  await shot(page, 'origB', '01-explore-people', phone);

  // 02 Explore People filter (inline My dept chip)
  await phone.locator('button:visible:has-text("My dept")').first().click();
  await waitStable(page, 320);
  await shot(page, 'origB', '02-explore-people-filter', phone, 'diff', 'Filters inline via directory chips; no Filters bottom sheet.');
  await phone.locator('button:visible').filter({ hasText: /^All$/ }).first().click();
  await waitStable(page, 250);

  // 03 Explore Market
  await phone.locator('button:visible:has-text("Market")').first().click();
  await waitStable(page, 380);
  await shot(page, 'origB', '03-explore-market', phone);

  // 04 Explore Rides
  await phone.locator('button:visible:has-text("Rides")').first().click();
  await waitStable(page, 380);
  await shot(page, 'origB', '04-explore-rides', phone);

  await phone.locator('button:visible:has-text("People")').first().click();
  await waitStable(page, 300);

  // 05 Person profile (click peer row)
  await phone.locator('button:visible:has-text("Ibrahim"), button:visible:has-text("Hauwa"), button:visible:has-text("Musa")').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '05-person-profile', phone);
  await phone.locator('button:visible[aria-label="Back"]').last().click();
  await waitStable(page, 350);

  // 06 Search (toast only on Pulse) & 07 missing
  await page.locator('aside').getByRole('button', { name: 'Pulse', exact: true }).first().click();
  await waitStable(page, 400);
  await phone.locator('button:visible[aria-label="Search"]').first().click();
  await waitStable(page, 300);
  await shot(page, 'origB', '06-search-empty', phone, 'diff', 'Search icon shows a toast ("Search: people, posts, courses") with no dedicated Search screen.');
  await shot(page, 'origB', '07-search-results', null, 'missing', 'No interactive search results screen in Original B.');
  await waitStable(page, 2100);

  // 08 Notifications sheet & 09 Mark all read missing
  await phone.locator('button:visible[aria-label="Notifications"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '08-notifications-centre', phone, 'diff', 'Opens Notifications inside a bottom sheet rather than a pushed screen.');
  await shot(page, 'origB', '09-notifications-mark-read', null, 'missing', 'No Mark all read action in Original B’s notification sheet.');
  await phone.locator('div.z-40 .anim-fade-in').first().click({ position: { x: 20, y: 20 }, force: true });
  await waitStable(page, 400);

  // 10 Own Profile
  await phone.locator('button:visible[aria-label="Your profile"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '10-profile-me', phone);

  // 11 Member card flip
  await phone.locator('button:visible[aria-label="Flip card"]').first().click();
  await waitStable(page, 850);
  await shot(page, 'origB', '11-profile-member-card-flip', phone);

  await shot(page, 'origB', '12-profile-edit-sheet', null, 'missing', 'No Edit profile sheet in Original B.');

  // 13 Settings root (inline at bottom of Profile)
  await phone.getByText('Settings', { exact: true }).first().scrollIntoViewIfNeeded();
  await waitStable(page, 380);
  await shot(page, 'origB', '13-settings-root', phone, 'diff', 'Settings rows are embedded directly at the bottom of the Profile screen.');

  // 14 Dark appearance toggle
  await phone.locator('button:visible[role="switch"], label:visible:has-text("Dark appearance")').first().click().catch(async () => {
    await phone.getByText('Dark appearance').first().click();
  });
  await waitStable(page, 380);
  await shot(page, 'origB', '14-settings-appearance', phone, 'diff', 'Toggles Dark appearance inline on Profile; no separate Appearance screen.');
  await phone.getByText('Dark appearance').first().click().catch(() => {});
  await waitStable(page, 250);

  await shot(page, 'origB', '15-settings-notifications', null, 'missing', 'Only a single inline switch on Profile; no dedicated Notification settings page.');
  await shot(page, 'origB', '16-settings-privacy-security', null, 'missing', 'Privacy & blocked row shows a toast only in Original B.');
  await shot(page, 'origB', '17-settings-data-storage', null, 'missing', 'Data saver row shows a toast only in Original B.');

  // 18 Saved & starred (toast in Orig B)
  await phone.getByText('Saved & starred').first().click();
  await waitStable(page, 300);
  await shot(page, 'origB', '18-saved-content', phone, 'diff', 'Saved & starred triggers a toast placeholder in Original B.');

  // 19 & 20 missing
  await shot(page, 'origB', '19-verification-admin-queue', null, 'missing', 'No Staff Verification queue in Original B.');
  await shot(page, 'origB', '20-connect-card-sheet', null, 'missing', 'No Connect card sheet in Original B.');

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 3) REFINED
// -----------------------------------------------------------------------------
async function captureRefined(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4102/', { waitUntil: 'networkidle' });
  await waitStable(page, 450);

  const phone = page.locator('.ios');
  const navTab = (t) => page.locator('.ios nav button').filter({ hasText: t }).first();
  await navTab('Explore').click();
  await waitStable(page, 450);

  // 01 Explore People
  await shot(page, 'refined', '01-explore-people', phone);

  // 02 Filters sheet
  await page.locator('.ios button[aria-label="Filters"]').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '02-explore-people-filter', phone);
  await page.locator('.ios [class*="z-[70]"] .a-fade').click({ position: { x: 20, y: 20 }, force: true });
  await waitStable(page, 400);

  // 03 Explore Market
  await page.locator('.ios').getByRole('button', { name: 'Market', exact: true }).first().click();
  await waitStable(page, 380);
  await shot(page, 'refined', '03-explore-market', phone);

  // 04 Explore Rides
  await page.locator('.ios').getByRole('button', { name: 'Rides', exact: true }).first().click();
  await waitStable(page, 380);
  await shot(page, 'refined', '04-explore-rides', phone);

  await page.locator('.ios').getByRole('button', { name: 'People', exact: true }).first().click();
  await waitStable(page, 300);

  const refBack = async () => {
    await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').first().evaluate((b) => b.click());
    await waitStable(page, 400);
  };

  // 05 Person profile
  await page.locator('.ios .row-press').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '05-person-profile', phone);
  await refBack();

  // 06 Search empty & 07 Search results
  await page.locator('.ios button:has-text("Search people, items, rides")').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '06-search-empty', phone);

  await page.locator('.ios .a-push').last().locator('input').first().fill('CSC');
  await waitStable(page, 350);
  await shot(page, 'refined', '07-search-results', phone);
  await page.locator('.ios .a-push').last().getByRole('button', { name: 'Cancel', exact: true }).click();
  await waitStable(page, 350);

  // 08 Notifications & 09 Mark all read
  await page.locator('.ios button[aria-label="Notifications"]').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '08-notifications-centre', phone);

  await page.locator('.ios .a-push').last().locator('button:has-text("Mark all read")').click();
  await waitStable(page, 350);
  await shot(page, 'refined', '09-notifications-mark-read', phone);
  await refBack();

  // 10 Own Profile
  await page.locator('.ios button[aria-label="Your profile"]').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '10-profile-me', phone);

  // 11 Member card flip
  await page.locator('.ios .a-push').last().locator('button[aria-label="Member card. Tap to flip"]').click();
  await waitStable(page, 900);
  await shot(page, 'refined', '11-profile-member-card-flip', phone);

  // 12 Edit profile (toast in Refined)
  await page.locator('.ios .a-push').last().getByRole('button', { name: 'Edit profile', exact: true }).click();
  await waitStable(page, 320);
  await shot(page, 'refined', '12-profile-edit-sheet', phone, 'diff', 'Edit profile shows a toast ("Edit profile opens here") instead of a form sheet.');
  await waitStable(page, 2100);

  // 20 Connect / Share sheet from Profile
  await page.locator('.ios .a-push').last().getByRole('button', { name: 'Share', exact: true }).first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '20-connect-card-sheet', phone, 'diff', 'Profile Share opens the general Share sheet rather than a dedicated Connect card sheet.');
  await page.locator('.ios [class*="z-[70]"] .a-fade').click({ position: { x: 20, y: 20 }, force: true });
  await waitStable(page, 400);

  // 13 Settings root
  await page.locator('.ios .a-push').last().locator('button[aria-label="Settings"]').click({ force: true });
  await waitStable(page, 450);
  await shot(page, 'refined', '13-settings-root', phone);

  // 14 Appearance
  await page.locator('.ios .a-push').last().getByText('Appearance', { exact: true }).click();
  await waitStable(page, 420);
  await shot(page, 'refined', '14-settings-appearance', phone);
  await refBack();

  // 15 Notifications settings
  await page.locator('.ios .a-push').last().getByText('Notifications', { exact: true }).click();
  await waitStable(page, 420);
  await shot(page, 'refined', '15-settings-notifications', phone);
  await refBack();

  // 16 Account security
  await page.locator('.ios .a-push').last().getByText('Account security', { exact: true }).click();
  await waitStable(page, 420);
  await shot(page, 'refined', '16-settings-privacy-security', phone);
  await refBack();

  // 17 Data saver & storage
  await page.locator('.ios .a-push').last().getByText('Data saver and storage', { exact: true }).click();
  await waitStable(page, 420);
  await shot(page, 'refined', '17-settings-data-storage', phone);
  await refBack();

  // 18 Saved / Starred
  await page.locator('.ios .a-push').last().getByText('Starred messages', { exact: true }).click();
  await waitStable(page, 420);
  await shot(page, 'refined', '18-saved-content', phone);
  await refBack();

  // 19 Verification queue (switch role via Switchboard "Scenarios" button)
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Dept admin', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await waitStable(page, 300);
  await page.locator('.ios .a-push').last().getByText('Verification queue', { exact: true }).click();
  await waitStable(page, 420);
  await shot(page, 'refined', '19-verification-admin-queue', phone);

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 4) FINAL PROTOTYPE
// -----------------------------------------------------------------------------
async function captureFinal(browser) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    localStorage.setItem('gsu.prefs', JSON.stringify({
      account: 'approved', role: 'student', dark: false, hc: false, ts: 1, rm: false, onb: true,
    }));
  });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4103/?app=native#app', { waitUntil: 'networkidle' });
  await waitStable(page, 500);

  const phone = page.locator('#ph');
  const topLayer = page.locator('#stage .layer.push').last();
  await page.locator('button.tb[data-a="tab"][data-t="explore"]').click();
  await waitStable(page, 450);

  // 01 Explore People
  await shot(page, 'final', '01-explore-people', phone);

  // 02 Filters sheet
  await page.locator('[data-pane="explore"] [data-a="filters"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '02-explore-people-filter', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 300);

  // 03 Explore Market (Coming soon launch gate)
  await page.locator('[data-pane="explore"] [data-a="seg"][data-k="eseg"][data-v="market"]').click();
  await waitStable(page, 350);
  await shot(page, 'final', '03-explore-market', phone, 'diff', 'Launch-gated "Coming soon" card with Notify me toggle instead of live listings.');

  // 04 Explore Rides (Coming soon launch gate)
  await page.locator('[data-pane="explore"] [data-a="seg"][data-k="eseg"][data-v="rides"]').click();
  await waitStable(page, 350);
  await shot(page, 'final', '04-explore-rides', phone, 'diff', 'Launch-gated "Coming soon" card instead of live rides.');

  await page.locator('[data-pane="explore"] [data-a="seg"][data-k="eseg"][data-v="people"]').click();
  await waitStable(page, 300);

  // 05 Person profile
  await page.locator('[data-pane="explore"] [data-a="person"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '05-person-profile', phone);
  await page.evaluate(() => { popToRoot(true); });
  await waitStable(page, 320);

  // 06 Search empty & 07 Search results
  await page.locator('[data-pane="explore"] [data-a="search"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '06-search-empty', phone);

  await topLayer.locator('#sq').fill('CSC');
  await waitStable(page, 350);
  await shot(page, 'final', '07-search-results', phone);
  await page.evaluate(() => { popToRoot(true); });
  await waitStable(page, 320);

  // 08 Notifications & 09 Mark all read
  await page.locator('[data-pane="explore"] [data-a="notifs"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '08-notifications-centre', phone);

  await topLayer.locator('[data-a="readall"]').first().click();
  await waitStable(page, 350);
  await shot(page, 'final', '09-notifications-mark-read', phone);
  await waitStable(page, 2100);
  await page.evaluate(() => {
    document.querySelectorAll('#toast,.toast').forEach((t) => { t.innerHTML = ''; t.classList.remove('on'); });
    popToRoot(true);
  });
  await waitStable(page, 320);

  // 10 Own Profile ("Me")
  await page.locator('[data-pane="explore"] [data-a="me"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '10-profile-me', phone);

  // 11 Member card flip
  await topLayer.locator('[data-a="flipcard"]').first().click();
  await waitStable(page, 900);
  await shot(page, 'final', '11-profile-member-card-flip', phone);

  // 12 Edit profile sheet
  await topLayer.locator('[data-a="editprofile"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '12-profile-edit-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 300);

  // 20 Connect card sheet
  await topLayer.locator('[data-a="connectcard"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '20-connect-card-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 300);

  // 13 Settings root
  await topLayer.locator('[data-a="settings"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '13-settings-root', phone);

  // 14 Appearance
  await topLayer.locator('[data-a="setpage"][data-id="appearance"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '14-settings-appearance', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 320);

  // 15 Notifications settings
  await topLayer.locator('[data-a="setpage"][data-id="notifs"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '15-settings-notifications', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 320);

  // 16 Account security
  await topLayer.locator('[data-a="setpage"][data-id="security"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '16-settings-privacy-security', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 320);

  // 17 Data saver & storage
  await topLayer.locator('[data-a="setpage"][data-id="data"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '17-settings-data-storage', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 320);

  // 18 Saved
  await topLayer.locator('[data-a="saved"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '18-saved-content', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 320);

  // 19 Verification queue (enable admin role & open verification)
  await page.evaluate(() => { PF.role = 'admin'; push('verification'); });
  await waitStable(page, 450);
  await shot(page, 'final', '19-verification-admin-queue', phone);

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 5) CURRENT APP
// -----------------------------------------------------------------------------
async function captureCurrent(browser) {
  await fetch('http://127.0.0.1:54321/__reset', { method: 'POST' });

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
  await waitStable(page, 450);

  await page.getByRole('button', { name: 'Sign in' }).first().click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.getByRole('button', { name: 'Campus', exact: true }).first().waitFor({ timeout: 30000 });
  await waitStable(page, 1400);
  for (const label of ['Later', 'Dismiss', 'Not now']) {
    const b = page.getByRole('button', { name: label, exact: true }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await waitStable(page, 300); }
  }

  // Go to Explore tab
  await page.locator('nav[aria-label="Primary navigation"] button:visible').filter({ hasText: 'Explore' }).first().click();
  await waitStable(page, 600);

  // 01 Explore People
  await shot(page, 'current', '01-explore-people', page);

  // 02 Explore Faculty & role filters
  await page.locator('button[aria-label="Faculty and role filters"]').click();
  await waitStable(page, 400);
  await shot(page, 'current', '02-explore-people-filter', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 350);

  // 03 Explore Market (Coming soon launch gate)
  await page.locator('section[aria-label="Explore"] button:has-text("Market")').first().click();
  await waitStable(page, 350);
  await shot(page, 'current', '03-explore-market', page, 'diff', 'Launch-gated "Coming soon" screen when LAUNCH_SCOPE.marketplace is false.');

  // 04 Explore Rides (Coming soon launch gate)
  await page.locator('section[aria-label="Explore"] button:has-text("Rides")').first().click();
  await waitStable(page, 350);
  await shot(page, 'current', '04-explore-rides', page, 'diff', 'Launch-gated "Coming soon" screen when LAUNCH_SCOPE.ridesErrands is false.');

  await page.locator('section[aria-label="Explore"] [role="tab"], section[aria-label="Explore"] button').filter({ hasText: /^People$/ }).first().click();
  await waitStable(page, 400);

  const curBack = async () => {
    await page.locator('button[aria-label="Back"]:visible, button[aria-label^="Back to"]:visible').last().click();
    await waitStable(page, 380);
  };

  // 05 Person profile (Explore opens Contact info sheet)
  await page.locator('section[aria-label="Explore"] button:has-text("Ibrahim Sani")').first().click();
  await waitStable(page, 500);
  await shot(page, 'current', '05-person-profile', page, 'diff', 'Explore People opens a "Contact info" GlassSheet instead of pushing the full PersonProfileScreen.');
  await page.keyboard.press('Escape');
  await waitStable(page, 380);

  // 06 Search empty & 07 Search results
  await page.locator('section[aria-label="Explore"] button:has-text("Search people")').first().click();
  await waitStable(page, 450);
  await shot(page, 'current', '06-search-empty', page);

  await page.locator('input[aria-label="Search campus"]').fill('CSC');
  await waitStable(page, 450);
  await shot(page, 'current', '07-search-results', page);
  await curBack();

  // 08 Notifications & 09 Mark all read
  await page.locator('button[aria-label*="Notifications"]').first().click();
  await waitStable(page, 500);
  await shot(page, 'current', '08-notifications-centre', page);

  await page.locator('button[aria-label="Mark all read"]').click();
  await waitStable(page, 450);
  await shot(page, 'current', '09-notifications-mark-read', page);
  await curBack();

  // 10 Own Profile
  await page.locator('button[aria-label^="Open your profile"]').first().click();
  await waitStable(page, 500);
  await shot(page, 'current', '10-profile-me', page);

  // 11 Member card flip
  await page.locator('button[aria-label="Member card, tap to flip"]').click();
  await waitStable(page, 700);
  await shot(page, 'current', '11-profile-member-card-flip', page);

  // 12 Edit profile sheet
  await page.locator('button:has-text("Edit profile")').first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '12-profile-edit-sheet', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 350);

  // 20 Connect card sheet
  await page.locator('button:has-text("Open connect card")').click();
  await waitStable(page, 420);
  await shot(page, 'current', '20-connect-card-sheet', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 350);

  // 13 Settings root
  await page.locator('button:has-text("Settings")').last().click();
  await waitStable(page, 500);
  await shot(page, 'current', '13-settings-root', page);

  const backToSettings = curBack;

  // 14 Appearance
  await page.getByRole('button', { name: /Appearance/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '14-settings-appearance', page);
  await backToSettings();

  // 15 Notifications settings
  await page.getByRole('button', { name: /Notifications/i }).first().click();
  await waitStable(page, 450);
  await shot(page, 'current', '15-settings-notifications', page);
  await backToSettings();

  // 16 Account security
  await page.getByRole('button', { name: /Account security/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '16-settings-privacy-security', page);
  await backToSettings();

  // 17 Data saver & storage
  await page.getByRole('button', { name: /Data & storage/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '17-settings-data-storage', page);
  await backToSettings();

  // 18 Saved
  await page.getByRole('button', { name: /Saved messages/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '18-saved-content', page);
  await backToSettings();

  await ctx.close();

  // 19 Verification queue / Admin workspace using founder persona
  await fetch('http://127.0.0.1:54321/__reset', { method: 'POST' });
  await fetch('http://127.0.0.1:54321/__persona', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ persona: 'founder' }),
  });
  const fCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const fPage = await fCtx.newPage();
  await fPage.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
  await waitStable(fPage, 450);
  await fPage.getByRole('button', { name: 'Sign in' }).first().click();
  await fPage.locator('#idNumber').fill('UG25/QAT/9101');
  await fPage.locator('#password').fill('Campus123');
  await fPage.locator('form button[type=submit]').click();
  await fPage.getByRole('button', { name: 'Campus', exact: true }).first().waitFor({ timeout: 30000 });
  await waitStable(fPage, 1400);
  for (const label of ['Later', 'Dismiss', 'Not now']) {
    const b = fPage.getByRole('button', { name: label, exact: true }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await waitStable(fPage, 300); }
  }
  await fPage.locator('button[aria-label^="Open your profile"]').first().click();
  await waitStable(fPage, 500);
  await fPage.getByRole('button', { name: /Verification queue/i }).first().click();
  await waitStable(fPage, 600);
  await shot(fPage, 'current', '19-verification-admin-queue', fPage);

  await fCtx.close();
  await fetch('http://127.0.0.1:54321/__reset', { method: 'POST' });
}

async function main() {
  const browser = await chromium.launch({
    executablePath: '/tmp/chromium',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    console.log('Capturing Original A...');
    await captureOrigA(browser);
    console.log('Capturing Original B...');
    await captureOrigB(browser);
    console.log('Capturing Refined...');
    await captureRefined(browser);
    console.log('Capturing Final...');
    await captureFinal(browser);
    console.log('Capturing Current App...');
    await captureCurrent(browser);
  } finally {
    await browser.close();
  }

  const manifest = {
    batchId: 'batch5',
    batchLabel: 'Batch 5 of 5',
    batchTitle: 'Explore, People, Market & Rides, Profile, Settings, Search, Notifications & Verification',
    batchDescription: 'Side-by-side comparison of Explore (People directory, Filters, Market & Rides vs Launch Gates), Person Profiles, Global Search, Notifications Centre, Own Profile & QR Member/Connect Card, Settings & subpages, Saved content, and the Staff Verification Queue.',
    generatedAt: new Date().toISOString(),
    rows: SCENARIOS.map((s) => results[s.id]),
  };
  fs.writeFileSync(path.join(ROOT, 'comparison/batch5-manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('Wrote comparison/batch5-manifest.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
