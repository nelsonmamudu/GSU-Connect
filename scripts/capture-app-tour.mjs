/**
 * Full-interface screenshot tour.
 *
 * Drives the real app in headless Chromium against the local Supabase double in
 * qa-harness/mock-supabase.mjs, captures every screen, state and interaction it
 * can reach, and writes an annotated HTML contact sheet that
 * scripts/make-tour-pdf.mjs turns into a PDF.
 *
 *   node scripts/capture-app-tour.mjs            # all chapters
 *   TOUR_ONLY=auth,main node scripts/capture-app-tour.mjs
 *   TOUR_OUT=qa-tour SHOT_W=430 node scripts/capture-app-tour.mjs
 *
 * Every step writes qa-tour/<file>.png plus a matching entry in
 * qa-tour/manifest.json (chapter, title, description, tags).
 */
import { chromium } from 'playwright-core';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.env.TOUR_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const OUT = process.env.TOUR_OUT || 'qa-tour';
const ONLY = (process.env.TOUR_ONLY || '').split(',').filter(Boolean);
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';
const W = Number(process.env.SHOT_W || 430);
const H = Number(process.env.SHOT_H || 900);
const MOBILE = [W, H];
const DESKTOP = [1366, 900];

const manifest = [];
/** Viewport of the chapter in progress, restored before overlay captures. */
let chapterViewport = { width: W, height: H };
const issues = [];
let currentChapter = null;
const chapterScreens = new Map();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);

/** Captures what is on screen from a given anchor, without growing the frame. */
async function shootAt(page, anchor, file, title, description, tags = []) {
  await baseViewport(page);
  await anchor.scrollIntoViewIfNeeded().catch(() => {});
  // Clear the sticky header, and never let the page scroll sideways past the rail.
  await page.evaluate(() => {
    // Leave the sticky header and the floating tab bar their own space.
    const header = document.querySelector('header')?.getBoundingClientRect().height ?? 72;
    const tabbar = document.querySelector('.gx-tabbar')?.getBoundingClientRect().height ?? 0;
    window.scrollTo(0, Math.max(0, window.scrollY - header - tabbar - 24));
  });
  await page.waitForTimeout(500);
  await shotViewport(page, file, title, description, tags);
}

async function shotViewport(page, file, title, description, tags = []) {
  await page.evaluate(() => window.scrollTo(0, window.scrollY));
  await page.waitForTimeout(250);
  const target = path.join(OUT, `${file}.png`);
  const muted = await page.evaluate(() => {
    const el = document.querySelector('button[data-lg-amp="12"]');
    if (!el) return false;
    el.style.visibility = 'hidden';
    return true;
  });
  await page.screenshot({ path: target, fullPage: false });
  if (muted) {
    await page.evaluate(() => {
      const el = document.querySelector('button[data-lg-amp="12"]');
      if (el) el.style.visibility = '';
    });
  }
  manifest.push({ chapter: currentChapter, file, title, description, tags });
  if (!chapterScreens.has(currentChapter)) chapterScreens.set(currentChapter, []);
  chapterScreens.get(currentChapter).push(title);
  log(`   ✓ ${file} — ${title}`);
}

/**
 * A phone-screen capture. The viewport is grown to the height of the content so
 * the whole screen is visible, which also keeps fixed elements (tab bar, header)
 * where they belong: at the top and bottom of the frame, not floating mid-page.
 */
async function shoot(page, file, title, description, tags = []) {
  await page.waitForTimeout(200);
  // A sheet or dialog is anchored to the window: capture the window as it is,
  // never a grown frame that would leave the sheet floating mid-page.
  const overlay = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isBigFixedLayer = (el) => {
      const st = getComputedStyle(el);
      if (st.position !== 'fixed' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      // The tab bar and header are fixed but small; a sheet covers half the screen.
      return r.width >= vw * 0.45 && r.height >= vh * 0.3;
    };
    const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 40 && r.height > 40 && getComputedStyle(el).visibility !== 'hidden';
    });
    return dialogs.length > 0 || [...document.querySelectorAll('body *')].some(isBigFixedLayer);
  });
  if (overlay) {
    await baseViewport(page);
    return shotViewport(page, file, title, description, tags);
  }
  const target = path.join(OUT, `${file}.png`);
  const original = page.viewportSize();
  const height = await page.evaluate(() => {
    const root = document.querySelector('.app-shell') || document.body;
    return Math.min(Math.ceil(Math.max(root.scrollHeight, document.body.scrollHeight)), 5200);
  });
  if (height > original.height + 40) {
    await page.setViewportSize({ width: original.width, height });
    await page.waitForTimeout(450);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  // The compose FAB floats above the tab bar in the live app. In a tall capture
  // frame that puts it halfway down the list, over the rows, so it is muted for
  // the still frame only; the overlay screens that need it are captured open.
  const muted = await page.evaluate(() => {
    const el = document.querySelector('button[data-lg-amp="12"]');
    if (!el) return false;
    el.dataset.tourHidden = el.style.visibility;
    el.style.visibility = 'hidden';
    return true;
  });
  await page.screenshot({ path: target, fullPage: false });
  if (muted) {
    await page.evaluate(() => {
      const el = document.querySelector('button[data-lg-amp="12"]');
      if (el) el.style.visibility = el.dataset.tourHidden || '';
    });
  }
  if (height > original.height + 40) {
    await page.setViewportSize(original);
    await page.waitForTimeout(250);
  }
  manifest.push({ chapter: currentChapter, file, title, description, tags });
  if (!chapterScreens.has(currentChapter)) chapterScreens.set(currentChapter, []);
  chapterScreens.get(currentChapter).push(title);
  log(`   ✓ ${file} — ${title}`);
}

function begin(name) {
  currentChapter = name;
  log(`\n■ ${name}`);
}

/** Sheets and dialogs sit against the viewport, so put the frame back first. */
async function baseViewport(page) {
  const size = page.viewportSize();
  if (size && size.height > chapterViewport.height + 40) {
    await page.setViewportSize(chapterViewport);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(450);
  }
}

/* ------------------------------------------------------------------ *
 * Session helpers
 * ------------------------------------------------------------------ */

async function setPersona(persona) {
  await fetch(`http://127.0.0.1:${process.env.MOCK_PORT || 54321}/__persona`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ persona }),
  }).catch((e) => issues.push(`persona switch failed: ${e.message}`));
}

async function newPage(browser, { width, height } = {}, theme = 'light') {
  const context = await browser.newContext({
    viewport: { width: width || MOBILE[0], height: height || MOBILE[1] },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('gsu_theme', t);
    } catch {}
  }, theme);
  page.on('pageerror', (e) => issues.push(`pageerror: ${e.message.slice(0, 200)}`));
  return page;
}

async function signIn(page, { identifier = 'UG25/QAT/9101', password = 'Campus123' } = {}) {
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.locator('#idNumber').fill(identifier);
  await page.locator('#password').fill(password);
  await page.locator('form button[type=submit]').click();
  // The workspace is ready once the shell shows. Campus is no longer a
  // destination — it is a sheet reached from the Home strip — so a Campus tab is
  // never there and waiting on one times out on every signed-in chapter.
  await page.locator('.gx-tabbar, aside.app-rail').first().waitFor({ state: 'attached', timeout: 30_000 });
  await page.waitForTimeout(2200);
  await dismissTransient(page);
}

/** Recovery prompt and update banners sit on top of the shell; clear them. */
async function dismissTransient(page) {
  // The recovery-email prompt can arrive a moment after the shell paints, so
  // give it a beat before looking, then clear anything it covered.
  await page.waitForTimeout(500);
  const prompt = page.getByRole('dialog', { name: /Verify a recovery email/i });
  if (await prompt.count()) {
    const later = prompt.getByRole('button', { name: 'Later', exact: true });
    if (await later.count()) await later.first().click().catch(() => {});
    await page.waitForTimeout(400);
  }
  for (const name of ['Later', 'Dismiss', 'Not now']) {
    const b = page.getByRole('button', { name, exact: true });
    if (await b.count()) {
      await b.first().click().catch(() => {});
      await page.waitForTimeout(250);
    }
  }
}

/**
 * Open the Campus hub.
 *
 * Structure B demoted Campus from a destination to a sheet: it is reached by the
 * "Open Campus" button on the Home strip, not by a tab. Anything that used to
 * `tab(page, 'Campus')` goes through here.
 */
async function openCampus(page) {
  await tab(page, 'Home');
  // Match on the visible label, not the accessible name. A role-name match for
  // /Open Campus/ resolves to an empty-text control in the shell (its name comes
  // from an ancestor) and clicking that opens the drawer instead of the sheet.
  const door = page.locator('button').filter({ hasText: /Open Campus/i }).first();
  if (!(await door.count())) return false;
  await door.scrollIntoViewIfNeeded().catch(() => {});
  await door.click();
  await page.waitForTimeout(1500);
  // Wait for the sheet itself, so a slow open does not capture the Home page.
  await page.getByRole('dialog').filter({ hasText: /Notices, academics/i }).first()
    .waitFor({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  return true;
}

/**
 * Click a door inside the Campus sheet.
 *
 * The door must be found *within* the open dialog. The Feed page behind the
 * overlay also renders a "Notice Board" link, and an unscoped role query picks
 * that one first — it is visible in the DOM but sits under a `fixed inset-0`
 * scrim, so Playwright waits forever for a click it can never dispatch.
 */
async function campusDoor(page, name) {
  const sheet = page.getByRole('dialog').filter({ hasText: /Notices, academics/i }).first();
  await sheet.waitFor({ timeout: 8000 });
  const door = sheet.locator('button').filter({ hasText: new RegExp(name, 'i') }).first();
  await door.click();
  await page.waitForTimeout(1600);
}

/**
 * Switch primary section.
 *
 * The destination set is the same at every width but the container is not: below
 * `md` it is the bottom bar (a labelled <nav>), at `md` and above it is the left
 * rail (an <aside>). Asking only for the nav silently timed out on every desktop
 * chapter, so both hosts are searched and whichever is visible wins.
 */
const tab = async (page, name) => {
  // Match on the label text, not the accessible name: a destination that carries
  // an unread badge announces itself as "Chats8", so an exact role-name match
  // never resolves. The rail's own "Create" button is the only other label that
  // can collide, and it is excluded by the anchored pattern below.
  const pattern = new RegExp(`^\s*${name}\s*(\d+)?\s*$`);
  const groups = [
    page.locator('aside.app-rail'),
    page.getByRole('navigation', { name: 'Primary navigation' }),
  ];
  for (const group of groups) {
    const el = group.locator('button').filter({ hasText: pattern }).first();
    if (await el.count() && await el.isVisible().catch(() => false)) {
      await el.scrollIntoViewIfNeeded().catch(() => {});
      await el.click();
      await page.waitForTimeout(1100);
      return;
    }
  }
  throw new Error(`tab: no visible "${name}" destination`);
};

/** Segmented controls render as a labelled tablist. */
const segment = async (page, label, name) => {
  const b = page.getByRole('tablist', { name: label }).getByRole('tab', { name, exact: true }).first();
  if (await b.count()) {
    await b.click();
    await page.waitForTimeout(900);
    return true;
  }
  return false;
};

const tapText = async (page, text, { exact = false, index = 0 } = {}) => {
  const el = page.getByText(text, { exact }).nth(index);
  await el.scrollIntoViewIfNeeded().catch(() => {});
  await el.click();
  await page.waitForTimeout(700);
};

const tapButton = async (page, name, { exact = true, index = 0, wait = 700 } = {}) => {
  const el = page.getByRole('button', { name, exact }).nth(index);
  await el.scrollIntoViewIfNeeded().catch(() => {});
  await el.click();
  await page.waitForTimeout(wait);
};

const closeSheet = async (page) => {
  await baseViewport(page);
  for (const name of ['Close new chat sheet', 'Close', 'Close group info', 'Close attachment menu', 'Close create group modal', 'Cancel']) {
    const b = page.getByRole('button', { name, exact: true });
    if (await b.count() && await b.first().isVisible().catch(() => false)) {
      await b.first().click().catch(() => {});
      await page.waitForTimeout(500);
      return;
    }
  }
  // Some sheets close only from their header ✕.
  const x = page.locator('[role=dialog] button').filter({ hasText: /^✕$/ }).first();
  if (await x.count()) {
    await x.click().catch(() => {});
    await page.waitForTimeout(500);
    return;
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
};

async function shootDark(page, file, title, description, tags) {
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForTimeout(450);
  await shoot(page, file, title, description, [...tags, 'dark']);
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.waitForTimeout(300);
}

/* ------------------------------------------------------------------ *
 * Chapter 1 — Entry screens
 * ------------------------------------------------------------------ */

async function chapterEntry(browser) {
  begin('1 · Welcome, sign in and account creation');

  // ---- Welcome
  let page = await newPage(browser);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  await shoot(page, '01-01-welcome', 'Welcome', 'The signed-out entry screen: brand mark, sample preview cards, and the two doors — Create account and Sign in.', ['entry']);
  await shootDark(page, '01-02-welcome-dark', 'Welcome · dark theme', 'The same screen with the dark theme applied.', ['entry']);
  // The policy sheets open in-app from the footer links.
  await page.getByRole('link', { name: 'Privacy Policy' }).first().click().catch(() => {});
  await page.waitForTimeout(900);
  await shoot(page, '01-03-privacy', 'Privacy Policy', 'The privacy policy opens as a sheet over the welcome screen, before anyone has an account.', ['legal']);
  const close = page.getByRole('button', { name: 'Close', exact: true }).first();
  if (await close.count()) await close.click().catch(() => {});
  await page.waitForTimeout(600);

  // ---- Sign in
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);
  await shoot(page, '01-04-signin-empty', 'Sign in', 'The sign-in form. Any matric number, staff ID or verified email is accepted here.', ['auth']);
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.waitForTimeout(400);
  await shoot(page, '01-05-signin-filled', 'Sign in · filled', 'Both fields completed, ready to submit.', ['auth']);

  await page.locator('#idNumber').fill('');
  await page.locator('#password').click();
  await page.waitForTimeout(800);
  await shoot(page, '01-06-signin-validation', 'Sign in · field validation', 'Leaving the identifier empty surfaces an inline validation message before submission.', ['auth', 'validation']);

  await page.locator('#idNumber').fill('UG25/QAT/9999');
  await page.locator('#password').fill('WrongPass1');
  await page.locator('form button[type=submit]').click();
  await page.waitForTimeout(900);
  await shoot(page, '01-07-signin-busy', 'Sign in · submitting', 'The submit button enters its busy state while the credentials are checked.', ['auth', 'state']);
  await page.waitForTimeout(1600);
  await shoot(page, '01-08-signin-error', 'Sign in · wrong credentials', 'One deliberately vague error for a wrong password, an unknown ID and an unverified email alike, so the form cannot be used to probe accounts.', ['auth', 'error']);
  await shootDark(page, '01-09-signin-dark', 'Sign in · dark theme', 'The sign-in form in dark theme.', ['auth']);

  // ---- Forgot password
  await page.context().close();
  page = await newPage(browser);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);
  await page.getByText('Forgot your password?', { exact: true }).first().click();
  await page.waitForTimeout(900);
  await shoot(page, '01-10-forgot', 'Forgot password', 'Password reset requests start here; the link is emailed to the verified recovery inbox only.', ['auth']);
  await page.locator('#forgotIdentifier').fill('UG25/QAT/9101');
  await page.waitForTimeout(300);
  await page.locator('form button[type=submit]').first().click();
  await page.waitForTimeout(2200);
  await shoot(page, '01-11-forgot-sent', 'Forgot password · link sent', 'The confirmation state after a reset request: check the inbox, the link expires in an hour.', ['auth', 'state']);

  // ---- Create account
  page = await newPage(browser);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Create account' }).first().click();
  await page.waitForTimeout(900);
  await shoot(page, '01-12-signup-proof', 'Create account · step 1, proof', 'Step 1 asks how the account will be verified. The student path needs an ID card, admission letter or colleague vouch.', ['signup', 'step 1']);
  await tapButton(page, 'Lecturer or Staff').catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '01-13-signup-proof-staff', 'Create account · step 1, staff paths', 'Staff have their own proof paths: a GSU staff email or a colleague vouch.', ['signup', 'step 1']);
  await tapButton(page, 'Student').catch(() => {});
  await page.waitForTimeout(500);
  await tapButton(page, 'Continue').catch(() => {});
  await page.waitForTimeout(900);
  await shoot(page, '01-14-signup-details-empty', 'Create account · step 2, details', 'Step 2 collects the legal name, matric number, department and level.', ['signup', 'step 2']);
  await page.locator('#fullName').fill('Amina Bello Musa').catch(() => {});
  await page.locator('#idNumber').fill('UG25/QAT/9101').catch(() => {});
  const picker = page.locator('#department-picker');
  if (await picker.count()) {
    await picker.click();
    await page.waitForTimeout(700);
    await page.locator('[role=option]').first().click().catch(() => {});
    await page.waitForTimeout(500);
  }
  await shoot(page, '01-15-signup-details-filled', 'Create account · step 2, filled', 'Name, matric number and department entered; level still has to be chosen.', ['signup', 'step 2']);
  const level = page.locator('input[name=student-level]').first();
  if (await level.count()) {
    await level.click().catch(() => {});
    await page.waitForTimeout(500);
  }
  await shoot(page, '01-16-signup-level', 'Create account · step 2, level chosen', 'The level radios drive which notices and materials the account will see.', ['signup', 'step 2']);

  // ---- Steps 2 and 3 of the current three-step flow. Step 1 collects the
  // identity (above); step 2 secures the account; step 3 adds the proof that a
  // reviewer needs, and can be skipped.
  await page.locator('#email').fill('amina.musa@gsu.edu.ng').catch(() => {});
  await page.locator('#password').fill('Campus123').catch(() => {});
  await page.locator('#confirmPassword').fill('Campus123').catch(() => {});
  await page.waitForTimeout(500);
  await shoot(page, '01-17-signup-secure', 'Create account · step 2, secure', 'Step 2 sets the recovery email and password; the matric number stays the sign-in name.', ['signup', 'step 2']);
  await page.getByRole('button', { name: /^Continue$/ }).first().click().catch(() => {});
  await page.waitForTimeout(1400);
  await shoot(page, '01-18-signup-proof', 'Create account · step 3, proof', 'The last step: a registration form, acknowledgement slip or portal screenshot. It can be skipped and added later from the status screen.', ['signup', 'step 3']);
  // The two declarations sit at the foot of step 3. They are native checkboxes
  // inside labels, so clicking the label is the reliable route.
  const declarations = page.locator('input[type=checkbox]');
  const declarationCount = await declarations.count();
  for (let i = 0; i < declarationCount; i += 1) {
    await declarations.nth(i).check({ force: true }).catch(async () => {
      await declarations.nth(i).click({ force: true }).catch(() => {});
    });
  }
  await page.waitForTimeout(500);
  await shoot(page, '01-19-signup-consent', 'Create account · consent', 'Both declarations are required before the account can be created: age, and agreement to the terms.', ['signup', 'step 3']);
  await page.close();
}

/* ------------------------------------------------------------------ *
 * Chapter 2 — Pending verification gates
 * ------------------------------------------------------------------ */

async function chapterStatus(browser) {
  begin('2 · Verification gates (pending, rejected, suspended)');
  for (const persona of ['pending', 'rejected']) {
    await setPersona(persona);
    const page = await newPage(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.locator('#idNumber').fill('UG25/QAT/9101');
    await page.locator('#password').fill('Campus123');
    await page.locator('form button[type=submit]').click();
    await page.waitForTimeout(4000);
    await shoot(page, `02-01-${persona}`, persona === 'pending' ? 'Pending verification' : 'Registration not approved', persona === 'pending'
      ? 'What a new student sees until a reviewer approves the account: the status, what happens next, and a way to correct details.'
      : 'A rejected registration shows the reviewer\'s reason and the resubmission path.', ['gate', persona]);
    await shootDark(page, `02-02-${persona}-dark`, persona === 'pending' ? 'Pending · dark' : 'Rejected · dark', 'The same gate in dark theme.', ['gate', persona]);
    const edit = page.getByRole('button', { name: /Edit details|Resubmit|Try again/i }).first();
    if (await edit.count()) {
      await edit.click().catch(() => {});
      await page.waitForTimeout(900);
      await shoot(page, `02-03-${persona}-edit`, 'Correcting details', 'The gate opens the details that can be corrected without a new account.', ['gate', persona]);
    }
    await page.close();
  }
  // Suspended signs in like the other gates: the mock returns a suspended
  // profile and the app routes to the status screen, so it is shot the same way
  // rather than through a harness mount.
  await setPersona('suspended');
  {
    const page = await newPage(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.locator('#idNumber').fill('UG25/QAT/9101');
    await page.locator('#password').fill('Campus123');
    await page.locator('form button[type=submit]').click();
    await page.waitForTimeout(4000);
    await shoot(page, '02-04-suspended', 'Account suspended', "A suspended account still sees the moderation reason, the support address and its own record — but not the workspace.", ['gate', 'suspended']);
    await shootDark(page, '02-05-suspended-dark', 'Suspended · dark', 'The same gate in dark theme.', ['gate', 'suspended', 'dark']);
    await page.close();
  }
  await setPersona('student');
}

/* ------------------------------------------------------------------ *
 * Chapter 3 — Chat list and conversation
 * ------------------------------------------------------------------ */

async function chapterChats(browser) {
  begin('3 · Chats');
  chapterViewport = { width: MOBILE[0], height: MOBILE[1] };
  const page = await newPage(browser);
  await signIn(page);
  await shoot(page, '03-01-chats-list', 'Chats', 'The landing screen: pinned groups, department and cohort spaces, clubs, and direct messages, with unread counts.', ['chats']);
  // The navigation drawer. It is the only way to reach Gist or Me from a phone
  // besides the dock, and it opens over any screen.
  const menu = page.getByRole('button', { name: 'Open campus menu' }).first();
  if (await menu.count()) {
    await menu.click({ force: true }).catch(() => {});
    await page.waitForTimeout(900);
    await shoot(page, '03-01a-nav-drawer', 'Navigation drawer', 'The drawer from the header: the signed-in card, then the four destinations. It opens over whatever the student was reading.', ['navigation']);
    await page.getByRole('button', { name: 'Close navigation menu' }).first().click({ force: true }).catch(() => {});
    await page.waitForTimeout(700);
  }
  await page.getByRole('tab', { name: /^Unread/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '03-02-chats-unread-filter', 'Chats · unread filter', 'The unread filter narrows the list to conversations with new messages.', ['chats', 'filter']);
  await page.getByRole('tab', { name: /^Groups/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '03-03-chats-groups-filter', 'Chats · groups filter', 'Only group conversations.', ['chats', 'filter']);
  await page.getByRole('tab', { name: /^Campus/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '03-04-chats-campus-filter', 'Chats · campus filter', 'Only campus-wide conversations.', ['chats', 'filter']);
  await page.getByRole('tab', { name: /^All/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  const search = page.getByPlaceholder('Search chats');
  await search.fill('Ibrahim').catch(() => {});
  await page.waitForTimeout(800);
  await shoot(page, '03-05-chats-search', 'Chats · search', 'Searching matches names, department and matric number.', ['chats', 'search']);
  await search.fill('').catch(() => {});
  await page.waitForTimeout(500);

  // ---- Group conversation
  await tapText(page, '200L Environmental Management', { index: 0 });
  await page.waitForTimeout(1400);
  await shoot(page, '03-06-chat-group', 'Group conversation', 'A class group: sender names, reactions, timestamps and the composer. The header carries search, group info and mute.', ['chats', 'conversation']);
  await page.getByPlaceholder(/^Message /).fill('Thanks, I will bring a printed copy on Friday.');
  await page.waitForTimeout(400);
  await shoot(page, '03-07-chat-composing', 'Composing a message', 'Text in the composer, before sending.', ['chats', 'conversation']);
  await page.getByPlaceholder(/^Message /).fill('');

  await baseViewport(page);

  await baseViewport(page);
  const info = page.getByRole('button', { name: 'Group info, members, and shared media' }).first();
  if (await info.count()) {
    await info.click();
    await page.waitForTimeout(1000);
    await shoot(page, '03-08-group-info', 'Group info', 'Members, shared media and group settings in one sheet.', ['chats', 'overlay']);
    await page.getByRole('button', { name: /Close group info/i }).first().click().catch(() => {});
    await page.waitForTimeout(600);
  }

  await baseViewport(page);
  const attach = page.getByRole('button', { name: 'Open attachment menu' }).first();
  if (await attach.count()) {
    await attach.click();
    await page.waitForTimeout(800);
    await shoot(page, '03-09-attachments', 'Attachment menu', 'Gallery, camera, file, poll, event and contact, in one sheet.', ['chats', 'overlay']);
    await page.getByRole('button', { name: 'Close attachment menu' }).first().click().catch(() => {});
    await page.waitForTimeout(500);
  }

  const searchInChat = page.getByRole('button', { name: 'Search messages in this chat' }).first();
  if (await searchInChat.count() && await searchInChat.isVisible()) {
    await searchInChat.click();
    await page.waitForTimeout(600);
    const field = page.getByPlaceholder(/Search/i).first();
    await field.fill('library').catch(() => {});
    await page.waitForTimeout(800);
    await shoot(page, '03-10-chat-search', 'Search inside a conversation', 'Matching messages are highlighted and can be stepped through.', ['chats', 'search']);
    await page.keyboard.press('Escape').catch(() => {});
  }

  const back = page.getByRole('button', { name: /Back to chats/i }).first();
  if (await back.count()) {
    await back.click();
    await page.waitForTimeout(900);
  } else {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
  }

  // ---- Direct message
  await tapText(page, 'Ibrahim Sani', { index: 0 });
  await page.waitForTimeout(1400);
  await shoot(page, '03-11-chat-dm', 'Direct message', 'A one-to-one conversation, with the other person\'s class and online state in the header.', ['chats', 'conversation']);
  await baseViewport(page);
  const more = page.getByRole('button', { name: 'Message options' }).first();
  if (await more.count()) {
    await more.click();
    await page.waitForTimeout(700);
    await shoot(page, '03-12-message-menu', 'Message actions', 'The per-message menu: reply, star, react, copy, edit and delete.', ['chats', 'overlay']);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  await baseViewport(page);
  const avatar = page.getByRole('button', { name: /View Ibrahim Sani's profile/i }).first();
  if (await avatar.count()) {
    await avatar.click();
    await page.waitForTimeout(1000);
    await shoot(page, '03-13-user-profile', 'Someone\'s profile', 'The quick profile card opened from a conversation: class, department, shared groups and a way to report.', ['profile', 'overlay']);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }
  const back2 = page.getByRole('button', { name: /Back to chats/i }).first();
  if (await back2.count()) await back2.click().catch(() => {});
  await page.waitForTimeout(900);

  // ---- Starred messages
  await baseViewport(page);
  const starred = page.getByRole('button', { name: /Starred Messages/ }).first();
  if (await starred.count()) {
    await starred.click();
    await page.waitForTimeout(900);
    await shoot(page, '03-14-starred', 'Saved messages', 'Messages and notices bookmarked for later, searchable and jumpable.', ['chats', 'overlay']);
    const close = page.getByRole('button', { name: /Close starred messages/i }).first();
    if (await close.count()) await close.click().catch(() => {});
    await page.waitForTimeout(600);
  }

  // ---- New chat and new group
  await baseViewport(page);
  const newChat = page.getByRole('button', { name: /^New chat$/ }).first();
  if (await newChat.count()) {
    await newChat.click();
    await page.waitForTimeout(900);
    await shoot(page, '03-15-new-chat', 'Start a new chat', 'Pick a verified student or staff member to message.', ['chats', 'overlay']);
    await closeSheet(page);
  }
  await baseViewport(page);
  const newGroup = page.getByRole('button', { name: /New Group/ }).first();
  if (await newGroup.count()) {
    await newGroup.click();
    await page.waitForTimeout(1000);
    await shoot(page, '03-16-new-group', 'Create a group', 'Name the group, choose who can join, and add members.', ['chats', 'overlay']);
    const close = page.getByRole('button', { name: /Close create group modal/i }).first();
    if (await close.count()) await close.click().catch(() => {});
    await page.waitForTimeout(500);
  }

  // ---- Focus mode
  const simulate = page.getByRole('button', { name: /Simulate class/i }).first();
  if (await simulate.count()) {
    await simulate.click();
    await page.waitForTimeout(900);
    await shoot(page, '03-17-focus-mode', 'Focus mode', 'While a timetabled class is in session the app says so quietly at the top of the screen.', ['chats', 'state']);
    await simulate.click().catch(() => {});
    await page.waitForTimeout(600);
  }

  // ---- Notifications
  await baseViewport(page);
  const bell = page.getByRole('button', { name: /^Notifications/ }).first();
  if (await bell.count()) {
    await bell.click();
    await page.waitForTimeout(1000);
    await shoot(page, '03-18-notifications', 'Notification centre', 'Messages, notices and account events in one list, each linking to what it is about.', ['notifications']);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 4 — Feed, Gist, Create
 * ------------------------------------------------------------------ */

async function chapterFeed(browser) {
  begin('4 · Feed, Campus Gist and the create sheet');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Home');
  await shoot(page, '04-01-feed', 'Feed', 'One chronological feed of official notices and campus Gist posts, scoped to the viewer.', ['feed']);
  await segment(page, 'Feed scope', 'My Class');
  await shoot(page, '04-02-feed-my-class', 'Feed · my class', 'Only posts aimed at this student\'s department or level.', ['feed', 'filter']);
  await segment(page, 'Feed scope', 'Notices');
  await shoot(page, '04-03-feed-official', 'Feed · notices', 'Notices only, laid out with their audience and author.', ['feed', 'filter']);
  await shootDark(page, '04-04-feed-dark', 'Feed · dark theme', 'The feed in dark theme.', ['feed']);
  await segment(page, 'Feed scope', 'Campus');

  // Every Gist card routes to the Gist screen from its action bar. The old
  // single "Open Gist" CTA was replaced by Like / Comment / Share, so the tour
  // follows the Comment action — same destination, real control.
  await segment(page, 'Feed scope', 'My Class');
  const gistCard = page.locator('button.gx-action').filter({ hasText: /^Comment$/ }).first();
  if (await gistCard.count()) {
    await gistCard.scrollIntoViewIfNeeded().catch(() => {});
    await gistCard.click();
    await page.waitForTimeout(1500);
    await shoot(page, '04-04b-gist', 'Campus Gist', 'Short campus posts, anonymous or named, with categories, upvotes and a composer.', ['gist']);
    // Open the composer from the poster card's + Post control.
    const prompt = page.getByRole('button', { name: /Post$/ }).first();
    if (await prompt.count()) {
      await prompt.click().catch(() => {});
      await page.waitForTimeout(1000);
    }
    const composer = page.locator('textarea').first();
    if (await composer.count() && await composer.isVisible()) {
      await composer.fill('The new reading room on the second floor is open till 10pm now. Quiet and cool.');
      await page.waitForTimeout(500);
      await shoot(page, '04-05b-gist-composing', 'Writing a Gist', 'The composer with categories, the anonymous/named toggle and the length counter.', ['gist']);
      await composer.fill('');
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(500);
    } else {
      issues.push('gist: composer did not open');
    }
    // Per-post actions, reached from the card's overflow control.
    const overflow = page.getByRole('button', { name: /Options for this post/i }).first();
    if (await overflow.count()) {
      await overflow.scrollIntoViewIfNeeded().catch(() => {});
      await overflow.click().catch(() => {});
      await page.waitForTimeout(800);
      await shoot(page, '04-06-gist-post-menu', 'Gist post actions', 'Open the thread, or report a post that breaks the campus rules.', ['gist', 'overlay']);
      await closeSheet(page);
    }
    await page.getByRole('button', { name: /^Back$/ }).first().click().catch(() => {});
    await page.waitForTimeout(900);
  } else {
    issues.push('feed: no Open Gist door found');
  }

  // The notice board is also reachable straight from a notice card.
  const openBoard = page.getByRole('button', { name: /Open notice board/i }).first();
  if (await openBoard.count()) {
    await openBoard.scrollIntoViewIfNeeded().catch(() => {});
    await openBoard.click();
    await page.waitForTimeout(1300);
    await shoot(page, '04-07-notice-board', 'Notice board', 'Official notices with audience chips, search, filters and expiry.', ['notices']);
    await page.getByRole('button', { name: /Back/i }).first().click().catch(() => {});
    await page.waitForTimeout(900);
  }

  // Create sheet
  await tab(page, 'Chats').catch(() => {});
  await baseViewport(page);
  const create = page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'Create', exact: true }).first();
  if (await create.count()) {
    await create.click();
    await page.waitForTimeout(900);
    await shoot(page, '04-08-create-sheet', 'Create', 'Every composer behind one door. Rows that need a role stay visible and say what unlocks them.', ['create', 'overlay']);
    await closeSheet(page);
  }
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 5 — Campus and its sections
 * ------------------------------------------------------------------ */

async function chapterCampus(browser) {
  begin('5 · Campus hub, notices, academics');
  const page = await newPage(browser);
  await signIn(page);
  await openCampus(page);
  await shoot(page, '05-01-campus', 'Campus', 'Structure B made Campus a sheet: the two doors that used to be a whole tab — the Notice Board and Academics — reached from the Home strip.', ['campus', 'overlay']);
  // The sheet is an overlay, so it is shot at the normal viewport and then closed
  // before moving on; leaving it open swallows the next door's click.
  await closeSheet(page);
  await page.waitForTimeout(500);

  // The people directory is no longer in Campus. It lives under Academics as the
  // Study partners tool, next to the GPA calculator and past questions.
  await openCampus(page);
  await campusDoor(page, 'Academics');
  const dirSearch = page.getByPlaceholder(/Search by name/).first();
  if (await dirSearch.count()) {
    await dirSearch.fill('Ibrahim');
    await page.waitForTimeout(900);
    await shoot(page, '05-02-campus-search', 'Directory search', 'Finding people by name, department or matric number.', ['campus', 'search']);
    await dirSearch.fill('');
    await page.waitForTimeout(500);
  }
  await page.getByRole('button', { name: /Find Study Partner/i }).first().click().catch(() => {});
  await page.waitForTimeout(1100);
  await shoot(page, '05-03-study-partners', 'Find a study partner', 'The directory filtered to people who have filled in their study profile.', ['campus']);
  await page.getByRole('button', { name: /All Members/i }).first().click().catch(() => {});
  await page.waitForTimeout(800);

  // Back out to the Campus sheet and through its other door.
  await baseViewport(page);
  await openCampus(page);
  await campusDoor(page, 'Notice Board');
  await shoot(page, '05-04-notices', 'Notice Board', 'Notices for this student\'s faculty, department and level, newest first.', ['notices']);
  const search = page.getByLabel('Search notices').first();
  if (await search.count()) {
    await search.fill('registration');
    await page.waitForTimeout(800);
    await shoot(page, '05-05-notices-search', 'Notice search', 'Free-text search across notice titles and bodies.', ['notices', 'search']);
    await search.fill('');
    await page.waitForTimeout(400);
  }
  await baseViewport(page);
  const filter = page.getByLabel('Notice filters').first();
  if (await filter.count()) {
    await filter.click().catch(() => {});
    await page.waitForTimeout(700);
    await shoot(page, '05-06-notice-filters', 'Notice filters', 'Narrow by audience scope.', ['notices', 'filter']);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await shoot(page, '05-07-notices-dark', 'Notice Board · dark theme', 'The board in dark theme.', ['notices', 'dark']);
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.waitForTimeout(300);

  await baseViewport(page);
  // Straight to Academics through the Campus door (the shell has no back button).
  await openCampus(page);
  await campusDoor(page, 'Academics');
  await shoot(page, '05-08-academics-timetable', 'Academics · timetable', 'The default Academics section: this week\'s classes and upcoming events.', ['academics']);
  const academicTool = (name) =>
    page.getByRole('tablist', { name: 'Academic tools' }).getByRole('tab', { name: new RegExp(name, 'i') }).first();
  await academicTool('Past questions').click();
  await page.waitForTimeout(1200);
  await shoot(page, '05-09-academics-materials', 'Academics · past questions', 'The shared materials repository with faculty, department and level filters.', ['academics', 'repository']);
  await baseViewport(page);
  const upload = page.getByRole('button', { name: /Upload Material/i }).first();
  if (await upload.count()) {
    await upload.click();
    await page.waitForTimeout(900);
    await shoot(page, '05-10-material-upload', 'Uploading a material', 'Title, course code, scope and the file itself.', ['academics', 'overlay']);
    await closeSheet(page);
  }
  await academicTool('GPA calculator').click();
  await page.waitForTimeout(1200);
  await shoot(page, '05-11-gpa-empty', 'GPA calculator', 'The calculator before any course is entered: the GSU 5.0 scale, a note that figures are saved on this device only, and the target-CGPA planner.', ['academics']);
  // Enter a short semester and let the running estimate update.
  const courses = [
    ['CSC 205', '3', 'A'],
    ['ENV 201', '2', 'B'],
    ['ENV 203', '3', 'A'],
  ];
  for (let i = 0; i < courses.length; i++) {
    await page.getByRole('button', { name: /Add Course/i }).first().click();
    await page.waitForTimeout(450);
    const [code, units, grade] = courses[i];
    await page.getByLabel(`Course ${i + 1} code`).fill(code).catch(() => {});
    await page.getByLabel(`Course ${i + 1} units`).selectOption(units).catch(() => {});
    await page.getByLabel(`Course ${i + 1} grade`).selectOption(grade).catch(() => {});
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(700);
  await shoot(page, '05-12-gpa-filled', 'GPA calculator · in use', 'Three courses entered. The semester GPA and cumulative CGPA update as you type, and the target planner shows what the next units would need to average.', ['academics']);

  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 6 — Me
 * ------------------------------------------------------------------ */

async function chapterMe(browser) {
  begin('6 · Me: profile and settings');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Me');
  await shoot(page, '06-01-me', 'Me', 'The profile screen: identity, class, stats, tabs for posts and achievements, and grouped settings.', ['profile']);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await shoot(page, '06-02-me-settings', 'Me · settings', 'Account security, privacy, notifications, appearance, saved messages, data export and sign-out.', ['profile']);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);

  for (const [tabName, file, title, desc] of [
    ['Moments', '06-03-me-moments', 'Me · moments', 'Moments shared, while they last.'],
    ['Achievements', '06-04-me-achievements', 'Me · achievements', 'Milestones the account has earned.'],
    ['Posts', '06-05-me-posts', 'Me · posts', 'Everything written in Campus, kept even after it leaves the feed.'],
  ]) {
    const b = page.getByRole('tab', { name: tabName }).first();
    if (await b.count()) {
      await b.click().catch(() => {});
      await page.waitForTimeout(700);
      await shoot(page, file, title, desc, ['profile']);
    }
  }

  for (const [row, file, title, desc] of [
    ['Account security', '06-06-security', 'Account security', 'Recovery email, password, sessions and the permissions this role carries.'],
    ['Privacy & access', '06-07-privacy', 'Privacy & access', 'Who can see what, and what the account\'s role allows.'],
    ['Notifications', '06-08-notifications', 'Notification settings', 'Push, quiet hours and which events reach the phone.'],
    ['Appearance', '06-09-appearance', 'Appearance', 'Theme choice and glass tint.'],
  ]) {
    await baseViewport(page);
    const b = page.getByText(row, { exact: false }).first();
    if (await b.count()) {
      await b.click().catch(() => {});
      await page.waitForTimeout(900);
      await shoot(page, file, title, desc, ['profile', 'overlay']);
      await closeSheet(page);
    }
  }
  await shootDark(page, '06-10-me-dark', 'Me · dark theme', 'The profile screen in dark theme.', ['profile']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 7 — Desktop layout
 * ------------------------------------------------------------------ */

async function chapterDesktop(browser) {
  begin('7 · Desktop layout');
  chapterViewport = { width: DESKTOP[0], height: DESKTOP[1] };
  const page = await newPage(browser, { width: DESKTOP[0], height: DESKTOP[1] });
  await signIn(page);
  await shoot(page, '07-01-desktop-chats', 'Desktop · Chats', 'On a wide screen the bottom bar becomes a left navigation rail, with the same destinations and the profile switcher at its foot.', ['desktop']);
  await tab(page, 'Home');
  await shoot(page, '07-02-desktop-feed', 'Desktop · Feed', 'The feed at desktop width.', ['desktop']);
  await openCampus(page);
  await shoot(page, '07-03-desktop-campus', 'Desktop · Campus', 'Campus at desktop width.', ['desktop']);
  // The sheet is modal: leaving it open puts a `fixed inset-0` scrim over the
  // rail, so the next tab click never lands.
  await closeSheet(page);
  await page.waitForTimeout(600);
  await tab(page, 'Me');
  await shoot(page, '07-04-desktop-me', 'Desktop · Me', 'The profile at desktop width.', ['desktop']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 8 — Founder / admin
 * ------------------------------------------------------------------ */

async function chapterAdmin(browser) {
  begin('8 · Verification and admin panel');
  // The admin columns need room; at narrower widths the offset below (finding B)
  // pushes the panel past the right edge.
  chapterViewport = { width: 1440, height: 1100 };
  await setPersona('founder');
  const page = await newPage(browser, { width: 1440, height: 1100 });
  await signIn(page);
  await shoot(page, '08-01-admin-entry', 'Founder account', 'The same app, signed in as the founder. Nothing about the student screens changes except what the role unlocks.', ['admin']);
  await tab(page, 'Me');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(600);
  await shoot(page, '08-02-me-founder', 'Me · founder', 'The profile of a founder: the Verification & admin row is now live instead of hidden.', ['admin']);

  const adminDoor = page.getByRole('button', { name: /Verification & admin/i }).first();
  if (await adminDoor.count()) {
    await adminDoor.click();
    await page.waitForTimeout(1600);
  } else {
    issues.push('admin: no verification door');
  }
  await shoot(page, '08-03-admin-scroll', 'Admin panel sits below the profile', 'Where the panel starts today: it is appended under the Me screen instead of replacing it, so the reviewer has to scroll past the whole profile to reach the queue. See finding C in the report.', ['admin', 'finding']);
  // The section captures start at the panel, not at the top of the profile.
  await shootAt(page, page.getByRole('tab', { name: /Pending Sign-ups/i }).first(), '08-04-admin-pending', 'Verification queue', 'Every sign-up waiting for review, with the requested level, the evidence and the scoped decision controls. Class reps only see their own cohort here.', ['admin']);

  for (const [label, file, title, desc] of [
    ['Reports', '08-05-admin-reports', 'Moderation reports', 'Reported messages with the reporter, the reason and the resolution actions.'],
    ['Roles & Users', '08-06-admin-users', 'Roles & users', 'Every account with its stored role and the actions the role hierarchy allows.'],
    ['Access', '08-07-admin-access', 'Access grants', 'Time-boxed capability grants: scope, expiry and the safety reason a lookup has to cite.'],
    ['Groups', '08-08-admin-groups', 'Groups', 'Every group on the platform, with its scope and membership.'],
    ['Departments', '08-09-admin-departments', 'Departments', 'The department directory that drives sign-up, notices and scoping.'],
    ['Settings', '08-10-admin-settings', 'Settings', 'Workspace switches such as the allowed email domain.'],
  ]) {
    const b = page.getByRole('tab', { name: new RegExp(label, 'i') }).first();
    if (await b.count()) {
      await b.click().catch(() => {});
      await page.waitForTimeout(1200);
      await shootAt(page, b, file, title, desc, ['admin']);
    } else {
      issues.push(`admin: no ${label} tab`);
    }
  }
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForTimeout(500);
  await shootAt(page, page.getByRole('tab', { name: /Pending Sign-ups/i }).first(), '08-11-admin-dark', 'Admin panel · dark', 'The verification queue in dark theme.', ['admin', 'dark']);
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.context().close();
  await setPersona('student');
}

/* ------------------------------------------------------------------ *
 * Chapter 9 — Loading and error states
 * ------------------------------------------------------------------ */

async function chapterStates(browser) {
  begin('9 · Loading and recovery states');
  const page = await newPage(browser);
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(120);
  await shoot(page, '09-01-boot', 'Cold start', 'The first paint while the session is restored.', ['state']);
  await page.waitForTimeout(1400);

  // Offline banner: drop the network after the app is up.
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.waitForTimeout(3500);
  if (await page.locator('.gx-tabbar, aside.app-rail').first().isVisible().catch(() => false)) {
    await page.context().setOffline(true);
    await page.waitForTimeout(1500);
    await shoot(page, '09-02-offline', 'Offline', 'The app keeps the shell and says the connection is gone instead of blanking.', ['state', 'error']);
    await page.context().setOffline(false);
  }
  await page.context().close();
}

/* ------------------------------------------------------------------ */

const CHAPTERS = {
  entry: chapterEntry,
  status: chapterStatus,
  chats: chapterChats,
  feed: chapterFeed,
  campus: chapterCampus,
  me: chapterMe,
  desktop: chapterDesktop,
  admin: chapterAdmin,
  states: chapterStates,
};

async function main() {
  // A full run starts clean; a `TOUR_ONLY` run adds to what is already there.
  if (!ONLY.length) await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({
    executablePath: CHROMIUM,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  });
  const started = Date.now();
  for (const [key, fn] of Object.entries(CHAPTERS)) {
    if (ONLY.length && !ONLY.includes(key)) continue;
    try {
      chapterViewport = { width: MOBILE[0], height: MOBILE[1] };
      await fn(browser);
    } catch (err) {
      issues.push(`${key}: ${err?.message?.split('\n')[0]}`);
      console.error(`  !! ${key} stopped: ${err?.message?.split('\n')[0]}`);
    }
  }
  await browser.close();
  // Merge into an existing manifest so partial runs accumulate.
  let existing = { manifest: [], issues: [] };
  if (ONLY.length) {
    try {
      existing = JSON.parse(await readFile(path.join(OUT, 'manifest.json'), 'utf8'));
      existing.manifest = existing.manifest.filter((e) => !manifest.some((m) => m.file === e.file));
      existing.issues = existing.issues || [];
    } catch {}
  }
  const combined = [...existing.manifest, ...manifest].sort((a, b) => a.file.localeCompare(b.file));
  await writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify({ capturedAt: new Date().toISOString(), base: BASE, viewport: { width: W, height: H }, manifest: combined, issues: [...(existing.issues || []), ...issues] }, null, 2)
  );
  console.log(`\n${manifest.length} screenshots in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  if (issues.length) {
    console.log('\nissues:');
    for (const i of [...new Set(issues)].slice(0, 40)) console.log(' -', i);
  }
}

await main();
