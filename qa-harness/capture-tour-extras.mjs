/** Additional click-through coverage for the current interface. Uses only the local QA double. */
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.TOUR_BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.TOUR_OUT || 'qa-tour';
const MOCK = `http://127.0.0.1:${process.env.MOCK_PORT || 54321}`;
const manifestPath = path.join(OUT, 'manifest.json');
const report = JSON.parse(await readFile(manifestPath, 'utf8'));
report.manifest = report.manifest.filter(e => !e.tags?.includes('extended-tour'));
report.issues = report.issues.filter(e => !e.startsWith('extended:'));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/tmp/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
  env: { ...process.env, LD_LIBRARY_PATH: [process.env.LD_LIBRARY_PATH, '/tmp/al2023/lib'].filter(Boolean).join(':') },
});
let page;
let seq = 0;
let chapter;
const wait = (ms = 550) => page.waitForTimeout(ms);
const button = (name, exact = false) => page.getByRole('button', { name, exact }).filter({ visible: true }).first();
async function click(name, exact = false) { await button(name, exact).click({ timeout: 5000 }); await wait(); }
async function shot(title, trail) {
  await wait(250);
  const file = `extra-${String(++seq).padStart(3, '0')}`;
  await page.screenshot({ path: path.join(OUT, `${file}.png`), animations: 'disabled' });
  report.manifest.push({ chapter, file, title, description: `Click path: ${trail}. Captured at the normal viewport; test data only.`, tags: ['extended-tour'] });
  console.log(`✓ ${file} ${title}`);
}
async function scenario(name, fn) {
  try { await fn(); }
  catch (e) { report.issues.push(`extended: ${name}: ${e.message.split('\n')[0]}`); console.log(`SKIP ${name}: ${e.message.split('\n')[0]}`); }
  await writeFile(manifestPath, JSON.stringify(report, null, 2));
}
async function start(persona = 'student', width = 430) {
  if (page) await page.context().close();
  await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona }) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block', colorScheme: 'light' });
  await ctx.addInitScript(() => localStorage.setItem('gsu_theme', 'light'));
  page = await ctx.newPage();
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(BASE).origin?r.continue():r.abort());
  page.setDefaultTimeout(5000);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await click('Sign in', true);
  await page.locator('#idNumber').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await button('Campus', true).waitFor({ timeout: 30000 });
  await wait(1800);
  for (const name of ['Later', 'Not now', 'Dismiss']) if (await button(name, true).isVisible()) await click(name, true);
}
async function nav(name) {
  await page.locator('nav[aria-label="Primary navigation"], aside.app-rail, aside.glass-rail').getByRole('button', { name, exact: true }).filter({ visible: true }).first().click();
  await wait(850);
}
async function back() { await page.locator('button[data-shell-back="true"]:visible').first().click(); await wait(); }
async function settings() { await click(/Open your profile/); await click('Profile settings', true); }
async function close() {
  if (await page.getByRole('alertdialog').isVisible().catch(() => false) && await button('OK', true).count()) { await click('OK', true); }
  if (await button('Close camera', true).count()) await click('Close camera', true);
  const x = page.locator('[role=dialog] button[aria-label^="Close"], [role=dialog] button[aria-label^="Dismiss"], [role=dialog] button[aria-label^="Cancel"]').filter({ visible: true }).first();
  if (await x.count()) await x.click(); else await page.keyboard.press('Escape');
  await wait();
}

try {
  chapter = '5 · Campus, notices, academics and Explore';
  await start();
  await nav('Campus');
  await shot('Campus · actual phone viewport', 'Sign in → Campus');
  await scenario('Calendar', async () => {
    await click(/^Calendar/); await shot('Calendar · month and agenda', 'Campus → Calendar');
    await click('Next month', true); await shot('Calendar · next month', 'Campus → Calendar → Next month');
    await click('Previous month', true);
    await click('Add to schedule', true); await shot('Calendar · add personal entry', 'Campus → Calendar → Add to schedule');
    await close();
    await back();
  });
  await scenario('Focus room', async () => {
    await click(/^Focus room/); await shot('Focus room · ready', 'Campus → Focus room');
    await click('Start focus session', true); await shot('Focus room · running', 'Campus → Focus room → Start focus session');
    await click('Pause timer', true); await shot('Focus room · paused', 'Campus → Focus room → Start → Pause timer');
    await click('Reset timer', true); await shot('Focus room · reset', 'Campus → Focus room → Reset timer');
    for (const mode of ['Deep work', 'Exam prep']) { await click(mode, true); await shot(`Focus room · ${mode.toLowerCase()}`, `Campus → Focus room → ${mode}`); }
    await click('Back from focus room', true);
  });
  await scenario('Search', async () => {
    await nav('Explore'); await click('Search people, items, rides', true); await shot('Search · suggested and trending', 'Explore → Search people, items, rides');
    await page.getByLabel('Search campus', { exact: true }).fill('Ibrahim'); await wait(1200); await shot('Search · people results', 'Explore → Search → type Ibrahim');
    await page.getByLabel('Search campus', { exact: true }).fill('zzzxnotfound'); await wait(1200); await shot('Search · no matching results', 'Explore → Search → type an unmatched query');
    await click('Clear search', true); await shot('Search · cleared query', 'Explore → Search → Clear search');
    await click('Back', true);
  });
  await scenario('Rides', async () => { await nav('Explore'); await page.getByRole('tab', { name: 'Rides', exact: true }).click(); await shot('Rides & errands · preview', 'Explore → Rides'); });

  chapter = '6 · Me: profile and settings';
  await start(); await settings();
  for (const row of ['Language', 'Data saver & storage', 'Blocked people', 'Starred messages', 'Bookmarks', 'Help & who runs this']) {
    await scenario(row, async () => {
      await click(row); await shot(row, `Profile → Settings → ${row}`);
      if (row === 'Data saver & storage') {
        await page.getByRole('tablist', { name: 'Lite Mode', exact: true }).getByRole('tab', { name: 'On', exact: true }).click();
        await shot('Data saver · Lite mode on', 'Settings → Data saver & storage → Lite Mode On');
        await page.getByRole('tablist', { name: 'Lite Mode', exact: true }).getByRole('tab', { name: 'Auto', exact: true }).click();
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await shot('Data saver · storage and data controls', 'Settings → Data saver & storage → scroll down');
        await click('Delete account', true); await shot('Delete account · confirmation only', 'Settings → Data saver & storage → Delete account; not submitted'); await close();
        const offline = button('Saved for offline');
        if (await offline.count()) { await offline.click(); await wait(); await shot('Saved for offline', 'Profile → Settings → Data saver & storage → Saved for offline'); await back(); }
      }
      if (row === 'Help & who runs this') { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await shot('Help · legal and version information', 'Profile → Settings → Help & who runs this → scroll down'); }
      await back();
    });
  }
  await scenario('Password dialog', async () => { await click('Account security'); await click('Change password'); await shot('Change password · dialog', 'Settings → Account security → Change password'); await close(); await back(); });
  await scenario('Privacy lower', async () => { await click('Privacy & access'); await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await shot('Privacy · data and account controls', 'Settings → Privacy & access → scroll down'); await back(); });
  await scenario('Sign out confirmation', async () => { await click(/^Sign out$/); await shot('Sign out · confirmation', 'Settings → Sign out; confirmation not submitted'); await click('Cancel', true); });

  await start(); await click(/Open your profile/);
  for (const row of ['Open My connect card', 'Department league', 'Connections & highlights']) {
    await scenario(row, async () => { await click(row); await shot(row, `Profile → ${row}`); if (row === 'Open My connect card') { await click('Flip card', true); await shot('My connect card · reverse', 'Profile → My connect card → Flip card'); } await close(); });
  }
  await scenario('Edit profile', async () => { await click('Profile settings', true); await click(/Edit profile for/); await shot('Edit profile', 'Profile → Settings → identity row'); await close(); });

  chapter = '3 · Chats';
  await start(); await nav('Chats');
  for (const name of ['Radar', 'Groups', 'Direct']) {
    await scenario(`Chats ${name}`, async () => {
      const filter = page.getByRole('tab', { name: new RegExp(`^${name}`) });
      if (await filter.count()) { await filter.first().click(); await shot(`Chats · ${name.toLowerCase()} filter`, `Chats → ${name}`); }
    });
  }
  await page.getByRole('tab', { name: /^All/ }).first().click();
  await click('Search chats and people', true);
  await page.getByRole('searchbox', { name: 'Search campus', exact: true }).fill('Ibrahim');
  await wait(1000); await shot('Chats → Search · people results', 'Chats → Search chats and people → Ibrahim');
  await page.getByRole('searchbox', { name: 'Search campus', exact: true }).fill('zzzxnotfound');
  await wait(1000); await shot('Chats → Search · empty results', 'Chats → Search chats and people → unmatched query');
  await click('Back', true);
  await click(/Room: 200L/); await wait(1500);
  for (const kind of ['Poll', 'Event', 'Contact']) {
    await scenario(`Attachment ${kind}`, async () => { await click('Attach',true); await button(kind==='Event'?'Share an event':kind,true).click(); await wait(); await shot(`Attach · ${kind.toLowerCase()}`, `Chats → class group → Attach → ${kind}`); await close(); });
  }
  await scenario('Photo attachment draft', async () => {
    const chooser = page.locator('input[type=file][accept="image/*"]').first();
    await chooser.setInputFiles({ name: 'sample.png', mimeType: 'image/png', buffer: await readFile(path.join(OUT, '01-01-welcome.png')) });
    await wait(); await shot('Attach · photo preview', 'Chats → Attach → Photo → select a local sample image; not sent');
    await click('Toggle View Once photo', true); await shot('Attach · view-once photo', 'Chats → Attach → Photo → View Once');
    await click('Cancel photo', true);
  });
  await scenario('Document attachment draft', async () => {
    await page.locator('input[type=file][accept*=".pdf"]').setInputFiles({ name: 'sample-notes.txt', mimeType: 'text/plain', buffer: Buffer.from('GSU Connect screenshot-tour sample document. No real student data.') });
    await wait(); await shot('Attach · document preview', 'Chats → Attach → File → select sample-notes.txt; not sent');
    await click('Cancel document', true);
  });
  await scenario('Thread info and controls',async()=>{
    await click('Chat info',true);await shot('Chat info · members and media','Chats → class group → Chat info');
    await click('Conversation settings',true);await shot('Chat info · conversation settings','Chat info → Conversation settings');
    await click('Back to group info',true);await click('Conversation options',true);await shot('Conversation options · actions','Chat info → Conversation options');
    await close();await back();
  });
  await scenario('Message actions', async () => {
    const target = page.locator('.gx-bubble-them, .gx-bubble-me').last();
    await target.click({ button: 'right' }); await wait(); await shot('Message · actions and reactions', 'Chats → class group → long press / right-click a message');
    const reply = button('Reply', true);
    if (await reply.count()) { await reply.click(); await wait(); await shot('Message · reply composer', 'Chats → class group → long press message → Reply'); await click('Cancel reply', true); }
    await close();
  });

  chapter = '4 · Pulse, Whispers and the create sheet';
  await start(); await nav('Pulse');
  await scenario('Pulse overflow and report',async()=>{
    await click('Options for this post',true);await shot('Pulse · post three-dot menu','Pulse → card three dots');
    const reportButton=button('Report',true);if(await reportButton.count()){await reportButton.click();await shot('Pulse · report reasons','Pulse → three dots → Report');await close();}else await close();
  });
  await scenario('Create sheet', async () => {
    await click('Create', true); await shot('Create · all actions', 'Pulse → floating Create button'); await close();
  });
  for (const name of ['Poll', 'Whisper', 'Notice', 'Class radar', 'Event']) {
    await scenario(`Create ${name}`, async () => {
      await start(); await nav('Pulse');
      await click('Create', true); await button(new RegExp(`^${name}(?:\\s|$)`)).click({ force: true }); await wait(); await shot(`Create · ${name.toLowerCase()}`, `Create → ${name}; draft only`);
      await close();
    });
  }

  chapter = '9 · Loading and recovery states';
  await scenario('Offline create group', async () => {
  await start(); await nav('Chats');
  await click('New group', true);
  await page.getByRole('textbox',{name:'Group Name',exact:true}).fill('Offline tour draft');
  await page.getByRole('group',{name:'Available members',exact:true}).getByRole('button').first().click();
  await page.context().setOffline(true);
  await page.getByRole('region',{name:'New group',exact:true}).getByRole('button', { name: 'Create', exact: true }).click();
  await wait(1000); await shot('Create group · offline error and retained draft', 'Chats → New chat → Create group → enter name → go offline → Create');
  await page.context().setOffline(false);
  });

  chapter = '8 · Founder workspace';
  await start('founder'); await settings();
  for (const name of ['Post a notice', 'Posted notices', 'Verification queue']) {
    await scenario(name, async () => { await start('founder'); await settings(); await click(name); await shot(name, `Founder → Profile → Settings → ${name}`); });
  }
} finally {
  await browser.close();
  await fetch(`${MOCK}/__persona`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ persona: 'student' }) });
  await writeFile(manifestPath, JSON.stringify(report, null, 2));
}
console.log(`Extended tour complete: ${seq} added, ${report.manifest.length} total.`);
