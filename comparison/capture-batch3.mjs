/**
 * Batch 3 — 5-Way Comparison Capture:
 *   Chats, Swipe/Slide Gestures, Long-Press & Group Creation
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
const OUT = path.join(ROOT, 'comparison', 'shots', 'batch3');
const CHROMIUM = process.env.CHROMIUM_PATH || '/tmp/chromium';
const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT || 54321}`;

const VERSIONS = ['origA', 'origB', 'refined', 'final', 'current'];
for (const v of VERSIONS) await mkdir(path.join(OUT, v), { recursive: true });

async function snap(locatorOrPage, version, id) {
  const rel = `shots/batch3/${version}/${id}.jpg`;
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
  const y = box.y + Math.min(box.height * 0.5, 36);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

async function dragX(page, locator, dx, { hold = false } = {}) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  if (!box) throw new Error('dragX: no boundingBox');
  const startX = dx < 0 ? box.x + box.width * 0.78 : box.x + box.width * 0.22;
  const startY = box.y + box.height * 0.5;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  const steps = 12;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(startX + (dx * i) / steps, startY);
    await page.waitForTimeout(16);
  }
  if (!hold) {
    await page.mouse.up();
    await page.waitForTimeout(380);
  }
}

const imgs = { origA: {}, origB: {}, refined: {}, final: {}, current: {} };

const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
  ],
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
  await p.waitForTimeout(350);
  const ph = p.locator('#phone');
  await ph.locator('button[data-tab="chats"]').click();
  await p.waitForTimeout(450);

  imgs.origA['01-chats-list-all'] = await snap(ph, 'origA', '01-chats-list-all');

  // Filter: Unread
  await ph.getByRole('button', { name: /^Unread/ }).click();
  await p.waitForTimeout(300);
  imgs.origA['02-chats-filter-unread'] = await snap(ph, 'origA', '02-chats-filter-unread');

  // Filter: Classes
  await ph.getByRole('button', { name: /^Classes/ }).click();
  await p.waitForTimeout(300);
  imgs.origA['03-chats-filter-classes'] = await snap(ph, 'origA', '03-chats-filter-classes');

  // Filter: Groups
  await ph.getByRole('button', { name: /^Groups/ }).click();
  await p.waitForTimeout(300);
  imgs.origA['04-chats-filter-groups'] = await snap(ph, 'origA', '04-chats-filter-groups');

  // Reset to All
  await ph.getByRole('button', { name: /^All/ }).click();
  await p.waitForTimeout(300);

  // Swipe Left (CSS scroll-snap .swipe)
  await p.evaluate(() => {
    const sw = document.querySelector('.swipe[data-menu="chat:fatima"]') || document.querySelectorAll('.swipe')[2];
    if (sw) sw.scrollTo({ left: 220, behavior: 'instant' });
  });
  await p.waitForTimeout(300);
  imgs.origA['05-chats-swipe-left'] = await snap(ph, 'origA', '05-chats-swipe-left');
  await p.evaluate(() => {
    document.querySelectorAll('.swipe').forEach((sw) => sw.scrollTo({ left: 0, behavior: 'instant' }));
  });
  await p.waitForTimeout(200);

  // 06-chats-swipe-right -> missing in Orig A

  // Chat Row Long-Press Context Menu
  await ph.locator('.swipe[data-menu="chat:fatima"] .main').click({ button: 'right' });
  await p.waitForTimeout(350);
  imgs.origA['07-chats-longpress-menu'] = await snap(ph, 'origA', '07-chats-longpress-menu');

  // Delete Conversation Confirmation
  await ph.locator('#ov').getByRole('button', { name: 'Delete' }).first().click();
  await p.waitForTimeout(350);
  imgs.origA['08-chats-delete-confirm'] = await snap(ph, 'origA', '08-chats-delete-confirm');
  await ph.locator('#ov').getByRole('button', { name: 'Cancel' }).click();
  await p.waitForTimeout(300);

  // Search
  await ph.locator('button.search[data-go="search"]').first().click();
  await p.waitForTimeout(400);
  await ph.locator('#sq').fill('CSC');
  await p.waitForTimeout(300);
  imgs.origA['09-chats-search-filter'] = await snap(ph, 'origA', '09-chats-search-filter');
  await ph.locator('[data-back]:visible').last().click();
  await p.waitForTimeout(350);

  // New Chat Sheet
  await ph.locator('[data-sheet="newchat"]').first().click();
  await p.waitForTimeout(400);
  imgs.origA['10-chats-newchat-sheet'] = await snap(ph, 'origA', '10-chats-newchat-sheet');

  // New Group Screen
  await ph.locator('#ov [data-go="newgroup"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['11-new-group-screen'] = await snap(ph, 'origA', '11-new-group-screen');

  // New Group Selected
  await ph.locator('input[data-bind="ngName"]:visible').fill('ENV 201 Study Squad');
  await ph.locator('[data-act="ngTog:ibrahim"]:visible').click();
  await ph.locator('[data-act="ngTog:yusuf"]:visible').click();
  await p.waitForTimeout(300);
  imgs.origA['12-new-group-selected'] = await snap(ph, 'origA', '12-new-group-selected');
  await ph.locator('[data-back]:visible').last().click();
  await p.waitForTimeout(350);

  // Open Class Room Thread (cls200)
  await ph.locator('[data-go="chat:cls200"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['13-thread-class-room'] = await snap(ph, 'origA', '13-thread-class-room');

  // 14-thread-swipe-reply -> missing in Orig A

  // Message Long-Press (Reactions + Actions)
  const oaMsgs = ph.locator('[data-menu^="msg:cls200:"]');
  await oaMsgs.nth(2).click({ button: 'right' });
  await p.waitForTimeout(350);
  imgs.origA['15-thread-msg-longpress'] = await snap(ph, 'origA', '15-thread-msg-longpress');

  // Reply Preview Bar
  await ph.locator('#ov').getByRole('button', { name: 'Reply' }).first().click();
  await p.waitForTimeout(300);
  imgs.origA['16-thread-reply-bar'] = await snap(ph, 'origA', '16-thread-reply-bar');
  await ph.locator('[data-act^="cancelReply:"]').click();
  await p.waitForTimeout(250);

  // Message Info Sheet
  await oaMsgs.nth(2).click({ button: 'right' });
  await p.waitForTimeout(300);
  await ph.locator('#ov').getByRole('button', { name: 'Message info' }).first().click();
  await p.waitForTimeout(400);
  imgs.origA['17-thread-msg-info'] = await snap(ph, 'origA', '17-thread-msg-info');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(300);

  // Attach Sheet
  await ph.locator('[data-sheet^="attach:"]').click();
  await p.waitForTimeout(400);
  imgs.origA['18-thread-attach-sheet'] = await snap(ph, 'origA', '18-thread-attach-sheet');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(300);

  // Voice Note Send (tapping sendbtn with empty draft sends voice bubble)
  await ph.locator('#sendbtn').click();
  await p.waitForTimeout(400);
  imgs.origA['19-thread-voice-or-send'] = await snap(ph, 'origA', '19-thread-voice-or-send');

  // Chat Info Screen
  await ph.locator('[data-go^="chatinfo:"]').first().click();
  await p.waitForTimeout(450);
  imgs.origA['20-chat-info-screen'] = await snap(ph, 'origA', '20-chat-info-screen');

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
  await p.locator('aside').getByRole('button', { name: 'Chats', exact: true }).first().click();
  await p.waitForTimeout(450);
  const ph = p.locator('[class*="rounded-[52px]"]').first();

  imgs.origB['01-chats-list-all'] = await snap(ph, 'origB', '01-chats-list-all');

  await ph.getByRole('button', { name: 'Unread', exact: true }).click();
  await p.waitForTimeout(300);
  imgs.origB['02-chats-filter-unread'] = await snap(ph, 'origB', '02-chats-filter-unread');

  await ph.getByRole('button', { name: 'Classes', exact: true }).click();
  await p.waitForTimeout(300);
  imgs.origB['03-chats-filter-classes'] = await snap(ph, 'origB', '03-chats-filter-classes');

  await ph.getByRole('button', { name: 'Groups', exact: true }).click();
  await p.waitForTimeout(300);
  imgs.origB['04-chats-filter-groups'] = await snap(ph, 'origB', '04-chats-filter-groups');

  await ph.getByRole('button', { name: 'All', exact: true }).click();
  await p.waitForTimeout(300);

  // 05-08 missing in Orig B

  // Inline search filter
  await ph.locator('input[placeholder*="Search"]').first().fill('CSC');
  await p.waitForTimeout(300);
  imgs.origB['09-chats-search-filter'] = await snap(ph, 'origB', '09-chats-search-filter');
  await ph.locator('button[aria-label="Clear"]').click();
  await p.waitForTimeout(250);

  // New chat -> toast only
  await ph.locator('button[aria-label="New chat"]').click();
  await p.waitForTimeout(300);
  imgs.origB['10-chats-newchat-sheet'] = await snap(ph, 'origB', '10-chats-newchat-sheet');
  await p.waitForTimeout(1800);

  // 11-12 missing in Orig B

  // Open Class Room Thread (CSC 300L)
  await ph.getByRole('button', { name: /CSC 300L/ }).first().click();
  await p.waitForTimeout(450);
  imgs.origB['13-thread-class-room'] = await snap(ph, 'origB', '13-thread-class-room');

  // 14-17 missing in Orig B

  // Attach inline tray
  await ph.locator('button[aria-label="Attach"]').click();
  await p.waitForTimeout(350);
  imgs.origB['18-thread-attach-sheet'] = await snap(ph, 'origB', '18-thread-attach-sheet');
  await ph.locator('button[aria-label="Attach"]').click();
  await p.waitForTimeout(250);

  // Voice recording live state
  await ph.locator('button[aria-label="Record voice note"]').click();
  await p.waitForTimeout(350);
  imgs.origB['19-thread-voice-or-send'] = await snap(ph, 'origB', '19-thread-voice-or-send');

  // Back to Chats -> open DM thread (Ibrahim / Zainab) -> tap header for Profile (since no GroupInfo)
  await ph.locator('button[aria-label="Back"]').first().click();
  await p.waitForTimeout(350);
  await ph.getByRole('button', { name: /Zainab|Ibrahim|Musa/ }).first().click();
  await p.waitForTimeout(400);
  await ph.locator('.glass-bar button').nth(1).click();
  await p.waitForTimeout(450);
  imgs.origB['20-chat-info-screen'] = await snap(ph, 'origB', '20-chat-info-screen');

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
  await ph.getByRole('button', { name: 'Chats' }).first().click();
  await p.waitForTimeout(450);

  imgs.refined['01-chats-list-all'] = await snap(ph, 'refined', '01-chats-list-all');

  await ph.getByRole('button', { name: /^Unread/ }).first().click();
  await p.waitForTimeout(300);
  imgs.refined['02-chats-filter-unread'] = await snap(ph, 'refined', '02-chats-filter-unread');

  await ph.getByRole('button', { name: 'Classes', exact: true }).click();
  await p.waitForTimeout(300);
  imgs.refined['03-chats-filter-classes'] = await snap(ph, 'refined', '03-chats-filter-classes');

  await ph.getByRole('button', { name: 'Groups', exact: true }).click();
  await p.waitForTimeout(300);
  imgs.refined['04-chats-filter-groups'] = await snap(ph, 'refined', '04-chats-filter-groups');

  await ph.getByRole('button', { name: 'All', exact: true }).click();
  await p.waitForTimeout(300);

  // Swipe Left on second chat row
  const refRow = ph.locator('.row-press').nth(1);
  await dragX(p, refRow, -220);
  imgs.refined['05-chats-swipe-left'] = await snap(ph, 'refined', '05-chats-swipe-left');

  // Click Delete button revealed by swipe left -> Delete confirmation dialog
  await ph.getByRole('button', { name: 'Delete', exact: true }).nth(1).click();
  await p.waitForTimeout(350);
  imgs.refined['08-chats-delete-confirm'] = await snap(ph, 'refined', '08-chats-delete-confirm');
  await ph.getByRole('button', { name: 'Cancel' }).click();
  await p.waitForTimeout(300);

  // 06-chats-swipe-right -> missing in Refined

  // Chat Row Long-Press Context Menu
  await longPress(p, ph.locator('.row-press').nth(1), 580);
  await p.waitForTimeout(350);
  imgs.refined['07-chats-longpress-menu'] = await snap(ph, 'refined', '07-chats-longpress-menu');
  await ph.click({ position: { x: 20, y: 20 } });
  await p.waitForTimeout(300);

  // Search
  await ph.getByRole('button', { name: /Search chats/ }).click();
  await p.waitForTimeout(400);
  await ph.locator('input[placeholder*="Search"]').fill('CSC');
  await p.waitForTimeout(300);
  imgs.refined['09-chats-search-filter'] = await snap(ph, 'refined', '09-chats-search-filter');
  await ph.getByRole('button', { name: 'Cancel' }).click();
  await p.waitForTimeout(350);

  // New Chat Sheet
  await ph.locator('button[aria-label="New chat"]').click();
  await p.waitForTimeout(400);
  imgs.refined['10-chats-newchat-sheet'] = await snap(ph, 'refined', '10-chats-newchat-sheet');

  // New Group Screen
  await ph.locator('[class*="z-[70]"]').getByText('New group', { exact: true }).first().click();
  await p.waitForTimeout(450);
  imgs.refined['11-new-group-screen'] = await snap(ph, 'refined', '11-new-group-screen');

  // New Group Selected
  await ph.locator('input[placeholder="Group name"]').fill('ENV 201 Study Squad');
  await ph.locator('.a-push').last().getByText('Ibrahim Sani').first().click();
  await p.waitForTimeout(300);
  imgs.refined['12-new-group-selected'] = await snap(ph, 'refined', '12-new-group-selected');
  await ph.locator('.a-push').last().locator('button[aria-label="Back"]').first().click();
  await p.waitForTimeout(350);

  // Open Class Room Thread (c1)
  await ph.locator('.row-press').first().click();
  await p.waitForTimeout(450);
  imgs.refined['13-thread-class-room'] = await snap(ph, 'refined', '13-thread-class-room');

  // 14-thread-swipe-reply -> missing in Refined

  // Message Long-Press on 'me' bubble (has Reply + Message info)
  const refThread = ph.locator('.a-push').last();
  const myRefBubble = refThread.locator('.justify-end .relative').first();
  await longPress(p, myRefBubble, 580);
  await p.waitForTimeout(350);
  imgs.refined['15-thread-msg-longpress'] = await snap(ph, 'refined', '15-thread-msg-longpress');

  // Reply Preview Bar
  await ph.locator('[class*="z-[80]"]').getByRole('button', { name: 'Reply' }).first().click();
  await p.waitForTimeout(300);
  imgs.refined['16-thread-reply-bar'] = await snap(ph, 'refined', '16-thread-reply-bar');
  await refThread.locator('button[aria-label="Cancel reply"]').click();
  await p.waitForTimeout(250);

  // Message Info Sheet
  await longPress(p, myRefBubble, 580);
  await p.waitForTimeout(300);
  await ph.locator('[class*="z-[80]"]').getByRole('button', { name: 'Message info' }).first().click();
  await p.waitForTimeout(400);
  imgs.refined['17-thread-msg-info'] = await snap(ph, 'refined', '17-thread-msg-info');
  await ph.click({ position: { x: 20, y: 20 } });
  await p.waitForTimeout(350);

  // Attach Sheet
  await refThread.locator('button[aria-label="Attach"]').click();
  await p.waitForTimeout(400);
  imgs.refined['18-thread-attach-sheet'] = await snap(ph, 'refined', '18-thread-attach-sheet');
  await ph.click({ position: { x: 20, y: 20 } });
  await p.waitForTimeout(350);

  // Voice Note Sent
  await refThread.locator('button[aria-label="Voice note"]').click();
  await p.waitForTimeout(400);
  imgs.refined['19-thread-voice-or-send'] = await snap(ph, 'refined', '19-thread-voice-or-send');

  // Chat Info Screen
  await refThread.locator('button').filter({ hasText: '200L Environmental' }).first().click();
  await p.waitForTimeout(450);
  imgs.refined['20-chat-info-screen'] = await snap(ph, 'refined', '20-chat-info-screen');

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
  const ph = p.locator('#ph');
  await ph.locator('button.tb[data-a="tab"][data-t="chats"]').click();
  await p.waitForTimeout(450);

  imgs.final['01-chats-list-all'] = await snap(ph, 'final', '01-chats-list-all');

  await ph.locator('[data-a="chip"][data-k="cfilter"][data-v="unread"]').click();
  await p.waitForTimeout(300);
  imgs.final['02-chats-filter-unread'] = await snap(ph, 'final', '02-chats-filter-unread');

  await ph.locator('[data-a="chip"][data-k="cfilter"][data-v="classes"]').click();
  await p.waitForTimeout(300);
  imgs.final['03-chats-filter-classes'] = await snap(ph, 'final', '03-chats-filter-classes');

  await ph.locator('[data-a="chip"][data-k="cfilter"][data-v="groups"]').click();
  await p.waitForTimeout(300);
  imgs.final['04-chats-filter-groups'] = await snap(ph, 'final', '04-chats-filter-groups');

  await ph.locator('[data-a="chip"][data-k="cfilter"][data-v="all"]').click();
  await p.waitForTimeout(300);

  // Swipe Left on non-class row (c2 Ibrahim Sani)
  const fnRow = ph.locator('.crow[data-swipe="chat"]').nth(1);
  await dragX(p, fnRow.locator('.in'), -220);
  imgs.final['05-chats-swipe-left'] = await snap(ph, 'final', '05-chats-swipe-left');

  // Click Delete -> Delete confirmation dialog
  await fnRow.locator('[data-a="swact"][data-do="delete"]').click();
  await p.waitForTimeout(350);
  imgs.final['08-chats-delete-confirm'] = await snap(ph, 'final', '08-chats-delete-confirm');
  await ph.getByRole('button', { name: 'Cancel' }).click();
  await p.waitForTimeout(300);

  // Swipe Right on a fresh resting row (Pin + Read)
  const fnRowRight = ph.locator('.crow[data-swipe="chat"]').nth(2);
  await dragX(p, fnRowRight.locator('.in'), +160);
  imgs.final['06-chats-swipe-right'] = await snap(ph, 'final', '06-chats-swipe-right');
  // Close swipe cleanly before context menu
  await p.evaluate(() => {
    document.querySelectorAll('[data-swipe="chat"]').forEach((r) => {
      r.dataset.open = '0';
      const inn = r.querySelector('.in');
      if (inn) { inn.style.transition = 'none'; inn.style.transform = ''; }
      r.querySelectorAll('.under').forEach((u) => { u.style.opacity = '0'; });
    });
  });
  await p.waitForTimeout(250);

  // Chat Row Long-Press Context Menu on resting row
  const fnRowMenu = ph.locator('.crow[data-swipe="chat"]').nth(1);
  await longPress(p, fnRowMenu.locator('.in'), 580);
  await p.waitForTimeout(350);
  imgs.final['07-chats-longpress-menu'] = await snap(ph, 'final', '07-chats-longpress-menu');
  await p.evaluate(() => closeMenu(true));
  await p.waitForTimeout(250);

  // Search
  await ph.locator('[data-pane="chats"] [data-a="search"]').first().click();
  await p.waitForTimeout(400);
  await ph.locator('input[placeholder*="Search"]:visible').first().fill('CSC');
  await p.waitForTimeout(300);
  imgs.final['09-chats-search-filter'] = await snap(ph, 'final', '09-chats-search-filter');
  await p.evaluate(() => popToRoot(true));
  await p.waitForTimeout(350);

  // New Chat Sheet
  await ph.locator('[data-pane="chats"] [data-a="newchat"]').first().click();
  await p.waitForTimeout(400);
  imgs.final['10-chats-newchat-sheet'] = await snap(ph, 'final', '10-chats-newchat-sheet');

  // New Group Sheet
  await ph.locator('[data-a="opengroup"]:visible').click();
  await p.waitForTimeout(450);
  imgs.final['11-new-group-screen'] = await snap(ph, 'final', '11-new-group-screen');

  // New Group Selected
  await ph.locator('#gn').fill('ENV 201 Study Squad');
  await ph.locator('[data-a="gpick"]').nth(0).click();
  await ph.locator('[data-a="gpick"]').nth(1).click();
  await p.waitForTimeout(300);
  imgs.final['12-new-group-selected'] = await snap(ph, 'final', '12-new-group-selected');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(350);

  // Open Class Room Thread (c1)
  await ph.locator('[data-pane="chats"] [data-a="thread"][data-id="c1"]').first().click();
  await p.waitForTimeout(450);
  imgs.final['13-thread-class-room'] = await snap(ph, 'final', '13-thread-class-room');

  // Message Swipe-to-Reply (hold mid-drag to show reply icon + sliding bubble)
  const fnMsg = ph.locator('.msg[data-swipe="msg"]').last();
  await dragX(p, fnMsg, +60, { hold: true });
  await p.waitForTimeout(150);
  imgs.final['14-thread-swipe-reply'] = await snap(ph, 'final', '14-thread-swipe-reply');
  await p.mouse.up();
  await p.waitForTimeout(300);

  // Reply Preview Bar is now open from swipe-to-reply!
  imgs.final['16-thread-reply-bar'] = await snap(ph, 'final', '16-thread-reply-bar');
  await ph.locator('[data-a="cancelrep"]').click().catch(() => {});
  await p.waitForTimeout(250);

  // Message Long-Press (Reactions + Actions)
  await longPress(p, fnMsg, 580);
  await p.waitForTimeout(350);
  imgs.final['15-thread-msg-longpress'] = await snap(ph, 'final', '15-thread-msg-longpress');
  await p.evaluate(() => closeMenu(true));
  await p.waitForTimeout(250);

  // 17-thread-msg-info -> missing in Final

  // Attach Sheet
  await ph.locator('[data-a="attach"]').click();
  await p.waitForTimeout(400);
  imgs.final['18-thread-attach-sheet'] = await snap(ph, 'final', '18-thread-attach-sheet');
  await p.evaluate(() => closeSheet(true));
  await p.waitForTimeout(300);

  // Voice Recording Bar
  await ph.locator('[data-a="mic"]').click();
  await p.waitForTimeout(450);
  imgs.final['19-thread-voice-or-send'] = await snap(ph, 'final', '19-thread-voice-or-send');
  await ph.locator('[data-a="reccancel"]').click().catch(() => {});
  await p.waitForTimeout(250);

  // Chat Info Screen
  await ph.locator('[data-a="chatinfo"]').first().click();
  await p.waitForTimeout(450);
  imgs.final['20-chat-info-screen'] = await snap(ph, 'final', '20-chat-info-screen');

  await ctx.close();
}

/* ================================================================== *
 * 5. CURRENT APP (GSU Connect)
 * ================================================================== */
console.log('Capturing Current App...');
{
  await fetch(`${MOCK}/__reset`, { method: 'POST' });
  await setPersona('student');
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    permissions: ['microphone'],
  });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: 'Sign in' }).first().click();
  await p.locator('#idNumber').fill('UG25/QAT/9101');
  await p.locator('#password').fill('Campus123');
  await p.locator('form button[type=submit]').click();
  await p.getByRole('button', { name: 'Campus', exact: true }).first().waitFor({ timeout: 30000 });
  await p.waitForTimeout(1600);
  for (const label of ['Later', 'Dismiss', 'Not now']) {
    const b = p.getByRole('button', { name: label, exact: true }).first();
    if (await b.isVisible().catch(() => false)) { await b.click().catch(() => {}); await p.waitForTimeout(300); }
  }
  await p.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'Chats', exact: true }).click();
  await p.locator('[role="tab"]:has-text("Unread")').waitFor({ state: 'visible', timeout: 10000 });
  await p.waitForTimeout(600);

  imgs.current['01-chats-list-all'] = await snap(p, 'current', '01-chats-list-all');

  // Filters
  await p.locator('[role="tab"]:has-text("Unread")').click();
  await p.waitForTimeout(300);
  imgs.current['02-chats-filter-unread'] = await snap(p, 'current', '02-chats-filter-unread');

  await p.locator('[role="tab"]:has-text("Classes")').click();
  await p.waitForTimeout(300);
  imgs.current['03-chats-filter-classes'] = await snap(p, 'current', '03-chats-filter-classes');

  await p.locator('[role="tab"]:has-text("Groups")').click();
  await p.waitForTimeout(300);
  imgs.current['04-chats-filter-groups'] = await snap(p, 'current', '04-chats-filter-groups');

  await p.locator('[role="tab"]:has-text("All")').click();
  await p.waitForTimeout(300);

  // Swipe Left on Ibrahim Sani DM row (Mute / Archive / Delete)
  const curRow = p.locator('button:has-text("Ibrahim Sani")').first();
  await dragX(p, curRow, -220);
  imgs.current['05-chats-swipe-left'] = await snap(p, 'current', '05-chats-swipe-left');

  // Swipe Right on a resting row (Fatima Abdullahi -> Pin / Read)
  const curRowRight = p.locator('button:has-text("Fatima Abdullahi")').first();
  await dragX(p, curRowRight, +160);
  imgs.current['06-chats-swipe-right'] = await snap(p, 'current', '06-chats-swipe-right');
  // Close open swipe row cleanly before context menu
  await curRowRight.click();
  await p.waitForTimeout(350);

  // Long-press / Context menu on a resting chat row (CSC 205 Study Group)
  const curRowMenu = p.locator('button:has-text("CSC 205 Study Group")').first();
  await curRowMenu.click({ button: 'right' });
  await p.waitForTimeout(350);
  imgs.current['07-chats-longpress-menu'] = await snap(p, 'current', '07-chats-longpress-menu');

  // Click Delete -> DeleteConversationDialog
  await p.locator('.glass-pop').getByRole('button', { name: 'Delete' }).click();
  await p.waitForTimeout(350);
  imgs.current['08-chats-delete-confirm'] = await snap(p, 'current', '08-chats-delete-confirm');
  await p.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').getByRole('button', { name: 'Cancel' }).click();
  await p.waitForTimeout(300);

  // Search
  const searchInput = p.locator('input[aria-label^="Search chats"]');
  if (await searchInput.count()) {
    await searchInput.fill('CSC');
    await p.waitForTimeout(300);
    imgs.current['09-chats-search-filter'] = await snap(p, 'current', '09-chats-search-filter');
    await p.locator('button[aria-label="Clear chat search"]').click().catch(async () => { await searchInput.fill(''); });
    await p.waitForTimeout(250);
  } else {
    // Fallback if hideListHeader opened Search screen
    await p.locator('button:has-text("Search chats")').click();
    await p.waitForTimeout(350);
    await p.locator('input[type="search"]').first().fill('CSC');
    await p.waitForTimeout(350);
    imgs.current['09-chats-search-filter'] = await snap(p, 'current', '09-chats-search-filter');
    await p.locator('button[aria-label^="Back"], button:has-text("Cancel")').first().click();
    await p.waitForTimeout(350);
  }

  // New Chat Sheet
  await p.locator('button[aria-label="New chat"]').first().click();
  await p.locator('[role="dialog"]:visible').waitFor({ state: 'visible', timeout: 8000 });
  await p.waitForTimeout(400);
  imgs.current['10-chats-newchat-sheet'] = await snap(p, 'current', '10-chats-newchat-sheet');

  // New Group Screen
  await p.locator('[role="dialog"]:visible').getByText(/New group|Create a group/).first().click();
  await p.waitForTimeout(500);
  imgs.current['11-new-group-screen'] = await snap(p, 'current', '11-new-group-screen');

  // New Group Selected
  await p.locator('input[type="text"]:visible').first().fill('ENV 201 Study Squad');
  await p.locator('button:visible:has-text("Ibrahim Sani")').first().click();
  await p.locator('button:visible:has-text("Yusuf Adamu")').first().click();
  await p.waitForTimeout(300);
  imgs.current['12-new-group-selected'] = await snap(p, 'current', '12-new-group-selected');
  await p.locator('button[aria-label^="Back"]:visible, button[aria-label^="Close"]:visible').first().click();
  await p.waitForTimeout(400);

  // Open Class Room Thread (200L Environmental Management)
  await p.locator('button:has-text("200L Environmental Management")').last().click();
  await p.locator('[data-chat-bubble="m4"]').waitFor({ state: 'visible', timeout: 8000 });
  await p.evaluate(() => document.querySelector('.gx-chat-header')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await p.waitForTimeout(500);
  imgs.current['13-thread-class-room'] = await snap(p, 'current', '13-thread-class-room');

  // Message Swipe-to-Reply (synthetic TouchEvent on [data-chat-bubble="m3"] so Reply icon sits in view)
  await p.evaluate(() => {
    const el = document.querySelector('[data-chat-bubble="m3"]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const t1 = new Touch({ identifier: 1, target: el, clientX: r.left + 30, clientY: r.top + 16 });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [t1], targetTouches: [t1], changedTouches: [t1], bubbles: true }));
    const t2 = new Touch({ identifier: 1, target: el, clientX: r.left + 90, clientY: r.top + 16 });
    el.dispatchEvent(new TouchEvent('touchmove', { touches: [t2], targetTouches: [t2], changedTouches: [t2], bubbles: true }));
  });
  await p.waitForTimeout(200);
  imgs.current['14-thread-swipe-reply'] = await snap(p, 'current', '14-thread-swipe-reply');
  await p.evaluate(() => {
    const el = document.querySelector('[data-chat-bubble="m3"]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const t3 = new Touch({ identifier: 1, target: el, clientX: r.left + 90, clientY: r.top + 16 });
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], targetTouches: [], changedTouches: [t3], bubbles: true }));
  });
  await p.waitForTimeout(300);

  // Reply Preview Bar is open from swipe-to-reply!
  imgs.current['16-thread-reply-bar'] = await snap(p, 'current', '16-thread-reply-bar');
  await p.locator('button[aria-label="Cancel reply"]').click();
  await p.waitForTimeout(250);

  // Message Long-Press on 'm3' (mine!)
  await p.locator('[data-chat-bubble="m3"]').click({ button: 'right' });
  await p.waitForTimeout(400);
  imgs.current['15-thread-msg-longpress'] = await snap(p, 'current', '15-thread-msg-longpress');

  // Message Info Sheet
  await p.getByRole('button', { name: 'Message info' }).click();
  await p.waitForTimeout(400);
  imgs.current['17-thread-msg-info'] = await snap(p, 'current', '17-thread-msg-info');
  await p.locator('[role="dialog"]:visible button[aria-label^="Close"]').first().click();
  await p.waitForTimeout(350);

  // Attach Sheet
  await p.locator('button[aria-label="Attach"]').click();
  await p.waitForTimeout(400);
  imgs.current['18-thread-attach-sheet'] = await snap(p, 'current', '18-thread-attach-sheet');
  await p.locator('[role="dialog"]:visible button[aria-label^="Close"]').first().click();
  await p.waitForTimeout(350);

  // Voice Note Recording Bar
  await p.locator('button[aria-label="Record voice note"]').click();
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('.gx-chat-header')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await p.waitForTimeout(150);
  imgs.current['19-thread-voice-or-send'] = await snap(p, 'current', '19-thread-voice-or-send');
  await p.locator('button[aria-label*="Cancel"]').first().click().catch(() => {});
  await p.waitForTimeout(300);

  // Group Info Screen
  await p.locator('.gx-chat-header button').filter({ hasText: '200L Environmental Management' }).first().click();
  await p.waitForTimeout(500);
  imgs.current['20-chat-info-screen'] = await snap(p, 'current', '20-chat-info-screen');

  await ctx.close();
}

await browser.close();

/* ================================================================== *
 * MANIFEST
 * ================================================================== */
const manifest = {
  batchId: 'batch3',
  batchTitle: 'Batch 3 — Chats, Swipe/Slide Gestures, Long-Press & Group Creation',
  batchSub: 'Conversation list · filter pills · bidirectional chat row swipes · long-press menus · delete confirm · search · new chat & group creation · thread swipe-to-reply · message actions · read receipts · attach · voice notes · chat info',
  scenarios: [
    {
      id: '01-chats-list-all',
      title: 'Chats List (All + Pinned)',
      summary: 'Chats tab root showing pinned conversations, unread badges, and conversation list.',
      versions: {
        origA: { img: imgs.origA['01-chats-list-all'], status: 'ok', note: 'Horizontal pinned classrooms + Join class tile + list.' },
        origB: { img: imgs.origB['01-chats-list-all'], status: 'diff', badge: '3-col grid', note: '3-column pinned cards above filters + Calls icon in header.' },
        refined: { img: imgs.refined['01-chats-list-all'], status: 'ok', note: '4-avatar pinned rail + swipeable grouped list + New group CTA.' },
        final: { img: imgs.final['01-chats-list-all'], status: 'ok', note: 'Live radar banner + pinned rail with glass unread bubbles.' },
        current: { img: imgs.current['01-chats-list-all'], status: 'ok', note: 'Pinned horizontal rail + filter chips + bidirectional SwipeRow list.' },
      },
    },
    {
      id: '02-chats-filter-unread',
      title: 'Chats Filter: Unread',
      summary: 'Filtering conversations down to threads with unread messages.',
      versions: {
        origA: { img: imgs.origA['02-chats-filter-unread'], status: 'ok' },
        origB: { img: imgs.origB['02-chats-filter-unread'], status: 'ok' },
        refined: { img: imgs.refined['02-chats-filter-unread'], status: 'ok' },
        final: { img: imgs.final['02-chats-filter-unread'], status: 'ok' },
        current: { img: imgs.current['02-chats-filter-unread'], status: 'ok', note: 'Live unread count badge on Unread tab.' },
      },
    },
    {
      id: '03-chats-filter-classes',
      title: 'Chats Filter: Classes',
      summary: 'Classes filter isolating department and cohort class rooms.',
      versions: {
        origA: { img: imgs.origA['03-chats-filter-classes'], status: 'ok' },
        origB: { img: imgs.origB['03-chats-filter-classes'], status: 'ok' },
        refined: { img: imgs.refined['03-chats-filter-classes'], status: 'ok' },
        final: { img: imgs.final['03-chats-filter-classes'], status: 'ok' },
        current: { img: imgs.current['03-chats-filter-classes'], status: 'ok' },
      },
    },
    {
      id: '04-chats-filter-groups',
      title: 'Chats Filter: Groups',
      summary: 'Groups filter isolating custom study squads and project groups.',
      versions: {
        origA: { img: imgs.origA['04-chats-filter-groups'], status: 'ok' },
        origB: { img: imgs.origB['04-chats-filter-groups'], status: 'ok' },
        refined: { img: imgs.refined['04-chats-filter-groups'], status: 'ok' },
        final: { img: imgs.final['04-chats-filter-groups'], status: 'ok' },
        current: { img: imgs.current['04-chats-filter-groups'], status: 'ok' },
      },
    },
    {
      id: '05-chats-swipe-left',
      title: 'Chat Row Swipe Left (Actions)',
      summary: 'Swiping a conversation row left to reveal Mute, Archive, and Delete actions.',
      versions: {
        origA: { img: imgs.origA['05-chats-swipe-left'], status: 'ok', note: 'CSS scroll-snap (.swipe) reveals Mute, Archive, Delete.' },
        origB: { status: 'missing', note: 'Original B has no swipe-to-reveal gestures on chat rows.' },
        refined: { img: imgs.refined['05-chats-swipe-left'], status: 'ok', note: 'Pointer-drag SwipeRow reveals Mute, Archive, Delete.' },
        final: { img: imgs.final['05-chats-swipe-left'], status: 'ok', note: 'Spring SwipeRow reveals Mute, Archive, Delete.' },
        current: { img: imgs.current['05-chats-swipe-left'], status: 'ok', note: 'SwipeRow reveals Mute, Archive, Delete with haptic snap.' },
      },
    },
    {
      id: '06-chats-swipe-right',
      title: 'Chat Row Swipe Right (Pin / Read)',
      summary: 'Bidirectional swipe right on a conversation row to reveal Pin and Read/Unread.',
      versions: {
        origA: { status: 'missing', note: 'Left-swipe only.' },
        origB: { status: 'missing', note: 'No swipe gestures.' },
        refined: { status: 'missing', note: 'Left-swipe only.' },
        final: { img: imgs.final['06-chats-swipe-right'], status: 'ok', note: 'Swiping right reveals Pin + Mark Read.' },
        current: { img: imgs.current['06-chats-swipe-right'], status: 'ok', note: 'Leading SwipeRow actions: Pin + Read/Unread.' },
      },
    },
    {
      id: '07-chats-longpress-menu',
      title: 'Chat Row Long-Press Menu',
      summary: 'Press-and-hold / context menu on a chat row for Pin, Read, Mute, Archive, and Delete.',
      versions: {
        origA: { img: imgs.origA['07-chats-longpress-menu'], status: 'ok' },
        origB: { status: 'missing', note: 'Original B has no chat row context menu.' },
        refined: { img: imgs.refined['07-chats-longpress-menu'], status: 'ok' },
        final: { img: imgs.final['07-chats-longpress-menu'], status: 'ok' },
        current: { img: imgs.current['07-chats-longpress-menu'], status: 'ok', note: 'AnchoredActions popover anchored to row.' },
      },
    },
    {
      id: '08-chats-delete-confirm',
      title: 'Delete Conversation Confirm',
      summary: 'Confirmation dialog explaining local removal vs other members keeping their copy.',
      versions: {
        origA: { img: imgs.origA['08-chats-delete-confirm'], status: 'ok' },
        origB: { status: 'missing', note: 'No delete chat flow.' },
        refined: { img: imgs.refined['08-chats-delete-confirm'], status: 'ok' },
        final: { img: imgs.final['08-chats-delete-confirm'], status: 'ok' },
        current: { img: imgs.current['08-chats-delete-confirm'], status: 'ok', note: 'DeleteConversationDialog hides chat locally.' },
      },
    },
    {
      id: '09-chats-search-filter',
      title: 'Chats Search / Live Filter',
      summary: 'Searching conversations by course code or person name ("CSC").',
      versions: {
        origA: { img: imgs.origA['09-chats-search-filter'], status: 'diff', badge: 'Dedicated screen', note: 'Pushes global Search screen.' },
        origB: { img: imgs.origB['09-chats-search-filter'], status: 'ok', note: 'Inline live filter in Chats list.' },
        refined: { img: imgs.refined['09-chats-search-filter'], status: 'diff', badge: 'Dedicated screen', note: 'Pushes SearchScreen.' },
        final: { img: imgs.final['09-chats-search-filter'], status: 'diff', badge: 'Dedicated screen', note: 'Pushes global Search screen.' },
        current: { img: imgs.current['09-chats-search-filter'], status: 'ok', note: 'Inline search or dedicated search view filtering live threads.' },
      },
    },
    {
      id: '10-chats-newchat-sheet',
      title: 'New Chat Sheet',
      summary: 'Compose button opening New Chat picker with search, New group, and suggested people.',
      versions: {
        origA: { img: imgs.origA['10-chats-newchat-sheet'], status: 'ok' },
        origB: { img: imgs.origB['10-chats-newchat-sheet'], status: 'diff', badge: 'Toast only', note: 'Shows toast without a sheet.' },
        refined: { img: imgs.refined['10-chats-newchat-sheet'], status: 'ok' },
        final: { img: imgs.final['10-chats-newchat-sheet'], status: 'ok' },
        current: { img: imgs.current['10-chats-newchat-sheet'], status: 'ok' },
      },
    },
    {
      id: '11-new-group-screen',
      title: 'New Group Creation',
      summary: 'Empty New Group flow before entering name or selecting members.',
      versions: {
        origA: { img: imgs.origA['11-new-group-screen'], status: 'ok' },
        origB: { status: 'missing', note: 'No New group creation flow.' },
        refined: { img: imgs.refined['11-new-group-screen'], status: 'ok' },
        final: { img: imgs.final['11-new-group-screen'], status: 'ok' },
        current: { img: imgs.current['11-new-group-screen'], status: 'ok', note: 'CreateGroupModal full-page flow.' },
      },
    },
    {
      id: '12-new-group-selected',
      title: 'New Group (Name + Members)',
      summary: 'New Group state with group name filled and classmates selected.',
      versions: {
        origA: { img: imgs.origA['12-new-group-selected'], status: 'ok' },
        origB: { status: 'missing', note: 'No New group creation flow.' },
        refined: { img: imgs.refined['12-new-group-selected'], status: 'ok' },
        final: { img: imgs.final['12-new-group-selected'], status: 'ok' },
        current: { img: imgs.current['12-new-group-selected'], status: 'ok' },
      },
    },
    {
      id: '13-thread-class-room',
      title: 'Thread: Class Room',
      summary: 'Active class room conversation thread with glass header, bubbles, and composer.',
      versions: {
        origA: { img: imgs.origA['13-thread-class-room'], status: 'ok' },
        origB: { img: imgs.origB['13-thread-class-room'], status: 'ok' },
        refined: { img: imgs.refined['13-thread-class-room'], status: 'ok' },
        final: { img: imgs.final['13-thread-class-room'], status: 'ok' },
        current: { img: imgs.current['13-thread-class-room'], status: 'ok' },
      },
    },
    {
      id: '14-thread-swipe-reply',
      title: 'Message Swipe-to-Reply',
      summary: 'Dragging a message bubble right to reveal the reply icon and quote the message.',
      versions: {
        origA: { status: 'missing', note: 'Reply via long-press menu only.' },
        origB: { status: 'missing', note: 'No message swipe-to-reply.' },
        refined: { status: 'missing', note: 'Reply via long-press menu only.' },
        final: { img: imgs.final['14-thread-swipe-reply'], status: 'ok', note: 'Spring slide reveals reply icon.' },
        current: { img: imgs.current['14-thread-swipe-reply'], status: 'ok', note: 'Touch swipe right reveals Reply badge and quotes message.' },
      },
    },
    {
      id: '15-thread-msg-longpress',
      title: 'Message Long-Press Menu',
      summary: 'Press-and-hold on a message bubble revealing emoji reaction bar and action menu.',
      versions: {
        origA: { img: imgs.origA['15-thread-msg-longpress'], status: 'ok' },
        origB: { status: 'missing', note: 'No message action menu.' },
        refined: { img: imgs.refined['15-thread-msg-longpress'], status: 'ok' },
        final: { img: imgs.final['15-thread-msg-longpress'], status: 'ok' },
        current: { img: imgs.current['15-thread-msg-longpress'], status: 'ok', note: 'Fluent emoji reaction tray + AnchoredActions.' },
      },
    },
    {
      id: '16-thread-reply-bar',
      title: 'Active Reply Preview Bar',
      summary: 'Quoted reply banner docked above the thread message composer.',
      versions: {
        origA: { img: imgs.origA['16-thread-reply-bar'], status: 'ok' },
        origB: { status: 'missing', note: 'No interactive reply composer bar.' },
        refined: { img: imgs.refined['16-thread-reply-bar'], status: 'ok' },
        final: { img: imgs.final['16-thread-reply-bar'], status: 'ok' },
        current: { img: imgs.current['16-thread-reply-bar'], status: 'ok' },
      },
    },
    {
      id: '17-thread-msg-info',
      title: 'Message Info (Read Receipts)',
      summary: 'Read, Delivered, and Sent timestamp sheet for an outgoing message.',
      versions: {
        origA: { img: imgs.origA['17-thread-msg-info'], status: 'ok' },
        origB: { status: 'missing', note: 'No Message info sheet.' },
        refined: { img: imgs.refined['17-thread-msg-info'], status: 'ok' },
        final: { status: 'missing', note: 'Message info sheet omitted in Final prototype.' },
        current: { img: imgs.current['17-thread-msg-info'], status: 'ok', note: 'Synced room receipt status + explanation.' },
      },
    },
    {
      id: '18-thread-attach-sheet',
      title: 'Thread Attach Grid',
      summary: 'Attachment picker inside a conversation (Photo, Camera, File, Poll, Location/Event, Contact).',
      versions: {
        origA: { img: imgs.origA['18-thread-attach-sheet'], status: 'ok' },
        origB: { img: imgs.origB['18-thread-attach-sheet'], status: 'diff', badge: 'Inline tray', note: 'Expands inline row above composer instead of modal sheet.' },
        refined: { img: imgs.refined['18-thread-attach-sheet'], status: 'ok' },
        final: { img: imgs.final['18-thread-attach-sheet'], status: 'ok' },
        current: { img: imgs.current['18-thread-attach-sheet'], status: 'ok' },
      },
    },
    {
      id: '19-thread-voice-or-send',
      title: 'Thread Voice Note / Recording',
      summary: 'Tapping the microphone control to record or send a voice note in thread.',
      versions: {
        origA: { img: imgs.origA['19-thread-voice-or-send'], status: 'diff', badge: 'Instant send', note: 'Tap immediately sends mock voice bubble.' },
        origB: { img: imgs.origB['19-thread-voice-or-send'], status: 'ok', note: 'Inline Recording… 0:07 state.' },
        refined: { img: imgs.refined['19-thread-voice-or-send'], status: 'diff', badge: 'Instant send', note: 'Tap immediately sends mock 0:07 voice bubble.' },
        final: { img: imgs.final['19-thread-voice-or-send'], status: 'ok', note: 'Glass recording bar with Cancel & Send.' },
        current: { img: imgs.current['19-thread-voice-or-send'], status: 'ok', note: 'Live MediaRecorder voice capture bar.' },
      },
    },
    {
      id: '20-chat-info-screen',
      title: 'Group / Contact Info',
      summary: 'Conversation info screen with Mute/Search actions, shared media, members, and safety controls.',
      versions: {
        origA: { img: imgs.origA['20-chat-info-screen'], status: 'ok' },
        origB: { img: imgs.origB['20-chat-info-screen'], status: 'diff', badge: 'DM Profile only', note: 'DM header opens Profile; no Group Info screen.' },
        refined: { img: imgs.refined['20-chat-info-screen'], status: 'ok' },
        final: { img: imgs.final['20-chat-info-screen'], status: 'ok' },
        current: { img: imgs.current['20-chat-info-screen'], status: 'ok', note: 'GroupInfoDrawer with shared hub, members, mute & report.' },
      },
    },
  ],
};

const LABELS = { origA: 'Orig A', origB: 'Orig B', refined: 'Refined', final: 'Final', current: 'Current' };
const canonicalManifest = {
  batchId: 'batch3',
  batchLabel: 'Batch 3 of 5',
  batchTitle: 'Chats, Swipe/Slide Gestures, Long-Press & Group Creation',
  batchDescription:
    'Side-by-side comparison of the Chats root, filter pills, bidirectional chat-row swipes, long-press context menus, delete confirmation, search, new chat & group creation, thread swipe-to-reply, message action trays, read receipts, attach sheets, voice notes, and chat info.',
  rows: manifest.scenarios.map((s) => ({
    id: s.id,
    title: s.title,
    diffSummary: s.summary,
    summary: s.summary,
    cells: Object.fromEntries(
      Object.entries(s.versions).map(([k, v]) => [
        k,
        {
          status: v.status,
          ...(v.badge ? { badge: v.badge } : {}),
          ...(v.img ? { image: v.img } : {}),
          title: `${s.title} (${LABELS[k]})`,
          ...(v.note ? { note: v.note } : {}),
        },
      ]),
    ),
  })),
};

await writeFile(path.join(ROOT, 'comparison', 'batch3-manifest.json'), JSON.stringify(canonicalManifest, null, 2));
console.log('Batch 3 manifest & screenshots written cleanly.');
