// Thread interaction regressions against the local Supabase double.
import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer as httpServer} from 'node:http';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';
import {chatsDouble} from './chats-list-fixture.mjs';

if (!process.env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH is required.');

test('thread search keys follow the labelled controls, reduced motion is honoured and send retains composer focus', async (t) => {
  const {handler} = chatsDouble();
  const backend = httpServer(handler);
  backend.listen(0, '127.0.0.1');
  await once(backend, 'listening');
  t.after(() => backend.close());
  const server = await viteServer({
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(`http://127.0.0.1:${backend.address().port}`),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    },
    server: {port: 0, host: '127.0.0.1', hmr: false},
    logLevel: 'error',
  });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 800, height: 700}, reducedMotion: 'reduce', serviceWorkers: 'block'});
  await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await page.addInitScript(() => {
    window.__threadScrolls = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function(options) {
      window.__threadScrolls.push(options);
      return original.call(this, options);
    };
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric number, staff ID or email').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();
  await page.getByRole('button', {name: 'Chats'}).first().click();
  await page.locator('button[class*="min-h-[76px]"]', {hasText: 'Ibrahim Sani'}).first().click();
  await page.getByRole('paragraph').filter({hasText: 'See you at the library at 6.'}).waitFor();
  await page.getByRole('button', {name: 'Search messages in this chat'}).click();
  const search = page.getByLabel('Find keywords in this conversation');
  await search.fill('library');
  const counter = page.locator('span.font-mono', {hasText: /^\d+\/\d+$/});
  await counter.filter({hasText: '2/2'}).waitFor();
  await search.press('Enter');
  assert.equal(await counter.textContent(), '1/2');
  await search.press('Shift+Enter');
  assert.equal(await counter.textContent(), '2/2');
  const scrolls = await page.evaluate(() => window.__threadScrolls.filter(x => x && typeof x === 'object'));
  assert.ok(scrolls.length > 0);
  assert.ok(scrolls.every(x => x.behavior !== 'smooth'), 'scrolls do not animate when reduced motion is set');
  await page.getByRole('button', {name: 'Close in-chat search'}).click();
  const composer = page.getByLabel('Message', {exact: true});
  await composer.fill('Focus stays here');
  await page.getByRole('button', {name: 'Send message'}).click();
  assert.equal(await composer.evaluate(el => document.activeElement === el), true);
});
