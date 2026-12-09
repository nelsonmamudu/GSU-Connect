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
    // Auth screens pin an h-[100dvh] column with an inner overflow-y-auto, so the
    // shell itself never grows; measure the scroll container too or the frame
    // clips whatever is below the fold (e.g. the Verify-you submit button).
    let inner = 0;
    if (document.querySelector('.auth-rise')) {
      for (const el of document.querySelectorAll('.overflow-y-auto')) {
        inner = Math.max(inner, el.scrollHeight);
      }
    }
    return Math.min(Math.ceil(Math.max(root.scrollHeight, document.body.scrollHeight, inner)), 5200);
  });
  if (height > original.height + 10) {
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
  // The workspace is ready once the tab bar shows.
  await page.getByRole('button', { name: 'Campus', exact: true }).first().waitFor({ timeout: 30_000 });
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
 * Switch primary section.
 *
 * The destination set is the same at every width but the container is not: below
 * `md` it is the bottom bar (a labelled <nav>), at `md` and above it is the left
 * rail (an <aside>). Asking only for the nav silently timed out on every desktop
 * chapter, so both hosts are searched and whichever is visible wins.
 */
const tab = async (page, name) => {
  // The buttons carry an explicit aria-label, so role-name matching ignores
  // the decorative badge text (innerText reads "8 Chats") and works in both
  // the bottom capsule and the desktop rail.
  const groups = [
    page.locator('aside.glass-rail'),
    page.locator('aside.app-rail'),
    page.getByRole('navigation', { name: 'Primary navigation' }),
  ];
  for (const group of groups) {
    const candidates = await group.getByRole('button', { name, exact: true }).all();
    for (const el of candidates) {
      if (await el.isVisible().catch(() => false)) {
        await el.scrollIntoViewIfNeeded().catch(() => {});
        await el.click();
        await page.waitForTimeout(1100);
        return;
      }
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
  // Prefer the sheet's own header close. The glass backdrop also carries
  // aria-label="Close" but is behind the dialog, so clicking its centre is
  // intercepted and times out.
  const headerClose = page.locator('[role=dialog] button[aria-label^="Close"]').first();
  if (await headerClose.count() && await headerClose.isVisible().catch(() => false)) {
    await headerClose.click().catch(() => {});
    await page.waitForTimeout(450);
    if (await page.locator('[role=dialog]:visible').count()) {
      await page.keyboard.press('Escape').catch(() => {});
    }
    await page.waitForTimeout(500);
    return;
  }
  for (const name of ['Close new chat sheet', 'Close group info', 'Close attachment menu', 'Close create group modal', 'Close starred messages', 'Close contact info', 'Cancel']) {
    const b = page.getByRole('button', { name, exact: true });
    if (await b.count() && await b.first().isVisible().catch(() => false)) {
      await b.first().click().catch(() => {});
      await page.waitForTimeout(500);
      return;
    }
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
  // Hold the first token response open long enough to photograph the busy
  // state; later token calls (there can be more than one) pass through.
  let holdFirst = true;
  await page.route('**/auth/v1/token**', async (route) => {
    if (holdFirst) {
      holdFirst = false;
      await new Promise((resolve) => setTimeout(resolve, 2600));
    }
    try {
      await route.continue();
    } catch {
      /* the route was already settled by the time the delay elapsed */
    }
  });
  await page.locator('form button[type=submit]').click();
  await page.waitForTimeout(1200);
  await shoot(page, '01-07-signin-busy', 'Sign in · submitting', 'The submit button enters its busy state while the credentials are checked.', ['auth', 'state']);
  await page.waitForTimeout(2800);
  await shoot(page, '01-08-signin-error', 'Sign in · wrong credentials', 'One deliberately vague error for a wrong password, an unknown ID and an unverified email alike, so the form cannot be used to probe accounts.', ['auth', 'error']);
  // Reset to a clean form so the dark frame is the plain sign-in, not the errored one.
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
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
  await shoot(page, '01-12-signup-student', 'Create account · step 1, student', 'Step 1 of 3: legal name, matric number, department and level. Student or staff path, chosen first.', ['signup', 'step 1']);
  await tapButton(page, 'Lecturer or Staff').catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '01-13-signup-staff', 'Create account · step 1, staff', 'The same step for lecturers and staff: staff ID and office instead of matric number and level. An administrator reviews every staff account.', ['signup', 'step 1']);
  await tapButton(page, 'Student').catch(() => {});
  await page.waitForTimeout(500);
  await tapButton(page, 'Continue').catch(() => {});
  await page.waitForTimeout(900);
  await shoot(page, '01-14-signup-validation', 'Create account · step 1, validation', 'Tapping Continue with the fields empty flags each one inline — name, matric number, department and level.', ['signup', 'validation']);
  await page.locator('#fullName').fill('Amina Bello Musa').catch(() => {});
  await page.locator('#idNumber').fill('UG25/QAT/9101').catch(() => {});
  const picker = page.locator('#department-picker');
  if (await picker.count()) {
    await picker.click();
    await page.waitForTimeout(700);
    await page.locator('[role=option]').first().click().catch(() => {});
    await page.waitForTimeout(500);
  }
  await shoot(page, '01-15-signup-details-filled', 'Create account · step 1, filled', 'Name, matric number and department entered; the level still has to be chosen.', ['signup', 'step 1']);
  const levelLabel = page.locator('label').filter({ has: page.locator('input[name=student-level][value="200"]') }).first();
  if (await levelLabel.count()) {
    await levelLabel.click().catch(() => {});
    await page.waitForTimeout(500);
  }
  await shoot(page, '01-16-signup-level', 'Create account · step 1, level chosen', 'The level drives which notices and materials the account will see.', ['signup', 'step 1']);

  await page.close();
  log('   (steps 2 and 3, the proof and consent screens, are captured by capture:tour:states)');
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
  // Suspended is not reachable through sign-in on the mock, so it is captured
  // through the app's own harness mount.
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
  await tab(page, 'Chats');
  await shoot(page, '03-01-chats-list', 'Chats', 'The landing screen: pinned groups, department and cohort spaces, clubs, and direct messages, with unread counts.', ['chats']);
  await page.getByRole('tab', { name: /^Unread/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '03-02-chats-unread-filter', 'Chats · unread filter', 'The unread filter narrows the list to conversations with new messages.', ['chats', 'filter']);
  await page.getByRole('tab', { name: /^Groups/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '03-03-chats-groups-filter', 'Chats · groups filter', 'Only group conversations.', ['chats', 'filter']);
  await page.getByRole('tab', { name: /^Classes/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  await shoot(page, '03-04-chats-classes-filter', 'Chats · classes filter', 'Only the class rooms for your cohort.', ['chats', 'filter']);
  await page.getByRole('tab', { name: /^All/ }).first().click().catch(() => {});
  await page.waitForTimeout(700);
  const search = page.getByPlaceholder('Search chats and people');
  await search.fill('Ibrahim').catch(() => {});
  await page.waitForTimeout(800);
  await shoot(page, '03-05-chats-search', 'Chats · search', 'Searching matches names, department and matric number.', ['chats', 'search']);
  await search.fill('').catch(() => {});
  await page.waitForTimeout(500);

  // ---- Group conversation
  await page.getByRole('button', { name: /Room: 200L/i }).first().click();
  await page.waitForTimeout(1400);
  await shoot(page, '03-06-chat-group', 'Group conversation', 'A class group: sender names, reactions, timestamps and the composer. The header opens conversation settings and thread info.', ['chats', 'conversation']);
  await page.getByRole('textbox', { name: 'Message' }).fill('Thanks, I will bring a printed copy on Friday.');
  await page.waitForTimeout(400);
  await shoot(page, '03-07-chat-composing', 'Composing a message', 'Text in the composer, before sending.', ['chats', 'conversation']);
  await page.getByRole('textbox', { name: 'Message' }).fill('');

  await baseViewport(page);
  const conversationMenu = page.getByRole('button', { name: 'Conversation options', exact: true }).first();
  if (await conversationMenu.count()) {
    await conversationMenu.click();
    await page.waitForTimeout(700);
    await shoot(page, '03-08-conversation-menu', 'Conversation settings', 'Search in thread, live class radar, group info, pin and mute — the actions for this conversation in one sheet.', ['chats', 'overlay']);
    const info = page.getByRole('button', { name: /Group info, members/i }).first();
    if (await info.count()) {
      await info.click();
      await page.waitForTimeout(1000);
      await shoot(page, '03-09-group-info', 'Group info', 'Members, shared media and group settings in one drawer.', ['chats', 'overlay']);
      const closeGroup = page.getByRole('button', { name: /Close group info/i }).first();
      if (await closeGroup.count()) await closeGroup.click().catch(() => {});
      await page.waitForTimeout(600);
    } else {
      issues.push('chats: no Group info row in conversation menu');
      await page.keyboard.press('Escape');
    }
  } else {
    issues.push('chats: no Conversation options button');
  }

  await baseViewport(page);
  const attach = page.getByRole('button', { name: /^Attach photo, document/i }).first();
  if (await attach.count()) {
    await attach.click();
    await page.waitForTimeout(800);
    await shoot(page, '03-10-attachments', 'Attachment menu', 'Photo, camera, document, poll, event and contact, in one popover.', ['chats', 'overlay']);
    await page.getByRole('button', { name: 'Close attachment menu' }).first().click().catch(() => {});
    await page.waitForTimeout(500);
  } else {
    issues.push('chats: no attachment trigger');
  }

  if (await conversationMenu.count()) {
    await conversationMenu.click().catch(() => {});
    await page.waitForTimeout(600);
    const searchInChat = page.getByRole('button', { name: /^Search messages in this chat/i }).first();
    if (await searchInChat.count() && await searchInChat.isVisible().catch(() => false)) {
      await searchInChat.click();
      await page.waitForTimeout(600);
      const field = page.getByRole('textbox', { name: /^Search/i }).first();
      await field.fill('library').catch(() => {});
      await page.waitForTimeout(800);
      await shoot(page, '03-11-chat-search', 'Search inside a conversation', 'Matching messages are highlighted and can be stepped through.', ['chats', 'search']);
      await page.keyboard.press('Escape').catch(() => {});
    } else {
      issues.push('chats: no Search in conversation row');
      await page.keyboard.press('Escape');
    }
  }

  const back = page.locator('button[data-shell-back="true"]:visible').first();
  if (await back.count()) {
    await back.evaluate((el) => el.click()).catch(() => {});
    await page.waitForTimeout(900);
  } else {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
  }

  // ---- Direct message
  const dmRow = page.getByRole('button', { name: /Ibrahim Sani/ }).first();
  await dmRow.scrollIntoViewIfNeeded().catch(() => {});
  await dmRow.click();
  await page.waitForTimeout(1400);
  await shoot(page, '03-12-chat-dm', 'Direct message', 'A one-to-one conversation, with the other person\'s class and online state in the header.', ['chats', 'conversation']);
  await baseViewport(page);
  const more = page.getByRole('button', { name: 'Conversation options', exact: true }).first();
  if (await more.count()) {
    await more.click();
    await page.waitForTimeout(700);
    await shoot(page, '03-13-conversation-menu', 'Conversation settings', 'Search in this thread, pin, mute and the DM-specific actions in one sheet.', ['chats', 'overlay']);
    await closeSheet(page);
  }
  const infoTitle = page.getByRole('button', { name: /Open info for Ibrahim Sani/i }).first();
  if (await infoTitle.count()) {
    await infoTitle.click();
    await page.waitForTimeout(1000);
    await shoot(page, '03-14-user-profile', 'Someone\'s profile', 'The quick profile card opened from a conversation: class, department, shared groups and a way to report.', ['profile', 'overlay']);
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(500);
  } else {
    issues.push('chats: no thread info button');
  }
  const back2 = page.locator('button[data-shell-back="true"]:visible').first();
  if (await back2.count()) await back2.evaluate((el) => el.click()).catch(() => {});
  await page.waitForTimeout(900);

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
  const newGroupCandidates = await page.getByRole('button', { name: /^New group$/i }).all();
  let newGroup = null;
  for (const candidate of newGroupCandidates) {
    if (await candidate.isVisible().catch(() => false)) {
      newGroup = candidate;
      break;
    }
  }
  if (newGroup) {
    await newGroup.scrollIntoViewIfNeeded().catch(() => {});
    await newGroup.click();
    await page.waitForTimeout(1000);
    await shoot(page, '03-16-new-group', 'Create a group', 'Name the group, choose who can join, and add members.', ['chats', 'overlay']);
    await closeSheet(page);
  }

  // ---- Notifications
  await baseViewport(page);
  const bell = page.getByRole('button', { name: /^Notifications/ }).first();
  if (await bell.count()) {
    await bell.click();
    await page.waitForTimeout(1000);
    await shoot(page, '03-17-notifications', 'Notification centre', 'Messages, notices and account events in one list, each linking to what it is about.', ['notifications']);
    const shellBack = page.locator('button[data-shell-back="true"]:visible').first();
    if (await shellBack.count()) await shellBack.evaluate((el) => el.click()).catch(() => {});
    else await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 4 — Pulse, Whispers, the create sheet
 * ------------------------------------------------------------------ */

/** Profile is a pushed screen: opened from the avatar in the stage header. */
async function openProfile(page) {
  const header = page.getByRole('button', { name: /Open your profile/ }).first();
  if (await header.count() && await header.isVisible().catch(() => false)) {
    await header.click();
    await page.waitForTimeout(1100);
    return;
  }
  await page.getByTitle('Open your profile').first().click();
  await page.waitForTimeout(1100);
}

/** The pushed shell's back button (data-shell-back). */
const shellBack = (page) => page.locator('button[data-shell-back="true"]:visible').first();

async function chapterPulse(browser) {
  begin('4 · Pulse, Whispers and the create sheet');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Pulse');
  await shoot(page, '04-01-pulse', 'Pulse', 'Moments rail, the For you section, the pinned Official notice with Read in Campus, an inline campus event with RSVP, and signed posts.', ['pulse']);
  await segment(page, 'Pulse sections', 'My dept');
  await shoot(page, '04-02-pulse-my-dept', 'Pulse · my dept', 'The same feed narrowed to this student\u2019s department.', ['pulse', 'filter']);
  await shootDark(page, '04-03-pulse-my-dept-dark', 'Pulse · my dept · dark theme', 'The department-scoped pulse in dark theme.', ['pulse']);
  await segment(page, 'Pulse sections', 'For you');
  await segment(page, 'Pulse sections', 'Whispers');
  await shoot(page, '04-04-whispers', 'Whispers', 'The anonymous room: category chips, posts that vanish after 7 days, and an honest note that moderation can still act on abuse.', ['whispers']);
  await segment(page, 'Pulse sections', 'For you');

  // Composer: the inline row under the segment.
  const composerRow = page.getByRole('button', { name: /happening on campus/i }).first();
  if (await composerRow.count()) {
    await composerRow.scrollIntoViewIfNeeded().catch(() => {});
    await composerRow.click();
    await page.waitForTimeout(900);
    const composer = page.locator('textarea').first();
    if (await composer.count() && await composer.isVisible()) {
      await composer.fill('The new reading room on the second floor is open till 10pm now. Quiet and cool.');
      await page.waitForTimeout(400);
      await shoot(page, '04-05-compose', 'Writing a post', 'Signed as you: the Pulse publishes under your name, and the counter tracks the character limit.', ['pulse', 'overlay']);
      await composer.fill('');
    } else {
      issues.push('pulse: composer did not open');
    }
    await closeSheet(page);
  } else {
    issues.push('pulse: no compose row');
  }

  // Per-post actions, reached from the card overflow menu.
  const overflow = page.getByRole('button', { name: /Options for this post/i }).first();
  if (await overflow.count()) {
    await overflow.scrollIntoViewIfNeeded().catch(() => {});
    await overflow.click().catch(() => {});
    await page.waitForTimeout(800);
    await shoot(page, '04-06-post-menu', 'Post actions', 'Open the thread, or report a post that breaks the campus rules.', ['pulse', 'overlay']);
    await closeSheet(page);
  }

  // Comments push the Post screen.
  const comments = page.getByRole('button', { name: /^(?:Reply|\d+ replies?)$/i }).first();
  if (await comments.count()) {
    await comments.scrollIntoViewIfNeeded().catch(() => {});
    await comments.click().catch(() => {});
    await page.waitForTimeout(1700);
    await shoot(page, '04-07-post-thread', 'Post thread', 'The pushed post screen: the full thread and its replies, with a way back to Pulse.', ['pulse']);
    await shellBack(page).click().catch(() => {});
    await page.waitForTimeout(900);
  } else {
    issues.push('pulse: no Comments action');
  }

  // The pinned official notice pushes the notice board focused on that notice.
  const readNotice = page.getByRole('button', { name: /Read in Campus/i }).first();
  if (await readNotice.count()) {
    await readNotice.scrollIntoViewIfNeeded().catch(() => {});
    await readNotice.click().catch(() => {});
    await page.waitForTimeout(1600);
    await shoot(page, '04-08-notice-from-pulse', 'Notice board · from Pulse', 'The notice board, opened from the pinned official card.', ['notices']);
    await shellBack(page).click().catch(() => {});
    await page.waitForTimeout(900);
  }

  // Create sheet
  await baseViewport(page);
  const create = page.locator('.gx-tabbar').getByRole('button', { name: 'Create', exact: true }).first();
  if (await create.count()) {
    await create.click();
    await page.waitForTimeout(900);
    await shoot(page, '04-09-create-sheet', 'Create', 'Every composer behind one door. Rows that need a role stay visible and say what unlocks them.', ['create', 'overlay']);
    await closeSheet(page);
  }
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 5 — Campus, notices, academics and Explore
 * ------------------------------------------------------------------ */

async function chapterCampus(browser) {
  begin('5 · Campus, notices, academics and Explore');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Campus');
  await shoot(page, '05-01-campus', 'Campus', 'The hub: the up-next hero, today\u2019s timeline, the six-tile toolkit, the focus room row and Coming up.', ['campus']);

  // Notices tile → notice board
  await page.getByRole('button', { name: /^Notices/ }).first().click();
  await page.waitForTimeout(1300);
  await shoot(page, '05-02-notices', 'Notice board', 'Notices for this student\u2019s faculty, department and level, newest first.', ['notices']);
  const search = page.getByLabel('Search notices').first();
  if (await search.count()) {
    await search.fill('registration');
    await page.waitForTimeout(800);
    await shoot(page, '05-03-notices-search', 'Notice search', 'Free-text search across notice titles and bodies.', ['notices', 'search']);
    await search.fill('');
    await page.waitForTimeout(400);
  }
  await baseViewport(page);
  const filter = page.getByLabel('Notice filters').first();
  if (await filter.count()) {
    await filter.click().catch(() => {});
    await page.waitForTimeout(700);
    await shoot(page, '05-04-notice-filters', 'Notice filters', 'Narrow by audience scope.', ['notices', 'filter']);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  await shootDark(page, '05-05-notices-dark', 'Notice board · dark theme', 'The board in dark theme.', ['notices']);
  await shellBack(page).click().catch(() => {});
  await page.waitForTimeout(900);

  // Library tile → shared materials; the header Share door opens the upload sheet.
  await page.getByRole('button', { name: /^Library/ }).first().click();
  await page.waitForTimeout(1500);
  await shoot(page, '05-06-library', 'Library', 'Past questions, handouts and study notes shared by GSU students, filterable by faculty, department, level and category.', ['library']);
  const share = page.getByRole('button', { name: 'Share', exact: true }).first();
  if (await share.count()) {
    await share.click().catch(() => {});
    await page.waitForTimeout(900);
    await shoot(page, '05-07-share-file', 'Sharing a file', 'The upload sheet: file, course code, material type and the scope it publishes to.', ['library', 'overlay']);
    await closeSheet(page);
  } else {
    issues.push('campus: no Share door on Library');
  }
  await shellBack(page).click().catch(() => {});
  await page.waitForTimeout(900);

  // GPA calculator tile
  await page.getByRole('button', { name: /^GPA calculator/ }).first().click();
  await page.waitForTimeout(1500);
  await shoot(page, '05-08-gpa-empty', 'GPA calculator', 'Before any course is entered: the GSU 5.0 scale, courses saved on this device, and the target-CGPA planner.', ['gpa']);
  const courses = [
    ['CSC 205', 'A'],
    ['ENV 201', 'B'],
    ['ENV 203', 'A'],
  ];
  for (let i = 0; i < courses.length; i++) {
    await page.getByRole('button', { name: /Add Course/i }).first().click();
    await page.waitForTimeout(450);
    const [code, grade] = courses[i];
    await page.getByLabel(`Course ${i + 1} code`).fill(code).catch(() => {});
    await page.getByRole('radio', { name: new RegExp(`Grade ${grade} `) }).first().click().catch(() => {});
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(700);
  await shoot(page, '05-09-gpa-filled', 'GPA calculator · in use', 'Three courses entered. The semester GPA and cumulative CGPA update as you go.', ['gpa']);
  await shellBack(page).click().catch(() => {});
  await page.waitForTimeout(900);

  // Timetable tile
  await page.getByRole('button', { name: /^Timetable/ }).first().click();
  await page.waitForTimeout(1600);
  await shoot(page, '05-10-timetable', 'Timetable', 'This week\u2019s classes, grouped by course, with what needs doing first.', ['timetable']);
  await shellBack(page).click().catch(() => {});
  await page.waitForTimeout(900);

  // Study partners tile
  await page.getByRole('button', { name: /^Study partners/ }).first().click();
  await page.waitForTimeout(1500);
  await shoot(page, '05-11-study-partners', 'Study partners', 'Coursemates revising the same courses — matched on the courses you filled in.', ['campus']);
  await shellBack(page).click().catch(() => {});
  await page.waitForTimeout(900);

  // Explore tab — the people directory and search
  await tab(page, 'Explore');
  await shoot(page, '05-12-explore', 'Explore', 'Search above the People / Market / Rides segments, the study buddies rail and the directory.', ['explore']);
  const exploreSearch = page.getByRole('button', { name: /Name, department or course code/i }).first();
  if (await exploreSearch.count()) {
    await exploreSearch.click().catch(() => {});
    await page.waitForTimeout(1500);
    await shoot(page, '05-13-search', 'Search', 'One screen for people, notices, posts and files — push the query and jump straight to a result.', ['explore', 'search']);
    await shellBack(page).click().catch(() => {});
    await page.waitForTimeout(900);
  }
  const filters = page.getByRole('button', { name: 'Faculty and role filters', exact: true }).first();
  if (await filters.count()) {
    await filters.click().catch(() => {});
    await page.waitForTimeout(800);
    await shoot(page, '05-14-filters', 'Explore · filters', 'Narrow the directory by faculty and role.', ['explore', 'filter']);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  if (await segment(page, 'Explore sections', 'Market')) {
    await shoot(page, '05-15-market', 'Campus Market · coming soon', 'Honest preview: no listings are live in this release.', ['explore']);
    await segment(page, 'Explore sections', 'People');
  }
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 6 — Me: profile and settings
 * ------------------------------------------------------------------ */

async function chapterMe(browser) {
  begin('6 · Me: profile and settings');
  const page = await newPage(browser);
  await signIn(page);
  await openProfile(page);
  await page.waitForTimeout(900);
  await shoot(page, '06-01-me', 'Me', 'The profile: identity, stats, the achievement badges, and the Posts / Moments / Saved activity sections.', ['profile']);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await shoot(page, '06-02-me-lower', 'Me · campus & study', 'Study profile, department league and connections, above the member card.', ['profile']);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);

  /* ---- Badges and the department league ----
     Both live below the fold and both were redesigned: a badge tile opens a
     detail sheet, and the league explains how points are earned. */
  /* The rail is below the member card, and the floating tab bar covers the
     bottom of the viewport, so scroll the page first and re-read the box. */
  await page.evaluate(() => {
    const tile = [...document.querySelectorAll('button')].find((b) =>
      /^(First Whisper|Gist Icon|Rep Default)/.test(b.getAttribute('aria-label') || ''),
    );
    const r = tile?.getBoundingClientRect();
    if (r) window.scrollBy(0, r.top - 220);
  });
  await page.waitForTimeout(800);
  const badgeTile = page
    .getByRole('button', { name: /^First Whisper:|^Gist Icon:|^Rep Default:/ })
    .first();
  if (await badgeTile.count()) {
    await badgeTile.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await badgeTile.click({ force: true });
    await page.waitForTimeout(900);
    await shoot(page, '06-02a-badge-detail', 'Badge detail', 'Any badge tile opens its own sheet: what unlocks it, how far along you are, and what the family means.', ['profile']);
    /* Close the sheet from its own button: the sheet is a fixed overlay, so
       the header gear underneath is not hittable until it is gone. */
    const closeBadge = page.getByRole('button', { name: /^Close$/ }).first();
    if (await closeBadge.count()) await closeBadge.click().catch(() => {});
    await page.waitForTimeout(900);
  }

  const leagueRow = page.getByRole('button', { name: /Weekly cohort points/i }).first();
  if (await leagueRow.count()) {
    /* Closing the badge sheet restores the page to the top, so bring the row
       back under the thumb before the second tap. */
    await page.evaluate(() => {
      const row = [...document.querySelectorAll('button')].find((b) =>
        /Weekly cohort points/i.test(b.getAttribute('aria-label') || b.textContent || ''),
      );
      const r = row?.getBoundingClientRect();
      if (r) window.scrollBy(0, r.top - window.innerHeight / 2);
    });
    await page.waitForTimeout(700);
    /* Tap the topmost element at the row's centre, the way a thumb lands, so
       the floating tab bar cannot swallow the click. */
    await page.evaluate(() => {
      const row = [...document.querySelectorAll('button')].find((b) =>
        /Weekly cohort points/i.test(b.getAttribute('aria-label') || b.textContent || ''),
      );
      if (!row) return false;
      const r = row.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const target = hit?.closest('button') ?? row;
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      return true;
    });
    await page.waitForTimeout(900);
    await shoot(page, '06-02b-league', 'Department league', 'Your cohort for the week, your own standing, and the real point values behind it.', ['profile']);
    const closeLeague = page.getByRole('button', { name: /^Close$/ }).first();
    if (await closeLeague.count()) await closeLeague.click().catch(() => {});
    await page.waitForTimeout(900);
  }

  for (const [tabName, file, title, desc] of [
    ['Moments', '06-03-me-moments', 'Me · moments', 'Moments you shared, while they last.'],
    ['Saved', '06-04-me-saved', 'Me · saved', 'Posts you bookmarked.'],
    ['Posts', '06-05-me-posts', 'Me · posts', 'Everything you wrote, kept even after it leaves the feed.'],
  ]) {
    const b = page.getByRole('tab', { name: tabName }).first();
    if (await b.count()) {
      await b.click().catch(() => {});
      await page.waitForTimeout(700);
      await shoot(page, file, title, desc, ['profile']);
    }
  }

  // The gear on the pushed header opens Settings.
  await page.getByRole('button', { name: 'Profile settings', exact: true }).first().click();
  await page.waitForTimeout(1200);
  await shoot(page, '06-06-settings', 'Settings', 'Preferences, privacy & safety, your content, staff tools for privileged roles, and support.', ['settings']);

  for (const [row, file, title, desc] of [
    ['Account security', '06-07-security', 'Account security', 'Recovery email, password, sessions and what this role can do.'],
    ['Privacy & access', '06-08-privacy', 'Privacy & access', 'Who can see what, and the limits your role carries.'],
    ['Notifications', '06-09-notifications', 'Notification settings', 'Push, quiet hours and which events reach the phone.'],
    ['Appearance', '06-10-appearance', 'Appearance', 'Theme, text size and motion.'],
  ]) {
    await baseViewport(page);
    const b = page.getByRole('button', { name: new RegExp(row) }).first();
    if (await b.count()) {
      await b.click().catch(() => {});
      await page.waitForTimeout(900);
      await shoot(page, file, title, desc, ['settings']);
      await shellBack(page).click().catch(() => {});
      await page.waitForTimeout(700);
    } else {
      issues.push(`settings: no ${row} row`);
    }
  }
  await shellBack(page).click().catch(() => {});
  await page.waitForTimeout(600);
  await shootDark(page, '06-11-me-dark', 'Me · dark theme', 'The profile in dark theme.', ['profile']);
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
  await shoot(page, '07-01-desktop-pulse', 'Desktop · Pulse', 'On a wide screen the bottom bar becomes a left rail with the same destinations and the profile switcher at its foot.', ['desktop']);
  await tab(page, 'Chats');
  await shoot(page, '07-02-desktop-chats', 'Desktop · Chats', 'The conversation list at desktop width.', ['desktop']);
  await tab(page, 'Campus');
  await shoot(page, '07-03-desktop-campus', 'Desktop · Campus', 'Campus at desktop width.', ['desktop']);
  await tab(page, 'Explore');
  await shoot(page, '07-04-desktop-explore', 'Desktop · Explore', 'The directory at desktop width.', ['desktop']);
  await openProfile(page);
  await shoot(page, '07-05-desktop-me', 'Desktop · Me', 'The profile at desktop width.', ['desktop']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 8 — Founder workspace
 * ------------------------------------------------------------------ */

/**
 * The class radar sheet, which only a moderator can broadcast.
 *
 * It belongs with Chats, but a student session has no entry point at all —
 * that is the point of the permission — so this chapter switches the mock to
 * the founder persona, captures the sheet, and puts the persona back.
 */
async function chapterRadar(browser) {
  /* Filed under chapter 3: the table of contents is keyed by chapter number,
     and a "3b" section would fall out of it. */
  begin('3 · Chats');
  await setPersona('founder');
  const page = await newPage(browser);
  await signIn(page);
  await page.getByRole('button', { name: /^Chats/ }).first().click();
  await page.waitForTimeout(1500);
  const room = page.getByRole('button', { name: /Room: 200L/i }).first();
  if (!(await room.count())) {
    issues.push('radar: no 200L room for the founder');
    await page.close();
    await setPersona('student');
    return;
  }
  await room.click();
  await page.waitForTimeout(1500);
  const menu = page.getByRole('button', { name: 'Conversation options', exact: true }).first();
  if (!(await menu.count())) {
    issues.push('radar: no conversation menu');
    await page.close();
    await setPersona('student');
    return;
  }
  await menu.click();
  await page.waitForTimeout(700);
  const entry = page.getByRole('button', { name: /Broadcast live class radar$/ }).first();
  if (!(await entry.count())) {
    issues.push('radar: no radar entry for the founder');
    await page.close();
    await setPersona('student');
    return;
  }
  await entry.click();
  await page.waitForTimeout(1000);
  await shoot(page, '03-18-class-radar', 'Class radar', 'A moderator broadcasts a live status to the group: lecturer in class, venue change, cancellation, attendance, or an exam countdown. Students never see this entry point.', ['chats', 'overlay']);
  await page.close();
  await setPersona('student');
}

async function chapterAdmin(browser) {
  begin('8 · Founder workspace');
  // The workspace columns need room.
  chapterViewport = { width: 1440, height: 1100 };
  await setPersona('founder');
  const page = await newPage(browser, { width: 1440, height: 1100 });
  await signIn(page);
  await shoot(page, '08-01-founder-entry', 'Founder account', 'The same app, signed in as the founder. The student screens are unchanged except for what the role unlocks.', ['admin']);
  await openProfile(page);
  await page.waitForTimeout(900);
  await shoot(page, '08-02-me-founder', 'Me · founder', 'The founder\u2019s profile. The staff doors live in Settings, under Staff tools.', ['admin']);
  await page.getByRole('button', { name: 'Profile settings', exact: true }).first().click();
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await shoot(page, '08-03-settings-staff', 'Settings · staff tools', 'Verification queue, Post a notice, Posted notices and Admin workspace — visible only to roles that can use them.', ['admin']);

  const adminDoor = page.getByRole('button', { name: /Admin workspace/i }).first();
  if (await adminDoor.count()) {
    await adminDoor.click();
    await page.waitForTimeout(1700);
    await shoot(page, '08-04-admin-panel', 'Admin workspace', 'The panel replaces the profile stage instead of being appended below it, with its own Back to Profile affordance.', ['admin']);
  } else {
    issues.push('admin: no Admin workspace door');
  }
  // The section captures start at the admin tab row.
  await shootAt(page, page.getByRole('tab', { name: /Pending Sign-ups/i }).first(), '08-05-admin-pending', 'Verification queue', 'Every sign-up waiting for review, with the requested level, the evidence and the scoped decision controls. Class reps only see their own cohort here.', ['admin']);

  for (const [label, file, title, desc] of [
    ['Reports', '08-06-admin-reports', 'Moderation reports', 'Reported messages with the reporter, the reason and the resolution actions.'],
    ['Roles & Users', '08-07-admin-users', 'Roles & users', 'Every account with its stored role and the actions the role hierarchy allows.'],
    ['Access', '08-08-admin-access', 'Access grants', 'Time-boxed capability grants: scope, expiry and the safety reason a lookup has to cite.'],
    ['Groups', '08-09-admin-groups', 'Groups', 'Every group on the platform, with its scope and membership.'],
    ['Departments', '08-10-admin-departments', 'Departments', 'The department directory that drives sign-up, notices and scoping.'],
    ['Settings', '08-11-admin-settings', 'Settings', 'Workspace switches such as the allowed email domain.'],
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
  const pendingTab = page.getByRole('tab', { name: /Pending Sign-ups/i }).first();
  if (await pendingTab.count()) {
    await pendingTab.click().catch(() => {});
    await page.waitForTimeout(900);
  }
  await shootAt(page, pendingTab, '08-12-admin-dark', 'Admin workspace · dark', 'The verification queue in dark theme.', ['admin', 'dark']);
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
  if (await page.getByRole('button', { name: 'Campus', exact: true }).count()) {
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
  radar: chapterRadar,
  pulse: chapterPulse,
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
    env: { ...process.env, LD_LIBRARY_PATH: [process.env.LD_LIBRARY_PATH, '/tmp/al2023/lib'].filter(Boolean).join(':') },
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
      if (process.env.TOUR_DEBUG) console.error(String(err?.stack || '').split('\n').slice(1,4).join('\n'));
    }
  }
  await browser.close();
  // Merge into an existing manifest so partial runs accumulate.
  let existing = { manifest: [], issues: [] };
  if (ONLY.length) {
    try {
      existing = JSON.parse(await readFile(path.join(OUT, 'manifest.json'), 'utf8'));
      const capturedChapters = new Set(manifest.map((m) => m.chapter));
      const capturedNumbers = new Set([...capturedChapters].map((chapter) => chapter.trim().split(' ')[0]));
      const chapterNames = { 1: 'entry', 2: 'status', 3: 'chats', 4: 'pulse', 5: 'campus', 6: 'me', 7: 'desktop', 8: 'admin', 9: 'states' };
      const capturedNames = new Set([...capturedNumbers].map((n) => chapterNames[Number(n)]).filter(Boolean));
      /* Replace per frame, not per chapter: re-shooting one frame (say the
         moderator-only radar into chapter 3) must not delete the other
         seventeen frames that chapter already had. */
      const capturedFiles = new Set(manifest.map((m) => m.file));
      existing.manifest = existing.manifest.filter((e) => !capturedFiles.has(e.file));
      existing.issues = (existing.issues || []).filter((issue) => ![...capturedNames].some((name) => issue.startsWith(`${name}:`)));
    } catch {}
  }
  const combined = [...existing.manifest, ...manifest].sort((a, b) => a.file.localeCompare(b.file));
  await writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify({ capturedAt: new Date().toISOString(), base: BASE, viewport: { width: W, height: H }, manifest: combined, issues }, null, 2)
  );
  console.log(`\n${manifest.length} screenshots in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  if (issues.length) {
    console.log('\nissues:');
    for (const i of [...new Set(issues)].slice(0, 40)) console.log(' -', i);
  }
}

await main();
