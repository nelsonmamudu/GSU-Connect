// Outbox end-to-end tests: all requests terminate at the local Supabase double.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer as httpServer} from 'node:http';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';
import {chatsDouble, C5} from './chats-list-fixture.mjs';

if (!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

async function openFixture(t) {
  const {handler, state} = chatsDouble();
  const backend = httpServer(handler);
  backend.listen(0, '127.0.0.1'); await once(backend, 'listening');
  const backendPort = backend.address().port;
  t.after(() => backend.close());
  const server = await viteServer({
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${backendPort}`),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    }, server: {port: 0, host: '127.0.0.1', hmr: false}, logLevel: 'error',
  });
  await server.listen(); t.after(() => server.close());
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 360, height: 640}, serviceWorkers: 'block'});
  const flags = {offline: false, failWrites: false, loseFirstResponse: false, lostId: null};
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', {configurable: true, get: () => localStorage.getItem('outbox_test_offline') !== 'yes'});
  });
  await page.route('**/*', async route => {
    const req = route.request(); const url = new URL(req.url());
    if (url.hostname !== '127.0.0.1') return route.abort();
    if (Number(url.port) === backendPort && flags.offline) return route.abort();
    if (Number(url.port) === backendPort && url.pathname === '/rest/v1/messages' && req.method() === 'POST') {
      if (flags.failWrites) return route.fulfill({status: 503, contentType: 'application/json', body: JSON.stringify({message: 'Service temporarily unavailable'})});
      const sent = req.postDataJSON();
      if (flags.lostId === sent.id) return route.fulfill({status: 409, contentType: 'application/json', body: JSON.stringify({code: '23505', message: 'duplicate key violates unique constraint "messages_pkey"', details: `Key (id)=(${sent.id}) already exists.`})});
      if (flags.loseFirstResponse) {
        flags.loseFirstResponse = false; flags.lostId = sent.id;
        await route.fetch();
        return route.abort();
      }
    }
    return route.continue();
  });
  const base = `http://127.0.0.1:${server.httpServer.address().port}`;
  await page.goto(base);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric number, staff ID or email').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.getByRole('button', {name: 'Chats'}).first().click();
  await page.locator('button[class*="min-h-[76px]"]', {hasText: 'CSC 205 Study Group'}).first().click();
  await page.getByLabel('Message', {exact: true}).waitFor();
  async function setOffline(value) {
    flags.offline = value;
    await page.evaluate((offline) => {
      localStorage.setItem('outbox_test_offline', offline ? 'yes' : 'no');
      window.dispatchEvent(new Event(offline ? 'offline' : 'online'));
    }, value);
  }
  async function send(text) {
    await page.getByLabel('Message', {exact: true}).fill(text);
    await page.getByRole('button', {name: 'Send message'}).click();
    await page.getByText(text, {exact: true}).last().waitFor();
  }
  return {page, state, flags, setOffline, send};
}

async function eventually(check, timeout = 12000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) { if (check()) return; await new Promise(resolve => setTimeout(resolve, 100)); }
  assert.fail('condition did not become true');
}

test('three offline messages survive reload and flush in order exactly once', async t => {
  const {page, state, setOffline, send} = await openFixture(t);
  await setOffline(true);
  for (const text of ['Queue first', 'Queue second', 'Queue third']) await send(text);
  assert.equal(await page.getByText('Waiting to send', {exact: true}).count(), 3);
  assert.equal(state.messages.filter(m => /^Queue (first|second|third)$/.test(m.content)).length, 0);
  await page.reload();
  await page.waitForTimeout(1800);
  // The web shell may not boot with its backend unreachable; inspect only the
  // count in persisted storage before reconnecting, never message contents.
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('gsu_text_outbox_u-me') || '[]').length), 3);
  await setOffline(false);
  // Resume on reconnect without first opening Chats.
  await eventually(() => state.messages.filter(m => /^Queue (first|second|third)$/.test(m.content)).length === 3, 20000);
  assert.deepEqual(state.messages.filter(m => /^Queue (first|second|third)$/.test(m.content)).map(m => m.content), ['Queue first', 'Queue second', 'Queue third']);
  await page.waitForTimeout(2200);
  assert.equal(state.messages.filter(m => /^Queue (first|second|third)$/.test(m.content)).length, 3);
});

test('failed sends wait, retry in order and a deleted offline message is never sent', async t => {
  const {page, state, flags, setOffline, send} = await openFixture(t);
  await setOffline(true);
  await send('Delete offline item');
  await page.getByRole('button', {name: 'Delete unsent message'}).click();
  await page.getByText('Delete offline item', {exact: true}).waitFor({state: 'hidden'});
  flags.failWrites = true;
  await send('Retry first item'); await send('Retry second item');
  await setOffline(false);
  await page.getByText('Not sent', {exact: true}).first().waitFor({timeout: 15000});
  assert.equal(state.messages.filter(m => m.content?.startsWith('Retry ')).length, 0);
  flags.failWrites = false;
  await page.getByRole('button', {name: 'Retry sending message'}).first().click();
  await eventually(() => state.messages.filter(m => m.content?.startsWith('Retry ')).length === 2);
  assert.deepEqual(state.messages.filter(m => m.content?.startsWith('Retry ')).map(m => m.content), ['Retry first item', 'Retry second item']);
  assert.equal(state.messages.filter(m => m.content === 'Delete offline item').length, 0);
});

test('a lost response followed by duplicate-key acknowledgement does not duplicate the message', async t => {
  const {page, state, flags, send} = await openFixture(t);
  flags.loseFirstResponse = true;
  await send('Lost response item');
  await eventually(() => state.messages.some(m => m.content === 'Lost response item'));
  await eventually(() => flags.lostId !== null);
  await page.getByText('Waiting to send', {exact: true}).waitFor({state: 'hidden', timeout: 12000});
  assert.equal(state.messages.filter(m => m.content === 'Lost response item' && m.chat_id === C5).length, 1);
  assert.equal(await page.getByText('Lost response item', {exact: true}).count(), 1);
});

test('sign-out clears a queued message on this device', async t => {
  const {page, setOffline, send} = await openFixture(t);
  await setOffline(true);
  await send('Private queued item');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('gsu_text_outbox_u-me') || '[]').length), 1);
  // Exercise the real sign-out service; its backend is still the local double.
  await page.evaluate(() => { void import('/src/services/authService.ts').then(m => m.signOutUser('local')).catch(() => {}); });
  await page.waitForFunction(() => localStorage.getItem('gsu_text_outbox_u-me') === null);
});
