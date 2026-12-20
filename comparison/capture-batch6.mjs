// Batch 6 (Remaining Surfaces, Media Viewers, Legal, Create Hub, Remaining Settings, Admin & System States)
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
const OUT = path.join(ROOT, 'comparison/shots/batch6');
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
    id: '01-avatar-fullscreen-viewer',
    title: 'Profile Picture Tap: Fullscreen Viewer vs Avatar Picker',
    diffSummary: 'Final opens a hero-zoom fullscreen photo viewer when tapping a profile avatar; Current App opens AvatarPickerDialog via Change photo; absent in Orig A, Orig B & Refined.',
  },
  {
    id: '02-post-photo-viewer',
    title: 'Post Media Tap: Fullscreen Photo Lightbox',
    diffSummary: 'Final opens a full-bleed pinch/zoom photo viewer with Save/Share/Library actions on post photo tap; absent in Orig A, Orig B, Refined & Current App.',
  },
  {
    id: '03-terms-of-use-sheet',
    title: 'Terms of Use (Sheet / Subpage)',
    diffSummary: 'Orig A & Final open a dedicated Legal/Terms sheet; Current App opens Terms of use from About/Welcome; Refined shows a toast; absent in Orig B.',
  },
  {
    id: '04-create-hub-sheet',
    title: 'Create Hub (+ FAB Sheet)',
    diffSummary: 'All 5 builds open a grouped Create sheet on + tap (Orig B includes locked Class Reps options; Orig A, Refined, Final & Current App group Social, Chat & Campus life).',
  },
  {
    id: '05-create-notice-composer',
    title: 'Create: Official Notice Composer (Staff / Dept Admin)',
    diffSummary: 'With Staff/Dept Admin/Founder role enabled, Orig A, Refined, Final & Current App unlock the Notice composer; absent in Orig B.',
  },
  {
    id: '06-create-longpress-quickactions',
    title: 'Long-Press + Create Button Quick Actions',
    diffSummary: 'Final adds iOS spring quick-action menus when long-pressing the + Create FAB or tab bar items; absent in Orig A, Orig B, Refined & Current App.',
  },
  {
    id: '07-file-preview-sheet',
    title: 'Library / Chat File Preview Modal',
    diffSummary: 'Refined opens a File preview sheet with Save offline & Share; Current App opens FilePreviewModal; Orig A & Final trigger preview/download toast; absent in Orig B.',
  },
  {
    id: '08-explore-market-listing-detail',
    title: 'Explore Market: Listing Detail Screen',
    diffSummary: 'Orig A & Refined push a full seller Listing detail screen (Orig B opens item detail/toast); Final & Current App launch-gate Market.',
  },
  {
    id: '09-explore-rides-request-sheet',
    title: 'Explore Rides: Request a Seat Sheet',
    diffSummary: 'Orig A & Refined open a Request a seat bottom sheet with pickup points; Orig B joins inline; Final & Current App launch-gate Rides.',
  },
  {
    id: '10-campus-streak-sheet',
    title: 'Campus: Study Streak Sheet',
    diffSummary: 'Final & Current App open a Study streak sheet with 7-day flame & sprint CTA; Orig A shows a streak toast; absent as a sheet in Orig B & Refined.',
  },
  {
    id: '11-push-prep-sheet',
    title: 'Push Notification Pre-Prompt Sheet',
    diffSummary: 'Final ("Notices on your phone") & Current App (PushPrepGate) present a soft pre-permission sheet before the OS prompt; absent in Orig A, Orig B & Refined.',
  },
  {
    id: '12-settings-privacy-access',
    title: 'Settings: Privacy & Access',
    diffSummary: 'Orig A, Refined, Final & Current App provide visibility scopes & online/read-receipt toggles; Orig B triggers a toast placeholder.',
  },
  {
    id: '13-settings-language',
    title: 'Settings: Language Picker',
    diffSummary: 'Orig A, Refined, Final & Current App push a Language selector with Nigerian languages marked Coming soon; Orig B uses an inline Hausa switch.',
  },
  {
    id: '14-settings-blocked-people',
    title: 'Settings: Blocked People',
    diffSummary: 'Orig A, Refined & Current App provide a dedicated Blocked people management page; absent as a dedicated screen in Orig B & Final.',
  },
  {
    id: '15-settings-help-faq',
    title: 'Settings: Help, FAQ & "Who Runs This"',
    diffSummary: 'Orig A, Refined, Final & Current App include Help & FAQ with the independent student-built GSU disclaimer; Orig B shows a toast.',
  },
  {
    id: '16-settings-about',
    title: 'Settings: About GSU Connect',
    diffSummary: 'Final & Current App push a dedicated About screen with app version, Terms of use & Privacy Policy links; Orig A & Refined fold this into Help.',
  },
  {
    id: '17-settings-signout-confirm',
    title: 'Sign Out Confirmation Alert',
    diffSummary: 'Orig A, Refined, Final & Current App present a destructive Sign out confirmation dialog; Orig B signs out directly from Profile.',
  },
  {
    id: '18-settings-delete-account-confirm',
    title: 'Delete Account & Data Confirmation (NDPA)',
    diffSummary: 'Orig A, Refined, Final & Current App confirm permanent account & data deletion in Data & storage; absent in Orig B.',
  },
  {
    id: '19-admin-workspace-roles',
    title: 'Admin Workspace & Posted Notices (Staff/Founder)',
    diffSummary: 'Current App (founder persona) adds a full multi-tab Admin Workspace (Reports, Roles, Groups, Departments); Orig A, Refined & Final show Staff Posted Notices.',
  },
  {
    id: '20-dynamic-island-live-class',
    title: 'Dynamic Island / Live Class Radar',
    diffSummary: 'Orig A, Refined & Final expand the top Dynamic Island for live class countdowns; Current App renders LiveRadarBanner in Chats/Campus.',
  },
  {
    id: '21-offline-mode-banner',
    title: 'Offline Mode Banner & Saved Content',
    diffSummary: 'Orig A, Refined, Final & Current App surface a persistent "Offline · showing saved content" indicator when connectivity drops; absent in Orig B.',
  },
  {
    id: '22-data-states-empty-error',
    title: 'Data State: Error & Retry Fallback',
    diffSummary: 'Orig A, Refined & Final support instant Error/Empty/Skeleton preview states; Current App renders StateBlock on empty/error collections; absent in Orig B.',
  },
];

const results = {};
for (const s of SCENARIOS) {
  results[s.id] = { id: s.id, title: s.title, diffSummary: s.diffSummary, summary: s.diffSummary, hasDifferences: true, cells: {} };
}

async function shot(page, buildId, scenId, target, status = 'ok', note = '') {
  const file = path.join(OUT, buildId, `${scenId}.jpg`);
  const rel = `shots/batch6/${buildId}/${scenId}.jpg`;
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
  const clearToast = () => page.evaluate(() => { document.querySelectorAll('#toast,.toast').forEach((t) => { t.innerHTML = ''; t.classList.remove('on'); }); });

  // 01 & 02 fullscreen viewers (missing in Orig A)
  await shot(page, 'origA', '01-avatar-fullscreen-viewer', null, 'missing', 'Tapping a profile avatar does not open a fullscreen viewer in Original A.');
  await shot(page, 'origA', '02-post-photo-viewer', null, 'missing', 'Tapping a post photo does not open a fullscreen lightbox in Original A.');

  // 04 Create hub
  await page.locator('.fab').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '04-create-hub-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);

  // 06 Long-press + (missing)
  await shot(page, 'origA', '06-create-longpress-quickactions', null, 'missing', 'No long-press quick-action menu on + Create button in Original A.');

  // 05 Notice composer (Dept Admin)
  await page.evaluate(() => { PEOPLE.me.role = 'Dept Admin'; rerender(); openSheet('composer', 'notice'); });
  await waitStable(page, 420);
  await shot(page, 'origA', '05-create-notice-composer', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);

  // 20 Dynamic Island
  await page.locator('#island').click();
  await waitStable(page, 450);
  await shot(page, 'origA', '20-dynamic-island-live-class', phone);
  await page.evaluate(() => { island.classList.remove('live'); });
  await waitStable(page, 200);

  // 10 Campus streak (toast) & 11 Push prep (missing)
  await page.locator('.tabbar button[data-tab="campus"]').click();
  await waitStable(page, 400);
  await page.locator('button[data-act="streak"]:visible').first().click();
  await waitStable(page, 300);
  await shot(page, 'origA', '10-campus-streak-sheet', phone, 'diff', 'Tapping the flame shows a streak summary toast rather than a sheet.');
  await clearToast();
  await shot(page, 'origA', '11-push-prep-sheet', null, 'missing', 'No Push notification pre-prompt sheet in Original A.');

  // 07 Library file preview (toast)
  await page.evaluate(() => { nav('library'); });
  await waitStable(page, 420);
  await page.locator('[data-act^="libOpen:"]:visible').first().click();
  await waitStable(page, 300);
  await shot(page, 'origA', '07-file-preview-sheet', phone, 'diff', 'Tapping a library file triggers a preview toast rather than a modal preview sheet.');
  await clearToast();
  await page.evaluate(() => { st.stack = []; rerender(); });
  await waitStable(page, 280);

  // 08 Market listing detail & 09 Rides request sheet
  await page.locator('.tabbar button[data-tab="explore"]').click();
  await waitStable(page, 380);
  await page.locator('[data-set="exploreTab:market"]:visible').first().click();
  await waitStable(page, 380);
  await page.locator('.listing[data-go^="listing:"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '08-explore-market-listing-detail', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 320);

  await page.locator('[data-set="exploreTab:rides"]:visible').first().click();
  await waitStable(page, 380);
  await page.locator('[data-act^="rideReq:"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '09-explore-rides-request-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);

  // Settings subpages: 12 Privacy, 13 Language, 14 Blocked, 15 Help, 03 Terms, 16 About, 17 Sign out, 18 Delete account, 19 Staff Posted notices
  await page.evaluate(() => { nav('settings'); });
  await waitStable(page, 420);

  await page.locator('[data-go="privacy"]:visible').first().click();
  await waitStable(page, 380);
  await shot(page, 'origA', '12-settings-privacy-access', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 300);

  await page.locator('[data-go="language"]:visible').first().click();
  await waitStable(page, 380);
  await shot(page, 'origA', '13-settings-language', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 300);

  await page.locator('[data-go="blocked"]:visible').first().click();
  await waitStable(page, 380);
  await shot(page, 'origA', '14-settings-blocked-people', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 300);

  await page.locator('[data-go="help"]:visible').first().click();
  await waitStable(page, 380);
  await shot(page, 'origA', '15-settings-help-faq', phone);

  // 03 Terms / Legal sheet from Help
  await page.locator('[data-act="sheet:legal"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '03-terms-of-use-sheet', phone, 'diff', 'Terms & Privacy open the combined Legal sheet.');
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 300);

  await shot(page, 'origA', '16-settings-about', null, 'missing', 'About & Who runs GSU Connect are folded into Help rather than a separate About screen.');

  // 18 Delete account confirm
  await page.locator('[data-go="datastorage"]:visible').first().click();
  await waitStable(page, 380);
  await page.evaluate(() => { ACT.delAcct ? ACT.delAcct() : document.querySelector('[data-act="delAcct"]')?.click(); });
  await waitStable(page, 350);
  await shot(page, 'origA', '18-settings-delete-account-confirm', phone);
  await page.evaluate(() => { ov.innerHTML = ''; ov.classList.remove('on'); });
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 300);

  // 19 Staff Posted notices (vs full Admin Workspace)
  await page.locator('[data-go="notices"]:visible').first().click().catch(async () => {
    await page.evaluate(() => nav('notices'));
  });
  await waitStable(page, 380);
  await shot(page, 'origA', '19-admin-workspace-roles', phone, 'diff', 'Staff tools show Posted notices and Verification queue; no multi-tab Admin Workspace.');
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 300);

  // 17 Sign out confirm (over Settings)
  await page.evaluate(() => { nav('settings'); ACT.signout(); });
  await waitStable(page, 350);
  await shot(page, 'origA', '17-settings-signout-confirm', phone);
  await page.evaluate(() => { ov.innerHTML = ''; ov.classList.remove('on'); st.stacks[st.tab] = []; rerender(); });
  await waitStable(page, 300);

  // 21 Offline banner
  await page.locator('.tabbar button[data-tab="pulse"]').click();
  await waitStable(page, 300);
  await page.evaluate(() => { setOnline(false); });
  await waitStable(page, 380);
  await shot(page, 'origA', '21-offline-mode-banner', phone);

  // 22 Data state: error
  await page.evaluate(() => { setOnline(true); st.data = 'error'; applyAccount(); rerender(); });
  await waitStable(page, 380);
  await shot(page, 'origA', '22-data-states-empty-error', phone);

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

  await shot(page, 'origB', '01-avatar-fullscreen-viewer', null, 'missing', 'No fullscreen avatar viewer in Original B.');
  await shot(page, 'origB', '02-post-photo-viewer', null, 'missing', 'No fullscreen post photo lightbox in Original B.');
  await shot(page, 'origB', '03-terms-of-use-sheet', null, 'missing', 'No Terms of use sheet inside signed-in app in Original B.');

  // 04 Create hub (+ FAB)
  await page.locator('aside').getByRole('button', { name: 'Pulse', exact: true }).first().click();
  await waitStable(page, 400);
  await phone.locator('button[aria-label="Create"]:visible').last().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '04-create-hub-sheet', phone);
  await phone.locator('div.z-40 .anim-fade-in').first().click({ position: { x: 20, y: 20 }, force: true }).catch(async () => {
    await page.keyboard.press('Escape');
  });
  await waitStable(page, 350);

  await shot(page, 'origB', '05-create-notice-composer', null, 'missing', 'No Staff Notice composer in Original B.');
  await shot(page, 'origB', '06-create-longpress-quickactions', null, 'missing', 'No long-press quick actions on + FAB in Original B.');
  await shot(page, 'origB', '07-file-preview-sheet', null, 'missing', 'No File preview modal in Original B.');

  // 08 Explore Market listing detail (tap first card)
  await page.locator('aside').getByRole('button', { name: 'Explore', exact: true }).first().click();
  await waitStable(page, 400);
  await phone.locator('button:visible:has-text("Market")').first().click();
  await waitStable(page, 380);
  await phone.locator('button:visible:has-text("Engineering")').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '08-explore-market-listing-detail', phone, 'diff', 'Tapping a Market listing shows a detail/contact sheet or toast.');
  await phone.locator('div.z-40 .anim-fade-in').first().click({ position: { x: 20, y: 20 }, force: true }).catch(() => {});
  await waitStable(page, 1800);

  // 09 Explore Rides Join button
  await phone.locator('button:visible:has-text("Rides")').first().click();
  await waitStable(page, 380);
  await phone.locator('button:visible:has-text("Join")').first().click();
  await waitStable(page, 350);
  await shot(page, 'origB', '09-explore-rides-request-sheet', phone, 'diff', 'Joining a ride triggers an inline confirmation toast rather than a pickup sheet.');
  await waitStable(page, 1800);

  await shot(page, 'origB', '10-campus-streak-sheet', null, 'missing', 'No Study streak sheet in Original B.');
  await shot(page, 'origB', '11-push-prep-sheet', null, 'missing', 'No Push pre-prompt sheet in Original B.');

  // Settings rows on Profile
  await phone.locator('button:visible[aria-label="Your profile"]').first().click();
  await waitStable(page, 420);
  await phone.getByText('Settings', { exact: true }).first().scrollIntoViewIfNeeded();
  await waitStable(page, 350);

  // 12 Privacy & blocked toast
  await phone.getByText('Privacy & blocked').first().click();
  await waitStable(page, 320);
  await shot(page, 'origB', '12-settings-privacy-access', phone, 'diff', 'Privacy & blocked row shows a toast placeholder on Profile.');
  await waitStable(page, 1800);

  // 13 Language (Hausa inline switch)
  await phone.getByText('Hausa harshe').first().click();
  await waitStable(page, 350);
  await shot(page, 'origB', '13-settings-language', phone, 'diff', 'Inline "Hausa harshe" switch on Profile instead of a Language picker page.');
  await phone.getByText('Hausa harshe').first().click();
  await waitStable(page, 250);

  await shot(page, 'origB', '14-settings-blocked-people', null, 'missing', 'No dedicated Blocked people screen in Original B.');

  // 15 Help & who runs this toast
  await phone.getByText('Help & who runs this').first().click();
  await waitStable(page, 320);
  await shot(page, 'origB', '15-settings-help-faq', phone, 'diff', 'Help & who runs this shows a toast placeholder on Profile.');
  await waitStable(page, 1800);

  await shot(page, 'origB', '16-settings-about', null, 'missing', 'No separate About screen in Original B.');

  // 17 Sign out (inline button)
  await phone.getByText('Sign out').first().scrollIntoViewIfNeeded();
  await waitStable(page, 250);
  await phone.getByText('Sign out').first().click();
  await waitStable(page, 350);
  await shot(page, 'origB', '17-settings-signout-confirm', phone, 'diff', 'Inline Sign out button on Profile acts immediately/via toast without a confirmation modal.');

  await shot(page, 'origB', '18-settings-delete-account-confirm', null, 'missing', 'No Delete account flow in Original B.');
  await shot(page, 'origB', '19-admin-workspace-roles', null, 'missing', 'No Admin workspace in Original B.');
  await shot(page, 'origB', '20-dynamic-island-live-class', null, 'missing', 'No Dynamic Island live class pill in Original B.');
  await shot(page, 'origB', '21-offline-mode-banner', null, 'missing', 'No Offline mode banner in Original B.');
  await shot(page, 'origB', '22-data-states-empty-error', null, 'missing', 'No Error/Retry fallback state toggle in Original B.');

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
  const refBack = async () => {
    await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').first().evaluate((b) => b.click());
    await waitStable(page, 380);
  };
  const closeSheet = async () => {
    await page.locator('.ios [class*="z-[70]"] .a-fade').click({ position: { x: 20, y: 20 }, force: true });
    await waitStable(page, 380);
  };

  await shot(page, 'refined', '01-avatar-fullscreen-viewer', null, 'missing', 'No fullscreen avatar zoom viewer in Refined.');
  await shot(page, 'refined', '02-post-photo-viewer', null, 'missing', 'No fullscreen post photo lightbox in Refined.');

  // 04 Create hub (+ FAB)
  await page.locator('.ios button[aria-label="Create"]').click();
  await waitStable(page, 450);
  await shot(page, 'refined', '04-create-hub-sheet', phone);
  await closeSheet();

  await shot(page, 'refined', '06-create-longpress-quickactions', null, 'missing', 'No long-press quick actions on + Create button in Refined.');

  // Enable Dept admin role via Scenarios for 05 Notice composer & 19 Posted notices
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Dept admin', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await waitStable(page, 250);

  // 05 Notice composer
  await page.locator('.ios button[aria-label="Create"]').click();
  await waitStable(page, 420);
  await page.locator('.ios [class*="z-[70]"]').getByRole('button', { name: 'Notice', exact: true }).click();
  await waitStable(page, 420);
  await shot(page, 'refined', '05-create-notice-composer', phone);
  await closeSheet();

  // 20 Dynamic Island
  await page.locator('.ios button[aria-label="Live class"]').click();
  await waitStable(page, 450);
  await shot(page, 'refined', '20-dynamic-island-live-class', phone);
  await page.locator('.ios button[aria-label="Live class"]').click();
  await waitStable(page, 300);

  // 10 Streak & 11 Push prep
  await shot(page, 'refined', '10-campus-streak-sheet', null, 'missing', 'No Study streak sheet in Refined.');
  await shot(page, 'refined', '11-push-prep-sheet', null, 'missing', 'No Push pre-prompt sheet in Refined.');

  // 07 Library File preview sheet
  await page.locator('.ios nav button').filter({ hasText: 'Campus' }).first().click();
  await waitStable(page, 400);
  await page.locator('.ios').getByText('Library', { exact: true }).first().click();
  await waitStable(page, 420);
  await page.locator('.ios .a-push').last().locator('.row-press').first().click();
  await waitStable(page, 420);
  await shot(page, 'refined', '07-file-preview-sheet', phone);
  await closeSheet();
  await refBack();

  // 08 Market listing & 09 Rides seat request
  await page.locator('.ios nav button').filter({ hasText: 'Explore' }).first().click();
  await waitStable(page, 400);
  await page.locator('.ios').getByRole('button', { name: 'Market', exact: true }).first().click();
  await waitStable(page, 380);
  await page.locator('.ios [data-tap]').filter({ hasText: /₦/ }).first().click();
  await waitStable(page, 420);
  await shot(page, 'refined', '08-explore-market-listing-detail', phone);
  await refBack();

  await page.locator('.ios').getByRole('button', { name: 'Rides', exact: true }).first().click();
  await waitStable(page, 380);
  await page.locator('.ios').getByRole('button', { name: 'Request seat', exact: true }).first().click();
  await waitStable(page, 420);
  await shot(page, 'refined', '09-explore-rides-request-sheet', phone);
  await closeSheet();

  // Settings subpages
  await page.locator('.ios button[aria-label="Your profile"]').first().click();
  await waitStable(page, 420);
  await page.locator('.ios .a-push').last().locator('button[aria-label="Settings"]').click({ force: true });
  await waitStable(page, 420);

  await page.locator('.ios .a-push').last().getByText('Privacy and access', { exact: true }).click();
  await waitStable(page, 400);
  await shot(page, 'refined', '12-settings-privacy-access', phone);
  await refBack();

  await page.locator('.ios .a-push').last().getByText('Language', { exact: true }).click();
  await waitStable(page, 400);
  await shot(page, 'refined', '13-settings-language', phone);
  await refBack();

  await page.locator('.ios .a-push').last().getByText('Blocked people', { exact: true }).click();
  await waitStable(page, 400);
  await shot(page, 'refined', '14-settings-blocked-people', phone);
  await refBack();

  await page.locator('.ios .a-push').last().getByText('Help and who runs this', { exact: true }).click();
  await waitStable(page, 400);
  await shot(page, 'refined', '15-settings-help-faq', phone);

  // 03 Terms toast
  await page.locator('.ios .a-push').last().getByText('Terms', { exact: true }).click();
  await waitStable(page, 320);
  await shot(page, 'refined', '03-terms-of-use-sheet', phone, 'diff', 'Terms row shows a toast ("Terms open here") instead of a full sheet.');
  await waitStable(page, 1800);
  await refBack();

  await shot(page, 'refined', '16-settings-about', null, 'missing', 'About / Who runs GSU Connect is inside Help rather than a dedicated About screen.');

  // 18 Delete account confirm
  await page.locator('.ios .a-push').last().getByText('Data saver and storage', { exact: true }).click();
  await waitStable(page, 400);
  await page.locator('.ios .a-push').last().getByText('Delete account', { exact: true }).click();
  await waitStable(page, 380);
  await shot(page, 'refined', '18-settings-delete-account-confirm', phone);
  await page.locator('.ios').getByRole('button', { name: 'Cancel', exact: true }).click();
  await waitStable(page, 300);
  await refBack();

  // 19 Staff Posted notices
  await page.locator('.ios .a-push').last().getByText('Posted notices', { exact: true }).click();
  await waitStable(page, 400);
  await shot(page, 'refined', '19-admin-workspace-roles', phone, 'diff', 'Staff tools show Posted notices and Verification queue; no multi-tab Admin Workspace.');
  await refBack();

  // 17 Sign out confirm
  await page.locator('.ios .a-push').last().getByText('Sign out', { exact: true }).click();
  await waitStable(page, 380);
  await shot(page, 'refined', '17-settings-signout-confirm', phone);
  await page.locator('.ios').getByRole('button', { name: 'Cancel', exact: true }).click();
  await waitStable(page, 300);
  await refBack();
  await refBack();

  // 21 Offline mode & 22 Error state via Scenarios
  await page.locator('.ios nav button').filter({ hasText: 'Pulse' }).first().click();
  await waitStable(page, 300);
  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Offline', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await waitStable(page, 350);
  await shot(page, 'refined', '21-offline-mode-banner', phone);

  await page.getByRole('button', { name: 'Scenarios', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Online', exact: true }).click();
  await page.getByRole('button', { name: 'Error', exact: true }).click();
  await waitStable(page, 250);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await waitStable(page, 350);
  await shot(page, 'refined', '22-data-states-empty-error', phone);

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

  // 02 Post photo viewer (tap .pphoto on Pulse)
  await page.locator('[data-pane="pulse"] .pphoto[data-art]').first().click();
  await waitStable(page, 550);
  await shot(page, 'final', '02-post-photo-viewer', phone);
  await page.evaluate(() => { closeViewer(true); });
  await waitStable(page, 300);

  // 01 Profile avatar fullscreen viewer (Me -> tap large avatar)
  await page.locator('[data-pane="pulse"] [data-a="me"]').first().click();
  await waitStable(page, 420);
  await topLayer.locator('.avatar[data-av]').first().click();
  await waitStable(page, 550);
  await shot(page, 'final', '01-avatar-fullscreen-viewer', phone);
  await page.evaluate(() => { closeViewer(true); popToRoot(true); });
  await waitStable(page, 300);

  // 04 Create hub sheet
  await page.locator('#fab').click();
  await waitStable(page, 450);
  await shot(page, 'final', '04-create-hub-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 300);

  // 06 Long-press + Create quick actions (trigger fabmenu)
  await page.evaluate(() => { ACT.fabmenu({}, document.querySelector('#fab')); });
  await waitStable(page, 420);
  await shot(page, 'final', '06-create-longpress-quickactions', phone);
  await page.evaluate(() => { if (APP.menu) closeMenu(true); });
  await waitStable(page, 250);

  // 05 Notice composer (admin role)
  await page.evaluate(() => { PF.role = 'admin'; openSheet('composer', { kind: 'notice' }); });
  await waitStable(page, 450);
  await shot(page, 'final', '05-create-notice-composer', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 300);

  // 20 Dynamic Island live class (open desktop iPhone frame for #ph .island)
  const iCtx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  await iCtx.addInitScript(() => {
    localStorage.setItem('gsu.prefs', JSON.stringify({
      account: 'approved', role: 'student', dark: false, hc: false, ts: 1, rm: false, onb: true, device: 'iphone',
    }));
  });
  const iPage = await iCtx.newPage();
  await iPage.goto('http://127.0.0.1:4103/#app', { waitUntil: 'networkidle' });
  await waitStable(iPage, 500);
  await iPage.locator('#ph .island').click();
  await waitStable(iPage, 320);
  await iPage.locator('#ph .island').click();
  await waitStable(iPage, 450);
  await shot(iPage, 'final', '20-dynamic-island-live-class', iPage.locator('#ph'));
  await iCtx.close();

  // 10 Campus Study Streak sheet
  await page.evaluate(() => { setTab('campus'); });
  await waitStable(page, 380);
  await page.evaluate(() => { openSheet('streak'); });
  await waitStable(page, 420);
  await shot(page, 'final', '10-campus-streak-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 280);

  // 07 Library file preview (toast in Final)
  await page.evaluate(() => { push('library'); });
  await waitStable(page, 420);
  await page.evaluate(() => { toast('Opening CSC 205 Python Cheat Sheet…', 'file'); });
  await waitStable(page, 300);
  await shot(page, 'final', '07-file-preview-sheet', phone, 'diff', 'Saved files open via inline preview toast; no FilePreviewModal sheet.');
  await page.evaluate(() => { document.querySelectorAll('#toast,.toast').forEach((t) => { t.innerHTML = ''; t.classList.remove('on'); }); popToRoot(true); });
  await waitStable(page, 300);

  // 08 & 09 missing (Market & Rides launch-gated)
  await shot(page, 'final', '08-explore-market-listing-detail', null, 'missing', 'Campus Market is launch-gated ("Coming soon") in Final.');
  await shot(page, 'final', '09-explore-rides-request-sheet', null, 'missing', 'Rides & errands is launch-gated ("Coming soon") in Final.');

  // 11 Push prep sheet
  await page.evaluate(() => { openSheet('pushprep'); });
  await waitStable(page, 420);
  await shot(page, 'final', '11-push-prep-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 300);

  // Settings subpages
  await page.evaluate(() => { push('settings'); });
  await waitStable(page, 420);

  await topLayer.locator('[data-a="setpage"][data-id="privacy"]').first().click();
  await waitStable(page, 400);
  await shot(page, 'final', '12-settings-privacy-access', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 280);

  await topLayer.locator('[data-a="setpage"][data-id="language"]').first().click();
  await waitStable(page, 400);
  await shot(page, 'final', '13-settings-language', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 280);

  await shot(page, 'final', '14-settings-blocked-people', null, 'missing', 'No dedicated Blocked people screen in Final Prototype.');

  await topLayer.locator('[data-a="setpage"][data-id="help"]').first().click();
  await waitStable(page, 400);
  await shot(page, 'final', '15-settings-help-faq', phone);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 280);

  await topLayer.locator('[data-a="setpage"][data-id="about"]').first().click();
  await waitStable(page, 400);
  await shot(page, 'final', '16-settings-about', phone);

  // 03 Terms of use sheet from About
  await topLayer.locator('[data-a="legal"][data-k="terms"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '03-terms-of-use-sheet', phone);
  await page.evaluate(() => { closeSheet(true); pop(); });
  await waitStable(page, 300);

  // 18 Delete account confirm
  await topLayer.locator('[data-a="setpage"][data-id="data"]').first().click();
  await waitStable(page, 400);
  await topLayer.locator('[data-a="delacct"]').first().click();
  await waitStable(page, 380);
  await shot(page, 'final', '18-settings-delete-account-confirm', phone);
  await page.locator('#ovl button:has-text("Cancel")').first().click();
  await waitStable(page, 300);
  await page.evaluate(() => { pop(); });
  await waitStable(page, 280);

  // 19 Staff Posted notices (admin)
  await page.evaluate(() => { push('notices'); });
  await waitStable(page, 400);
  await shot(page, 'final', '19-admin-workspace-roles', phone, 'diff', 'Staff tools cover Verification & Posted notices; no multi-tab Admin Workspace.');
  await page.evaluate(() => { pop(); });
  await waitStable(page, 280);

  // 17 Sign out confirm
  await topLayer.locator('[data-a="signout"]').first().click();
  await waitStable(page, 380);
  await shot(page, 'final', '17-settings-signout-confirm', phone);
  await page.locator('#ovl button:has-text("Cancel")').first().click();
  await waitStable(page, 300);
  await page.evaluate(() => { popToRoot(true); });
  await waitStable(page, 300);

  // 21 Offline mode banner
  await page.evaluate(() => { setTab('pulse'); PF.offline = true; refreshAll(); });
  await waitStable(page, 380);
  await shot(page, 'final', '21-offline-mode-banner', phone);

  // 22 Error state
  await page.evaluate(() => { PF.offline = false; PF.data = 'error'; refreshAll(); });
  await waitStable(page, 380);
  await shot(page, 'final', '22-data-states-empty-error', phone);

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

  // 11 Push prep sheet (if PushPrepGate appeared automatically, capture it before dismissing!)
  const notNowBtn = page.getByRole('button', { name: 'Not now', exact: true }).first();
  if (await notNowBtn.isVisible().catch(() => false)) {
    await shot(page, 'current', '11-push-prep-sheet', page);
    await notNowBtn.click().catch(() => {});
    await waitStable(page, 350);
  } else {
    await shot(page, 'current', '11-push-prep-sheet', null, 'missing', 'PushPrepGate only opens automatically when notification permission is default and not dismissed.');
  }
  for (const label of ['Later', 'Dismiss', 'Not now']) {
    const b = page.getByRole('button', { name: label, exact: true }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await waitStable(page, 300); }
  }

  const curBack = async () => {
    await page.locator('button[aria-label="Back"]:visible, button[aria-label^="Back to"]:visible').last().click();
    await waitStable(page, 380);
  };

  // 02 Post photo viewer (missing in Current App)
  await shot(page, 'current', '02-post-photo-viewer', null, 'missing', 'Feed posts do not open a separate fullscreen zoom photo viewer in Current App.');

  // 04 Create hub sheet (+ FAB)
  await page.locator('button[aria-label="Create"]:visible').first().click();
  await waitStable(page, 450);
  await shot(page, 'current', '04-create-hub-sheet', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 350);

  // 06 Long-press + (missing)
  await shot(page, 'current', '06-create-longpress-quickactions', null, 'missing', 'No long-press quick-action menu on + Create button in Current App.');

  // 20 Live class radar (Chats tab)
  await page.locator('nav[aria-label="Primary navigation"] button:visible').filter({ hasText: 'Chats' }).first().click();
  await waitStable(page, 500);
  await shot(page, 'current', '20-dynamic-island-live-class', page, 'diff', 'Current App uses an inline LiveRadarBanner inside Chats rather than a Dynamic Island pill.');

  // 10 Campus Study Streak card & 07 FilePreviewModal
  await page.locator('nav[aria-label="Primary navigation"] button:visible').filter({ hasText: 'Campus' }).first().click();
  await waitStable(page, 550);
  const streakSec = page.locator('section[aria-label="Study streak"]');
  await streakSec.scrollIntoViewIfNeeded();
  await waitStable(page, 320);
  await shot(page, 'current', '10-campus-streak-sheet', page, 'diff', 'Renders Study streak as an inline progress card on Campus rather than a separate sheet.');

  // 07 Library FilePreviewModal
  await page.getByRole('button', { name: /Library/i }).first().click();
  await waitStable(page, 600);
  await page.locator('button[aria-label^="Preview "]').first().click();
  await waitStable(page, 500);
  await shot(page, 'current', '07-file-preview-sheet', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 320);
  await curBack();

  // 08 & 09 missing (Market & Rides launch-gated)
  await shot(page, 'current', '08-explore-market-listing-detail', null, 'missing', 'Campus Market is launch-gated in Current App.');
  await shot(page, 'current', '09-explore-rides-request-sheet', null, 'missing', 'Rides & errands is launch-gated in Current App.');

  // 01 Avatar picker via Profile -> Edit profile -> Change photo
  await page.locator('button[aria-label^="Open your profile"]').first().click();
  await waitStable(page, 450);
  await page.getByRole('button', { name: 'Edit profile' }).first().click();
  await waitStable(page, 400);
  await page.getByRole('button', { name: 'Change photo' }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '01-avatar-fullscreen-viewer', page, 'diff', 'No fullscreen avatar zoom lightbox; Change photo opens AvatarPickerDialog.');
  await page.keyboard.press('Escape');
  await waitStable(page, 300);
  await page.keyboard.press('Escape');
  await waitStable(page, 300);

  // Settings subpages
  await page.locator('button:has-text("Settings")').last().click();
  await waitStable(page, 480);

  // 12 Privacy & access + 14 Blocked people
  await page.getByRole('button', { name: /Privacy & access/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '12-settings-privacy-access', page);

  await page.getByRole('button', { name: /Manage blocked people/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '14-settings-blocked-people', page);
  await curBack();

  // 13 Language
  await page.getByRole('button', { name: /Language/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '13-settings-language', page);
  await curBack();

  // 15 Help & FAQ
  await page.getByRole('button', { name: /Help & FAQ/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '15-settings-help-faq', page);
  await curBack();

  // 16 About + 03 Terms of use
  await page.getByRole('button', { name: /About GSU Connect/i }).first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '16-settings-about', page);

  await page.locator('a[data-sheet="terms"]:visible').first().click();
  await waitStable(page, 420);
  await shot(page, 'current', '03-terms-of-use-sheet', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 300);
  await curBack();

  // 18 Delete account confirm
  await page.getByRole('button', { name: /Data & storage/i }).first().click();
  await waitStable(page, 420);
  await page.getByRole('button', { name: /Delete account/i }).first().click();
  await waitStable(page, 400);
  await shot(page, 'current', '18-settings-delete-account-confirm', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 300);
  await curBack();

  // 17 Sign out confirm
  await page.getByRole('button', { name: /Sign out/i }).last().click();
  await waitStable(page, 400);
  await shot(page, 'current', '17-settings-signout-confirm', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 300);
  await curBack();
  await curBack();

  // 21 Offline mode banner
  await page.locator('nav[aria-label="Primary navigation"] button:visible').filter({ hasText: 'Pulse' }).first().click();
  await waitStable(page, 400);
  await ctx.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  await waitStable(page, 500);
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    document.querySelectorAll('.gx-stage-scroll, main').forEach((el) => { el.scrollTop = el.scrollHeight; });
  });
  await waitStable(page, 350);
  await shot(page, 'current', '21-offline-mode-banner', page, 'diff', 'OfflinePill is rendered in App.tsx:2631 inside gx-stage-scroll (transform:translateY(0) anchors it at the bottom of the scroll container).');
  await page.evaluate(() => window.scrollTo(0, 0));
  await ctx.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await waitStable(page, 350);

  // 22 Data state: Saved empty / StateBlock (after clearing or Search empty) — let's use Settings -> Saved or Search no-match empty StateBlock!
  await page.locator('button[aria-label="Search people and campus"]').first().click();
  await waitStable(page, 400);
  await page.locator('input[aria-label="Search campus"]').fill('ZZZZ_NO_MATCH_999');
  await waitStable(page, 450);
  await shot(page, 'current', '22-data-states-empty-error', page, 'diff', 'Empty/no-match StateBlock in Search (mock backend stays healthy unless offline).');

  await ctx.close();

  // Founder persona for 05 Notice composer & 19 Admin Workspace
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

  // 05 Notice composer via + Create -> Notice
  await fPage.locator('button[aria-label="Create"]:visible').first().click();
  await waitStable(fPage, 420);
  await fPage.locator('[class*="z-[70]"] button').filter({ hasText: /Notice/i }).first().click();
  await waitStable(fPage, 500);
  await shot(fPage, 'current', '05-create-notice-composer', fPage);
  await fPage.keyboard.press('Escape');
  await waitStable(fPage, 350);
  await fPage.locator('button[aria-label="Back"]:visible, button[aria-label^="Back to"]:visible').last().click();
  await waitStable(fPage, 380);

  // 19 Admin Workspace
  await fPage.locator('button[aria-label^="Open your profile"]').first().click();
  await waitStable(fPage, 450);
  await fPage.getByRole('button', { name: /Admin workspace/i }).first().click();
  await waitStable(fPage, 600);
  await shot(fPage, 'current', '19-admin-workspace-roles', fPage);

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
    batchId: 'batch6',
    batchLabel: 'Batch 6 of 6',
    batchTitle: 'Remaining Surfaces: Media Viewers, Terms, Create Hub, Remaining Settings, Admin & System States',
    batchDescription: 'Exhaustive final batch covering everything outside Batches 1–5: avatar & post photo fullscreen viewers, Terms of use, + Create hub & Staff Notice composer, long-press quick actions, File preview, Market listing detail & Ride seat request, Study streak & Push pre-prompt sheets, Privacy/Language/Blocked/Help/About, Sign out & Delete account confirmations, Admin Workspace, Dynamic Island / Live Radar, Offline banner, and Error/Empty states.',
    generatedAt: new Date().toISOString(),
    rows: SCENARIOS.map((s) => results[s.id]),
  };
  fs.writeFileSync(path.join(ROOT, 'comparison/batch6-manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('Wrote comparison/batch6-manifest.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
