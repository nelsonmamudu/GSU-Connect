// Chats list browser tests (CH3a). Run with: npm run test:chats-list
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer as httpServer} from 'node:http';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';
import {chatsDouble, C2, C5} from './chats-list-fixture.mjs';

if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the chats-list browser tests need a Chromium binary.');
}

async function launchApp(t, handler) {
  const auth = httpServer(handler);
  auth.listen(0, '127.0.0.1'); await once(auth, 'listening');
  t.after(() => auth.close());
  const server = await viteServer({
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${auth.address().port}`),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    },
    server: {port: 0, host: '127.0.0.1', hmr: false},
    logLevel: 'error',
  });
  await server.listen(); t.after(() => server.close());
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 360, height: 640}, serviceWorkers: 'block'});
  page.setDefaultTimeout(12000);
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  return {page, base: `http://127.0.0.1:${server.httpServer.address().port}`};
}

async function signIn(page, base) {
  await page.goto(base);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric / Staff ID').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.getByRole('button', {name: 'Chats'}).first().click();
  await page.waitForTimeout(2200);
}

const rowButton = (page, name) =>
  page.locator('button[class*="min-h-[76px]"]', {hasText: name}).first();

async function waitForSettled(locator) {
  await locator.evaluate(async el => {
    const animations = el.getAnimations({subtree: true});
    if (animations.length) await Promise.all(animations.map(a => a.finished.catch(() => {})));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function settledLongPress(page, name) {
  const row = rowButton(page, name);
  await row.evaluate((el) => el.scrollIntoView({block: 'center'}));
  await page.waitForTimeout(600);
  const box = await row.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  await page.waitForTimeout(450);
}

test('Create group opens the new chat (blank-screen regression): the syncing placeholder shows, then the thread, and Back returns to the list', async (t) => {
  const {state, handler} = chatsDouble();
  state.chatDelayMs = 500; // wide enough that the placeholder is observable
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('button', {name: 'New group'}).first().click();
  await page.getByRole('region', {name: 'New group', exact: true}).getByLabel('Group Name').fill('Regression Probe Group');
  await page.getByRole('group', {name: 'Available members'}).getByRole('button', {name: /Ibrahim Sani/}).click();
  await page.getByRole('region', {name: 'New group', exact: true}).getByRole('button', {name: 'Create', exact: true}).click();

  // The pane must never be a blank canvas or the "pick up a conversation" copy.
  await page.getByText('Opening conversation…').waitFor({state: 'visible', timeout: 2500});
  await page.getByRole('button', {name: 'Back to chats'}).waitFor({state: 'visible', timeout: 2500});
  assert.equal(await page.getByText('Pick up a conversation.').count(), 0);

  // Once the row lands, the thread opens on the new group.
  await page.getByRole('button', {name: 'Open info for Regression Probe Group'}).waitFor({state: 'visible', timeout: 8000});

  await page.getByRole('button', {name: 'Back to chats'}).click();
  await page.waitForTimeout(400);
  assert.equal(await rowButton(page, 'Regression Probe Group').count(), 1, 'the new group is listed after going back');
});

test('Offline create surfaces the friendly message, not the raw exception, and keeps the draft', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('button', {name: 'New group'}).first().click();
  await page.getByRole('region', {name: 'New group', exact: true}).getByLabel('Group Name').fill('Offline Failure Group');
  await page.getByRole('group', {name: 'Available members'}).getByRole('button', {name: /Ibrahim Sani/}).click();
  await page.context().setOffline(true);
  await page.getByRole('region', {name: 'New group', exact: true}).getByRole('button', {name: 'Create', exact: true}).click();

  const alert = page.getByRole('alert');
  await alert.waitFor({state: 'visible', timeout: 5000});
  assert.equal((await alert.textContent()).trim(), 'You appear to be offline. Check your connection and try again.');
  assert.equal(await page.getByRole('region', {name: 'New group', exact: true}).getByLabel('Group Name').inputValue(), 'Offline Failure Group', 'the draft is kept when creation fails offline');
  await page.context().setOffline(false);
});

test('Unsaved Create-group draft (name + selected member) restores on reopen and clears on success', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('button', {name: 'New group'}).first().click();
  await page.getByRole('region', {name: 'New group', exact: true}).getByLabel('Group Name').fill('Half Conceived Squad');
  await page.getByRole('group', {name: 'Available members'}).getByRole('button', {name: /Ibrahim Sani/}).click();
  await page.keyboard.press('Escape');
  await page.getByRole('region', {name: 'New group', exact: true}).waitFor({state: 'hidden'});
  await page.waitForTimeout(300);

  await page.getByRole('button', {name: 'New group'}).first().click({timeout: 8000});
  await page.waitForTimeout(300);
  assert.equal(await page.getByRole('region', {name: 'New group', exact: true}).getByLabel('Group Name').inputValue(), 'Half Conceived Squad');
  assert.equal(
    await page.getByRole('group', {name: 'Available members'}).getByRole('button', {name: /Ibrahim Sani/}).getAttribute('aria-pressed'),
    'true',
    'the selected member is restored too',
  );

  await page.getByRole('region', {name: 'New group', exact: true}).getByRole('button', {name: 'Create', exact: true}).click();
  // Creating the group opens it — go back to the list first, like a user would.
  await page.getByRole('button', {name: 'Back to chats'}).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', {name: 'New group'}).first().click();
  await page.waitForTimeout(300);
  assert.equal(await page.getByRole('region', {name: 'New group', exact: true}).getByLabel('Group Name').inputValue(), '', 'the draft clears once the group exists');
  assert.equal(
    await page.getByRole('group', {name: 'Available members'}).getByRole('button', {name: /Ibrahim Sani/}).getAttribute('aria-pressed'),
    'false',
    'the selection clears once the group exists',
  );
});

test('Mute and pin persist across a reload; pin targets the row that was long-pressed', async (t) => {
  const {state, handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  // Mute Science Faculty via swipe-left actions.
  const facultyRow = rowButton(page, 'Science Faculty');
  await facultyRow.evaluate((el) => el.scrollIntoView({block: 'center'}));
  await page.waitForTimeout(400);
  const box = await facultyRow.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 170, box.y + box.height / 2, {steps: 14});
  await page.mouse.up();
  await page.waitForTimeout(400);
  await page.getByRole('button', {name: 'Mute', exact: true}).click();
  await page.waitForTimeout(800);
  assert.equal(state.chatMembers.find((m) => m.chat_id === C2 && m.user_id === 'u-me').muted, true);

  // Pin CSC 205 via the long-press sheet, and check WHICH row it pinned.
  await settledLongPress(page, 'CSC 205 Study Group');
  const sheetTitle = await page.getByRole('dialog').first().getAttribute('aria-label');
  assert.match(sheetTitle, /CSC 205 Study Group/, 'the sheet belongs to the pressed row');
  await page.getByRole('button', {name: 'Pin', exact: true}).click();
  await page.waitForTimeout(1200);
  assert.equal(state.chatMembers.find((m) => m.chat_id === C5).is_pinned, true, 'the pressed row is pinned');
  assert.equal(state.chatMembers.find((m) => m.chat_id === C2).is_pinned, false, 'the adjacent row is untouched');

  // Reload: the session persists, so the app boots straight into the shell.
  await page.reload();
  await page.waitForTimeout(2500);
  if (await page.getByRole('button', {name: 'Sign in'}).isVisible().catch(() => false)) {
    await page.getByRole('button', {name: 'Sign in'}).click();
    await page.getByLabel('Matric / Staff ID').fill('UG25/QAT/9101');
    await page.locator('#password').fill('Campus123');
    await page.locator('form button[type=submit]').click();
  }
  await page.getByRole('button', {name: 'Chats'}).first().click();
  await page.waitForTimeout(2200);
  assert.equal(await page.locator('[aria-label="Muted"]').count(), 1, 'the mute icon survives a reload');
  assert.equal(await page.getByRole('button', {name: /Pinned chat: CSC 205 Study Group/}).count(), 1, 'the pinned tile survives a reload');
});

test('Unread filter count matches the badges on the visible rows', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('tab', {name: /^Unread/}).click();
  await page.waitForTimeout(400);
  const chipText = (await page.getByRole('tab', {name: /^Unread/}).textContent()).replace(/[^0-9]/g, '');
  const sum = await page.evaluate(() =>
    [...document.querySelectorAll('button[class*="min-h-[76px]"] span[aria-label*="unread message"]')]
      .reduce((acc, el) => acc + (Number.parseInt(el.getAttribute('aria-label'), 10) || 0), 0),
  );
  assert.ok(Number(chipText) > 0, 'the Unread chip shows a positive count');
  assert.equal(Number(chipText), sum, 'the chip total equals the sum of the visible row badges');
});

test('First open with no chats renders the empty state, never an error', async (t) => {
  const {state, handler} = chatsDouble();
  state.empty = true;
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByText('No chats yet').waitFor({state: 'visible', timeout: 8000});
  assert.equal(await page.getByText('Join your class room or message a classmate to get started.').count(), 1);
  assert.equal(await page.getByRole('button', {name: 'Start a chat'}).count(), 1);
  assert.equal(await page.getByText('Could not load your chats').count(), 0);
});

test('Loading skeleton renders while chats load, then resolves to the list', async (t) => {
  const {state, handler} = chatsDouble();
  state.chatDelayMs = 1500;
  const {page, base} = await launchApp(t, handler);
  await page.goto(base);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric / Staff ID').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.getByRole('button', {name: 'Chats'}).first().click();

  await page.getByLabel('Loading chats').waitFor({state: 'visible', timeout: 3000});
  await page.waitForTimeout(1800);
  assert.equal(await page.getByLabel('Loading chats').count(), 0, 'the skeleton is gone once data lands');
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 1, 'the list renders after loading');
});

test('Error state renders with Retry; when the backend heals, Try again recovers the list', async (t) => {
  const {state, handler} = chatsDouble();
  state.failChats = true;
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  const alert = page.getByRole('alert').filter({hasText: 'Could not load your chats'});
  await alert.waitFor({state: 'visible', timeout: 8000});

  state.failChats = false; // the backend heals
  await page.getByRole('button', {name: 'Try again'}).click();
  await page.waitForTimeout(1500);
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 1, 'the list recovered after Try again');
});

test('Offline pill appears when the browser goes offline and clears on reconnect', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.context().setOffline(true);
  await page.getByText(/You're offline/).waitFor({state: 'visible', timeout: 5000});
  await page.context().setOffline(false);
  await page.getByText(/You're offline/).waitFor({state: 'detached', timeout: 5000});
});

test('A lost connection never shows the browser\'s own error, and offline the pill is the only notice', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  await rowButton(page, 'Ibrahim Sani').waitFor({state: 'visible', timeout: 15000});

  // The phone still reports a network, but nothing gets through.
  await page.route('**/rest/v1/**', (route) => route.abort('internetdisconnected'));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  const notice = page.getByRole('alert').filter({hasText: 'You appear to be offline. Check your connection and try again.'});
  await notice.waitFor({state: 'visible', timeout: 30000});
  assert.equal(await page.getByText(/Failed to fetch/).count(), 0);

  await page.context().setOffline(true);
  await page.getByText(/You're offline/).waitFor({state: 'visible', timeout: 5000});
  assert.equal(await notice.count(), 0, 'the pill already says it');

  await page.unroute('**/rest/v1/**');
  await page.context().setOffline(false);
  await page.getByText(/You're offline/).waitFor({state: 'detached', timeout: 5000});
  assert.equal(await notice.count(), 0, 'the notice does not outlive the connection problem');
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 1);
});

test('Delete chat: Cancel keeps the row; confirmation hides without archiving or erasing messages, including after reload', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  // Keyboard-reachable path: focus the visible row options button and open the
  // sheet with Enter (the alternative to swipe for keyboard and switch users).
  const optionsButton = page.getByRole('button', {name: 'Conversation options for Ibrahim Sani'});
  await optionsButton.focus();
  assert.equal(
    await page.evaluate(() => document.activeElement?.getAttribute('aria-label')),
    'Conversation options for Ibrahim Sani',
    'the row options button is tabbable',
  );
  await page.keyboard.press('Enter');
  await page.getByRole('dialog', {name: /Ibrahim Sani/}).waitFor({state: 'visible'});
  await page.getByRole('button', {name: 'Delete', exact: true}).click();
  await page.getByRole('dialog', {name: /Delete this chat/}).getByRole('button', {name: 'Cancel'}).click();
  assert.equal(await page.getByRole('dialog').count(), 0, 'Cancel leaves no stacked options sheet');
  await page.waitForTimeout(400);
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 1, 'Cancel keeps the row');

  // Original A exposes row actions by long-press; the additional options
  // control appears on keyboard focus rather than taking space from previews.
  await page.getByRole('button', {name: 'Conversation options for Ibrahim Sani'}).focus();
  await page.getByRole('button', {name: 'Conversation options for Ibrahim Sani'}).press('Enter');
  await page.getByRole('dialog', {name: /Ibrahim Sani/}).waitFor({state: 'visible'});
  await page.getByRole('button', {name: 'Delete', exact: true}).click();
  await page.getByRole('dialog', {name: /Delete this chat/}).getByRole('button', {name: 'Delete chat'}).click();
  await page.waitForTimeout(800);
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 0, 'Confirm removes the row');

  assert.equal(await page.getByRole('button', {name: /^Archived/}).count(), 0, 'Delete is not Archive');
  await page.reload(); await page.getByRole('button', {name: 'Chats', exact: true}).first().click();
  await page.waitForTimeout(1800);
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 0, 'device-local deletion persists');
  assert.equal(await page.getByRole('button', {name: /^Archived/}).count(), 0);

});

test('New chat: search and start a DM lands in the thread', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);

  await page.getByRole('button', {name: 'New chat'}).click();
  await page.getByLabel('Search people to message').fill('ibrahim');
  await page.waitForTimeout(500);
  await page.getByRole('dialog').getByRole('button', {name: /Ibrahim Sani/}).first().click();
  await page.getByRole('button', {name: 'Open info for Ibrahim Sani'}).waitFor({state: 'visible', timeout: 8000});
});

test('Android back closes New chat, the New group push and row options', async (t) => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  const pressBack = () => page.evaluate(async () => (await import('/src/lib/backButton.ts')).runBackHandlers());
  const openSheet = async (name) => {
    await page.getByRole('dialog', {name: new RegExp(name, 'i')}).waitFor({state: 'visible'});
    await page.waitForTimeout(400); // allow the sheet's back handler to register
  };

  const sheet = (name) => page.getByRole('dialog', {name});
  await page.getByRole('button', {name: 'New chat'}).click();
  await openSheet('New chat');
  assert.equal(await pressBack(), true);
  await sheet(/New chat/i).waitFor({state: 'detached', timeout: 3000});

  await page.getByRole('button', {name: 'New group'}).first().click();
  await page.getByRole('group', {name: 'Available members'}).getByRole('button', {name: /Ibrahim Sani/}).click(); // member-invite path
  await page.getByRole('region', {name: 'New group', exact: true}).waitFor();
  assert.equal(await pressBack(), true);
  await page.getByRole('region', {name: 'New group', exact: true}).waitFor({state: 'hidden'});

  // Original A exposes row actions by long-press; the additional options
  // control appears on keyboard focus rather than taking space from previews.
  await page.getByRole('button', {name: 'Conversation options for Ibrahim Sani'}).focus();
  await page.getByRole('button', {name: 'Conversation options for Ibrahim Sani'}).press('Enter');
  await openSheet('Ibrahim Sani');
  assert.equal(await pressBack(), true);
  await sheet(/Ibrahim Sani/).waitFor({state: 'detached', timeout: 3000});
});

async function openOptions(page, name) {
  const button = page.getByRole('button', {name: `Conversation options for ${name}`, exact: true});
  await button.focus(); await button.press('Enter');
  return page.getByRole('dialog', {name: `Conversation options for ${name}`, exact: true});
}

test('Context menu matches source order, stays in viewport, traps focus and dismisses without opening a thread', async t => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  const menu = await openOptions(page, 'Ibrahim Sani');
  await waitForSettled(menu);
  assert.deepEqual(await menu.getByRole('button').allTextContents(), ['Pin', 'Mark as read', 'Mute', 'Archive', 'Delete']);
  const box = await menu.boundingBox();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 360 && box.y + box.height <= 640);
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    assert.equal(await menu.evaluate(el => el.contains(document.activeElement)), true);
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(await page.getByRole('button', {name: 'Back to chats', exact: true}).count(), 0);
});

test('Mark read never opens the thread; unread reminder persists and clears when actually opened', async t => {
  const {state, handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  const read = await openOptions(page, 'Ibrahim Sani');
  await read.getByRole('button', {name: 'Mark as read', exact: true}).click();
  await page.getByText('Marked as read.', {exact: true}).waitFor();
  assert.equal(await page.getByRole('button', {name: 'Back to chats', exact: true}).count(), 0);
  assert.equal(state.chatMembers.find(m => m.user_id === 'u-me' && m.chat_id.endsWith('c3')).unread_count, 0);
  let menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Mark as unread', exact: true}).click();
  await page.getByText('Marked as unread on this device. Read receipts are unchanged.', {exact: true}).waitFor();
  assert.equal(await rowButton(page, 'Ibrahim Sani').getByLabel('1 unread message', {exact: true}).count(), 1);
  await page.reload(); await page.getByRole('button', {name: 'Chats', exact: true}).first().click();
  await page.waitForTimeout(1800);
  menu = await openOptions(page, 'Ibrahim Sani');
  assert.equal(await menu.getByRole('button', {name: 'Mark as read', exact: true}).count(), 1);
  await page.keyboard.press('Escape');
  await rowButton(page, 'Ibrahim Sani').click();
  await page.getByRole('button', {name: 'Back to chats', exact: true}).click();
  menu = await openOptions(page, 'Ibrahim Sani');
  assert.equal(await menu.getByRole('button', {name: 'Mark as unread', exact: true}).count(), 1);
});

test('Read write failure keeps unread state and offers a working retry without a false local receipt', async t => {
  const {state, handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  state.preferencesError = 'Read write rejected';
  let menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Mark as read', exact: true}).click();
  await page.getByText('Could not mark this chat as read. Try again.', {exact: true}).waitFor();
  const reads = await page.evaluate(() => JSON.parse(localStorage.getItem('gsu_chat_reads_u-me') || '{}'));
  assert.equal(Object.keys(reads).some(id => id.endsWith('c3')), false);
  menu = await openOptions(page, 'Ibrahim Sani');
  assert.equal(await menu.getByRole('button', {name: 'Mark as read', exact: true}).count(), 1);
  await page.keyboard.press('Escape'); state.preferencesError = null;
  menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Mark as read', exact: true}).click();
  await page.getByText('Marked as read.', {exact: true}).waitFor();
});

test('Archive persists separately and restores; delete confirmation Back does not leave a second overlay', async t => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  let menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Archive', exact: true}).click();
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 0);
  await page.reload(); await page.getByRole('button', {name: 'Chats', exact: true}).first().click();
  await page.getByRole('button', {name: /^Archived/}).click();
  menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Unarchive', exact: true}).click();
  await page.getByRole('button', {name: /^Archived/}).waitFor({state: 'detached'});
  // Archive panel may now be empty; All returns to the primary list.
  const close = page.getByRole('button', {name: /Back to chats|All chats/i});
  if (await close.count()) await close.first().click();
  // The archived list lives in a sheet; Escape closes it if still mounted.
  await page.keyboard.press('Escape');
  menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Delete', exact: true}).click();
  await page.getByRole('dialog', {name: 'Delete this chat?', exact: true}).waitFor();
  assert.equal(await page.getByRole('dialog').count(), 1);
  assert.equal(await page.evaluate(async () => (await import('/src/lib/backButton.ts')).runBackHandlers()), true);
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 1);
});

test('Storage failure warns instead of pretending Archive is saved', async t => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('gsu_conversation_list_')) throw new DOMException('Quota full', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  const menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Archive', exact: true}).click();
  await page.getByText(/This change could not be saved and may reset after reload/).waitFor();
  assert.equal(await rowButton(page, 'Ibrahim Sani').count(), 0);
});

test('Delete a pinned class removes both row and rail, without changing server membership or messages', async t => {
  const {state, handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  const membersBefore = JSON.stringify(state.chatMembers), messagesBefore = JSON.stringify(state.messages);
  const menu = await openOptions(page, '200L Environmental Management');
  await menu.getByRole('button', {name: 'Delete', exact: true}).click();
  await page.getByRole('dialog', {name: 'Delete this chat?', exact: true}).getByRole('button', {name: 'Delete chat', exact: true}).click();
  assert.equal(await rowButton(page, '200L Environmental Management').count(), 0);
  assert.equal(await page.getByRole('button', {name: /^Room: 200L/}).count(), 0);
  assert.equal(JSON.stringify(state.chatMembers), membersBefore);
  assert.equal(JSON.stringify(state.messages), messagesBefore);
});

test('Pin and mute reject duplicate synchronous taps, recover from errors, and do not claim timed mute', async t => {
  const {state, handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await signIn(page, base);
  state.preferencesDelayMs = 300;
  const requests = [];
  page.on('request', req => { if(req.method() === 'PATCH' && req.url().includes('/chat_members')) requests.push(req.postDataJSON()); });
  let menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Pin', exact: true}).evaluate(el => { el.click(); el.click(); });
  await page.getByText('Pinned to top.', {exact: true}).waitFor();
  assert.equal(requests.filter(body => 'is_pinned' in body).length, 1);
  state.preferencesError = 'Preference rejected';
  menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Mute', exact: true}).click();
  await page.getByText('Preference rejected', {exact: true}).waitFor();
  assert.equal(await rowButton(page, 'Ibrahim Sani').getByLabel('Muted', {exact:true}).count(), 0);
  state.preferencesError = null;
  menu = await openOptions(page, 'Ibrahim Sani');
  await menu.getByRole('button', {name: 'Mute', exact: true}).evaluate(el => { el.click(); el.click(); });
  await page.getByText('Chat muted until you unmute it.', {exact: true}).waitFor();
  assert.equal(requests.filter(body => 'muted' in body).length, 2, 'one failed plus one accepted request, never duplicate writes');
  assert.equal(await page.getByText(/\b8 hours\b/i).count(), 0);
});

test('Dark large-text narrow landscape menu scrolls inside viewport and confirmation Escape is safe', async t => {
  const {handler} = chatsDouble();
  const {page, base} = await launchApp(t, handler);
  await page.setViewportSize({width: 568, height: 320});
  await page.addInitScript(() => {localStorage.setItem('gsu_theme','dark');localStorage.setItem('gsu_text_scale_v1','1.25');});
  await signIn(page, base);
  const menu = await openOptions(page, 'Ibrahim Sani');
  await waitForSettled(menu);
  const box = await menu.boundingBox();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 568 && box.y + box.height <= 320);
  const menuMetrics = await menu.evaluate(el => ({overflowY: getComputedStyle(el).overflowY, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight}));
  assert.ok(['auto', 'scroll'].includes(menuMetrics.overflowY), 'row menu can scroll inside');
  assert.ok(box.height <= 320 - 24, 'row menu height is capped to the viewport');
  await menu.getByRole('button', {name: 'Delete', exact:true}).click();
  await page.getByRole('dialog', {name:'Delete this chat?',exact:true}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(),0);
  assert.equal(await rowButton(page,'Ibrahim Sani').count(),1);
});
