/**
 * Batch 1 Capture: Entry, Auth & Account Verification Gates across all 5 interfaces.
 * Writes screenshots to comparison/shots/batch1/<version>/<rowId>.jpg
 * and builds comparison/batch1-manifest.json.
 */
import { chromium } from '/tmp/browser-tools/node_modules/playwright-core/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SHOTS = path.join(ROOT, 'comparison', 'shots', 'batch1');
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';
const MOCK = 'http://127.0.0.1:54321';

for (const v of ['origA', 'origB', 'refined', 'final', 'current']) {
  await mkdir(path.join(SHOTS, v), { recursive: true });
}

const shotRel = (v, id) => `shots/batch1/${v}/${id}.jpg`;

async function snapEl(locator, v, id) {
  await locator.screenshot({ path: path.join(SHOTS, v, `${id}.jpg`), type: 'jpeg', quality: 90 });
  return shotRel(v, id);
}

async function snapCurrent(page, id) {
  await page.waitForTimeout(250);
  const overlay = await page.evaluate(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog],#sheet-terms,#sheet-privacy')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 40 && r.height > 40 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
    });
    const bigFixed = [...document.querySelectorAll('body *')].some((el) => {
      const st = getComputedStyle(el);
      if (st.position !== 'fixed' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width >= vw * 0.45 && r.height >= vh * 0.35;
    });
    return dialogs.length > 0 || bigFixed;
  });

  if (!overlay) {
    const h = await page.evaluate(() => {
      const root = document.querySelector('.app-shell') || document.body;
      let inner = 0;
      for (const el of document.querySelectorAll('.overflow-y-auto')) inner = Math.max(inner, el.scrollHeight);
      return Math.min(Math.ceil(Math.max(root.scrollHeight, document.body.scrollHeight, inner)), 3600);
    });
    if (h > 910) {
      await page.setViewportSize({ width: 430, height: h });
      await page.waitForTimeout(350);
    }
  }
  await page.screenshot({ path: path.join(SHOTS, 'current', `${id}.jpg`), type: 'jpeg', quality: 90, fullPage: false });
  if (page.viewportSize().height !== 900) {
    await page.setViewportSize({ width: 430, height: 900 });
    await page.waitForTimeout(200);
  }
  return shotRel('current', id);
}

async function snapFinal(page, id) {
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, 'final', `${id}.jpg`), type: 'jpeg', quality: 90, fullPage: false });
  return shotRel('final', id);
}

async function setPersona(persona) {
  await fetch(`${MOCK}/__persona`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ persona }),
  });
}

const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  env: { ...process.env, LD_LIBRARY_PATH: [process.env.LD_LIBRARY_PATH, '/tmp/al2023/lib'].filter(Boolean).join(':') },
});

const imgs = { origA: {}, origB: {}, refined: {}, final: {}, current: {} };

/* ================================================================== *
 * 1. ORIGINAL A
 * ================================================================== */
console.log('Capturing Original A...');
{
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4101/original-a.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1300);
  const ph = p.locator('#phone');

  await p.evaluate(() => { atlasGo('gate', 'welcome'); });
  await p.waitForTimeout(550);
  imgs.origA['01-welcome'] = await snapEl(ph, 'origA', '01-welcome');

  await p.evaluate(() => { st.theme = 'dark'; applyCfg(); });
  await p.waitForTimeout(450);
  imgs.origA['02-welcome-dark'] = await snapEl(ph, 'origA', '02-welcome-dark');
  await p.evaluate(() => { st.theme = 'light'; applyCfg(); });
  await p.waitForTimeout(300);

  await ph.locator('[data-sheet="legal"]').click();
  await p.waitForTimeout(500);
  imgs.origA['03-legal-privacy'] = await snapEl(ph, 'origA', '03-legal-privacy');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(300);

  await p.evaluate(() => atlasGo('gate', 'signin'));
  await p.waitForTimeout(550);
  imgs.origA['04-signin-empty'] = await snapEl(ph, 'origA', '04-signin-empty');

  await ph.locator('[data-bind="si_id"]').fill('UG25/QAT/9101');
  await ph.locator('[data-bind="si_pw"]').fill('Campus123');
  await ph.locator('[data-act="siShow"]').click();
  await p.waitForTimeout(250);
  imgs.origA['05-signin-filled'] = await snapEl(ph, 'origA', '05-signin-filled');

  await ph.locator('[data-bind="si_id"]').fill('');
  await ph.locator('[data-act="signin"]').click();
  await p.waitForTimeout(350);
  imgs.origA['06-signin-validation'] = await snapEl(ph, 'origA', '06-signin-validation');

  await ph.locator('[data-bind="si_id"]').fill('UG25/QAT/9101');
  await ph.locator('[data-bind="si_pw"]').fill('wrong');
  await ph.locator('[data-act="signin"]').click();
  await p.waitForTimeout(250);
  imgs.origA['07-signin-busy'] = await snapEl(ph, 'origA', '07-signin-busy');
  await p.waitForTimeout(950);
  imgs.origA['08-signin-error'] = await snapEl(ph, 'origA', '08-signin-error');

  await p.evaluate(() => atlasGo('gate', 'forgot'));
  await p.waitForTimeout(550);
  imgs.origA['09-forgot'] = await snapEl(ph, 'origA', '09-forgot');

  await p.evaluate(() => atlasGo('gate', 'forgotsent'));
  await p.waitForTimeout(550);
  imgs.origA['10-forgot-sent'] = await snapEl(ph, 'origA', '10-forgot-sent');

  await p.evaluate(() => atlasGo('gate', 'signup1'));
  await p.waitForTimeout(550);
  await ph.locator('[data-set="su_m:id"]').click();
  await p.waitForTimeout(300);
  imgs.origA['11-signup-step1-student'] = await snapEl(ph, 'origA', '11-signup-step1-student');

  await ph.locator('[data-set="su_role:Staff"]').click();
  await p.waitForTimeout(300);
  imgs.origA['12-signup-step1-staff'] = await snapEl(ph, 'origA', '12-signup-step1-staff');

  await p.evaluate(() => { st.ui.su_role = 'Student'; atlasGo('gate', 'signup2'); });
  await p.waitForTimeout(550);
  imgs.origA['13-signup-step2'] = await snapEl(ph, 'origA', '13-signup-step2');

  await p.evaluate(() => atlasGo('gate', 'signup3'));
  await p.waitForTimeout(550);
  imgs.origA['14-signup-step3'] = await snapEl(ph, 'origA', '14-signup-step3');

  await p.evaluate(() => atlasGo('acct', 'pending'));
  await p.waitForTimeout(550);
  imgs.origA['16-gate-pending'] = await snapEl(ph, 'origA', '16-gate-pending');

  await p.evaluate(() => atlasGo('acct', 'rejected'));
  await p.waitForTimeout(550);
  imgs.origA['17-gate-rejected'] = await snapEl(ph, 'origA', '17-gate-rejected');

  await p.evaluate(() => atlasGo('acct', 'suspended'));
  await p.waitForTimeout(550);
  imgs.origA['18-gate-suspended'] = await snapEl(ph, 'origA', '18-gate-suspended');

  await ctx.close();
}

/* ================================================================== *
 * 2. ORIGINAL B
 * ================================================================== */
console.log('Capturing Original B...');
{
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4101/original-b.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const ph = p.locator('.absolute.inset-0.overflow-hidden.bg-bg');

  imgs.origB['01-welcome'] = await snapEl(ph, 'origB', '01-welcome');

  await ph.getByRole('button', { name: 'Continue with matric number' }).click();
  await p.waitForTimeout(500);
  imgs.origB['04-signin-empty'] = await snapEl(ph, 'origB', '04-signin-empty');

  await ph.locator('input').first().fill('22/CS/0412');
  await ph.locator('input').nth(1).fill('Campus123');
  await ph.locator('button[aria-label="Show password"]').click();
  await p.waitForTimeout(250);
  imgs.origB['05-signin-filled'] = await snapEl(ph, 'origB', '05-signin-filled');

  await ph.getByRole('button', { name: 'Sign in' }).click();
  await p.waitForTimeout(250);
  imgs.origB['07-signin-busy'] = await snapEl(ph, 'origB', '07-signin-busy');

  await ctx.close();
}

/* ================================================================== *
 * 3. REFINED
 * ================================================================== */
console.log('Capturing Refined...');
{
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4102/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  const ph = p.locator('.ios');

  const setScenario = async (label) => {
    await p.getByRole('button', { name: 'Scenarios' }).click();
    await p.waitForTimeout(250);
    await p.getByRole('button', { name: label, exact: true }).click();
    await p.waitForTimeout(250);
    await p.getByRole('button', { name: 'Close' }).click();
    await p.waitForTimeout(350);
  };

  await setScenario('Signed out');
  imgs.refined['01-welcome'] = await snapEl(ph, 'refined', '01-welcome');

  await setScenario('Dark');
  imgs.refined['02-welcome-dark'] = await snapEl(ph, 'refined', '02-welcome-dark');
  await setScenario('Light');

  await ph.getByRole('button', { name: 'Continue with matric number' }).click();
  await p.waitForTimeout(450);
  imgs.refined['04-signin-empty'] = await snapEl(ph, 'refined', '04-signin-empty');

  await ph.locator('input[placeholder="23/ENV/0142"]').fill('23/ENV/0142');
  await ph.locator('input[placeholder="At least 8 characters"]').fill('Campus123');
  await ph.getByRole('button', { name: 'Show password' }).click();
  await p.waitForTimeout(200);
  imgs.refined['05-signin-filled'] = await snapEl(ph, 'refined', '05-signin-filled');

  await ph.locator('input[placeholder="23/ENV/0142"]').fill('');
  await ph.locator('input[placeholder="23/ENV/0142"]').blur();
  await p.waitForTimeout(250);
  imgs.refined['06-signin-validation'] = await snapEl(ph, 'refined', '06-signin-validation');

  await ph.locator('input[placeholder="23/ENV/0142"]').fill('23/ENV/0142');
  await ph.locator('input[placeholder="At least 8 characters"]').fill('short');
  await ph.getByRole('button', { name: 'Sign in' }).click();
  await p.waitForTimeout(250);
  imgs.refined['07-signin-busy'] = await snapEl(ph, 'refined', '07-signin-busy');
  await p.waitForTimeout(850);
  imgs.refined['08-signin-error'] = await snapEl(ph, 'refined', '08-signin-error');

  await ph.getByRole('button', { name: 'Forgot password?' }).click();
  await p.waitForTimeout(450);
  imgs.refined['09-forgot'] = await snapEl(ph, 'refined', '09-forgot');

  await ph.getByRole('button', { name: 'Send reset link' }).click();
  await p.waitForTimeout(1050);
  imgs.refined['10-forgot-sent'] = await snapEl(ph, 'refined', '10-forgot-sent');

  await ph.getByRole('button', { name: 'Back', exact: true }).click();
  await p.waitForTimeout(350);
  await ph.getByRole('button', { name: 'Create an account', exact: true }).click();
  await p.waitForTimeout(450);
  imgs.refined['11-signup-step1-student'] = await snapEl(ph, 'refined', '11-signup-step1-student');

  await ph.getByText('Student ID card').click();
  await p.waitForTimeout(450);
  imgs.refined['13-signup-step2'] = await snapEl(ph, 'refined', '13-signup-step2');

  await ph.getByRole('button', { name: 'Continue' }).click();
  await p.waitForTimeout(450);
  imgs.refined['14-signup-step3'] = await snapEl(ph, 'refined', '14-signup-step3');

  await setScenario('Pending');
  imgs.refined['16-gate-pending'] = await snapEl(ph, 'refined', '16-gate-pending');

  await setScenario('Rejected');
  imgs.refined['17-gate-rejected'] = await snapEl(ph, 'refined', '17-gate-rejected');

  await setScenario('Suspended');
  imgs.refined['18-gate-suspended'] = await snapEl(ph, 'refined', '18-gate-suspended');

  await ctx.close();
}

/* ================================================================== *
 * 4. FINAL
 * ================================================================== */
console.log('Capturing Final...');
{
  const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    try {
      localStorage.setItem('gsu.prefs', JSON.stringify({ theme: 'light', account: 'signedout', role: 'student', data: 'normal', offline: false }));
    } catch {}
  });
  await p.goto('http://127.0.0.1:4103/?app=native#app', { waitUntil: 'load' });
  await p.waitForTimeout(700);

  imgs.final['01-welcome'] = await snapFinal(p, '01-welcome');

  await p.evaluate(() => { PF.theme = 'dark'; applyPrefs(); });
  await p.waitForTimeout(400);
  imgs.final['02-welcome-dark'] = await snapFinal(p, '02-welcome-dark');
  await p.evaluate(() => { PF.theme = 'light'; applyPrefs(); });
  await p.waitForTimeout(300);

  await p.locator('[data-a="legal"][data-k="privacy"]').click();
  await p.waitForTimeout(550);
  imgs.final['03-legal-privacy'] = await snapFinal(p, '03-legal-privacy');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(350);

  await p.locator('[data-a="signin"]').click();
  await p.waitForTimeout(550);
  imgs.final['04-signin-empty'] = await snapFinal(p, '04-signin-empty');

  await p.locator('#si-id').fill('GSU/20/ENV/0142');
  await p.locator('#si-pw').fill('Campus123');
  await p.locator('[data-a="eye"]').click();
  await p.waitForTimeout(200);
  imgs.final['05-signin-filled'] = await snapFinal(p, '05-signin-filled');

  await p.locator('#si-id').fill('');
  await p.locator('#si-btn').click();
  await p.waitForTimeout(350);
  imgs.final['06-signin-validation'] = await snapFinal(p, '06-signin-validation');

  await p.locator('#si-id').fill('GSU/20/ENV/0142');
  await p.locator('#si-pw').fill('wrong');
  await p.locator('#si-btn').click();
  await p.waitForTimeout(250);
  imgs.final['07-signin-busy'] = await snapFinal(p, '07-signin-busy');
  await p.waitForTimeout(950);
  imgs.final['08-signin-error'] = await snapFinal(p, '08-signin-error');

  await p.locator('[data-a="forgot"]').click();
  await p.waitForTimeout(550);
  imgs.final['09-forgot'] = await snapFinal(p, '09-forgot');

  await p.locator('[data-a="sendlink"]').click();
  await p.waitForTimeout(1050);
  imgs.final['10-forgot-sent'] = await snapFinal(p, '10-forgot-sent');

  await p.evaluate(() => { popToRoot(); ACT.signup(); });
  await p.waitForTimeout(550);
  imgs.final['11-signup-step1-student'] = await snapFinal(p, '11-signup-step1-student');

  await p.locator('[data-a="surole"][data-v="staff"]').click();
  await p.waitForTimeout(350);
  imgs.final['12-signup-step1-staff'] = await snapFinal(p, '12-signup-step1-staff');

  await p.evaluate(() => {
    S.drafts.su = { name: 'Amina Mohammed', matric: 'GSU/20/ENV/0142', dept: 'Environmental Management', lvl: '200L' };
    push('signup', { step: 2 });
  });
  await p.waitForTimeout(550);
  await p.locator('#su-mail').fill('amina@gmail.com');
  await p.locator('#su-pw').fill('Campus123!');
  await p.locator('#su-pw').dispatchEvent('input');
  await p.waitForTimeout(200);
  imgs.final['13-signup-step2'] = await snapFinal(p, '13-signup-step2');

  await p.evaluate(() => { S.drafts.su.proof = 'id'; push('signup', { step: 3 }); });
  await p.waitForTimeout(550);
  imgs.final['14-signup-step3'] = await snapFinal(p, '14-signup-step3');

  await p.evaluate(() => { PF.account = 'pending'; savePF(); boot(); });
  await p.waitForTimeout(550);
  imgs.final['16-gate-pending'] = await snapFinal(p, '16-gate-pending');

  await p.evaluate(() => { PF.account = 'rejected'; savePF(); boot(); });
  await p.waitForTimeout(550);
  imgs.final['17-gate-rejected'] = await snapFinal(p, '17-gate-rejected');

  await p.evaluate(() => { PF.account = 'suspended'; savePF(); boot(); });
  await p.waitForTimeout(550);
  imgs.final['18-gate-suspended'] = await snapFinal(p, '18-gate-suspended');

  await ctx.close();
}

/* ================================================================== *
 * 5. GSU CONNECT (CURRENT APP)
 * ================================================================== */
console.log('Capturing GSU Connect (Current App)...');
{
  const BASE = 'http://127.0.0.1:3000';
  await setPersona('student');

  // Welcome, dark, privacy, sign-in states
  {
    const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('gsu_theme', 'light'); localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); } catch {} });
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.waitForTimeout(900);
    imgs.current['01-welcome'] = await snapCurrent(p, '01-welcome');

    await p.evaluate(() => document.documentElement.classList.add('dark'));
    await p.waitForTimeout(450);
    imgs.current['02-welcome-dark'] = await snapCurrent(p, '02-welcome-dark');
    await p.evaluate(() => document.documentElement.classList.remove('dark'));
    await p.waitForTimeout(300);

    await p.locator('[data-sheet="privacy"]').first().click();
    await p.waitForTimeout(800);
    imgs.current['03-legal-privacy'] = await snapCurrent(p, '03-legal-privacy');
    const closeBtn = p.locator('#sheet-privacy button[data-close], [role=dialog] button[aria-label^="Close"], button:has-text("Close")').first();
    if (await closeBtn.count()) await closeBtn.click().catch(() => {});
    await p.waitForTimeout(500);

    await p.getByRole('button', { name: 'Sign in' }).click();
    await p.waitForTimeout(700);
    imgs.current['04-signin-empty'] = await snapCurrent(p, '04-signin-empty');

    await p.locator('#idNumber').fill('UG25/QAT/9101');
    await p.locator('#password').fill('Campus123');
    const showPw = p.getByRole('button', { name: /Show password/i }).first();
    if (await showPw.count()) await showPw.click().catch(() => {});
    await p.waitForTimeout(300);
    imgs.current['05-signin-filled'] = await snapCurrent(p, '05-signin-filled');

    await p.locator('#idNumber').fill('');
    await p.locator('#password').click();
    await p.waitForTimeout(600);
    imgs.current['06-signin-validation'] = await snapCurrent(p, '06-signin-validation');

    let holdFirst = true;
    await p.route('**/auth/v1/token**', async (route) => {
      if (holdFirst) { holdFirst = false; await new Promise((r) => setTimeout(r, 2400)); }
      await route.continue().catch(() => {});
    });
    await p.locator('#idNumber').fill('UG25/QAT/9999');
    await p.locator('#password').fill('WrongPass1');
    await p.locator('form button[type=submit]').click();
    await p.waitForTimeout(900);
    imgs.current['07-signin-busy'] = await snapCurrent(p, '07-signin-busy');
    await p.waitForTimeout(2600);
    imgs.current['08-signin-error'] = await snapCurrent(p, '08-signin-error');

    await ctx.close();
  }

  // Forgot password
  {
    const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('gsu_theme', 'light'); } catch {} });
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Sign in' }).click();
    await p.waitForTimeout(700);
    await p.getByRole('button', { name: 'Forgot password?' }).first().click();
    await p.waitForTimeout(800);
    imgs.current['09-forgot'] = await snapCurrent(p, '09-forgot');

    await p.locator('#forgotIdentifier').fill('UG25/QAT/9101');
    await p.locator('form button[type=submit]').first().click();
    await p.waitForTimeout(2000);
    imgs.current['10-forgot-sent'] = await snapCurrent(p, '10-forgot-sent');
    await ctx.close();
  }

  // Sign up steps 1..3 + completion
  {
    const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('gsu_theme', 'light'); localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); } catch {} });
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Create account' }).first().click();
    await p.waitForTimeout(800);
    await p.getByRole('button', { name: 'Staff', exact: true }).first().click().catch(() => {});
    await p.waitForTimeout(500);
    imgs.current['12-signup-step1-staff'] = await snapCurrent(p, '12-signup-step1-staff');

    await p.getByRole('button', { name: 'Student', exact: true }).first().click().catch(() => {});
    await p.waitForTimeout(400);
    await p.locator('#fullName').fill('Amina Bello Musa');
    await p.locator('#idNumber').fill('UG25/QAT/9101');
    const picker = p.locator('#department-picker');
    if (await picker.count()) {
      await picker.click();
      await p.waitForTimeout(500);
      await p.locator('[role=option]').first().click().catch(() => {});
      await p.waitForTimeout(400);
    }
    await p.locator('#student-level-group .chip').filter({ hasText: '200' }).first().click().catch(() => {});
    await p.waitForTimeout(400);
    imgs.current['11-signup-step1-student'] = await snapCurrent(p, '11-signup-step1-student');

    await p.getByRole('button', { name: 'Continue', exact: true }).first().click();
    await p.waitForTimeout(800);
    await p.locator('#email').fill('amina.bello@gmail.com').catch(() => {});
    await p.locator('#password').fill('Campus123!').catch(() => {});
    const cbs = p.locator('[role=checkbox]');
    if ((await cbs.count()) >= 2) {
      await cbs.nth(0).click();
      await cbs.nth(1).click();
    }
    await p.waitForTimeout(400);
    imgs.current['13-signup-step2'] = await snapCurrent(p, '13-signup-step2');

    await p.getByRole('button', { name: 'Create account', exact: true }).first().click();
    await p.waitForTimeout(1000);
    imgs.current['14-signup-step3'] = await snapCurrent(p, '14-signup-step3');

    await setPersona('pending');
    const skipBtn = p.getByRole('button', { name: /Submit without proof|Skip for now/i }).first();
    await skipBtn.click().catch(() => {});
    await p.waitForTimeout(3500);
    imgs.current['15-signup-complete'] = await snapCurrent(p, '15-signup-complete');
    await setPersona('student');
    await ctx.close();
  }

  // Gates: pending, rejected, suspended
  for (const [persona, id] of [['pending', '16-gate-pending'], ['rejected', '17-gate-rejected'], ['suspended', '18-gate-suspended']]) {
    await setPersona(persona);
    const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.addInitScript(() => { try { localStorage.setItem('gsu_theme', 'light'); localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); } catch {} });
    await p.goto(BASE, { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Sign in' }).click();
    await p.locator('#idNumber').fill('UG25/QAT/9101');
    await p.locator('#password').fill('Campus123');
    await p.locator('form button[type=submit]').click();
    await p.waitForTimeout(4000);
    imgs.current[id] = await snapCurrent(p, id);
    await ctx.close();
  }
  await setPersona('student');
}

await browser.close();

// Build Batch 1 manifest with structured side-by-side differences
const manifest = {
  batchId: 'batch1',
  batchLabel: 'Batch 1 of 5',
  batchTitle: 'Entry, Authentication & Account Verification Gates',
  batchDescription: 'Side-by-side comparison of signed-out onboarding, legal sheets, sign-in states, password recovery, 3-step account creation, and pending/rejected/suspended gates.',
  rows: [
    {
      id: '01-welcome',
      title: 'Welcome / Landing Screen',
      diffSummary: 'Visual hierarchy & entry CTAs shift from card collage (Orig B / Refined) to floating glass notices + dual doors (Orig A / Final / Current).',
      summary: 'First screen a signed-out student sees. Compares branding, disclaimer placement, and entry buttons.',
      cells: {
        origA: { status: 'ok', badge: 'Floating cards', image: imgs.origA['01-welcome'], title: 'GSU Connect + 3 glass floats', note: 'Green campus badge + 3 floating glass preview cards. Primary CTA: Create account; secondary: Sign in.' },
        origB: { status: 'diff', badge: 'Photo collage', image: imgs.origB['01-welcome'], title: 'Photo cards + live count', note: '3 tilted photo cards + "3,204 students online" pill. CTAs: "Continue with matric number" & "I’m staff or an alumnus" (no separate Sign up).' },
        refined: { status: 'diff', badge: 'Gradient cards', image: imgs.refined['01-welcome'], title: 'Gradient floats + 1,204 online', note: 'Colored gradient cards (no photos) + "1,204 students online". Reintroduces "Create an account" button.' },
        final: { status: 'diff', badge: 'Avatars + icon', image: imgs.final['01-welcome'], title: 'Refined floats + classmate faces', note: 'Combines floating glass cards, app icon, overlapping classmate avatars, and clickable Terms/Privacy links.' },
        current: { status: 'ok', badge: 'Live app', image: imgs.current['01-welcome'], title: 'GSU Connect Welcome', note: 'Production welcome screen with campus previews, Create account / Sign in, and in-app legal links.' },
      },
    },
    {
      id: '02-welcome-dark',
      title: 'Welcome · Dark Theme',
      diffSummary: 'Original B has no pre-login dark toggle; Original A, Refined, Final, and Current App support dark welcome surfaces.',
      summary: 'Dark theme rendering on the signed-out Welcome screen.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['02-welcome-dark'], title: 'Dark wash', note: 'Deep forest-black canvas with dark translucent glass cards.' },
        origB: { status: 'missing', note: 'No dark mode toggle on the Welcome screen (dark theme toggle only appears inside Profile after sign-in).' },
        refined: { status: 'ok', image: imgs.refined['02-welcome-dark'], title: 'Dark canvas', note: 'Dark background with glowing gradient cards and glass pill.' },
        final: { status: 'ok', image: imgs.final['02-welcome-dark'], title: 'Dark Liquid Glass', note: 'Dark #070A08 canvas with luminous dark-glass notification cards.' },
        current: { status: 'ok', image: imgs.current['02-welcome-dark'], title: 'Dark Welcome', note: 'Production dark theme applied via html.dark token set.' },
      },
    },
    {
      id: '03-legal-privacy',
      title: 'Legal / Privacy Policy Sheet',
      diffSummary: 'Original B & Refined have non-interactive footer text; Original A, Final & Current App open in-app sheets.',
      summary: 'Tapping Privacy Policy / Terms on the Welcome screen before signing up.',
      cells: {
        origA: { status: 'ok', badge: 'Combined sheet', image: imgs.origA['03-legal-privacy'], title: 'Terms & Privacy sheet', note: 'Opens a combined legal bottom sheet over Welcome.' },
        origB: { status: 'missing', note: 'Footer text ("Who runs this · Privacy · Help") is static non-clickable text.' },
        refined: { status: 'missing', note: 'Footer links ("Who runs this · Privacy · Help") are styled bold spans with no click handler.' },
        final: { status: 'diff', badge: 'Dedicated sheet', image: imgs.final['03-legal-privacy'], title: 'Privacy Policy sheet', note: 'Dedicated Privacy Policy sheet (separate from Terms) with clear retention & moderation disclosures.' },
        current: { status: 'ok', badge: 'Dedicated sheet', image: imgs.current['03-legal-privacy'], title: 'Privacy Policy modal', note: 'In-app Privacy Policy sheet accessible prior to registration.' },
      },
    },
    {
      id: '04-signin-empty',
      title: 'Sign In · Default Form',
      diffSummary: 'Original A includes a Face ID button; Original B has a pre-typed format hint; Final adds a prototype shortcuts card.',
      summary: 'Initial empty state of the Sign In screen.',
      cells: {
        origA: { status: 'diff', badge: '+ Face ID', image: imgs.origA['04-signin-empty'], title: 'Sign in + Face ID', note: 'Grouped inset ID + Password fields, Forgot password?, Sign in CTA, and "Sign in with Face ID".' },
        origB: { status: 'diff', badge: 'Pre-filled hint', image: imgs.origB['04-signin-empty'], title: 'Welcome back', note: 'Only Matric number + Password; shows "Looks right. Example: 22/CS/0412" helper under input.' },
        refined: { status: 'ok', image: imgs.refined['04-signin-empty'], title: 'Welcome back', note: 'Separate rounded cards for Matric/Staff ID and Password, Forgot password?, and tip note.' },
        final: { status: 'ok', image: imgs.final['04-signin-empty'], title: 'Sign in (grouped inset)', note: 'iOS grouped inset fields (#si-id / #si-pw), right-aligned Forgot password?, plus prototype shortcuts box.' },
        current: { status: 'ok', image: imgs.current['04-signin-empty'], title: 'Live Sign in', note: 'Production sign-in form accepting matric number, staff ID, or verified email.' },
      },
    },
    {
      id: '05-signin-filled',
      title: 'Sign In · Filled + Show Password',
      diffSummary: 'All 5 builds include an eye icon to toggle password visibility while typing.',
      summary: 'Form filled with credentials and password visibility toggled ON.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['05-signin-filled'], title: 'Password revealed', note: 'Eye-off icon active, plaintext password visible inside grouped row.' },
        origB: { status: 'ok', image: imgs.origB['05-signin-filled'], title: 'Password revealed', note: 'Eye toggle reveals password in rounded surface field.' },
        refined: { status: 'ok', image: imgs.refined['05-signin-filled'], title: 'Password revealed', note: 'Password revealed; 8+ char password ready to submit.' },
        final: { status: 'ok', image: imgs.final['05-signin-filled'], title: 'Password revealed', note: 'Floating field label stays visible above entered text with eye-off toggle.' },
        current: { status: 'ok', image: imgs.current['05-signin-filled'], title: 'Password revealed', note: 'Password visible with production field styling.' },
      },
    },
    {
      id: '06-signin-validation',
      title: 'Sign In · Field Validation (Empty ID)',
      diffSummary: 'Original B skips validation completely; Original A, Refined, Final & Current flag empty fields inline.',
      summary: 'Behavior when submitting or blurring with an empty identifier field.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['06-signin-validation'], title: 'Red field + helper', note: 'Highlights ID row in red and prints "Enter your matric number, staff ID or email."' },
        origB: { status: 'missing', note: 'No validation check — tapping Sign in with empty fields immediately enters the "Checking you in…" screen.' },
        refined: { status: 'ok', image: imgs.refined['06-signin-validation'], title: 'Blur validation', note: 'Red inset ring and inline red helper under ID input on blur.' },
        final: { status: 'ok', image: imgs.final['06-signin-validation'], title: 'Shake + red border', note: 'Shakes the grouped inset card, turns ID row red, and shows error message below.' },
        current: { status: 'ok', image: imgs.current['06-signin-validation'], title: 'Inline validation', note: 'Displays inline validation error immediately when identifier is left empty.' },
      },
    },
    {
      id: '07-signin-busy',
      title: 'Sign In · Submitting / Busy State',
      diffSummary: 'Original B navigates to a full-screen "Checking you in…" view; the other 4 keep the user on the form with a busy button.',
      summary: 'Feedback while credentials are being verified.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['07-signin-busy'], title: 'Busy CTA', note: 'Button switches to muted busy style reading "Signing in…".' },
        origB: { status: 'diff', badge: 'Full-screen step', image: imgs.origB['07-signin-busy'], title: 'Checking you in…', note: 'Replaces the form with a dedicated progress-bar screen ("Confirming your student status…").' },
        refined: { status: 'ok', image: imgs.refined['07-signin-busy'], title: 'Button spinner', note: 'Button enters busy state with "Signing in…" label.' },
        final: { status: 'ok', image: imgs.final['07-signin-busy'], title: 'Spinner + disabled CTA', note: 'Button embeds an animated SVG spinner beside "Signing in".' },
        current: { status: 'ok', image: imgs.current['07-signin-busy'], title: 'Production busy CTA', note: 'Submit button disables and shows loading indicator until auth endpoint responds.' },
      },
    },
    {
      id: '08-signin-error',
      title: 'Sign In · Wrong Credentials Error',
      diffSummary: 'Original B never errors; Final & Current render a banner card while Original A & Refined use inline red text.',
      summary: 'Error feedback when password/ID is rejected.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['08-signin-error'], title: 'Shake + inline error', note: 'Group shakes and shows red error text below fields.' },
        origB: { status: 'missing', note: 'No wrong-credentials error state; any submission transitions into Pulse after 1.4s.' },
        refined: { status: 'ok', image: imgs.refined['08-signin-error'], title: 'Soft red alert pill', note: 'Tinted red box with alert icon above Sign in button.' },
        final: { status: 'diff', badge: 'Error banner', image: imgs.final['08-signin-error'], title: 'Red banner + both fields', note: 'Highlights both fields red, shakes card, and adds generic anti-enumeration error banner.' },
        current: { status: 'ok', image: imgs.current['08-signin-error'], title: 'Generic auth error', note: 'Vague error preventing account enumeration ("wrong password, unknown ID, or unverified email").' },
      },
    },
    {
      id: '09-forgot',
      title: 'Forgot Password',
      diffSummary: 'Original B’s "Forgot password?" button has no click handler; all other 4 have dedicated reset screens.',
      summary: 'Starting password recovery from Sign in.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['09-forgot'], title: 'Reset password', note: 'Single ID input + "Send reset link" CTA; mentions 1-hour expiry.' },
        origB: { status: 'missing', note: '"Forgot password?" button renders on Sign in but has no onClick handler.' },
        refined: { status: 'ok', image: imgs.refined['09-forgot'], title: 'Reset password', note: 'Reuses Sign in screen layout with password field hidden.' },
        final: { status: 'ok', image: imgs.final['09-forgot'], title: 'Forgot password', note: 'Grouped inset ID input + "Send reset link"; specifies recovery email.' },
        current: { status: 'ok', image: imgs.current['09-forgot'], title: 'Forgot password', note: 'Production password-reset request screen (#forgotIdentifier).' },
      },
    },
    {
      id: '10-forgot-sent',
      title: 'Forgot Password · Reset Link Sent',
      diffSummary: 'Original A & Final show a dedicated confirmation card/icon; Refined swaps text in place; Current shows live confirmation.',
      summary: 'Post-submission confirmation screen for password reset.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['10-forgot-sent'], title: 'Check your inbox', note: 'Large mail icon empty-state view + "Back to sign in" button.' },
        origB: { status: 'missing', note: 'No password reset flow implemented.' },
        refined: { status: 'ok', image: imgs.refined['10-forgot-sent'], title: 'Check your inbox', note: 'Minimal confirmation message + "Back to sign in" secondary button.' },
        final: { status: 'diff', badge: 'Masked email', image: imgs.final['10-forgot-sent'], title: 'Check your inbox card', note: 'Shows masked recovery address (a•••@gmail.com), 30-min expiry, "Open Mail", and "Back to sign in".' },
        current: { status: 'ok', image: imgs.current['10-forgot-sent'], title: 'Reset confirmation', note: 'Live confirmation state after submitting forgot-password request.' },
      },
    },
    {
      id: '11-signup-step1-student',
      title: 'Create Account · Step 1 (Student)',
      diffSummary: 'Major structural shift: Original A starts with Proof; Refined skips Student/Staff split; Final & Current start with Details + Student/Staff.',
      summary: 'First step of the 3-step registration wizard for students.',
      cells: {
        origA: { status: 'diff', badge: 'Proof first', image: imgs.origA['11-signup-step1-student'], title: 'Step 1: Verification proof', note: 'Starts with Student/Staff segment + ID card / Admission letter / Vouch + file dropzone.' },
        origB: { status: 'missing', note: 'No Create account flow in Original B (Welcome routes directly to Sign in).' },
        refined: { status: 'diff', badge: 'No role split', image: imgs.refined['11-signup-step1-student'], title: 'Step 1: How will we verify you?', note: 'Simple 3-row picker (ID card, Admission letter, Colleague vouch); tapping a row advances.' },
        final: { status: 'ok', badge: 'Details first', image: imgs.final['11-signup-step1-student'], title: 'Step 1: Your details', note: 'Student/Staff segment, Full name, Matric, searchable Department sheet trigger, and Level chips.' },
        current: { status: 'ok', badge: 'Details + Role', image: imgs.current['11-signup-step1-student'], title: 'Step 1: Student details', note: 'Role path (Student vs Staff) followed by full name, matric number, department picker, and level.' },
      },
    },
    {
      id: '12-signup-step1-staff',
      title: 'Create Account · Step 1 (Staff)',
      diffSummary: 'Original A, Final, and Current App differentiate Staff onboarding; Refined has no Staff option in Sign up.',
      summary: 'Staff / Lecturer path during registration step 1.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['12-signup-step1-staff'], title: 'Staff verification', note: 'Switches proof options to "GSU staff email (@gsu.edu.ng)" or "Colleague vouch".' },
        origB: { status: 'missing', note: '"I’m staff or an alumnus" on Welcome opens the same matric Sign in form.' },
        refined: { status: 'missing', note: 'Sign up Step 1 has no Student vs. Staff role selector.' },
        final: { status: 'ok', image: imgs.final['12-signup-step1-staff'], title: 'Staff details', note: 'Toggles Step 1 role segment to Staff.' },
        current: { status: 'ok', image: imgs.current['12-signup-step1-staff'], title: 'Staff path (Step 1)', note: 'Student / Staff segmented pill switches Step 1 to Staff ID and Department or office.' },
      },
    },
    {
      id: '13-signup-step2',
      title: 'Create Account · Step 2',
      diffSummary: 'Original A & Refined put personal details in Step 2; Final & Current put recovery email, password strength, and consent checkboxes in Step 2.',
      summary: 'Second step of registration across the builds.',
      cells: {
        origA: { status: 'diff', badge: 'Details in step 2', image: imgs.origA['13-signup-step2'], title: 'Step 2: Your details', note: 'Full name, Matric no., Department <select>, and Level segmented control.' },
        origB: { status: 'missing', note: 'No Create account wizard.' },
        refined: { status: 'diff', badge: 'Details in step 2', image: imgs.refined['13-signup-step2'], title: 'Step 2: Your details', note: 'Pre-filled sample inputs for Name, Matric, Department, and Level.' },
        final: { status: 'ok', badge: 'Security in step 2', image: imgs.final['13-signup-step2'], title: 'Step 2: Secure your account', note: 'Recovery email, password with 4-bar strength meter, and 2 required consent checkboxes.' },
        current: { status: 'ok', badge: 'Security in step 2', image: imgs.current['13-signup-step2'], title: 'Step 2: Secure your account', note: 'Recovery email, password with 4-bar strength meter, and 2 required 18+ / Terms consent checkboxes.' },
      },
    },
    {
      id: '14-signup-step3',
      title: 'Create Account · Step 3',
      diffSummary: 'Original A ends with security; Refined ends with summary review; Final & Current end with skippable proof.',
      summary: 'Final step of registration before submission.',
      cells: {
        origA: { status: 'diff', badge: 'Security step', image: imgs.origA['14-signup-step3'], title: 'Step 3: Secure it', note: 'Recovery email, password + 4-bar strength meter, and single Terms toggle.' },
        origB: { status: 'missing', note: 'No Create account wizard.' },
        refined: { status: 'diff', badge: 'Summary table', image: imgs.refined['14-signup-step3'], title: 'Step 3: Review and submit', note: 'Read-only grouped summary of Name, Matric, Dept, Level, and Proof.' },
        final: { status: 'ok', badge: 'Skippable proof', image: imgs.final['14-signup-step3'], title: 'Step 3: Add proof', note: 'Optional ID card / Admission letter / Colleague vouch with explicit "Skip for now" button.' },
        current: { status: 'ok', badge: 'Skippable proof', image: imgs.current['14-signup-step3'], title: 'Step 3: Add proof', note: 'Optional ID card / Admission letter / Colleague vouch with "Submit without proof" and "Skip for now".' },
      },
    },
    {
      id: '15-signup-complete',
      title: 'Create Account · Post-Submit Transition',
      diffSummary: 'All 4 builds with sign-up transition straight from Step 3 submission into the Pending Review gate (no separate intermediate confirmation card).',
      summary: 'Screen shown immediately after submitting Step 3 of registration.',
      cells: {
        origA: { status: 'missing', note: 'Transitions directly from Step 3 into the Pending Review gate (see row 16).' },
        origB: { status: 'missing', note: 'No sign-up flow.' },
        refined: { status: 'missing', note: 'Submits straight to the Pending gate with a brief toast ("Account created · sent for review").' },
        final: { status: 'missing', note: 'Submits straight to the Pending gate with a confirmation toast (see row 16).' },
        current: { status: 'ok', badge: 'Auto-signs in', image: imgs.current['15-signup-complete'], title: 'Post-submit → In review', note: 'Auto-signs in after Step 3 and opens "Your account is in review" with Account created checked.' },
      },
    },
    {
      id: '16-gate-pending',
      title: 'Verification Gate · Pending Review',
      diffSummary: 'All except Original B provide a Pending gate with a step timeline; Final adds "Ask a classmate to vouch".',
      summary: 'What an unapproved student sees after signing up or signing in.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['16-gate-pending'], title: 'Under review', note: 'Gold card + 3-step timeline + Check status / Correct my details / Sign out.' },
        origB: { status: 'missing', note: 'Not built as an interactive screen in Original B (appears only in Blueprint notes).' },
        refined: { status: 'ok', image: imgs.refined['16-gate-pending'], title: 'Checking your details', note: 'Floating hourglass icon + 4-step checklist + Correct my details / Sign out.' },
        final: { status: 'diff', badge: '+ Vouch CTA', image: imgs.final['16-gate-pending'], title: 'In review + Vouch option', note: '4-step timeline, account summary rows, Edit details, "Ask a classmate to vouch", and Sign out.' },
        current: { status: 'ok', image: imgs.current['16-gate-pending'], title: 'Pending verification', note: 'Live pending gate with status timeline, correction sheet, and sign out.' },
      },
    },
    {
      id: '17-gate-rejected',
      title: 'Verification Gate · Registration Rejected',
      diffSummary: 'Original A includes an inline file replacement dropzone; Refined, Final & Current show reviewer reason + resubmit flow.',
      summary: 'Screen shown when a reviewer rejects a registration.',
      cells: {
        origA: { status: 'diff', badge: '+ Inline upload', image: imgs.origA['17-gate-rejected'], title: 'Not approved + dropzone', note: 'Red reason card, inline file upload dropzone, Resubmit, Correct details, and Sign out.' },
        origB: { status: 'missing', note: 'Not built as an interactive screen in Original B.' },
        refined: { status: 'ok', image: imgs.refined['17-gate-rejected'], title: 'Registration not approved', note: 'Red alert icon, reviewer note in body copy, "Fix and resubmit", and Sign out.' },
        final: { status: 'ok', image: imgs.final['17-gate-rejected'], title: 'Not approved + Appeal', note: 'Dedicated reviewer reason card, account summary, "Correct details and resubmit", and "Appeal".' },
        current: { status: 'ok', image: imgs.current['17-gate-rejected'], title: 'Registration rejected', note: 'Live rejected gate displaying reviewer note and resubmission path.' },
      },
    },
    {
      id: '18-gate-suspended',
      title: 'Verification Gate · Account Suspended',
      diffSummary: 'Original A & Final display the suspension reason & duration/appeal; Refined & Current focus on reason + support contact.',
      summary: 'Screen shown when an account is suspended.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['18-gate-suspended'], title: 'Account suspended', note: 'Grey lock hero, Reason card with end date, "Appeal this decision", and Sign out.' },
        origB: { status: 'missing', note: 'Not built as an interactive screen in Original B.' },
        refined: { status: 'ok', image: imgs.refined['18-gate-suspended'], title: 'Account suspended', note: 'Red ban icon, calm explanation, "Email support", and Sign out.' },
        final: { status: 'ok', image: imgs.final['18-gate-suspended'], title: 'Account suspended', note: 'Grey lock hero, Reason card, account details, "Contact support", and Sign out.' },
        current: { status: 'ok', image: imgs.current['18-gate-suspended'], title: 'Account suspended', note: 'Live suspended gate reading lifecycle RPC with support contact and sign out.' },
      },
    },
  ],
};

await writeFile(path.join(ROOT, 'comparison', 'batch1-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`✓ Saved comparison/batch1-manifest.json (${manifest.rows.length} rows)`);
