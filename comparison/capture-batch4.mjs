// Batch 4 (Campus, Notices, Timetable, Calendar, Library, GPA, Study Partners & Focus)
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
const OUT = path.join(ROOT, 'comparison/shots/batch4');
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
    id: '01-campus-root',
    title: 'Campus Root (Hero, Today & Toolkit)',
    diffSummary: 'Orig B pairs Next class hero + inline Timetable + single Notice board card + 2×2 toolkit; Orig A/Refined/Final/Current share Countdown hero, weekday selector, 6-door Do more grid, and study streak/Focus entry.',
  },
  {
    id: '02-campus-checkin-sheet',
    title: 'Class Check-In Sheet',
    diffSummary: 'Orig A, Refined & Current show QR scanner/frame + verified venue; Final replaces QR with a campus vector map + status segment (Holding/Late/Moved/Cancelled); absent in Orig B.',
  },
  {
    id: '03-campus-checkin-done',
    title: 'Class Check-In Confirmed',
    diffSummary: 'Orig A, Refined & Current flip the sheet to an in-place "You’re checked in" state block; Final closes the sheet and confirms via toast ("Checked in. 32 classmates are here").',
  },
  {
    id: '04-notices-board',
    title: 'Notice Board (All Scopes)',
    diffSummary: 'All 5 builds filter notices by scope with search/mark-read; Current App adds official source badges, unread dots, and reviewer metadata.',
  },
  {
    id: '05-notices-filter-scope',
    title: 'Notice Board: Department / Faculty Scope',
    diffSummary: 'All 5 builds narrow notices to Department/Faculty scope via top pills.',
  },
  {
    id: '06-notice-detail',
    title: 'Notice Detail Screen',
    diffSummary: 'Orig A, Refined, Final & Current push a dedicated Notice reading screen with serif headline, author role & share/save actions; Orig B expands notices inline in an accordion.',
  },
  {
    id: '07-notice-acknowledged',
    title: 'Notice Acknowledged State',
    diffSummary: 'Orig A, Refined, Final & Current persist explicit "Acknowledged" confirmation + reader count; Orig B clears the unread dot on inline expand.',
  },
  {
    id: '08-timetable-week',
    title: 'Weekly Timetable (Mon–Fri)',
    diffSummary: 'Orig A, Refined, Final & Current push a dedicated Timetable with weekday pills, timeline cards, and class-chat/reminder actions; Orig B embeds Today’s Timetable on Campus.',
  },
  {
    id: '09-timetable-day-switch',
    title: 'Timetable: Switch Weekday',
    diffSummary: 'All 5 builds update the class timeline when switching weekday pills (Mon–Fri; Orig B via 7-day Calendar strip).',
  },
  {
    id: '10-schedule-add-sheet',
    title: 'Add to Schedule Sheet',
    diffSummary: 'Orig A, Refined, Final & Current open a personal/study block sheet from Timetable/Calendar +; absent in Orig B.',
  },
  {
    id: '11-calendar-month',
    title: 'Academic Calendar (Month / Week)',
    diffSummary: 'Orig A, Refined, Final & Current render a full month grid with event-type dots; Orig B uses a 7-day Week 8 pill strip.',
  },
  {
    id: '12-calendar-day-events',
    title: 'Calendar: Selected Day Events',
    diffSummary: 'Selecting a scheduled day lists exams, deadlines, classes & RSVP/reminder actions across all 5 builds.',
  },
  {
    id: '13-library-all',
    title: 'Study Library (Materials & Past Questions)',
    diffSummary: 'All 5 builds list past questions, handouts & notes with search, type filters, and file metadata.',
  },
  {
    id: '14-library-filter-pastq',
    title: 'Library: Past Questions Filter',
    diffSummary: 'All 5 builds filter the Library down to Past Questions via category pills.',
  },
  {
    id: '15-library-upload-sheet',
    title: 'Library: Upload / Share Material Sheet',
    diffSummary: 'Orig A, Refined, Final & Current open an Upload/Share material sheet with course code & visibility scope; absent in Orig B.',
  },
  {
    id: '16-gpa-calculator',
    title: 'GPA Calculator (5.0 Ring + Courses)',
    diffSummary: 'All 5 builds compute CGPA on GSU’s 5.0 scale with a circular progress ring, unit steppers, and A–F grade pills.',
  },
  {
    id: '17-gpa-grade-update',
    title: 'GPA Calculator: Add Course / Grade Edit',
    diffSummary: 'All 5 builds recalculate the GPA ring & standing live on grade edits or adding a course.',
  },
  {
    id: '18-study-partners',
    title: 'Study Partners & Course Matching',
    diffSummary: 'Orig A, Refined, Final & Current match classmates by shared courses with DM triggers; absent in Orig B.',
  },
  {
    id: '19-focus-room',
    title: 'Focus Room (25-Min Study Sprint)',
    diffSummary: 'All 5 builds launch a full-bleed dark Focus Room timer (25:00) with sprint modes or classmate presence.',
  },
  {
    id: '20-focus-timer-running',
    title: 'Focus Room: Timer Running State',
    diffSummary: 'All 5 builds tick down the live 25-minute timer (24:59) with active Pause/Resume controls.',
  },
];

const results = {};
for (const s of SCENARIOS) {
  results[s.id] = { id: s.id, title: s.title, diffSummary: s.diffSummary, cells: {} };
}

async function shot(page, buildId, scenId, target, status = 'ok', note = '') {
  const file = path.join(OUT, buildId, `${scenId}.jpg`);
  const rel = `shots/batch4/${buildId}/${scenId}.jpg`;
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
// 1) ORIGINAL A (http://127.0.0.1:4101/original-a.html)
// -----------------------------------------------------------------------------
async function captureOrigA(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4101/original-a.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => { st.account = 'approved'; applyAccount(); });
  await waitStable(page, 400);

  const phone = page.locator('.phone');
  await page.locator('.tabbar button[data-tab="campus"]').click();
  await waitStable(page, 450);

  // 01 Campus root
  await shot(page, 'origA', '01-campus-root', phone);

  // 02 Check-in sheet
  await page.locator('[data-sheet="checkin"]').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '02-campus-checkin-sheet', phone);

  // 03 Check-in confirmed
  await page.locator('#ov button:has-text("Check in")').click();
  await waitStable(page, 450);
  await shot(page, 'origA', '03-campus-checkin-done', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);

  // 04 Notice board (All)
  await page.locator('.tile[data-go="notices"]').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '04-notices-board', phone);

  // 05 Notice board Dept filter
  await page.locator('[data-set="nf:Dept"]').click();
  await waitStable(page, 320);
  await shot(page, 'origA', '05-notices-filter-scope', phone);
  await page.locator('[data-set="nf:all"]').click();
  await waitStable(page, 250);

  // 06 Notice detail
  await page.locator('#nres .card[data-go^="notice:"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '06-notice-detail', phone);

  // 07 Notice acknowledged
  await page.locator('button[data-act^="ack:"]').click();
  await waitStable(page, 350);
  await shot(page, 'origA', '07-notice-acknowledged', phone);

  // Back to Campus
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 320);
  await page.locator('.nav [data-back]:visible').last().click();
  await page.evaluate(() => { document.querySelectorAll('#toast,.toast').forEach((t) => { t.innerHTML = ''; t.classList.remove('on'); }); });
  await waitStable(page, 350);

  // 08 Timetable week
  await page.locator('.tile[data-go="timetable"]').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '08-timetable-week', phone);

  // 09 Timetable switch day (Wed)
  await page.locator('[data-set="day:Wed"]').click();
  await waitStable(page, 320);
  await shot(page, 'origA', '09-timetable-day-switch', phone);

  // 10 Add to schedule sheet
  await page.locator('.nav [data-sheet="addclass"]:visible').last().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '10-schedule-add-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 11 Calendar month
  await page.locator('.tile[data-go="calendar"]').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '11-calendar-month', phone);

  // 12 Calendar selected day (Dec 11: Lab report deadline)
  await page.locator('[data-set="cd:11"]').click();
  await waitStable(page, 320);
  await shot(page, 'origA', '12-calendar-day-events', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 13 Library all
  await page.locator('.tile[data-go="library"]').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '13-library-all', phone);

  // 14 Library Past questions
  await page.locator('[data-set="lf:Past questions"]').click();
  await waitStable(page, 320);
  await shot(page, 'origA', '14-library-filter-pastq', phone);

  // 15 Library upload/share sheet
  await page.locator('[data-sheet="composer:file"]:visible').last().click();
  await waitStable(page, 420);
  await shot(page, 'origA', '15-library-upload-sheet', phone);
  await page.evaluate(() => { closeSheet(true); });
  await waitStable(page, 250);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 16 GPA calculator
  await page.locator('.tile[data-go="gpa"]').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '16-gpa-calculator', phone);

  // 17 GPA grade update + add course
  await page.locator('[data-act="gpaAdd"]:visible').last().click();
  await waitStable(page, 350);
  await shot(page, 'origA', '17-gpa-grade-update', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 18 Study partners
  await page.locator('.tile[data-go="partners"]').click();
  await waitStable(page, 420);
  await shot(page, 'origA', '18-study-partners', phone);
  await page.locator('.nav [data-back]:visible').last().click();
  await waitStable(page, 350);

  // 19 Focus room
  await page.locator('button[data-act="focus"]').click();
  await waitStable(page, 450);
  await shot(page, 'origA', '19-focus-room', phone);

  // 20 Focus timer running
  await page.locator('button[data-act="focusToggle"]').click();
  await waitStable(page, 1300);
  await shot(page, 'origA', '20-focus-timer-running', phone);

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 2) ORIGINAL B (http://127.0.0.1:4101/original-b.html)
// -----------------------------------------------------------------------------
async function captureOrigB(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4101/original-b.html', { waitUntil: 'networkidle' });
  await waitStable(page, 400);

  const phone = page.locator('[class*="rounded-[52px]"]').first();
  await page.locator('aside').getByRole('button', { name: 'Campus', exact: true }).first().click();
  await waitStable(page, 450);

  // 01 Campus root
  await shot(page, 'origB', '01-campus-root', phone);
  await shot(page, 'origB', '02-campus-checkin-sheet', null, 'missing', 'No class QR/GPS check-in sheet in Original B.');
  await shot(page, 'origB', '03-campus-checkin-done', null, 'missing', 'No class check-in confirmation in Original B.');

  // 04 Notice board
  await phone.locator('button:visible:has-text("Notice board")').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '04-notices-board', phone);

  // 05 Notice board Department filter
  await phone.locator('button:visible:has-text("Department")').last().click();
  await waitStable(page, 320);
  await shot(page, 'origB', '05-notices-filter-scope', phone);
  await phone.locator('button:visible').filter({ hasText: /^All$/ }).last().click();
  await waitStable(page, 250);

  // 06 Notice detail (inline accordion in Orig B; n1 starts expanded, expand n2)
  const secondNotice = phone.locator('article:visible button').nth(1);
  if (await secondNotice.count()) await secondNotice.click();
  await waitStable(page, 320);
  await shot(page, 'origB', '06-notice-detail', phone, 'diff', 'Notices expand inline in an accordion card rather than pushing a Notice Detail screen.');

  // 07 Mark all read (no explicit Acknowledge button)
  await phone.locator('button:visible:has-text("Mark all read")').last().click();
  await waitStable(page, 350);
  await shot(page, 'origB', '07-notice-acknowledged', phone, 'diff', 'Uses "Mark all read" + clearing unread dots instead of per-notice Acknowledge.');

  // Wait for toast to auto-dismiss before next screens
  await waitStable(page, 2200);

  // Back to Campus
  await phone.locator('button:visible[aria-label="Back"]').last().click();
  await waitStable(page, 350);

  // 08 Timetable (scroll down Campus or capture Campus Today's timetable)
  await phone.evaluate((el) => {
    const sc = el.querySelector('[class*="overflow-y-auto"]');
    if (sc) sc.scrollTop = sc.scrollHeight;
  });
  await waitStable(page, 350);
  await shot(page, 'origB', '08-timetable-week', phone, 'diff', 'No separate Timetable push screen; today’s classes live inline on Campus (scrolled down).');
  await phone.evaluate((el) => {
    const sc = el.querySelector('[class*="overflow-y-auto"]');
    if (sc) sc.scrollTop = 0;
  });
  await waitStable(page, 250);

  // 11 Calendar (7-day week strip)
  await phone.locator('button:visible:has-text("Calendar")').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '11-calendar-month', phone, 'diff', '7-day "Week 8" strip instead of a full month calendar grid.');

  // 09 & 12 Calendar day switch (e.g. W 19)
  await phone.locator('button:visible:has-text("19")').last().click();
  await waitStable(page, 320);
  await shot(page, 'origB', '09-timetable-day-switch', phone, 'diff', 'Day switching lives on the Calendar 7-day strip rather than a standalone Timetable.');
  await shot(page, 'origB', '12-calendar-day-events', phone);
  await shot(page, 'origB', '10-schedule-add-sheet', null, 'missing', 'No Add to schedule sheet in Original B.');

  await phone.locator('button:visible[aria-label="Back"]').last().click();
  await waitStable(page, 350);

  // 13 Library all
  await phone.locator('button:visible:has-text("Library")').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '13-library-all', phone);

  // 14 Library Past Questions
  await phone.locator('button:visible:has-text("Past Questions")').last().click();
  await waitStable(page, 320);
  await shot(page, 'origB', '14-library-filter-pastq', phone);
  await shot(page, 'origB', '15-library-upload-sheet', null, 'missing', 'No Upload / Share material sheet in Original B.');

  await phone.locator('button:visible[aria-label="Back"]').last().click();
  await waitStable(page, 350);

  // 16 GPA
  await phone.locator('button:visible:has-text("GPA")').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '16-gpa-calculator', phone);

  // 17 GPA grade / unit edit
  await phone.locator('button:visible[aria-label="More units"]').first().click();
  await waitStable(page, 320);
  await shot(page, 'origB', '17-gpa-grade-update', phone);
  await phone.locator('button:visible[aria-label="Back"]').last().click();
  await waitStable(page, 350);

  // 18 Study partners (missing)
  await shot(page, 'origB', '18-study-partners', null, 'missing', 'No Study partners matching screen in Original B.');

  // 19 Focus room
  await phone.locator('button:visible:has-text("Focus room")').first().click();
  await waitStable(page, 420);
  await shot(page, 'origB', '19-focus-room', phone);

  // 20 Focus timer running
  await phone.locator('button:visible[aria-label="Start"]').last().click();
  await waitStable(page, 1300);
  await shot(page, 'origB', '20-focus-timer-running', phone);

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 3) REFINED (http://127.0.0.1:4102/)
// -----------------------------------------------------------------------------
async function captureRefined(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 950 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4102/', { waitUntil: 'networkidle' });
  await waitStable(page, 450);

  const phone = page.locator('.ios');
  const navTab = (t) => page.locator('.ios nav button').filter({ hasText: t }).first();
  await navTab('Campus').click();
  await waitStable(page, 450);

  // 01 Campus root
  await shot(page, 'refined', '01-campus-root', phone);

  // 02 Check-in sheet
  await page.locator('.ios button:has-text("Check in")').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '02-campus-checkin-sheet', phone);

  // 03 Check-in confirmed
  await page.locator('.ios [class*="z-[70]"] button:has-text("Check in")').click();
  await waitStable(page, 1200);
  await shot(page, 'refined', '03-campus-checkin-done', phone);
  await page.locator('.ios [class*="z-[70]"] button:has-text("Done")').click();
  await waitStable(page, 350);

  // 04 Notice board
  await page.locator('.ios button:has-text("Notice board")').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '04-notices-board', phone);

  // 05 Notice board Department filter
  await page.locator('.ios .a-push').last().getByRole('button', { name: 'Department', exact: true }).click();
  await waitStable(page, 320);
  await shot(page, 'refined', '05-notices-filter-scope', phone);
  await page.locator('.ios .a-push').last().getByRole('button', { name: 'All', exact: true }).click();
  await waitStable(page, 250);

  // 06 Notice detail
  await page.locator('.ios .a-push').last().locator('.space-y-3 button').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '06-notice-detail', phone);

  // 07 Notice acknowledged
  await page.locator('.ios .a-push').last().locator('button:has-text("Acknowledge")').click();
  await waitStable(page, 350);
  await shot(page, 'refined', '07-notice-acknowledged', phone);

  // Back twice to Campus
  await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').click();
  await waitStable(page, 320);
  await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').click();
  await waitStable(page, 380);

  // 08 Timetable week
  await page.locator('.ios button:has-text("Timetable")').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '08-timetable-week', phone);

  // 09 Timetable switch day (Wed)
  await page.locator('.ios .a-push').last().locator('button:has-text("Wed")').click();
  await waitStable(page, 320);
  await shot(page, 'refined', '09-timetable-day-switch', phone);

  // 10 Add to schedule sheet
  await page.locator('.ios .a-push').last().locator('button[aria-label="Add personal block"]').click();
  await waitStable(page, 450);
  await shot(page, 'refined', '10-schedule-add-sheet', phone);
  await page.locator('.ios [class*="z-[70]"] .a-fade').click({ position: { x: 20, y: 20 }, force: true });
  await waitStable(page, 420);
  await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').click();
  await waitStable(page, 380);

  // 11 Calendar month
  await page.locator('.ios button:has-text("Calendar")').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '11-calendar-month', phone);

  // 12 Calendar selected day (12)
  await page.locator('.ios .a-push').last().locator('button').filter({ hasText: /^12$/ }).first().click();
  await waitStable(page, 320);
  await shot(page, 'refined', '12-calendar-day-events', phone);
  await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').click();
  await waitStable(page, 380);

  // 13 Library all
  await page.locator('.ios button:has-text("Library")').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '13-library-all', phone);

  // 14 Library Past questions
  await page.locator('.ios .a-push').last().getByRole('button', { name: 'Past questions', exact: true }).click();
  await waitStable(page, 320);
  await shot(page, 'refined', '14-library-filter-pastq', phone);

  // 15 Library upload sheet
  await page.locator('.ios .a-push').last().locator('button[aria-label="Share a file"]').click();
  await waitStable(page, 450);
  await shot(page, 'refined', '15-library-upload-sheet', phone);
  await page.locator('.ios [class*="z-[70]"] .a-fade').click({ position: { x: 20, y: 20 }, force: true });
  await waitStable(page, 420);
  await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').click();
  await waitStable(page, 380);

  // 16 GPA calculator
  await page.locator('.ios button').filter({ hasText: /^GPA/ }).first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '16-gpa-calculator', phone);

  // 17 GPA grade update / unit bump
  await page.locator('.ios .a-push').last().locator('button[aria-label="More units"]').first().click();
  await waitStable(page, 350);
  await shot(page, 'refined', '17-gpa-grade-update', phone);
  await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').click();
  await waitStable(page, 380);

  // 18 Study partners
  await page.locator('.ios button:has-text("Study partners")').first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '18-study-partners', phone);
  await page.locator('.ios .a-push').last().locator('button[aria-label="Back"]').click();
  await waitStable(page, 380);

  // 19 Focus room (streak button in Campus header)
  await page.locator('.ios button:has(svg)').filter({ hasText: /^\d+$/ }).first().click();
  await waitStable(page, 450);
  await shot(page, 'refined', '19-focus-room', phone);

  // 20 Focus timer running
  await page.locator('.ios [class*="z-[75]"] button[aria-label="Start"]').click();
  await waitStable(page, 1300);
  await shot(page, 'refined', '20-focus-timer-running', phone);

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 4) FINAL PROTOTYPE (http://127.0.0.1:4103/?app=native#app)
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
  await page.locator('button.tb[data-a="tab"][data-t="campus"]').click();
  await waitStable(page, 450);

  // 01 Campus root
  await shot(page, 'final', '01-campus-root', phone);

  // 02 Check-in sheet
  await page.locator('[data-pane="campus"] [data-a="checkin"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '02-campus-checkin-sheet', phone);

  // 03 Check-in confirmed (toast in Final)
  await page.locator('[data-a="docheckin"]').click();
  await waitStable(page, 450);
  await shot(page, 'final', '03-campus-checkin-done', phone, 'diff', 'Closes check-in sheet and confirms via toast ("Checked in. 32 classmates are here") instead of an in-sheet success block.');
  await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.className = 'toast'; });
  await waitStable(page, 250);

  const topLayer = page.locator('#stage .layer.push').last();

  // 04 Notice board
  await page.locator('[data-pane="campus"] [data-a="open"][data-s="notices"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '04-notices-board', phone);

  // 05 Notice board Department filter
  await topLayer.locator('[data-a="chip"][data-k="nfilter"][data-v="Department"]').click();
  await waitStable(page, 320);
  await shot(page, 'final', '05-notices-filter-scope', phone);
  await topLayer.locator('[data-a="chip"][data-k="nfilter"][data-v="all"]').click();
  await waitStable(page, 250);

  // 06 Notice detail
  await topLayer.locator('[data-a="notice"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '06-notice-detail', phone);

  // 07 Notice acknowledged / read & saved
  const saveBtn = topLayer.locator('[data-a="save"]').first();
  if (await saveBtn.count()) await saveBtn.click();
  await waitStable(page, 350);
  await shot(page, 'final', '07-notice-acknowledged', phone, 'diff', 'Opening a notice marks it read and toggling Bookmark saves it; Final has no separate Acknowledge button.');

  await page.evaluate(() => { popToRoot(true); const t = document.getElementById('toast'); if (t) t.className = 'toast'; });
  await waitStable(page, 350);

  // 08 Timetable week
  await page.locator('[data-pane="campus"] [data-a="open"][data-s="timetable"]').first().click();
  await waitStable(page, 420);
  await shot(page, 'final', '08-timetable-week', phone);

  // 09 Timetable switch day (Wed)
  await topLayer.locator('[data-a="day2"][data-v="Wed"]').click();
  await waitStable(page, 320);
  await shot(page, 'final', '09-timetable-day-switch', phone);

  // 10 Add to schedule sheet
  await topLayer.locator('[data-a="sched"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '10-schedule-add-sheet', phone);
  await page.evaluate(() => { closeSheet(true); popToRoot(true); });
  await waitStable(page, 350);

  // 11 Calendar month
  await page.locator('[data-pane="campus"] [data-a="open"][data-s="calendar"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '11-calendar-month', phone);

  // 12 Calendar selected day (2026-12-12)
  await topLayer.locator('[data-a="calsel"][data-d="12"]').click();
  await waitStable(page, 320);
  await shot(page, 'final', '12-calendar-day-events', phone);
  await page.evaluate(() => { popToRoot(true); });
  await waitStable(page, 350);

  // 13 Library all
  await page.locator('[data-pane="campus"] [data-a="open"][data-s="library"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '13-library-all', phone);

  // 14 Library Past questions
  await topLayer.locator('[data-a="chip"][data-k="lib"][data-v="Past questions"]').click();
  await waitStable(page, 320);
  await shot(page, 'final', '14-library-filter-pastq', phone);

  // 15 Library upload sheet
  await topLayer.locator('[data-a="upload"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '15-library-upload-sheet', phone);
  await page.evaluate(() => { closeSheet(true); popToRoot(true); });
  await waitStable(page, 350);

  // 16 GPA calculator
  await page.locator('[data-pane="campus"] [data-a="open"][data-s="gpa"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '16-gpa-calculator', phone);

  // 17 GPA add course
  await topLayer.locator('[data-a="addcourse"]').click();
  await waitStable(page, 350);
  await shot(page, 'final', '17-gpa-grade-update', phone);
  await page.evaluate(() => { popToRoot(true); const t = document.getElementById('toast'); if (t) t.className = 'toast'; });
  await waitStable(page, 350);

  // 18 Study partners
  await page.locator('[data-pane="campus"] [data-a="open"][data-s="partners"]').click();
  await waitStable(page, 420);
  await shot(page, 'final', '18-study-partners', phone);
  await page.evaluate(() => { popToRoot(true); });
  await waitStable(page, 350);

  // 19 Focus room
  await page.locator('[data-pane="campus"] [data-a="focus"]').click();
  await waitStable(page, 450);
  await shot(page, 'final', '19-focus-room', phone);

  // 20 Focus timer running
  await page.locator('[data-a="focustog"]').click();
  await waitStable(page, 1300);
  await shot(page, 'final', '20-focus-timer-running', phone);

  await ctx.close();
}

// -----------------------------------------------------------------------------
// 5) CURRENT APP (http://127.0.0.1:3000/)
// -----------------------------------------------------------------------------
async function captureCurrent(browser) {
  await fetch('http://127.0.0.1:54321/__reset', { method: 'POST' });

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
  await waitStable(page, 450);

  // Sign in as Amina Bello Musa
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

  // Go to Campus tab
  await page.locator('nav[aria-label="Primary navigation"] button:visible').filter({ hasText: 'Campus' }).first().click();
  await waitStable(page, 700);

  // 01 Campus root
  await shot(page, 'current', '01-campus-root', page);

  // 02 Class check-in sheet
  await page.locator('button[aria-label^="Check in to"]').click();
  await waitStable(page, 420);
  await shot(page, 'current', '02-campus-checkin-sheet', page);

  // 03 Class check-in confirmed
  await page.locator('button.checkin-confirm').click();
  await waitStable(page, 420);
  await shot(page, 'current', '03-campus-checkin-done', page);
  await page.locator('[role="dialog"] button:has-text("Done")').click();
  await waitStable(page, 350);

  // Helper to return to Campus
  const backToCampus = async () => {
    const back = page.locator('button[aria-label^="Back to"]').last();
    if (await back.count()) {
      await back.click();
      await waitStable(page, 420);
    }
  };

  // 04 Notice board
  await page.locator('button.door:has-text("Notice Board")').click();
  await waitStable(page, 600);
  await shot(page, 'current', '04-notices-board', page);

  // 05 Notice board Department filter
  await page.locator('[aria-label="Notice filters"] [role="tab"]:has-text("Department")').click();
  await waitStable(page, 350);
  await shot(page, 'current', '05-notices-filter-scope', page);
  await page.locator('[aria-label="Notice filters"] [role="tab"]:has-text("All")').click();
  await waitStable(page, 300);

  // 06 Notice detail (open first notice card)
  await page.locator('button.notice-card').first().click();
  await waitStable(page, 350);
  await shot(page, 'current', '06-notice-detail', page);

  // 07 Notice acknowledged (if not already auto-acknowledged on open, click Acknowledge; then wait for settled state)
  const ackBtn = page.locator('[aria-label="Notice detail"] button:has-text("Acknowledge")');
  if (await ackBtn.count() && await ackBtn.isEnabled()) {
    await ackBtn.click().catch(() => {});
  }
  await waitStable(page, 500);
  await shot(page, 'current', '07-notice-acknowledged', page);

  await page.locator('button[aria-label="Back to notice board"]').click();
  await waitStable(page, 350);
  await backToCampus();

  // 08 Timetable week
  await page.locator('button.door:has-text("Timetable")').click();
  await waitStable(page, 600);
  await shot(page, 'current', '08-timetable-week', page);

  // 09 Timetable switch day (select day pill index 2 / Wed)
  const ttDays = page.locator('.tt-screen [role="tab"]');
  if ((await ttDays.count()) >= 3) {
    await ttDays.nth(2).click();
    await waitStable(page, 320);
  }
  await shot(page, 'current', '09-timetable-day-switch', page);

  // 10 Add to schedule sheet
  await page.locator('button[aria-label="Add to schedule"]').last().click();
  await waitStable(page, 420);
  await shot(page, 'current', '10-schedule-add-sheet', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 350);
  await backToCampus();

  // 11 Calendar month
  await page.locator('button.door:has-text("Calendar")').click();
  await waitStable(page, 600);
  await shot(page, 'current', '11-calendar-month', page);

  // 12 Calendar selected day (pick second day with event dot, Dec 21)
  const calEvtDays = page.locator('.cal button.day:has(.ds-dot)');
  if ((await calEvtDays.count()) >= 2) await calEvtDays.nth(1).click();
  else if (await calEvtDays.count()) await calEvtDays.first().click();
  await waitStable(page, 350);
  await shot(page, 'current', '12-calendar-day-events', page);
  await backToCampus();

  // 13 Library all
  await page.locator('button.door:has-text("Library")').click();
  await waitStable(page, 600);
  await shot(page, 'current', '13-library-all', page);

  // 14 Library Past questions filter
  await page.locator('button.lib-chip:has-text("Past questions")').click();
  await waitStable(page, 320);
  await shot(page, 'current', '14-library-filter-pastq', page);

  // 15 Library upload sheet
  await page.locator('button[aria-label="Upload material"]').last().click();
  await waitStable(page, 420);
  await shot(page, 'current', '15-library-upload-sheet', page);
  await page.keyboard.press('Escape');
  await waitStable(page, 350);
  await backToCampus();

  // 16 GPA calculator
  await page.locator('button.door:has-text("GPA calculator")').click();
  await waitStable(page, 600);
  await shot(page, 'current', '16-gpa-calculator', page);

  // 17 GPA add course / grade edit
  await page.locator('button[aria-label="Add course"]').last().click();
  await waitStable(page, 350);
  const bBtn = page.locator('.gp').nth(1).getByRole('button', { name: 'B', exact: true });
  if (await bBtn.count()) {
    await bBtn.click();
    await waitStable(page, 250);
  }
  await shot(page, 'current', '17-gpa-grade-update', page);
  await backToCampus();

  // 18 Study partners
  await page.locator('button.door:has-text("Study partners")').click();
  await waitStable(page, 600);
  await shot(page, 'current', '18-study-partners', page);
  await backToCampus();

  // 19 Focus room
  await page.locator('button.focus-door').click();
  await waitStable(page, 500);
  await shot(page, 'current', '19-focus-room', page);

  // 20 Focus timer running
  await page.locator('button[aria-label="Start focus sprint"]').click();
  await waitStable(page, 1300);
  await shot(page, 'current', '20-focus-timer-running', page);

  await ctx.close();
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
    batchId: 'batch4',
    batchLabel: 'Batch 4 of 5',
    batchTitle: 'Campus Tab, Notice Board, Timetable, Calendar, Library, GPA & Focus',
    batchDescription: 'Side-by-side comparison of Campus hero & class QR check-in, Notice Board scopes & detail acknowledgement, weekly Timetable & Add-to-schedule, Academic Calendar, Study Library & upload sheets, 5.0 GPA calculator, Study Partners, and Focus Room sprints.',
    generatedAt: new Date().toISOString(),
    rows: SCENARIOS.map((s) => ({ ...results[s.id], summary: results[s.id].diffSummary, hasDifferences: true })),
  };
  fs.writeFileSync(path.join(ROOT, 'comparison/batch4-manifest.json'), JSON.stringify(manifest, null, 2));
  console.log('Wrote comparison/batch4-manifest.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
