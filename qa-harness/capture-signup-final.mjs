/**
 * The last two sign-up states cannot be reached with a signed-in persona:
 *
 *   - "Account created": shown by AuthScreen after the sign-up function answers,
 *     and held there by the app until the card is acknowledged. That needs a
 *     real form submission against the local mock.
 *   - "Suspended": the gate reads the lifecycle RPC, which the mock can serve
 *     for any persona, so it is a plain sign-in.
 *
 * Both write into qa-tour/ and append to its manifest.
 */
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.env.TOUR_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const OUT = process.env.TOUR_OUT || 'qa-tour';
const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT || 54321}`;
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';
const W = Number(process.env.SHOT_W || 430);
const H = Number(process.env.SHOT_H || 900);

const manifestPath = path.join(OUT, 'manifest.json');
const { manifest = [], issues: priorIssues = [], ...envelope } = JSON.parse(await readFile(manifestPath, 'utf8'));
const issues = [...priorIssues];

async function shoot(page, file, chapter, title, description, tags = []) {
  await page.waitForTimeout(400);
  const height = await page.evaluate(() => {
    const root = document.querySelector('.app-shell') || document.body;
    // Auth screens pin an h-[100dvh] column with an inner overflow-y-auto; the
    // shell never grows, so measure the scroll container as well.
    let inner = 0;
    for (const el of document.querySelectorAll('.overflow-y-auto')) {
      inner = Math.max(inner, el.scrollHeight);
    }
    return Math.min(Math.ceil(Math.max(root.scrollHeight, document.body.scrollHeight, inner)), 4000);
  });
  if (height > H + 10) {
    await page.setViewportSize({ width: W, height });
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: path.join(OUT, `${file}.png`), fullPage: false });
  if (height > H + 10) {
    await page.setViewportSize({ width: W, height: H });
    await page.waitForTimeout(300);
  }
  const existing = manifest.findIndex((entry) => entry.file === file);
  if (existing !== -1) manifest.splice(existing, 1);
  manifest.push({ chapter, file, title, description, tags });
  console.log(`   ✓ ${file} — ${title}`);
}

const persona = (p) => fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: p }) });

const browser = await chromium.launch({ executablePath: CHROMIUM, args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'], env: { ...process.env, LD_LIBRARY_PATH: [process.env.LD_LIBRARY_PATH, '/tmp/al2023/lib'].filter(Boolean).join(':') } });

/* ---- Suspended gate ---- */
await persona('suspended');
{
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.waitForTimeout(4500);
  await shoot(page, '02-04-suspended', '2 · Verification gates (pending, rejected, suspended)', 'Account suspended', 'A suspended account sees the reason and the support address, with no way into the workspace.', ['gate']);
  await ctx.close();
}
await persona('student');

/* ---- Account created ---- */
{
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => issues.push(`signup pageerror: ${e.message.slice(0, 160)}`));
  // Suppress the local recovery-email prompt so it cannot cover the completion card.
  await page.addInitScript(() => {
    try { localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now())); } catch {}
  });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Create account' }).first().click();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Student', exact: true }).first().click().catch(() => {});
  await page.getByRole('button', { name: 'Continue' }).first().click();
  await page.waitForTimeout(900);
  await page.locator('#fullName').fill('Amina Bello Musa');
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  const picker = page.locator('#department-picker');
  if (await picker.count()) {
    await picker.click();
    await page.waitForTimeout(600);
    await page.locator('[role=option]').first().click().catch(() => {});
    await page.waitForTimeout(400);
  }
  // The radios are visually hidden; the label is the tap target.
  await page.locator('label').filter({ has: page.locator('input[name=student-level][value="200"]') }).click().catch(async () => {
    await page.getByText('200', { exact: true }).first().click();
  });
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Continue' }).first().click();
  await page.waitForTimeout(900);
  // Step 3: the account itself.
  await page.locator('#email').fill('amina.bello@gmail.com').catch(() => {});
  await page.locator('#phone').fill('08031234567').catch(() => {});
  await page.locator('#password').fill('Campus123').catch(() => {});
  await page.locator('#confirmPassword').fill('Campus123').catch(() => {});
  await page.waitForTimeout(500);
  await shoot(page, '01-17-signup-secure', '1 · Welcome, sign in and account creation', 'Create account · step 2, recovery email and password', 'Step 2 of 3: an outside email for recovery links, a phone number, and the password with its strength meter.', ['signup', 'step 2']);

  // Step 2 continues to the proof and consent step.
  await page.getByRole('button', { name: 'Continue' }).first().click().catch(() => {});
  await page.waitForTimeout(1200);
  // The consent step links out to the Terms sheet: a plain-HTML overlay in
  // index.html that works before React mounts. Open it for real.
  const termsLink = page.locator('a[data-sheet="terms"]').first();
  if (await termsLink.count()) {
    await termsLink.click({ force: true }).catch(() => {});
    await page.waitForTimeout(600);
    await shoot(page, '01-19-terms', '1 · Welcome, sign in and account creation', 'Terms of Use', 'The Terms of Use are readable in-app before consent, including the statement that this is an independent, student-built service.', ['legal']);
    await page.locator('#sheet-terms button[data-close]').first().click().catch(() => {});
    await page.waitForTimeout(500);
  } else {
    issues.push('signup: Terms of Use link not found on the consent step');
  }
  // Both consent boxes are required; no date of birth is asked.
  await page.getByText('I am 18 or older', { exact: true }).click().catch(() => {});
  await page.waitForTimeout(300);
  // "I agree to the Terms of Use…" also contains links, so a click on the text
  // may open the sheet instead of ticking the box. Click the checkbox itself.
  const consentBoxes = page.locator('input[type=checkbox]');
  if (await consentBoxes.count() > 1) {
    await consentBoxes.nth(1).check({ force: true }).catch(() => {});
  }
  await page.waitForTimeout(300);
  for (const link of ['GSU Connect Terms of Use', 'Privacy Policy']) {
    const sheet = page.getByText(link, { exact: false });
    if (await sheet.count() && await sheet.first().isVisible()) {
      await page.getByRole('button', { name: 'Close', exact: true }).first().click().catch(() => {});
      await page.waitForTimeout(500);
    }
  }
  await page.waitForTimeout(400);
  if (await page.getByRole('button', { name: 'Close', exact: true }).count()) {
    await page.getByRole('button', { name: 'Close', exact: true }).first().click().catch(() => {});
    await page.waitForTimeout(500);
  }
  await shoot(page, '01-18-signup-proof-consent', '1 · Welcome, sign in and account creation', 'Create account · step 3, proof and consent', 'The last step can be skipped: proof can be added later from the status screen. Both consent boxes must be ticked, and the page explains why.', ['signup', 'step 3']);
  const create = page.getByRole('button', { name: /Create account and add proof later|Create account|Create my account/i }).first();
  await create.click().catch(() => {});
  await page.waitForTimeout(3000);
  await page.waitForTimeout(3500);
  const created = await page.evaluate(() => document.body.innerText.includes('Sign in to continue'));
  if (created) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await shoot(page, '01-20-signup-created', '1 · Welcome, sign in and account creation', 'Account created', 'The completion card: proof attached (or not), what happens next, and one way forward — sign in to track the review.', ['signup', 'state']);
  } else {
    issues.push('signup: completion card did not appear');
    await page.screenshot({ path: path.join(OUT, '_debug-signup.png'), fullPage: false });
  }
  await ctx.close();
}

await writeFile(manifestPath, JSON.stringify({ ...envelope, manifest, issues }, null, 2));
await browser.close();
console.log(`\nmanifest now holds ${manifest.length} screenshots`);
