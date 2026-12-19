/**
 * Batch 2 — 5-Way Comparison Capture:
 *   Pulse Feed, Moments, Whispers & Post Interactions
 *
 * Captures 20 scenarios across:
 *   1. Original A (http://127.0.0.1:4101/original-a.html)
 *   2. Original B (http://127.0.0.1:4101/original-b.html)
 *   3. Refined    (http://127.0.0.1:4102/)
 *   4. Final      (http://127.0.0.1:4103/?app=native#app)
 *   5. GSU Connect Current App (http://127.0.0.1:3000/)
 */
import { chromium } from '/tmp/browser-tools/node_modules/playwright-core/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'comparison', 'shots', 'batch2');
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';
const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT || 54321}`;

const VERSIONS = ['origA', 'origB', 'refined', 'final', 'current'];
for (const v of VERSIONS) await mkdir(path.join(OUT, v), { recursive: true });

async function snap(locatorOrPage, version, id) {
  const rel = `shots/batch2/${version}/${id}.jpg`;
  const abs = path.join(OUT, version, `${id}.jpg`);
  await locatorOrPage.screenshot({ path: abs, type: 'jpeg', quality: 88 });
  return rel;
}

async function setPersona(persona) {
  await fetch(`${MOCK}/__persona`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ persona }),
  });
}

async function longPress(page, locator, ms = 560) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  if (!box) throw new Error('longPress: no boundingBox');
  const x = box.x + box.width * 0.45;
  const y = box.y + Math.min(box.height * 0.35, 60);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

const imgs = { origA: {}, origB: {}, refined: {}, final: {}, current: {} };

const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

/* ================================================================== *
 * 1. ORIGINAL A
 * ================================================================== */
console.log('Capturing Original A...');
{
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4101/original-a.html', { waitUntil: 'load' });
  await p.waitForTimeout(700);
  await p.evaluate(() => { st.account = 'approved'; applyAccount(); });
  await p.waitForTimeout(500);
  const ph = p.locator('#phone');

  imgs.origA['01-pulse-foryou'] = await snap(ph, 'origA', '01-pulse-foryou');

  // Dark mode
  await p.evaluate(() => { st.theme = 'dark'; applyCfg(); rerender(); });
  await p.waitForTimeout(350);
  imgs.origA['02-pulse-foryou-dark'] = await snap(ph, 'origA', '02-pulse-foryou-dark');
  await p.evaluate(() => { st.theme = 'light'; applyCfg(); rerender(); });
  await p.waitForTimeout(300);

  // My dept
  await ph.getByRole('button', { name: 'My dept', exact: true }).click();
  await p.waitForTimeout(350);
  imgs.origA['03-pulse-mydept'] = await snap(ph, 'origA', '03-pulse-mydept');

  // Whispers
  await ph.getByRole('button', { name: 'Whispers', exact: true }).click();
  await p.waitForTimeout(350);
  imgs.origA['04-pulse-whispers'] = await snap(ph, 'origA', '04-pulse-whispers');

  // Whisper composer
  await ph.locator('.compose').click();
  await p.waitForTimeout(450);
  imgs.origA['05-whisper-composer'] = await snap(ph, 'origA', '05-whisper-composer');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(350);

  // Back to For you
  await ph.getByRole('button', { name: 'For you', exact: true }).click();
  await p.waitForTimeout(350);

  // Moments viewer slide 1 & slide 2
  await ph.locator('[data-act="moment:1"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['06-moments-viewer-slide1'] = await snap(ph, 'origA', '06-moments-viewer-slide1');
  await ph.locator('[data-act="mvNext"]').first().click();
  await p.waitForTimeout(350);
  await ph.locator('[data-act="mvHeart"]').first().click().catch(() => {});
  await p.waitForTimeout(250);
  imgs.origA['07-moments-viewer-slide2'] = await snap(ph, 'origA', '07-moments-viewer-slide2');
  await ph.locator('[data-act="mvClose"]').first().click().catch(() => {});
  await p.waitForTimeout(2100);

  // Camera to Moment + preview
  await ph.locator('[data-act="momentAdd"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['08-moments-camera'] = await snap(ph, 'origA', '08-moments-camera');
  await ph.locator('[data-act="camShot"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['09-moments-camera-preview'] = await snap(ph, 'origA', '09-moments-camera-preview');
  await ph.locator('[data-act="camShare"]').first().click().catch(async () => {
    await p.evaluate(() => { try { closeCover(); } catch {} });
  });
  await p.evaluate(() => { try { closeCover(); } catch {} });
  await p.waitForTimeout(450);

  // Post composer + submit
  await ph.locator('.compose').first().click();
  await p.waitForTimeout(450);
  await ph.locator('textarea').first().fill('Second floor reading room stays open till 10pm tonight.');
  await p.waitForTimeout(250);
  imgs.origA['10-post-composer-text'] = await snap(ph, 'origA', '10-post-composer-text');
  await ph.locator('[data-act="submit:post"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['11-post-composer-submitted'] = await snap(ph, 'origA', '11-post-composer-submitted');

  // Poll before & after vote
  const pollEl = ph.locator('.poll').first();
  await pollEl.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  imgs.origA['12-poll-before-vote'] = await snap(ph, 'origA', '12-poll-before-vote');
  await pollEl.locator('button.opt').first().click();
  await p.waitForTimeout(350);
  imgs.origA['13-poll-after-vote'] = await snap(ph, 'origA', '13-poll-after-vote');

  // Event RSVP
  const rsvpBtn = ph.locator('[data-act^="rsvp:"]').first();
  if (await rsvpBtn.count()) {
    await rsvpBtn.scrollIntoViewIfNeeded();
    await rsvpBtn.click();
    await p.waitForTimeout(350);
    imgs.origA['14-event-rsvp'] = await snap(ph, 'origA', '14-event-rsvp');
  }

  // Double-tap / heart photo post
  const media = ph.locator('.post .media').first();
  await media.scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  await media.dblclick();
  await p.waitForTimeout(220);
  imgs.origA['15-post-like-doubletap'] = await snap(ph, 'origA', '15-post-like-doubletap');
  await p.waitForTimeout(500);

  // Overflow / Long-press post menu
  await ph.locator('[data-act^="menu:post:"]').first().click();
  await p.waitForTimeout(400);
  imgs.origA['16-post-longpress-menu'] = await snap(ph, 'origA', '16-post-longpress-menu');
  await ph.evaluate(() => { closeMenu(); });
  await p.waitForTimeout(250);

  // Share sheet
  await ph.locator('[data-sheet^="share"]').first().click();
  await p.waitForTimeout(400);
  imgs.origA['19-post-share-sheet'] = await snap(ph, 'origA', '19-post-share-sheet');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(300);

  // Report sheet via menu (on a non-own post so Report appears)
  await ph.locator('[data-act^="menu:post:"]').nth(1).click();
  await p.waitForTimeout(300);
  const repMenu = ph.getByRole('button', { name: 'Report', exact: true }).first();
  if (await repMenu.count()) await repMenu.click();
  else await p.evaluate(() => { openSheet('report'); });
  await p.waitForTimeout(400);
  imgs.origA['20-post-report-sheet'] = await snap(ph, 'origA', '20-post-report-sheet');
  await p.evaluate(() => { closeMenu(); closeSheet(true); });
  await p.waitForTimeout(350);

  // Post detail & reply
  await ph.locator('[data-go^="post:"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['17-post-detail-thread'] = await snap(ph, 'origA', '17-post-detail-thread');
  await ph.locator('input[data-bind^="cmt_"]').first().fill('Count me in for 7pm!');
  await ph.locator('[data-act^="comment:"]').first().click();
  await p.waitForTimeout(400);
  imgs.origA['18-post-reply-sent'] = await snap(ph, 'origA', '18-post-reply-sent');

  await ctx.close();
}

/* ================================================================== *
 * 2. ORIGINAL B
 * ================================================================== */
console.log('Capturing Original B...');
{
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4101/original-b.html', { waitUntil: 'load' });
  await p.waitForTimeout(700);
  await p.locator('aside').getByRole('button', { name: 'Pulse', exact: true }).first().click();
  await p.waitForTimeout(500);
  const ph = p.locator('[class*="rounded-[52px]"]').first();

  imgs.origB['01-pulse-foryou'] = await snap(ph, 'origB', '01-pulse-foryou');

  // Dark mode via aside -> Profile & settings -> Dark appearance -> aside -> Pulse
  await p.locator('aside').getByRole('button', { name: 'Profile & settings', exact: true }).first().click();
  await p.waitForTimeout(450);
  await ph.locator('button[aria-label="Dark appearance"]').first().click();
  await p.waitForTimeout(350);
  await p.locator('aside').getByRole('button', { name: 'Pulse', exact: true }).first().click();
  await p.waitForTimeout(450);
  imgs.origB['02-pulse-foryou-dark'] = await snap(ph, 'origB', '02-pulse-foryou-dark');
  // Toggle back to light
  await p.locator('aside').getByRole('button', { name: 'Profile & settings', exact: true }).first().click();
  await p.waitForTimeout(350);
  await ph.locator('button[aria-label="Dark appearance"]').first().click();
  await p.waitForTimeout(300);
  await p.locator('aside').getByRole('button', { name: 'Pulse', exact: true }).first().click();
  await p.waitForTimeout(450);

  // My dept
  await ph.locator('button:has-text("My dept")').first().click();
  await p.waitForTimeout(350);
  imgs.origB['03-pulse-mydept'] = await snap(ph, 'origB', '03-pulse-mydept');

  // Whispers
  await ph.locator('button:has-text("Whispers")').first().click();
  await p.waitForTimeout(350);
  imgs.origB['04-pulse-whispers'] = await snap(ph, 'origB', '04-pulse-whispers');

  // Whisper composer
  await ph.locator('button:has-text("Whisper something")').first().click();
  await p.waitForTimeout(450);
  imgs.origB['05-whisper-composer'] = await snap(ph, 'origB', '05-whisper-composer');
  await ph.locator('button:has-text("Cancel")').first().click();
  await p.waitForTimeout(350);

  // Back to For you
  await ph.locator('button:has-text("For you")').first().click();
  await p.waitForTimeout(350);

  // Moments viewer slide 1 & slide 2
  await ph.locator('button[aria-label*="\'s moment"]').first().click();
  await p.waitForTimeout(450);
  imgs.origB['06-moments-viewer-slide1'] = await snap(ph, 'origB', '06-moments-viewer-slide1');
  await ph.locator('button[aria-label="Next"]').first().click();
  await p.waitForTimeout(350);
  await ph.locator('button[aria-label="Like"]').first().click().catch(() => {});
  await p.waitForTimeout(200);
  imgs.origB['07-moments-viewer-slide2'] = await snap(ph, 'origB', '07-moments-viewer-slide2');
  await ph.locator('button[aria-label="Close"]').first().click().catch(() => {});
  await p.waitForTimeout(350);

  // Create -> Moment (opens New moment text/color sheet in Orig B)
  await ph.locator('button[aria-label="Create"]').first().click();
  await p.waitForTimeout(400);
  await ph.locator('.z-40 button:has-text("Moment")').first().click();
  await p.waitForTimeout(450);
  imgs.origB['08-moments-camera'] = await snap(ph, 'origB', '08-moments-camera');
  await ph.locator('button:has-text("Cancel")').first().click();
  await p.waitForTimeout(350);

  // Post composer via Create dock -> Post
  await ph.locator('button[aria-label="Create"]').first().click();
  await p.waitForTimeout(400);
  await ph.locator('.z-40 button:has-text("Post")').first().click();
  await p.waitForTimeout(450);
  await ph.locator('textarea').first().fill('Second floor reading room stays open till 10pm tonight.');
  await p.waitForTimeout(250);
  imgs.origB['10-post-composer-text'] = await snap(ph, 'origB', '10-post-composer-text');
  await ph.locator('.z-40 button:has-text("Post")').last().click();
  await p.waitForTimeout(450);
  imgs.origB['11-post-composer-submitted'] = await snap(ph, 'origB', '11-post-composer-submitted');

  // Poll before & after vote
  const pollOption = ph.locator('button:has-text("Friday evening")').first();
  await pollOption.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  imgs.origB['12-poll-before-vote'] = await snap(ph, 'origB', '12-poll-before-vote');
  await pollOption.click();
  await p.waitForTimeout(450);
  imgs.origB['13-poll-after-vote'] = await snap(ph, 'origB', '13-poll-after-vote');

  // Event RSVP ("I’m going")
  const goingBtn = ph.locator('button:has-text("going")').first();
  if (await goingBtn.count()) {
    await goingBtn.scrollIntoViewIfNeeded();
    await goingBtn.click();
    await p.waitForTimeout(350);
    imgs.origB['14-event-rsvp'] = await snap(ph, 'origB', '14-event-rsvp');
  }

  // Double-tap / heart photo post
  const photo = ph.locator('img[class*="aspect-[4/3]"]').first();
  await photo.scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  await photo.dblclick();
  await p.waitForTimeout(220);
  imgs.origB['15-post-like-doubletap'] = await snap(ph, 'origB', '15-post-like-doubletap');
  await p.waitForTimeout(500);

  // Comments sheet & reply
  await ph.locator('button[aria-label="Comments"]').first().click();
  await p.waitForTimeout(450);
  imgs.origB['17-post-detail-thread'] = await snap(ph, 'origB', '17-post-detail-thread');
  const cInp = ph.locator('input').last();
  await cInp.fill('Count me in for 7pm!');
  await cInp.press('Enter');
  await p.waitForTimeout(400);
  imgs.origB['18-post-reply-sent'] = await snap(ph, 'origB', '18-post-reply-sent');

  await ctx.close();
}

/* ================================================================== *
 * 3. REFINED
 * ================================================================== */
console.log('Capturing Refined...');
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4102/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  const ph = p.locator('.ios').first();

  // Refined boots directly on Pulse -> For you
  imgs.refined['01-pulse-foryou'] = await snap(ph, 'refined', '01-pulse-foryou');

  // Dark theme from Scenarios -> Controls -> Dark
  const scenBtn = p.getByRole('button', { name: /Scenarios/i }).first();
  const scenClose = p.locator('[class*="z-[200]"] button:has-text("Close")').first();
  await scenBtn.click();
  await p.waitForTimeout(300);
  await p.locator('[class*="z-[200]"] button:has-text("Dark")').first().click();
  await p.waitForTimeout(300);
  await scenClose.click();
  await p.waitForTimeout(350);
  imgs.refined['02-pulse-foryou-dark'] = await snap(ph, 'refined', '02-pulse-foryou-dark');
  // Toggle back to light
  await scenBtn.click();
  await p.waitForTimeout(250);
  await p.locator('[class*="z-[200]"] button:has-text("Light")').first().click();
  await p.waitForTimeout(250);
  await scenClose.click();
  await p.waitForTimeout(350);

  // My dept & Whispers
  await ph.locator('button:has-text("My dept")').first().click();
  await p.waitForTimeout(350);
  imgs.refined['03-pulse-mydept'] = await snap(ph, 'refined', '03-pulse-mydept');

  await ph.locator('button:has-text("Whispers")').first().click();
  await p.waitForTimeout(350);
  imgs.refined['04-pulse-whispers'] = await snap(ph, 'refined', '04-pulse-whispers');

  // Whisper composer
  await ph.locator('button:has-text("Say something anonymously")').first().click();
  await p.waitForTimeout(450);
  imgs.refined['05-whisper-composer'] = await snap(ph, 'refined', '05-whisper-composer');
  // Composer sheet replaces Close X with submit button, so click backdrop at top to dismiss
  await ph.locator('[class*="z-[70]"] > div').first().click({ position: { x: 20, y: 20 }, force: true });
  await p.waitForTimeout(400);

  // Back to For you
  await ph.locator('button:has-text("For you")').first().click();
  await p.waitForTimeout(350);

  // Moments viewer slide 1 & slide 2
  await ph.getByRole('button', { name: 'Ibrahim' }).first().click();
  await p.waitForTimeout(450);
  imgs.refined['06-moments-viewer-slide1'] = await snap(ph, 'refined', '06-moments-viewer-slide1');
  const boxM = await ph.boundingBox();
  await p.mouse.click(boxM.x + boxM.width * 0.8, boxM.y + boxM.height * 0.5);
  await p.waitForTimeout(350);
  await ph.getByRole('button', { name: 'React', exact: true }).click().catch(() => {});
  await p.waitForTimeout(250);
  imgs.refined['07-moments-viewer-slide2'] = await snap(ph, 'refined', '07-moments-viewer-slide2');
  await ph.getByRole('button', { name: 'Close', exact: true }).first().click();
  await p.waitForTimeout(2100);

  // Camera to Moment + preview
  await ph.getByRole('button', { name: /Your moment/i }).click();
  await p.waitForTimeout(450);
  imgs.refined['08-moments-camera'] = await snap(ph, 'refined', '08-moments-camera');
  await ph.getByRole('button', { name: 'Take photo', exact: true }).click();
  await p.waitForTimeout(450);
  imgs.refined['09-moments-camera-preview'] = await snap(ph, 'refined', '09-moments-camera-preview');
  await ph.getByRole('button', { name: 'Share to Moments' }).click();
  await p.waitForTimeout(450);

  // Post composer + submit
  await ph.getByRole('button', { name: /What’s happening on campus/i }).click();
  await p.waitForTimeout(450);
  await ph.locator('textarea').first().fill('Second floor reading room stays open till 10pm tonight.');
  await p.waitForTimeout(250);
  imgs.refined['10-post-composer-text'] = await snap(ph, 'refined', '10-post-composer-text');
  await ph.getByRole('button', { name: 'Post', exact: true }).click();
  await p.waitForTimeout(950);
  imgs.refined['11-post-composer-submitted'] = await snap(ph, 'refined', '11-post-composer-submitted');

  // Poll before & after vote
  const pollWrap = ph.locator('div.space-y-2').first();
  await pollWrap.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  imgs.refined['12-poll-before-vote'] = await snap(ph, 'refined', '12-poll-before-vote');
  await pollWrap.locator('button').first().click();
  await p.waitForTimeout(450);
  imgs.refined['13-poll-after-vote'] = await snap(ph, 'refined', '13-poll-after-vote');

  // Event RSVP
  const rsvpBtn = ph.getByRole('button', { name: 'RSVP', exact: true }).first();
  if (await rsvpBtn.count()) {
    await rsvpBtn.scrollIntoViewIfNeeded();
    await rsvpBtn.click();
    await p.waitForTimeout(350);
    imgs.refined['14-event-rsvp'] = await snap(ph, 'refined', '14-event-rsvp');
  }

  // Double-tap post / photo
  const photo = ph.locator('div[style*="aspect-ratio"]').first();
  await photo.scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  await photo.dblclick();
  await p.waitForTimeout(180);
  imgs.refined['15-post-like-doubletap'] = await snap(ph, 'refined', '15-post-like-doubletap');
  await p.waitForTimeout(550);
  // In Refined, dblclick bubbles to row onClick -> push('post'); pop back to Pulse
  const backBtn = ph.locator('button[aria-label="Back"]').first();
  if (await backBtn.count()) {
    await backBtn.click();
    await p.waitForTimeout(450);
  }

  // Long-press / context menu on a non-own post card (nth(2) = Ibrahim's post, since nth(0)=notice, nth(1)=mine)
  const otherPostText = ph.locator('p.t-call').nth(2);
  await otherPostText.scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  await otherPostText.click({ button: 'right' });
  await p.waitForTimeout(350);
  imgs.refined['16-post-longpress-menu'] = await snap(ph, 'refined', '16-post-longpress-menu');

  // Report sheet from context menu
  const repItem = ph.getByRole('button', { name: 'Report', exact: true }).first();
  if (await repItem.count()) {
    await repItem.click();
    await p.waitForTimeout(400);
    imgs.refined['20-post-report-sheet'] = await snap(ph, 'refined', '20-post-report-sheet');
    await ph.getByRole('button', { name: 'Close', exact: true }).first().click();
    await p.waitForTimeout(350);
  } else {
    await ph.locator('[class*="z-[80]"] > div').first().click({ position: { x: 20, y: 20 }, force: true });
    await p.waitForTimeout(300);
  }

  // Share sheet
  const shareRefBtn = ph.getByRole('button', { name: 'Share', exact: true }).first();
  await shareRefBtn.scrollIntoViewIfNeeded();
  await p.waitForTimeout(200);
  await shareRefBtn.click();
  await p.waitForTimeout(400);
  imgs.refined['19-post-share-sheet'] = await snap(ph, 'refined', '19-post-share-sheet');
  await ph.getByRole('button', { name: 'Close', exact: true }).first().click();
  await p.waitForTimeout(350);

  // Post detail & reply
  const replyRefBtn = ph.getByRole('button', { name: 'Reply', exact: true }).first();
  await replyRefBtn.scrollIntoViewIfNeeded();
  await p.waitForTimeout(200);
  await replyRefBtn.click();
  await p.waitForTimeout(500);
  imgs.refined['17-post-detail-thread'] = await snap(ph, 'refined', '17-post-detail-thread');
  await ph.locator('input[placeholder^="Write a reply"], input[placeholder*="reply"]').first().fill('Count me in for 7pm!').catch(async () => {
    await ph.locator('input').last().fill('Count me in for 7pm!');
  });
  await ph.getByRole('button', { name: 'Send reply', exact: true }).click();
  await p.waitForTimeout(400);
  imgs.refined['18-post-reply-sent'] = await snap(ph, 'refined', '18-post-reply-sent');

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
    localStorage.setItem('gsu.prefs', JSON.stringify({ theme: 'light', account: 'approved', role: 'student', data: 'normal', offline: false }));
  });
  await p.goto('http://127.0.0.1:4103/?app=native#app', { waitUntil: 'load' });
  await p.waitForTimeout(900);

  imgs.final['01-pulse-foryou'] = await snap(p, 'final', '01-pulse-foryou');

  // Dark mode
  await p.evaluate(() => { PF.theme = 'dark'; applyPrefs(); savePF(); });
  await p.waitForTimeout(350);
  imgs.final['02-pulse-foryou-dark'] = await snap(p, 'final', '02-pulse-foryou-dark');
  await p.evaluate(() => { PF.theme = 'light'; applyPrefs(); savePF(); });
  await p.waitForTimeout(300);

  // My dept & Whispers
  await p.locator('[data-a="seg"][data-v="dept"]').first().click();
  await p.waitForTimeout(450);
  imgs.final['03-pulse-mydept'] = await snap(p, 'final', '03-pulse-mydept');

  await p.locator('[data-a="seg"][data-v="whispers"]').first().click();
  await p.waitForTimeout(450);
  imgs.final['04-pulse-whispers'] = await snap(p, 'final', '04-pulse-whispers');

  // Whisper composer via Create -> Whisper
  await p.locator('.tabbar [data-a="create"], button[data-a="create"]').first().click();
  await p.waitForTimeout(450);
  await p.locator('[data-a="cdoor"][data-k="whisper"]').first().click();
  await p.waitForTimeout(450);
  imgs.final['05-whisper-composer'] = await snap(p, 'final', '05-whisper-composer');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(350);

  // Back to For you
  await p.locator('[data-a="seg"][data-v="foryou"]').first().click();
  await p.waitForTimeout(450);

  // Moments viewer slide 1 & slide 2
  await p.locator('[data-a="moments"]').first().click();
  await p.waitForTimeout(500);
  imgs.final['06-moments-viewer-slide1'] = await snap(p, 'final', '06-moments-viewer-slide1');
  await p.locator('[data-a="mnext"]').first().click({ force: true });
  await p.waitForTimeout(400);
  await p.locator('[data-a="mlike"]').first().click({ force: true });
  await p.waitForTimeout(250);
  imgs.final['07-moments-viewer-slide2'] = await snap(p, 'final', '07-moments-viewer-slide2');
  await p.evaluate(() => closeCover(true));
  await p.waitForTimeout(400);

  // Camera to Moment + preview
  await p.locator('[data-a="addmoment"]').first().click();
  await p.waitForTimeout(500);
  imgs.final['08-moments-camera'] = await snap(p, 'final', '08-moments-camera');
  await p.locator('[data-a="snap"]').first().click({ force: true });
  await p.waitForTimeout(500);
  imgs.final['09-moments-camera-preview'] = await snap(p, 'final', '09-moments-camera-preview');
  await p.locator('[data-a="shareMoment"]').first().click({ force: true });
  await p.waitForTimeout(500);
  await p.evaluate(() => closeCover(true));
  await p.waitForTimeout(300);

  // Post composer + submit
  await p.locator('[data-a="compose"]').first().click();
  await p.waitForTimeout(550);
  await p.locator('#cx').fill('Second floor reading room stays open till 10pm tonight.');
  await p.waitForTimeout(250);
  imgs.final['10-post-composer-text'] = await snap(p, 'final', '10-post-composer-text');
  await p.locator('#postbtn').click();
  await p.waitForTimeout(550);
  imgs.final['11-post-composer-submitted'] = await snap(p, 'final', '11-post-composer-submitted');

  // Poll before & after vote
  const pollEl = p.locator('.poll').first();
  await pollEl.scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  imgs.final['12-poll-before-vote'] = await snap(p, 'final', '12-poll-before-vote');
  await pollEl.locator('[data-a="vote"]').first().click();
  await p.waitForTimeout(450);
  imgs.final['13-poll-after-vote'] = await snap(p, 'final', '13-poll-after-vote');

  // Event RSVP
  const rsvpEl = p.locator('[data-a="rsvp"]').first();
  if (await rsvpEl.count()) {
    await rsvpEl.scrollIntoViewIfNeeded();
    await rsvpEl.click();
    await p.waitForTimeout(400);
    imgs.final['14-event-rsvp'] = await snap(p, 'final', '14-event-rsvp');
  }

  // Double-tap photo / post (dispatch dblclick event on photo post so it pops heart without pushing detail)
  const art = p.locator('article.post[data-dbl]').filter({ hasText: 'Soil sampling' }).first();
  const dblEl = (await art.count()) ? art : p.locator('article.post[data-dbl]').nth(1);
  await dblEl.scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  await dblEl.evaluate((el) => el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
  await p.waitForTimeout(180);
  imgs.final['15-post-like-doubletap'] = await snap(p, 'final', '15-post-like-doubletap');
  await p.waitForTimeout(550);
  await p.evaluate(() => { if (APP.stack.length) popToRoot(true); });
  await p.waitForTimeout(350);

  // Long-press / postmenu on non-own post (nth(1)) so Report is available
  const menuBtn = p.locator('[data-a="postmenu"]').nth(1);
  await menuBtn.scrollIntoViewIfNeeded();
  await p.waitForTimeout(200);
  await menuBtn.click();
  await p.waitForTimeout(450);
  imgs.final['16-post-longpress-menu'] = await snap(p, 'final', '16-post-longpress-menu');
  const repMenu = p.getByRole('button', { name: 'Report', exact: true }).first();
  if (await repMenu.count()) {
    await repMenu.click();
    await p.waitForTimeout(450);
    imgs.final['20-post-report-sheet'] = await snap(p, 'final', '20-post-report-sheet');
    await p.evaluate(() => closeSheet(true));
    await p.waitForTimeout(350);
  } else {
    await p.evaluate(() => closeMenu(true));
    await p.waitForTimeout(300);
  }

  // Share sheet
  const shareFinBtn = p.locator('[data-a="share"]').first();
  await shareFinBtn.scrollIntoViewIfNeeded();
  await p.waitForTimeout(200);
  await shareFinBtn.click();
  await p.waitForTimeout(450);
  imgs.final['19-post-share-sheet'] = await snap(p, 'final', '19-post-share-sheet');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(350);

  // Post detail & reply
  const postLink = p.locator('article.post [data-a="post"]').first();
  await postLink.scrollIntoViewIfNeeded();
  await p.waitForTimeout(200);
  await postLink.click();
  await p.waitForTimeout(550);
  imgs.final['17-post-detail-thread'] = await snap(p, 'final', '17-post-detail-thread');
  await p.locator('#rpi').fill('Count me in for 7pm!');
  await p.locator('[data-a="postreply"]').first().click();
  await p.waitForTimeout(450);
  imgs.final['18-post-reply-sent'] = await snap(p, 'final', '18-post-reply-sent');

  await ctx.close();
}

/* ================================================================== *
 * 5. GSU CONNECT (CURRENT APP)
 * ================================================================== */
console.log('Capturing GSU Connect (Current App)...');
await fetch('http://127.0.0.1:54321/__reset', { method: 'POST' });
await setPersona('student');
{
  const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block', colorScheme: 'light' });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('gsu_theme', 'light');
      localStorage.setItem('gsu_recovery_prompt_snoozed', String(Date.now()));
    } catch {}
  });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:3000/', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Sign in' }).first().click();
  await p.locator('#idNumber').fill('UG25/QAT/9101');
  await p.locator('#password').fill('Campus123');
  await p.locator('form button[type=submit]').click();
  await p.getByRole('button', { name: 'Campus', exact: true }).first().waitFor({ timeout: 30000 });
  await p.waitForTimeout(1800);
  for (const label of ['Later', 'Dismiss', 'Not now']) {
    const b = p.getByRole('button', { name: label, exact: true }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await p.waitForTimeout(300); }
  }

  // Navigate to Pulse
  await p.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'Pulse', exact: true }).click();
  await p.waitForTimeout(1200);
  imgs.current['01-pulse-foryou'] = await snap(p, 'current', '01-pulse-foryou');

  // Dark theme
  await p.evaluate(() => {
    localStorage.setItem('gsu_theme', 'dark');
    document.documentElement.classList.add('dark');
  });
  await p.waitForTimeout(400);
  imgs.current['02-pulse-foryou-dark'] = await snap(p, 'current', '02-pulse-foryou-dark');
  await p.evaluate(() => {
    localStorage.setItem('gsu_theme', 'light');
    document.documentElement.classList.remove('dark');
  });
  await p.waitForTimeout(350);

  // My dept
  await p.getByRole('tablist', { name: 'Pulse sections' }).getByRole('tab', { name: 'My dept', exact: true }).click();
  await p.waitForTimeout(800);
  imgs.current['03-pulse-mydept'] = await snap(p, 'current', '03-pulse-mydept');

  // Whispers
  await p.getByRole('tablist', { name: 'Pulse sections' }).getByRole('tab', { name: 'Whispers', exact: true }).click();
  await p.waitForTimeout(800);
  imgs.current['04-pulse-whispers'] = await snap(p, 'current', '04-pulse-whispers');

  // Whisper composer via Create -> Whisper
  await p.locator('.gx-create-fab').first().click();
  await p.waitForTimeout(700);
  await p.getByRole('button', { name: /^Whisper\b/ }).first().click();
  await p.waitForTimeout(700);
  imgs.current['05-whisper-composer'] = await snap(p, 'current', '05-whisper-composer');
  const closeW = p.locator('[role=dialog]:visible button[aria-label^="Close"], [role=dialog]:visible button:has-text("Cancel")').first();
  if (await closeW.count()) await closeW.click().catch(async () => { await p.keyboard.press('Escape'); });
  await p.waitForTimeout(500);

  // Back to For you
  await p.getByRole('tablist', { name: 'Pulse sections' }).getByRole('tab', { name: 'For you', exact: true }).click();
  await p.waitForTimeout(800);

  // Moments viewer slide 1 & slide 2
  const ibrahimMom = p.locator('button[aria-label="Add a moment"] + button').first();
  if (await ibrahimMom.count()) {
    await ibrahimMom.click();
    await p.waitForTimeout(700);
    imgs.current['06-moments-viewer-slide1'] = await snap(p, 'current', '06-moments-viewer-slide1');
    const momDlg = p.locator('[role=dialog][aria-label^="Moment from"]').first();
    const box = await momDlg.boundingBox();
    if (box) await p.mouse.click(box.x + box.width * 0.82, box.y + box.height * 0.45);
    await p.waitForTimeout(600);
    const heartBtn = p.getByRole('button', { name: 'Appreciate this moment' }).first();
    if (await heartBtn.count()) await heartBtn.click().catch(() => {});
    await p.waitForTimeout(250);
    imgs.current['07-moments-viewer-slide2'] = await snap(p, 'current', '07-moments-viewer-slide2');
    await p.getByRole('button', { name: 'Close moment' }).first().click().catch(async () => { await p.keyboard.press('Escape'); });
    await p.waitForTimeout(500);
  }

  // Camera to Moment
  const addMom = p.getByRole('button', { name: 'Add a moment' }).first();
  if (await addMom.count()) {
    await addMom.click();
    await p.waitForTimeout(700);
    imgs.current['08-moments-camera'] = await snap(p, 'current', '08-moments-camera');
    await p.getByRole('button', { name: 'Close camera' }).first().click().catch(async () => { await p.keyboard.press('Escape'); });
    await p.waitForTimeout(500);
  }

  // Post composer + submit
  await p.getByRole('button', { name: /happening on campus/i }).first().click();
  await p.waitForTimeout(700);
  await p.locator('textarea').first().fill('Second floor reading room stays open till 10pm tonight.');
  await p.waitForTimeout(300);
  imgs.current['10-post-composer-text'] = await snap(p, 'current', '10-post-composer-text');
  const submitPost = p.locator('[role=dialog] button[type=submit], [role=dialog] button:has-text("Post")').last();
  await submitPost.click();
  await p.waitForTimeout(1200);
  imgs.current['11-post-composer-submitted'] = await snap(p, 'current', '11-post-composer-submitted');

  // Poll before & after vote
  const pollCard = p.locator('[data-post-card]').filter({ hasText: 'Friday revision' }).first();
  if (await pollCard.count()) {
    await pollCard.scrollIntoViewIfNeeded();
    await p.waitForTimeout(400);
    imgs.current['12-poll-before-vote'] = await snap(p, 'current', '12-poll-before-vote');
    await pollCard.getByRole('button', { name: /Main Library/i }).first().click();
    await p.waitForTimeout(800);
    imgs.current['13-poll-after-vote'] = await snap(p, 'current', '13-poll-after-vote');
  }

  // Event RSVP (if inline event card exists on Pulse)
  const rsvpBtn = p.getByRole('button', { name: /^(RSVP|I’m going|Going)$/i }).first();
  if (await rsvpBtn.count()) {
    await rsvpBtn.scrollIntoViewIfNeeded();
    await rsvpBtn.click();
    await p.waitForTimeout(600);
    imgs.current['14-event-rsvp'] = await snap(p, 'current', '14-event-rsvp');
  }

  // Double-tap photo post
  const photoImg = p.locator('[data-post-card] img[src*="post-photo"]').first();
  if (await photoImg.count()) {
    await photoImg.scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
    await photoImg.dblclick();
    await p.waitForTimeout(220);
    imgs.current['15-post-like-doubletap'] = await snap(p, 'current', '15-post-like-doubletap');
    await p.waitForTimeout(550);
  }

  // Use Ibrahim's CSC 205 post (non-own, non-Whisper) for long-press menu, share, report, and reply thread
  const targetCard = p.locator('[data-post-card]').filter({ hasText: 'CSC 205 past questions' }).first();
  await targetCard.scrollIntoViewIfNeeded();
  await p.waitForTimeout(250);
  await longPress(p, targetCard, 560);
  await p.waitForTimeout(450);
  imgs.current['16-post-longpress-menu'] = await snap(p, 'current', '16-post-longpress-menu');
  await p.keyboard.press('Escape').catch(() => {});
  await p.waitForTimeout(350);

  // Share sheet
  const shareBtn = targetCard.getByRole('button', { name: 'Share post' }).first();
  if (await shareBtn.count()) {
    await shareBtn.click();
    await p.waitForTimeout(600);
    imgs.current['19-post-share-sheet'] = await snap(p, 'current', '19-post-share-sheet');
    const closeShare = p.locator('[role=dialog]:visible button[aria-label^="Close"]').first();
    if (await closeShare.count()) await closeShare.click().catch(async () => { await p.keyboard.press('Escape'); });
    else await p.keyboard.press('Escape').catch(() => {});
    await p.waitForTimeout(450);
  }

  // Report sheet via Options for this post -> Report
  const optBtn = targetCard.getByRole('button', { name: 'Options for this post' }).first();
  if (await optBtn.count()) {
    await optBtn.click();
    await p.waitForTimeout(500);
    const repBtn = p.getByRole('button', { name: /Report/i }).first();
    if (await repBtn.count()) {
      await repBtn.click();
      await p.waitForTimeout(600);
      imgs.current['20-post-report-sheet'] = await snap(p, 'current', '20-post-report-sheet');
    }
    const closeRep = p.locator('[role=dialog]:visible button[aria-label^="Close"], [role=dialog]:visible button:has-text("Cancel")').first();
    if (await closeRep.count()) await closeRep.click().catch(async () => { await p.keyboard.press('Escape'); });
    else await p.keyboard.press('Escape').catch(() => {});
    await p.waitForTimeout(450);
  }

  // Post thread & reply
  const commBtn = targetCard.getByRole('button', { name: /^(?:Reply|Comments|\d+ repl)/i }).first();
  if (await commBtn.count()) {
    await commBtn.click();
    await p.waitForTimeout(1200);
    imgs.current['17-post-detail-thread'] = await snap(p, 'current', '17-post-detail-thread');
    const rInp = p.locator('input[aria-label^="Reply"], input[placeholder^="Reply"], textarea').first();
    if (await rInp.count()) {
      await rInp.fill('Count me in for 7pm!');
      await p.getByRole('button', { name: 'Send reply' }).first().click().catch(async () => { await rInp.press('Enter'); });
      await p.waitForTimeout(900);
      imgs.current['18-post-reply-sent'] = await snap(p, 'current', '18-post-reply-sent');
    }
  }

  await ctx.close();
}

/* ================================================================== *
 * Build Batch 2 Manifest
 * ================================================================== */
const manifest = {
  batchId: 'batch2',
  batchLabel: 'Batch 2 of 5',
  batchTitle: 'Pulse Feed, Moments, Whispers & Post Interactions',
  batchDescription:
    'Side-by-side comparison of the Pulse feed (For you / My dept / Whispers), Moments stories & camera, inline/sheet composers, poll voting, event RSVP, double-tap likes, long-press context menus, post threads, share & report sheets.',
  rows: [
    {
      id: '01-pulse-foryou',
      title: 'Pulse · For You Feed (Light)',
      diffSummary: 'Original B uses rounded card blocks with a coral Live bar; Original A/Refined/Final/Current use edge-to-edge rows with pinned official cards and Moments rail.',
      summary: 'Main social feed after signing in.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['01-pulse-foryou'], title: 'Pulse (Orig A)', note: 'Stories rail, For you/My dept/Whispers segmented control, inline compose bar, and pinned notice.' },
        origB: { status: 'diff', badge: 'Coral radar + cards', image: imgs.origB['01-pulse-foryou'], title: 'Pulse (Orig B)', note: 'Coral Live CSC 301 radar pill, 64px Moments strip, and rounded surface feed cards.' },
        refined: { status: 'ok', image: imgs.refined['01-pulse-foryou'], title: 'Pulse (Refined)', note: 'Glass radar banner, 60px Moments rail, segmented tabs, and edge-to-edge hairline rows.' },
        final: { status: 'ok', image: imgs.final['01-pulse-foryou'], title: 'Pulse (Final)', note: 'Liquid-glass header capsule, pull-to-refresh indicator, pinned Official notice, and Moments.' },
        current: { status: 'ok', image: imgs.current['01-pulse-foryou'], title: 'GSU Connect Pulse', note: 'Live Pulse with Moments strip, For you / My dept / Whispers tabs, official notice, and feed.' },
      },
    },
    {
      id: '02-pulse-foryou-dark',
      title: 'Pulse · For You Feed (Dark Theme)',
      diffSummary: 'All 5 builds support dark theme across the Pulse feed, swapping ambient tint, cards, and glass contrast.',
      summary: 'Pulse feed rendered in dark mode.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['02-pulse-foryou-dark'], title: 'Dark Pulse (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['02-pulse-foryou-dark'], title: 'Dark Pulse (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['02-pulse-foryou-dark'], title: 'Dark Pulse (Refined)' },
        final: { status: 'ok', image: imgs.final['02-pulse-foryou-dark'], title: 'Dark Pulse (Final)' },
        current: { status: 'ok', image: imgs.current['02-pulse-foryou-dark'], title: 'Dark Pulse (Current)' },
      },
    },
    {
      id: '03-pulse-mydept',
      title: 'Pulse · My Dept Segment',
      diffSummary: 'Clicking "My dept" filters the feed to the user’s department and official notices.',
      summary: 'Department-scoped Pulse feed.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['03-pulse-mydept'], title: 'My dept (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['03-pulse-mydept'], title: 'My dept (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['03-pulse-mydept'], title: 'My dept (Refined)' },
        final: { status: 'ok', image: imgs.final['03-pulse-mydept'], title: 'My dept (Final)' },
        current: { status: 'ok', image: imgs.current['03-pulse-mydept'], title: 'My dept (Current)' },
      },
    },
    {
      id: '04-pulse-whispers',
      title: 'Pulse · Whispers (Anonymous Room)',
      diffSummary: 'Original B & Current App wrap Whispers in a dark container with category filter chips; Final & Orig A use purple-dark Whisper quote cards; Refined keeps light chrome with dark purple cards.',
      summary: 'Anonymous campus room with moderation notice.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['04-pulse-whispers'], title: 'Whispers (Orig A)', note: 'Info row + serif purple Whisper cards.' },
        origB: { status: 'diff', badge: 'Dark room + chips', image: imgs.origB['04-pulse-whispers'], title: 'Whispers (Orig B)', note: 'Dedicated #13171a dark container with category chips and heat counter.' },
        refined: { status: 'ok', image: imgs.refined['04-pulse-whispers'], title: 'Whispers (Refined)', note: 'Inline Whisper cards inside light feed.' },
        final: { status: 'ok', image: imgs.final['04-pulse-whispers'], title: 'Whispers (Final)', note: 'Moderation banner + dark purple serif cards.' },
        current: { status: 'ok', badge: 'Categories + 7d TTL', image: imgs.current['04-pulse-whispers'], title: 'Whispers (Current)', note: 'Category tabs, moderation disclaimer, and anonymous cards.' },
      },
    },
    {
      id: '05-whisper-composer',
      title: 'Whispers · Anonymous Composer',
      diffSummary: 'Original B adds Whisper category chips inside the composer; Final & Current lock identity to Anonymous; Refined has an Anonymous switch.',
      summary: 'Composing an anonymous whisper.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['05-whisper-composer'], title: 'Whisper composer (Orig A)' },
        origB: { status: 'diff', badge: '+ Category pills', image: imgs.origB['05-whisper-composer'], title: 'Whisper composer (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['05-whisper-composer'], title: 'Whisper composer (Refined)' },
        final: { status: 'ok', image: imgs.final['05-whisper-composer'], title: 'Whisper composer (Final)' },
        current: { status: 'ok', image: imgs.current['05-whisper-composer'], title: 'Whisper composer (Current)' },
      },
    },
    {
      id: '06-moments-viewer-slide1',
      title: 'Moments · Story Viewer (Slide 1)',
      diffSummary: 'All 5 builds open a full-screen 24h Moment viewer with progress bars, author header, and reply bar.',
      summary: 'Opening a classmate’s Moment from the top rail.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['06-moments-viewer-slide1'], title: 'Moment viewer (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['06-moments-viewer-slide1'], title: 'Moment viewer (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['06-moments-viewer-slide1'], title: 'Moment viewer (Refined)' },
        final: { status: 'ok', image: imgs.final['06-moments-viewer-slide1'], title: 'Moment viewer (Final)' },
        current: { status: 'ok', image: imgs.current['06-moments-viewer-slide1'], title: 'Moment viewer (Current)' },
      },
    },
    {
      id: '07-moments-viewer-slide2',
      title: 'Moments · Slide Advance & Heart Reaction',
      diffSummary: 'Tapping the right side of the viewer advances to slide 2 and reacts.',
      summary: 'Advancing Moments slides and reacting.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['07-moments-viewer-slide2'], title: 'Slide 2 + heart (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['07-moments-viewer-slide2'], title: 'Slide 2 (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['07-moments-viewer-slide2'], title: 'Slide 2 + react (Refined)' },
        final: { status: 'ok', image: imgs.final['07-moments-viewer-slide2'], title: 'Slide 2 + heart pop (Final)' },
        current: { status: 'ok', image: imgs.current['07-moments-viewer-slide2'], title: 'Slide 2 + appreciate (Current)' },
      },
    },
    {
      id: '08-moments-camera',
      title: 'Moments · Add Moment / Camera Cover',
      diffSummary: 'Original B opens a text-and-color Moment composer sheet; Original A, Refined, Final & Current open a full-screen camera viewfinder.',
      summary: 'Tapping "+ Your moment" on the Moments rail.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['08-moments-camera'], title: 'Camera cover (Orig A)' },
        origB: { status: 'diff', badge: 'Text sheet instead', image: imgs.origB['08-moments-camera'], title: 'New moment sheet (Orig B)', note: 'Text input + 5 background gradient swatches.' },
        refined: { status: 'ok', image: imgs.refined['08-moments-camera'], title: 'Camera cover (Refined)' },
        final: { status: 'ok', image: imgs.final['08-moments-camera'], title: 'Camera cover (Final)' },
        current: { status: 'ok', image: imgs.current['08-moments-camera'], title: 'Camera to Moment (Current)' },
      },
    },
    {
      id: '09-moments-camera-preview',
      title: 'Moments · Captured Preview & Audience',
      diffSummary: 'Original A, Refined, and Final offer a post-shutter audience preview ("My dept", "Everyone"); Current records/uploads live media directly.',
      summary: 'Preview state after tapping shutter.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['09-moments-camera-preview'], title: 'Preview + audience (Orig A)' },
        origB: { status: 'missing', note: 'No camera shutter flow (uses text-swatch sheet in row 08).' },
        refined: { status: 'ok', image: imgs.refined['09-moments-camera-preview'], title: 'Preview + Retake (Refined)' },
        final: { status: 'ok', image: imgs.final['09-moments-camera-preview'], title: 'Flash + Share to dept (Final)' },
        current: { status: 'missing', note: 'Requires live WebRTC/MediaDevices capture or file upload in sandboxed headless browser.' },
      },
    },
    {
      id: '10-post-composer-text',
      title: 'Pulse · Post Composer (Typed)',
      diffSummary: 'Final uses a full-height sheet with 500-char counter & audience menu; Orig A/B/Refined/Current use 280–500-char sheets with audience chips.',
      summary: 'Writing a new Pulse post.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['10-post-composer-text'], title: 'Composer (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['10-post-composer-text'], title: 'Composer (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['10-post-composer-text'], title: 'Composer (Refined)' },
        final: { status: 'ok', image: imgs.final['10-post-composer-text'], title: 'Composer (Final)' },
        current: { status: 'ok', image: imgs.current['10-post-composer-text'], title: 'Composer (Current)' },
      },
    },
    {
      id: '11-post-composer-submitted',
      title: 'Pulse · Post Published Live',
      diffSummary: 'All 5 builds prepend the new post immediately to the top of Pulse.',
      summary: 'Feed state right after submitting a post.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['11-post-composer-submitted'], title: 'Published (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['11-post-composer-submitted'], title: 'Published (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['11-post-composer-submitted'], title: 'Published (Refined)' },
        final: { status: 'ok', image: imgs.final['11-post-composer-submitted'], title: 'Published (Final)' },
        current: { status: 'ok', image: imgs.current['11-post-composer-submitted'], title: 'Published (Current)' },
      },
    },
    {
      id: '12-poll-before-vote',
      title: 'Post Interaction · Poll Before Voting',
      diffSummary: 'Polls show tappable option rows; results stay hidden until voted in Orig A/B/Refined/Final (or show live counts in Current).',
      summary: 'Initial state of an in-feed poll.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['12-poll-before-vote'], title: 'Poll (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['12-poll-before-vote'], title: 'Poll (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['12-poll-before-vote'], title: 'Poll (Refined)' },
        final: { status: 'ok', image: imgs.final['12-poll-before-vote'], title: 'Poll (Final)' },
        current: { status: 'ok', image: imgs.current['12-poll-before-vote'], title: 'Poll (Current)' },
      },
    },
    {
      id: '13-poll-after-vote',
      title: 'Post Interaction · Poll After Voting',
      diffSummary: 'Voting animates horizontal percentage bars and highlights the selected choice with a checkmark.',
      summary: 'Poll state after clicking an option.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['13-poll-after-vote'], title: 'Voted (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['13-poll-after-vote'], title: 'Voted (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['13-poll-after-vote'], title: 'Voted (Refined)' },
        final: { status: 'ok', image: imgs.final['13-poll-after-vote'], title: 'Voted (Final)' },
        current: { status: 'ok', image: imgs.current['13-poll-after-vote'], title: 'Voted (Current)' },
      },
    },
    {
      id: '14-event-rsvp',
      title: 'Post Interaction · Event Card RSVP',
      diffSummary: 'All 5 builds embed inline Pulse event cards with 1-tap RSVP → Going / I’m going; Current App also syncs the RSVP to the Campus calendar.',
      summary: 'Tapping RSVP / I’m going on an event post.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['14-event-rsvp'], title: 'Going (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['14-event-rsvp'], title: 'Going (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['14-event-rsvp'], title: 'Going (Refined)' },
        final: { status: 'ok', image: imgs.final['14-event-rsvp'], title: 'Going (Final)' },
        current: imgs.current['14-event-rsvp']
          ? { status: 'ok', image: imgs.current['14-event-rsvp'], title: 'Going (Current)' }
          : { status: 'missing', note: 'Events live in Campus → Calendar rather than inline Pulse post cards.' },
      },
    },
    {
      id: '15-post-like-doubletap',
      title: 'Post Interaction · Double-Tap Heart & Like',
      diffSummary: 'Orig A, Orig B, Final & Current pop an animated heart on double-tap while incrementing the like count; Refined increments the like count but pushes Post detail on double-tap.',
      summary: 'Double-tap-to-like gesture on feed media.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['15-post-like-doubletap'], title: 'Double-tap (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['15-post-like-doubletap'], title: 'Double-tap (Orig B)' },
        refined: { status: 'diff', badge: 'Pushes Post detail', image: imgs.refined['15-post-like-doubletap'], title: 'Double-tap (Refined)' },
        final: { status: 'ok', image: imgs.final['15-post-like-doubletap'], title: 'Double-tap (Final)' },
        current: { status: 'ok', image: imgs.current['15-post-like-doubletap'], title: 'Double-tap (Current)' },
      },
    },
    {
      id: '16-post-longpress-menu',
      title: 'Post Interaction · Long-Press / Context Menu',
      diffSummary: 'Orig A, Refined, Final & Current show an anchored glass context menu on long-press/overflow (Current highlights the post card in a frosted spotlight); Orig B has no per-post menu.',
      summary: 'Long-pressing or opening More on a Pulse post.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['16-post-longpress-menu'], title: 'Context menu (Orig A)' },
        origB: { status: 'missing', note: 'No long-press or overflow menu on Pulse post cards.' },
        refined: { status: 'ok', image: imgs.refined['16-post-longpress-menu'], title: 'Long-press menu (Refined)' },
        final: { status: 'ok', image: imgs.final['16-post-longpress-menu'], title: 'Context menu (Final)' },
        current: { status: 'ok', badge: 'Spotlight card', image: imgs.current['16-post-longpress-menu'], title: 'Long-press menu (Current)' },
      },
    },
    {
      id: '17-post-detail-thread',
      title: 'Post Detail · Thread & Replies',
      diffSummary: 'Original B opens comments in a modal bottom sheet; Original A, Refined, Final & Current push a full Post thread screen.',
      summary: 'Opening a post to read replies.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['17-post-detail-thread'], title: 'Post screen (Orig A)' },
        origB: { status: 'diff', badge: 'Bottom sheet', image: imgs.origB['17-post-detail-thread'], title: 'Comments sheet (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['17-post-detail-thread'], title: 'Post screen (Refined)' },
        final: { status: 'ok', image: imgs.final['17-post-detail-thread'], title: 'Post screen (Final)' },
        current: { status: 'ok', image: imgs.current['17-post-detail-thread'], title: 'Post screen (Current)' },
      },
    },
    {
      id: '18-post-reply-sent',
      title: 'Post Detail · Reply Submitted',
      diffSummary: 'All 5 builds append the new reply immediately in the thread/sheet.',
      summary: 'Thread state after sending a reply.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['18-post-reply-sent'], title: 'Reply added (Orig A)' },
        origB: { status: 'ok', image: imgs.origB['18-post-reply-sent'], title: 'Reply added (Orig B)' },
        refined: { status: 'ok', image: imgs.refined['18-post-reply-sent'], title: 'Reply added (Refined)' },
        final: { status: 'ok', image: imgs.final['18-post-reply-sent'], title: 'Reply added (Final)' },
        current: { status: 'ok', image: imgs.current['18-post-reply-sent'], title: 'Reply added (Current)' },
      },
    },
    {
      id: '19-post-share-sheet',
      title: 'Post Interaction · Share Sheet',
      diffSummary: 'Orig A, Refined, Final & Current present an in-app Share sheet with classmate avatars + Copy link; Orig B only shows a toast.',
      summary: 'Tapping Share on a post.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['19-post-share-sheet'], title: 'Share sheet (Orig A)' },
        origB: { status: 'missing', note: 'Tapping Share triggers a toast ("Sent to a chat") with no Share sheet.' },
        refined: { status: 'ok', image: imgs.refined['19-post-share-sheet'], title: 'Share sheet (Refined)' },
        final: { status: 'ok', image: imgs.final['19-post-share-sheet'], title: 'Share sheet (Final)' },
        current: { status: 'ok', image: imgs.current['19-post-share-sheet'], title: 'Share sheet (Current)' },
      },
    },
    {
      id: '20-post-report-sheet',
      title: 'Post Interaction · Report Sheet',
      diffSummary: 'Orig A, Refined, Final & Current provide a structured moderation report sheet; Orig B has no post report flow.',
      summary: 'Opening Report from a post menu.',
      cells: {
        origA: { status: 'ok', image: imgs.origA['20-post-report-sheet'], title: 'Report sheet (Orig A)' },
        origB: { status: 'missing', note: 'No post report sheet implemented.' },
        refined: { status: 'ok', image: imgs.refined['20-post-report-sheet'], title: 'Report sheet (Refined)' },
        final: { status: 'ok', image: imgs.final['20-post-report-sheet'], title: 'Report sheet (Final)' },
        current: { status: 'ok', image: imgs.current['20-post-report-sheet'], title: 'Report sheet (Current)' },
      },
    },
  ],
};

await writeFile(path.join(ROOT, 'comparison', 'batch2-manifest.json'), JSON.stringify(manifest, null, 2));
await browser.close();
console.log(`✓ Saved comparison/batch2-manifest.json (${manifest.rows.length} rows)`);
