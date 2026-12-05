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
    permissions: ['microphone'],
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('gsu_theme', t);
    } catch {}
  }, theme);
  page.on('pageerror', (e) => issues.push(`pageerror: ${e.message.slice(0, 200)}`));
  // Upload flows exist in the tour (materials, proof, avatars). Without a
  // handler the native chooser stays open and blocks every later click, so it
  // is answered with a small in-memory PDF — nothing is ever submitted.
  page.on('filechooser', (chooser) =>
    chooser
      .setFiles({
        name: 'env305-notes.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'),
      })
      .catch(() => {})
  );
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
  // Match the accessible name: v2.0 gives every destination an explicit
  // aria-label ("Chats"), while the rendered text can carry the unread badge
  // ("8\nChats"). Two responsive copies of the bar exist in the DOM; whichever
  // is visible wins.
  const pattern = new RegExp(`^\\s*${name}\\s*$`);
  const groups = [
    page.locator('aside.app-rail'),
    page.getByRole('navigation', { name: 'Primary navigation' }),
  ];
  for (const group of groups) {
    const el = group.getByRole('button', { name: pattern }).first();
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
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const dialog = page.locator('[role=dialog]:visible, [role=alertdialog]:visible').first();
    if (!(await dialog.count())) return;
    const x = dialog.getByRole('button', { name: /^Close/ }).first();
    if (await x.count()) {
      await x.click({ force: true }).catch(() => {});
    } else {
      await page.keyboard.press('Escape').catch(() => {});
    }
    await page.waitForTimeout(700);
  }
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(400);
};

/** Escape plus a reload fallback, for a drawer that will not let go. */
async function resetShell(page) {
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(500);
  const dialog = page.locator('[role=dialog]:visible').first();
  if (await dialog.count()) {
    await page.goto(BASE, { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(2200);
    await dismissTransient(page);
  }
}

async function shootDark(page, file, title, description, tags) {
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForTimeout(450);
  await shoot(page, file, title, description, [...tags, 'dark']);
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await page.waitForTimeout(300);
}


/* ------------------------------------------------------------------ *
 * v2.0 shell helpers
 * ------------------------------------------------------------------ */

/** Sheet/dialog/long-press teardown that never throws. */
async function escape(page) {
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(450);
}

const avatarButton = (page) => page.getByRole('button', { name: /Open your profile/ }).first();

const openProfile = async (page) => {
  const rail = page.locator('aside.app-rail button[title="Open your profile"]').first();
  if (await rail.count() && await rail.isVisible().catch(() => false)) {
    await rail.click();
  } else {
    await avatarButton(page).click();
  }
  await page.waitForTimeout(1200);
};

const openCreate = async (page) => {
  const create = page.getByRole('button', { name: 'Create', exact: true }).first();
  try {
    await create.click({ timeout: 6000 });
  } catch {
    // A sheet from the previous step is still up: close it and try once more.
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(700);
    await create.click({ timeout: 6000 }).catch(async () => {
      // A stuck scrim (a dismissed drawer leaves one for a beat) still eats
      // clicks. Reloading the shell is the honest reset: the session lives in
      // storage, so this lands back on Pulse already signed in.
      await page.goto(BASE, { waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(2500);
      await dismissTransient(page);
      await create.click({ timeout: 10000 });
    });
  }
  await page.waitForTimeout(900);
};

const openBell = async (page) => {
  const bell = page.getByRole('button', { name: /^Notifications/ }).first();
  if (!(await bell.count())) throw new Error('no notifications bell on this screen');
  await bell.click();
  await page.waitForTimeout(1200);
};

/** Long-press (press-and-hold) at the centre of a locator. */
async function longPress(page, locator, hold = 800) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('longPress: element has no box');
  const x = box.x + box.width / 2;
  const y = box.y + Math.min(box.height / 2, 40);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(hold);
  await page.mouse.up();
  await page.waitForTimeout(800);
}

/** Click a tab inside the first matching tablist (segmented control or chips). */
async function chip(page, name, labels = []) {
  const lists = labels.length
    ? labels.map((l) => page.getByRole('tablist', { name: l }))
    : [page.locator('[role=tablist]')];
  for (const list of lists) {
    let tabEl = list.getByRole('tab', { name, exact: true }).first();
    if (!(await tabEl.count())) {
      // Chips can carry a live count ("Unread 8"); fall back to a prefix match.
      tabEl = list.getByRole('tab', { name: new RegExp(`^${name}\\b`) }).first();
    }
    if (await tabEl.count() && await tabEl.isVisible().catch(() => false)) {
      await tabEl.scrollIntoViewIfNeeded().catch(() => {});
      await tabEl.click();
      await page.waitForTimeout(900);
      return true;
    }
  }
  return false;
}

/** Best-effort click used for the many optional sheets in a chapter. */
async function tap(page, locator, wait = 900) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  try {
    await locator.click({ timeout: 8000 });
  } catch {
    // A dismissed drawer can leave a transparent scrim over the shell for a
    // beat; the element itself is still the right target.
    await locator.click({ force: true, timeout: 5000 });
  }
  await page.waitForTimeout(wait);
}


/**
 * The mock has no media storage, so moment clips have no bytes. Rather than
 * capture a black player, the frame paints a sample clip into the same <video>
 * elements the real viewer renders (a canvas captureStream). Nothing about the
 * component changes; only the pixels inside the player are supplied locally.
 */
async function paintMomentClips(page) {
  await page.evaluate(() => {
    const videos = [...document.querySelectorAll('video')];
    if (!videos.length) return;
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 360, 640);
    grad.addColorStop(0, '#0b6343');
    grad.addColorStop(1, '#10241d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 360, 640);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Library till 9pm.', 26, 320);
    ctx.font = '500 17px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Come and study · GSU', 26, 352);
    const stream = canvas.captureStream(12);
    for (const video of videos) {
      try {
        video.srcObject = stream;
        void video.play().catch(() => {});
      } catch {}
    }
  });
  await page.waitForTimeout(600);
}


/**
 * Enter a Campus toolkit room and confirm the hub actually went away. The
 * toolkit row sits under a sticky header, so a plain click can land on the
 * header instead; a forced click plus a reload retry makes it deterministic.
 */
async function enterRoom(page, label, verify) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    // Scope to the toolkit section and match DOM text: the accessible name of a
    // tile can start with its count badge ("5 unread notices…"), which makes a
    // role-name match miss after a viewport resize.
    const toolkitSection = page.locator('section[aria-label="Your toolkit"]').first();
    const btn = toolkitSection.locator('button').filter({ hasText: label }).first();
    if (await btn.count()) {
      // scrollIntoViewIfNeeded parks the row under the sticky header, where a
      // forced click lands on the header instead. Centre it first.
      await btn.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {});
      await page.waitForTimeout(450);
      try {
        await btn.click({ timeout: 8000 });
      } catch {
        await btn.click({ force: true, timeout: 4000 }).catch(() => {});
      }
      await page.waitForTimeout(1700);
    }
    if (verify && (await verify.count()) && (await verify.first().isVisible().catch(() => false))) return true;
    // A reload is the honest retry: the session lives in storage, so this lands
    // back on Campus already signed in.
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2400);
    await dismissTransient(page);
    await tab(page, 'Campus');
  }
  issues.push(`campus: could not open "${label}"`);
  return false;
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
  await shoot(page, '01-01-welcome', 'Welcome', 'The signed-out entry screen: the brand mark, a preview of what waits inside, and the two doors — Create account and Sign in.', ['entry']);
  await shootDark(page, '01-02-welcome-dark', 'Welcome · dark theme', 'The same entry screen with the dark theme applied.', ['entry']);
  await page.getByRole('link', { name: 'Privacy Policy' }).first().click().catch(() => {});
  await page.waitForTimeout(900);
  await shoot(page, '01-03-privacy', 'Privacy Policy', 'The privacy policy opens as a sheet over the welcome screen, before anyone has an account.', ['legal']);
  await closeSheet(page);
  await page.waitForTimeout(400);

  // ---- Sign in
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);
  await shoot(page, '01-04-signin-empty', 'Sign in', 'The sign-in form. A matric number, staff ID or the verified email all work in the identifier field.', ['auth']);
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.waitForTimeout(400);
  await shoot(page, '01-05-signin-filled', 'Sign in · filled', 'Both fields completed, ready to submit.', ['auth']);

  await page.locator('#idNumber').fill('');
  await page.locator('#password').click();
  await page.waitForTimeout(800);
  await shoot(page, '01-06-signin-validation', 'Sign in · field validation', 'Leaving the identifier empty surfaces an inline message before the form is submitted.', ['auth', 'validation']);

  await page.locator('#idNumber').fill('UG25/QAT/9999');
  await page.locator('#password').fill('WrongPass1');
  await page.locator('form button[type=submit]').click();
  await page.waitForTimeout(900);
  await shoot(page, '01-07-signin-busy', 'Sign in · submitting', 'The submit button enters its busy state while the credentials are checked.', ['auth', 'state']);
  await page.waitForTimeout(1800);
  await shoot(page, '01-08-signin-error', 'Sign in · wrong credentials', 'One deliberately vague error for a wrong password, an unknown ID and an unverified email alike, so the form cannot be used to probe accounts.', ['auth', 'error']);
  await shootDark(page, '01-09-signin-dark', 'Sign in · dark theme', 'The sign-in form in dark theme, with the error still showing.', ['auth']);

  // ---- Forgot password
  await page.context().close();
  page = await newPage(browser);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(800);
  await page.getByText('Forgot your password?', { exact: true }).first().click();
  await page.waitForTimeout(900);
  await shoot(page, '01-10-forgot', 'Forgot password', 'Password reset requests start here; the link goes to the verified recovery inbox only.', ['auth']);
  await page.locator('#forgotIdentifier').fill('UG25/QAT/9101');
  await page.waitForTimeout(300);
  await page.locator('form button[type=submit]').first().click();
  await page.waitForTimeout(2200);
  await shoot(page, '01-11-forgot-sent', 'Forgot password · link sent', 'The confirmation after a reset request: check the inbox, the link expires in an hour.', ['auth', 'state']);

  // ---- Create account (the three-step wizard)
  await page.context().close();
  page = await newPage(browser);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Create account' }).first().click();
  await page.waitForTimeout(1100);
  await shoot(page, '01-12-signup-who', 'Create account · step 1, who you are', 'Step 1 of the v2.0 wizard: student or staff, legal name, matric number, department and level.', ['signup', 'step 1']);

  await tap(page, page.getByRole('button', { name: 'Lecturer or Staff' }).first()).catch((e) => issues.push(`signup staff toggle: ${e.message}`));
  await page.waitForTimeout(600);
  await shoot(page, '01-13-signup-who-staff', 'Create account · staff path', 'The staff path drops the level radios and asks for a staff ID instead of a matric number.', ['signup', 'step 1']);
  await tap(page, page.getByRole('button', { name: 'Student', exact: true }).first()).catch(() => {});
  await page.waitForTimeout(500);

  await page.locator('#fullName').fill('Amina Bello Musa').catch(() => {});
  await page.locator('#idNumber').fill('UG25/QAT/9101').catch(() => {});
  const picker = page.locator('#department-picker');
  if (await picker.count()) {
    await picker.click();
    await page.waitForTimeout(700);
    await shoot(page, '01-14-signup-department', 'Create account · department picker', 'The department list is a searchable combobox, not a long native select.', ['signup', 'step 1']);
    await page.locator('[role=option]').first().click().catch(() => {});
    await page.waitForTimeout(500);
  }
  await shoot(page, '01-15-signup-who-filled', 'Create account · step 1, filled', 'Name, matric number and department entered; level still has to be chosen.', ['signup', 'step 1']);
  const level = page.locator('label').filter({ has: page.locator('input[name=student-level][value="200"]') }).first();
  if (await level.count()) {
    await level.click().catch(() => {});
    await page.waitForTimeout(500);
  }
  await shoot(page, '01-16-signup-level', 'Create account · level chosen', 'The level radio decides which notices, materials and class room the account is scoped to.', ['signup', 'step 1']);

  await page.getByRole('button', { name: 'Continue' }).first().click().catch(() => {});
  await page.waitForTimeout(1200);
  await shoot(page, '01-17-signup-account', 'Create account · step 2, the account', 'Step 2: recovery email, phone number and the password with its strength meter.', ['signup', 'step 2']);
  await page.locator('#email').fill('amina.bello@gmail.com').catch(() => {});
  await page.locator('#phone').fill('08031234567').catch(() => {});
  await page.locator('#password').fill('Campus123').catch(() => {});
  await page.locator('#confirmPassword').fill('Campus123').catch(() => {});
  await page.waitForTimeout(500);
  await shoot(page, '01-18-signup-account-filled', 'Create account · step 2, filled', 'A completed account step, with the password rule satisfied.', ['signup', 'step 2']);

  await page.getByRole('button', { name: 'Continue' }).first().click().catch(() => {});
  await page.waitForTimeout(1400);
  await shoot(page, '01-19-signup-proof', 'Create account · step 3, proof and consent', 'The last step: attach proof, read the terms, and tick both consent boxes. Proof can be added later.', ['signup', 'step 3']);
  const terms = page.getByText('GSU Connect Terms of Use', { exact: false }).first();
  if (await terms.count()) {
    await terms.click().catch(() => {});
    await page.waitForTimeout(900);
    await shoot(page, '01-20-signup-terms', 'Terms of Use', 'The terms are readable in-app before consent, including the statement that this is an independent, student-built service.', ['legal']);
    await closeSheet(page);
    await page.waitForTimeout(500);
  }
  await page.getByText('I am 18 or older', { exact: true }).click().catch(() => {});
  const boxes = page.locator('input[type=checkbox]');
  if (await boxes.count() > 1) await boxes.nth(1).check({ force: true }).catch(() => {});
  await page.waitForTimeout(500);
  await shoot(page, '01-21-signup-consent', 'Create account · consent given', 'Both boxes ticked: the create button becomes available and the page explains what happens next.', ['signup', 'step 3']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 2 — Verification gates
 * ------------------------------------------------------------------ */

async function chapterGates(browser) {
  begin('2 · Verification gates (pending, rejected, suspended)');
  for (const persona of ['pending', 'rejected']) {
    await setPersona(persona);
    const page = await newPage(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.locator('#idNumber').fill('UG25/QAT/9101');
    await page.locator('#password').fill('Campus123');
    await page.locator('form button[type=submit]').click();
    await page.waitForTimeout(4200);
    await shoot(page, `02-01-${persona}`, persona === 'pending' ? 'Pending verification' : 'Registration not approved', persona === 'pending'
      ? 'What a new student sees until a reviewer approves the account: the status, what happens next, and a way to correct details.'
      : "A rejected registration shows the reviewer's reason and the resubmission path.", ['gate', persona]);
    await shootDark(page, `02-02-${persona}-dark`, persona === 'pending' ? 'Pending · dark theme' : 'Rejected · dark theme', 'The same gate in dark theme.', ['gate', persona]);
    const edit = page.getByRole('button', { name: /Edit details|Resubmit|Try again/i }).first();
    if (await edit.count()) {
      await edit.click().catch(() => {});
      await page.waitForTimeout(1000);
      await shoot(page, `02-03-${persona}-edit`, 'Correcting details', 'The gate opens only the details that can be corrected without creating a new account.', ['gate', persona]);
      await closeSheet(page);
    }
    await page.context().close();
  }
  await setPersona('student');
}

/* ------------------------------------------------------------------ *
 * Chapter 3 — Pulse
 * ------------------------------------------------------------------ */

async function chapterPulse(browser) {
  begin('3 · Pulse: moments, notices and whispers');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Pulse');
  await page.waitForTimeout(800);
  await paintMomentClips(page).catch((e) => issues.push(`moment clip: ${e.message}`));
  await shoot(page, '03-01-pulse-for-you', 'Pulse · For you', 'The home tab in v2.0: a serif greeting, the 24-hour Moments rail, official notices, what is coming up, then campus posts.', ['pulse']);

  // Notification centre from the header bell.
  await openBell(page).catch((e) => issues.push(`pulse bell: ${e.message}`));
  await shoot(page, '03-02-notifications', 'Notification centre', 'The inbox groups notices, messages and system updates; unread rows carry a dot and the sheet marks them read on open.', ['notifications']);
  await closeSheet(page);

  // Moments viewer.
  const moment = page.locator('button', { has: page.locator('video') }).first();
  if (await moment.count()) {
    await tap(page, moment, 1400);
    await paintMomentClips(page).catch(() => {});
    await shoot(page, '03-03-moment-viewer', 'Moments viewer', 'A moment opens full-screen with the author, a progress bar, mute, appreciate and reply.', ['pulse', 'moments']);
    const reply = page.getByRole('textbox', { name: /Reply to/ }).first();
    if (await reply.count()) {
      await reply.fill('See you at 7, save me a seat.').catch(() => {});
      await page.waitForTimeout(400);
      await shoot(page, '03-04-moment-reply', 'Moments · replying', 'Writing a reply to a moment: the composer expands over the clip.', ['pulse', 'moments']);
    }
    const close = page.getByRole('button', { name: 'Close moment' }).first();
    if (await close.count()) await close.click().catch(() => {});
    await page.waitForTimeout(600);
  } else {
    issues.push('pulse: no moments rail rendered');
  }

  // Whispers and every category.
  if (await chip(page, 'Whispers', ['Pulse sections'])) {
    await page.waitForTimeout(900);
    await shoot(page, '03-05-pulse-whispers', 'Pulse · Whispers', 'The anonymous room, with its categories and the composer entry.', ['pulse', 'whispers']);
    for (const [i, name] of ['Confession', 'Campus Gist', 'Lecture Hall', 'Off-Campus (Tumfure)', 'Shoutout'].entries()) {
      if (await chip(page, name, ['Whisper categories'])) {
        await page.waitForTimeout(700);
        await shoot(page, `03-${String(6 + i).padStart(2, '0')}-whisper-${name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '')}`, `Whispers · ${name}`, `The ${name} category on its own, filtered to approved posts only.`, ['pulse', 'whispers', name]);
      }
    }
    await chip(page, 'All', ['Whisper categories']);
  }
  if (await chip(page, 'My dept', ['Pulse sections'])) {
    await page.waitForTimeout(900);
    await shoot(page, '03-11-pulse-my-dept', 'Pulse · My dept', 'Pulse narrowed to the student’s own department: notices and posts scoped to Environmental Management.', ['pulse']);
  }
  await tab(page, 'Pulse');
  await shootDark(page, '03-12-pulse-dark', 'Pulse · dark theme', 'The home tab in dark theme, where the glass header and tab bar change material.', ['pulse']);

  // Post options from a whisper card.
  await chip(page, 'Whispers', ['Pulse sections']);
  const menu = page.getByRole('button', { name: /More options|Post options/ }).first();
  if (await menu.count()) {
    await tap(page, menu, 800);
    await shoot(page, '03-13-post-options', 'Post options', 'The sheet behind a post’s ⋯ menu: open, report, and — for moderators — remove.', ['pulse', 'moderation']);
    await closeSheet(page);
  }
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 4 — Create sheet and every composer
 * ------------------------------------------------------------------ */

async function chapterCreate(browser) {
  begin('4 · The Create sheet and every composer');
  const page = await newPage(browser);
  await signIn(page);

  /** Get back to a screen that owns the global Create button. */
  const ensureShell = async () => {
    const create = page.getByRole('button', { name: 'Create', exact: true }).first();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (await create.isVisible().catch(() => false)) return;
      const back = page.getByRole('button', { name: /^Back/ }).first();
      if (await back.count() && await back.isVisible().catch(() => false)) {
        await back.click().catch(() => {});
        await page.waitForTimeout(800);
        continue;
      }
      await tab(page, 'Pulse').catch(() => {});
      await page.waitForTimeout(600);
    }
    if (!(await create.isVisible().catch(() => false))) {
      await page.goto(BASE, { waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(2500);
      await dismissTransient(page);
    }
  };

  /** Open Create and pick one of its tiles, scoped to the sheet itself. */
  const pick = async (name, wait = 1400, fresh = false) => {
    if (fresh) {
      await page.goto(BASE, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2400);
      await dismissTransient(page);
    } else {
      await ensureShell();
      await tab(page, 'Pulse').catch(() => {});
    }
    await openCreate(page);
    const sheet = page.locator('[role=dialog]').filter({ hasText: 'Share something with your campus' }).first();
    const scope = (await sheet.count()) ? sheet : page;
    const tile = scope.getByRole('button', { name: new RegExp(`^${name}\\b`) }).first();
    if (!(await tile.count())) {
      issues.push(`create: no "${name}" tile`);
      await closeSheet(page);
      return false;
    }
    await tap(page, tile, wait);
    return true;
  };

  await tab(page, 'Pulse');
  await openCreate(page);
  await shoot(page, '04-01-create-sheet', 'Create sheet', 'One detached + button opens every authoring surface, grouped into Social, Campus life and Staff & class tools.', ['create']);
  await closeSheet(page);

  // Post.
  await pick('Post');
  await shoot(page, '04-02-compose-post', 'Compose · post', 'A named post: the body, the character budget, a picture, and the poll toggle.', ['create', 'composer']);
  const body = page.locator('textarea').first();
  await body.fill('Anyone else revising ENV 305 in the library tonight? Bringing a flask.').catch(() => {});
  await page.waitForTimeout(500);
  await shoot(page, '04-03-compose-post-typed', 'Compose · post written', 'The composer with text entered and the count updating toward the 800-character limit.', ['create', 'composer']);
  await closeSheet(page);

  // Moment.
  await pick('Moment');
  await shoot(page, '04-04-compose-moment', 'Compose · moment', 'The moment recorder: a 60-second clip that disappears after 24 hours.', ['create', 'moments']);
  await closeSheet(page);

  // Whisper.
  await pick('Whisper');
  await shoot(page, '04-05-compose-whisper', 'Compose · whisper', 'The anonymous composer, defaulted to the Confession category with the safety note under the box.', ['create', 'whispers']);
  await closeSheet(page);

  // Poll.
  await pick('Poll');
  await page.locator('input[aria-label="Poll question"]').fill('Which library floor is quietest during exams?').catch(() => {});
  await page.locator('input[aria-label="Poll option 1"]').fill('Ground floor').catch(() => {});
  await page.locator('input[aria-label="Poll option 2"]').fill('First floor').catch(() => {});
  await page.waitForTimeout(500);
  await shoot(page, '04-06-compose-poll', 'Compose · poll', 'A poll riding on a post: question, at least two options, and room to add more.', ['create', 'composer']);
  await closeSheet(page);

  // New chat.
  await pick('New chat', 1600);
  await shoot(page, '04-07-new-chat', 'New chat', 'Picking someone to message: the directory with its search field and role chips.', ['create', 'chats']);
  await closeSheet(page);

  // New group.
  await pick('New group', 1600);
  await shoot(page, '04-08-new-group', 'New group', 'Creating a study group, club or hostel group: name, type, and who is in it.', ['create', 'chats']);
  await closeSheet(page);

  // Ask the class.
  await pick('Ask the class', 1800);
  await shoot(page, '04-09-ask-class', 'Ask the class', 'The class-room shortcut drops straight into the department conversation with the composer focused.', ['create', 'chats']);
  const chatsBack = page.getByRole('button', { name: /Back to chats/ }).first();
  if (await chatsBack.count()) await chatsBack.click().catch(() => {});
  await page.waitForTimeout(900);

  // Share a file (materials uploader).
  await pick('Share a file', 1800, true);
  await shoot(page, '04-10-share-file', 'Share a file', 'Create → Share a file lands in the materials room, filtered to the reader’s own department and level.', ['create', 'academics']);
  await resetShell(page);

  // Notice composer.
  await pick('Notice', 1800, true);
  await shoot(page, '04-11-compose-notice', 'Compose · notice', 'The official notice composer, locked to class representatives, lecturers and admins.', ['create', 'notices']);
  await closeSheet(page);

  // Staff & class tools.
  await pick('Class radar', 1800, true);
  await shoot(page, '04-12-class-radar', 'Create · Class radar', 'Class radar finds the coursemates in the same room right now, from the timetable.', ['create']);
  await closeSheet(page);
  if (await page.getByRole('button', { name: /Back to chats/ }).count()) {
    await page.getByRole('button', { name: /Back to chats/ }).first().click().catch(() => {});
  }

  await pick('Timetable', 1800, true);
  await shoot(page, '04-13-timetable', 'Create · Timetable', 'The timetable editor, opened straight from the Create sheet.', ['create', 'academics']);
  await closeSheet(page);

  await pick('Material', 1800, true);
  const upload = page.getByRole('button', { name: /^Share a file$/ }).first();
  if (await upload.count()) await tap(page, upload, 1400).catch(() => {});
  await shoot(page, '04-14-material', 'Create · Material', 'The upload form behind the materials room: course code, title, level and the file itself.', ['create', 'academics']);
  await closeSheet(page);

  // Dark sheet.
  await tab(page, 'Pulse').catch(() => {});
  await openCreate(page);
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForTimeout(500);
  await shoot(page, '04-15-create-dark', 'Create sheet · dark theme', 'The same authoring menu in dark theme.', ['create', 'dark']);
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await closeSheet(page);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 5 — Chats
 * ------------------------------------------------------------------ */

async function chapterChats(browser) {
  begin('5 · Chats');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Chats');
  await page.waitForTimeout(900);
  await shoot(page, '05-01-chats-all', 'Chats · All', 'Every conversation in one list, pinned first, with the filters along the top and the unread badges on the right.', ['chats']);

  for (const [i, name] of ['Unread', 'Classes', 'Groups', 'Direct'].entries()) {
    if (await chip(page, name, ['Filter conversations'])) {
      await shoot(page, `05-0${2 + i}-chats-${name.toLowerCase()}`, `Chats · ${name}`, `The list filtered to ${name.toLowerCase()} conversations.`, ['chats']);
    }
  }
  await chip(page, 'All', ['Filter conversations']);

  // Long-press a conversation for its context sheet.
  const groupRow = page.getByRole('button', { name: /200L Environmental Management/ }).first();
  if (await groupRow.count()) {
    await longPress(page, groupRow);
    await shoot(page, '05-06-chat-context', 'Conversation options', 'Press and hold a conversation to pin, mute or archive it without opening it.', ['chats', 'overlay']);
    await closeSheet(page);
  }

  // Group conversation.
  if (await groupRow.count()) {
    await tap(page, groupRow, 1800);
    await shoot(page, '05-07-group-chat', 'Group conversation', 'The 200L class room: member count, the message history, and the composer with attach and voice-note controls.', ['chats']);
    const composer = page.getByRole('textbox').last();
    await composer.fill('Lab report template is in Materials — page 4 has the marking scheme.').catch(() => {});
    await page.waitForTimeout(500);
    await shoot(page, '05-08-group-chat-typed', 'Group conversation · typing', 'A message staged in the composer, with send enabled.', ['chats']);

    await composer.fill('').catch(() => {});
    await page.waitForTimeout(400);
    const attach = page.getByRole('button', { name: /Attach/ }).first();
    if (await attach.count()) {
      await tap(page, attach, 900);
      await shoot(page, '05-09-chat-attachments', 'Chat attachments', 'The attachment menu: photo, document, poll, event or contact.', ['chats', 'overlay']);
      await closeSheet(page);
    }
    const voice = page.getByRole('button', { name: /Record voice note/ }).first();
    if (await voice.count()) {
      await tap(page, voice, 900);
      await page.waitForTimeout(900);
      await shoot(page, '05-10-chat-voice-note', 'Chat · recording a voice note', 'The recorder takes over the composer while a note is being captured.', ['chats']);
      await closeSheet(page);
    }
    const opts = page.getByRole('button', { name: /Conversation options/ }).first();
    if (await opts.count()) {
      await tap(page, opts, 1000);
      await shoot(page, '05-11-chat-info', 'Conversation details', 'Group info: members, media, mute and leave.', ['chats']);
      await closeSheet(page);
    }
    const search = page.getByRole('button', { name: /Search messages in this chat/ }).first();
    if (await search.count()) {
      await tap(page, search, 900);
      await page.locator('input[type=search], input[placeholder*="Search"]').first().fill('lab report').catch(() => {});
      await page.waitForTimeout(900);
      await shoot(page, '05-12-chat-search', 'Chat · searching messages', 'Search across the conversation, with matches highlighted in place.', ['chats']);
      await escape(page);
    }
    await page.getByRole('button', { name: /Back to chats/ }).first().click().catch(() => {});
    await page.waitForTimeout(1200);
  }

  // Direct message.
  const dm = page.getByRole('button', { name: /Ibrahim Sani/ }).first();
  if (await dm.count()) {
    await tap(page, dm, 1800);
    await shoot(page, '05-13-direct-chat', 'Direct message', 'A one-to-one thread with a coursemate: presence, receipts and the same composer.', ['chats']);
    await page.getByRole('button', { name: /Back to chats/ }).first().click().catch(() => {});
    await page.waitForTimeout(1200);
  }
  await shootDark(page, '05-14-chats-dark', 'Chats · dark theme', 'The conversation list in dark theme.', ['chats']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 6 — Campus
 * ------------------------------------------------------------------ */

async function chapterCampus(browser) {
  begin('6 · Campus: notices, academics and focus');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Campus');
  await page.waitForTimeout(1000);
  await shoot(page, '06-01-campus-hub', 'Campus hub', 'Today’s line, the streak chip, the study toolkit and the shortcuts into classes, notices and academics.', ['campus']);

  // Notice board.
  await enterRoom(page, 'Notice board', page.locator('input[aria-label="Search notices"]'));
  await shoot(page, '06-02-notice-board', 'Notice board', 'Official notices with the search field, scope chips and the author’s role on each card.', ['campus', 'notices']);
  await page.locator('input[aria-label="Search notices"]').fill('library').catch(() => {});
  await page.waitForTimeout(900);
  await shoot(page, '06-03-notice-search', 'Notice board · search', 'Searching notices by words in the title or body.', ['campus', 'notices']);
  await page.locator('input[aria-label="Search notices"]').fill('').catch(() => {});
  await chip(page, 'University', ['Notice scopes']);
  await shoot(page, '06-04-notice-university', 'Notice board · University', 'University-wide notices only.', ['campus', 'notices']);
  await chip(page, 'My Submissions', ['Notice scopes']).catch(() => {});
  await page.waitForTimeout(600);
  await shoot(page, '06-05-notice-mine', 'Notice board · My submissions', 'The notices this account has submitted, with their approval state.', ['campus', 'notices']);
  const titles = page.getByText('CSC 205 moves to Lecture Hall B', { exact: false });
  let noticeTitle = null;
  for (let i = 0; i < (await titles.count()); i += 1) {
    if (await titles.nth(i).isVisible().catch(() => false)) {
      noticeTitle = titles.nth(i);
      break;
    }
  }
  if (noticeTitle) {
    await tap(page, noticeTitle, 1200).catch(() => {});
    const opened = page.locator('[role=dialog]:visible').first();
    if (await opened.count()) {
      await shoot(page, '06-06-notice-detail', 'Notice detail', 'A single notice opened from the board: the full body, scope, author, expiry and an acknowledge action.', ['campus', 'notices']);
      await closeSheet(page);
    }
  }
  await page.getByRole('button', { name: /Back to Campus/ }).first().click().catch(() => {});
  await page.waitForTimeout(1200);

  // Library → Academics.
  await enterRoom(page, 'Library', page.getByText('GPA calculator').first());
  await shoot(page, '06-07-academics-timetable', 'Academics · timetable', 'The week’s timetable with the class tools above it and the materials tab beside it.', ['campus', 'academics']);
  if (await chip(page, 'Materials', ['Academic sections', 'Academics'])) {
    await page.waitForTimeout(900);
    await shoot(page, '06-08-academics-materials', 'Academics · materials', 'Course materials by code, with download counts and an offline switch on each row.', ['campus', 'academics']);
    const resource = page.getByRole('button', { name: /ENV 203|Lecture Notes/i }).first();
    if (await resource.count()) {
      await tap(page, resource, 1800);
      await shoot(page, '06-09-material-preview', 'Material preview', 'A resource opened in the in-app preview, with save-offline and share.', ['campus', 'academics']);
      await closeSheet(page);
    }
  }
  await page.getByRole('button', { name: /Back to Campus/ }).first().click().catch(() => {});
  await page.waitForTimeout(1200);

  // GPA calculator.
  await enterRoom(page, 'GPA', page.getByLabel('GSU 5.0 GPA and CGPA Calculator'));
  await page.waitForTimeout(800);
  await shoot(page, '06-10-gpa-calculator', 'GPA calculator', 'The 5.0 GPA/CGPA calculator: course rows with units and grades, and the running total.', ['campus', 'academics']);
  const addCourse = page.getByRole('button', { name: /Add Course/ }).first();
  if (await addCourse.count()) await tap(page, addCourse, 900).catch(() => {});
  await page.locator('input[aria-label="Course 1 code"]').fill('ENV 305').catch(() => {});
  await page.locator('input[aria-label="Course 1 units"]').fill('3').catch(() => {});
  const grade = page.getByLabel('Course 1 grade').first();
  if (await grade.count()) {
    await grade.selectOption('A').catch(async () => {
      await grade.click().catch(() => {});
      await page.getByRole('option', { name: 'A', exact: true }).first().click().catch(() => {});
    });
  }
  await page.waitForTimeout(700);
  await shoot(page, '06-11-gpa-filled', 'GPA calculator · filled', 'A course entered with its unit load and grade; the semester GPA, cumulative line and target progress all update live.', ['campus', 'academics']);
  await page.getByRole('button', { name: /Back to|Back/ }).first().click().catch(() => {});
  await page.waitForTimeout(1200);

  // Study buddies.
  await tab(page, 'Campus');
  await enterRoom(page, 'Study buddies', page.getByPlaceholder(/Preferred spot/));
  await shoot(page, '06-12-study-buddies', 'Study buddies', 'The matching form: courses, preferred study spot and a course filter for the results.', ['campus']);
  await page.getByRole('button', { name: /Back to Campus/ }).first().click().catch(() => {});
  await page.waitForTimeout(1200);

  // Calendar.
  await enterRoom(page, 'Calendar', page.getByText('All campus', { exact: true }).first());
  await shoot(page, '06-13-calendar', 'Calendar', 'The academic calendar with tests, deadlines and registry events by month.', ['campus']);
  await page.getByRole('button', { name: /Back to Campus/ }).first().click().catch(() => {});
  await page.waitForTimeout(1200);

  // Focus Room.
  await enterRoom(page, 'Focus room', page.getByRole('button', { name: /Start focus session/ }));
  await shoot(page, '06-14-focus-room', 'Focus room', 'The 25-minute Pomodoro overlay: a ring timer, start, reset, and “back from focus room”.', ['campus', 'focus']);
  await tap(page, page.getByRole('button', { name: /Start focus session/ }).first(), 1500).catch(() => {});
  await shoot(page, '06-15-focus-running', 'Focus room · running', 'A session in progress, with the remaining time counting down inside the ring.', ['campus', 'focus']);
  await tap(page, page.getByRole('button', { name: /Back from focus room/ }).first(), 1200).catch(() => {});
  await page.waitForTimeout(800);

  await tab(page, 'Campus');
  await shootDark(page, '06-16-campus-dark', 'Campus hub · dark theme', 'The toolkit and shortcuts in dark theme.', ['campus']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 7 — Explore
 * ------------------------------------------------------------------ */

async function chapterExplore(browser) {
  begin('7 · Explore: people, market and rides');
  const page = await newPage(browser);
  await signIn(page);
  await tab(page, 'Explore');
  await page.waitForTimeout(900);
  await shoot(page, '07-01-explore-people', 'Explore · People', 'The directory: a search field, role filters, and every member with their level, department and online dot.', ['explore']);

  for (const [i, name] of ['My dept', 'Class reps', 'Lecturers', 'Study buddies'].entries()) {
    if (await chip(page, name, ['Faculty and role filters', 'Directory sections', 'Explore sections'])) {
      await page.waitForTimeout(700);
      await shoot(page, `07-0${2 + i}-people-${name.toLowerCase().replace(/ /g, '-')}`, `People · ${name}`, `The directory filtered to ${name.toLowerCase()}.`, ['explore']);
    }
  }
  await chip(page, 'All', ['Faculty and role filters', 'Directory sections', 'Explore sections']);

  const search = page.locator('input[aria-label="Search people by name, department or course code"]').first();
  if (await search.count()) {
    await search.fill('CHM 201');
    await page.waitForTimeout(1000);
    await shoot(page, '07-06-people-search', 'People · search by course', 'Searching the directory by course code returns everyone who shares that course.', ['explore']);
    await search.fill('');
    await page.waitForTimeout(600);
  }

  const person = page.getByRole('button', { name: /View .*profile/ }).first();
  if (await person.count()) {
    await tap(page, person, 1500);
    await shoot(page, '07-07-person-profile', 'Member profile', 'A coursemate’s profile: level, department, shared courses, and the message and study-buddy actions.', ['explore']);
    await closeSheet(page);
  }

  await chip(page, 'Market', ['Explore sections']);
  await page.waitForTimeout(800);
  await shoot(page, '07-08-market', 'Explore · Market', 'The marketplace is behind a launch flag: the tab states that it is coming soon rather than showing an empty list.', ['explore', 'launch-scope']);
  await chip(page, 'Rides', ['Explore sections']);
  await page.waitForTimeout(800);
  await shoot(page, '07-09-rides', 'Explore · Rides', 'Rides and errands, also gated by the launch flag, with the same honest placeholder.', ['explore', 'launch-scope']);
  await chip(page, 'People', ['Explore sections']);
  await shootDark(page, '07-10-explore-dark', 'Explore · dark theme', 'The directory in dark theme.', ['explore']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 8 — Profile and settings
 * ------------------------------------------------------------------ */

async function chapterProfile(browser) {
  begin('8 · Profile and settings');
  const page = await newPage(browser);
  await signIn(page);
  await openProfile(page);
  await shoot(page, '08-01-profile', 'Profile', 'Your identity, level and role, the stat row, and the settings list underneath.', ['profile']);
  await chip(page, 'Badges', ['Profile sections']);
  await page.waitForTimeout(700);
  await shoot(page, '08-02-profile-badges', 'Profile · badges', 'The badges earned so far, with the locked ones greyed.', ['profile']);
  await chip(page, 'Moments', ['Profile sections']);
  await page.waitForTimeout(700);
  await shoot(page, '08-03-profile-moments', 'Profile · moments', 'Your own moments, kept for 24 hours.', ['profile']);
  await chip(page, 'Posts', ['Profile sections']);

  const sheets = [
    ['Account security', '08-04-security', 'Account security', 'Recovery email, password and what the role can do.'],
    ['Privacy & access', '08-05-privacy', 'Privacy & access', 'What other members can see, and what the role allows.'],
    ['Notifications', '08-06-notifications', 'Notifications', 'What reaches you, and when: notices, messages, whispers and the digest.'],
    ['Appearance', '08-07-appearance', 'Appearance', 'Pick a theme or follow the device; the change applies to the whole shell.'],
    ['Language', '08-08-language', 'Language', 'English is live; Hausa is listed as coming soon rather than pretending to work.'],
    ['Data & storage', '08-09-data', 'Data & storage', 'Lite mode, the offline library size, a copy of your data and the erase action.'],
    ['Help & support', '08-10-help', 'Help & support', 'Support, terms of use and the privacy policy, all reachable in-app.'],
  ];
  for (const [row, file, title, description] of sheets) {
    const el = page.getByRole('button', { name: new RegExp(`^${row}`) }).first();
    if (!(await el.count())) { issues.push(`profile: no "${row}" row`); continue; }
    await tap(page, el, 1100).catch((e) => issues.push(`profile ${row}: ${e.message}`));
    await shoot(page, file, title, description, ['profile', 'settings']);
    await closeSheet(page);
    await page.waitForTimeout(500);
  }

  // Saved messages.
  const saved = page.getByRole('button', { name: /^Saved messages/ }).first();
  if (await saved.count()) {
    await tap(page, saved, 1200);
    await shoot(page, '08-11-saved', 'Saved messages', 'Messages kept for later, grouped by conversation.', ['profile']);
    await closeSheet(page);
  }

  // Sign-out confirmation.
  const signOut = page.getByRole('button', { name: /^Sign out of all devices/ }).first();
  if (await signOut.count()) {
    await tap(page, signOut, 1200);
    await shoot(page, '08-12-signout-confirm', 'Sign out · confirmation', 'Signing out of every device asks first, and says what stays on the phone.', ['profile', 'dialog']);
    const cancel = page.getByRole('button', { name: /Cancel/ }).first();
    if (await cancel.count()) await cancel.click().catch(() => {});
    await escape(page);
  }

  await shootDark(page, '08-13-profile-dark', 'Profile · dark theme', 'The profile and settings list in dark theme.', ['profile']);
  await page.context().close();
}

/* ------------------------------------------------------------------ *
 * Chapter 9 — Desktop
 * ------------------------------------------------------------------ */

async function chapterDesktop(browser) {
  begin('9 · Desktop layout');
  chapterViewport = { width: DESKTOP[0], height: DESKTOP[1] };
  const page = await newPage(browser, { width: DESKTOP[0], height: DESKTOP[1] });
  await signIn(page);
  await page.waitForTimeout(1200);
  await paintMomentClips(page).catch(() => {});
  await shoot(page, '09-01-desktop-pulse', 'Desktop · Pulse', 'At 1366×900 the bottom bar becomes a 288px left rail with the profile card, role chip and theme switch at its foot.', ['desktop']);

  for (const [i, name] of ['Chats', 'Campus', 'Explore'].entries()) {
    await tab(page, name);
    await page.waitForTimeout(1000);
    await shoot(page, `09-0${2 + i}-desktop-${name.toLowerCase()}`, `Desktop · ${name}`, `The ${name} destination at desktop width, where the layout uses the extra room for two columns.`, ['desktop']);
  }

  await openProfile(page);
  await shoot(page, '09-05-desktop-profile', 'Desktop · Profile', 'The profile screen with the rail still visible beside it.', ['desktop']);

  await tab(page, 'Pulse');
  await openCreate(page);
  await shoot(page, '09-06-desktop-create', 'Desktop · Create sheet', 'The Create sheet centred on a desktop window.', ['desktop', 'create']);
  await closeSheet(page);

  await page.locator('aside.app-rail button[title="Open your profile"]').first().click().catch(() => {});
  await page.waitForTimeout(1200);
  await shootDark(page, '09-07-desktop-dark', 'Desktop · dark theme', 'The rail and the profile screen in dark theme.', ['desktop', 'dark']);

  await tab(page, 'Pulse');
  await shootDark(page, '09-08-desktop-pulse-dark', 'Desktop · Pulse, dark theme', 'The two-column Pulse layout at desktop width in dark theme.', ['desktop', 'dark']);
  await page.context().close();
  chapterViewport = { width: MOBILE[0], height: MOBILE[1] };
}

/* ------------------------------------------------------------------ *
 * Chapter 10 — Admin
 * ------------------------------------------------------------------ */

async function chapterAdmin(browser) {
  begin('10 · Verification and admin');
  await setPersona('founder');
  const page = await newPage(browser);
  await signIn(page);
  await openProfile(page);
  const admin = page.getByRole('button', { name: /Verification & admin|Verification panel|Founder workspace/ }).first();
  if (!(await admin.count())) {
    issues.push('admin: no verification entry on the founder profile');
    await page.context().close();
    await setPersona('student');
    return;
  }
  await tap(page, admin, 2000);
  await shoot(page, '10-01-admin-queue', 'Admin · pending sign-ups', 'The moderation workspace: sign-ups waiting for a reviewer, with the proof they attached.', ['admin']);

  const tabs = ['Reports', 'Roles & Users', 'Access', 'Groups', 'Departments', 'Settings', 'Crashes'];
  for (const [i, name] of tabs.entries()) {
    if (await chip(page, name, ['Admin sections'])) {
      await page.waitForTimeout(1100);
      await shoot(page, `10-0${2 + i}-admin-${name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '')}`, `Admin · ${name}`, {
        Reports: 'Reports filed against messages and posts, with the reported text and the two decisions.',
        'Roles & Users': 'Everyone with a role, and the grant that gave it to them.',
        Access: 'Feature access per role, so a capability can be widened without a deploy.',
        Groups: 'The class, department and society groups the campus runs on.',
        Departments: 'The department list new accounts pick from.',
        Settings: 'Instance settings: the allowed email domain and the academic session.',
        Crashes: 'Crashes reported by clients, newest first.',
      }[name], ['admin']);
    }
  }
  if (await chip(page, 'Pending Sign-ups', ['Admin sections'])) {
    const applicant = page.getByRole('button', { name: /Approve|Review/ }).first();
    if (await applicant.count()) {
      await tap(page, applicant, 1200);
      await shoot(page, '10-09-admin-review', 'Admin · reviewing a sign-up', 'A single application with the proof, the ID and the approve/reject decision.', ['admin']);
      await closeSheet(page);
    }
  }
  await shootDark(page, '10-10-admin-dark', 'Admin · dark theme', 'The moderation workspace in dark theme.', ['admin', 'dark']);
  await page.context().close();
  await setPersona('student');
}

/* ------------------------------------------------------------------ *
 * Chapter 11 — States
 * ------------------------------------------------------------------ */

async function chapterStates(browser) {
  begin('11 · Loading, offline and data saver');
  const page = await newPage(browser);
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(120);
  await shoot(page, '11-01-boot', 'Cold start', 'The first paint while the session is restored.', ['state']);
  await page.waitForTimeout(1600);

  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.waitForTimeout(3800);
  if (await page.getByRole('button', { name: 'Campus', exact: true }).count()) {
    await page.context().setOffline(true);
    await page.waitForTimeout(1600);
    await shoot(page, '11-02-offline', 'Offline', 'The app keeps the shell and says the connection is gone instead of blanking.', ['state', 'error']);
    await page.context().setOffline(false);
    await page.waitForTimeout(1200);
  }
  await page.context().close();

  // Data saver: the 480px layout Profile offers, captured on a narrow phone.
  chapterViewport = { width: 360, height: 780 };
  const narrow = await newPage(browser, { width: 360, height: 780 });
  await signIn(narrow);
  await tab(narrow, 'Pulse');
  await shoot(narrow, '11-03-narrow-pulse', 'Narrow phone (360px)', 'Pulse on a 360px screen: the same shell, with the tab bar and moments rail still fitting.', ['state', 'responsive']);
  await openProfile(narrow);
  await shoot(narrow, '11-04-narrow-profile', 'Narrow phone · profile', 'The settings list at 360px, where the rows wrap rather than truncate.', ['state', 'responsive']);
  await narrow.context().close();
  chapterViewport = { width: MOBILE[0], height: MOBILE[1] };
}

/* ------------------------------------------------------------------ */

const CHAPTERS = {
  entry: chapterEntry,
  gates: chapterGates,
  pulse: chapterPulse,
  create: chapterCreate,
  chats: chapterChats,
  campus: chapterCampus,
  explore: chapterExplore,
  profile: chapterProfile,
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
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--font-render-hinting=none',
      // A fake microphone lets the voice-note recorder reach its real state;
      // without it the composer only shows “No microphone detected”.
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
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
