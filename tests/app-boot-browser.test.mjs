// Fast boot guard: sign-in must render the workspace shell, not park on an
// error or loading screen. If a new boot RPC or asset is not handled by the
// shared double, fail once with the blocking screen and errors instead of
// letting every feature browser suite time out on its own selector.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer as httpServer} from 'node:http';
import {once} from 'node:events';
import {chromium} from 'playwright-core';
import {createServer as viteServer} from 'vite';
import {chatsDouble} from './chats-list-fixture.mjs';

if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the app boot guard needs a Chromium binary.');
}

test('Seeded sign-in renders the workspace shell (fast boot guard)', async (t) => {
  const {handler} = chatsDouble();
  const auth = httpServer(handler);
  auth.listen(0, '127.0.0.1');
  await once(auth, 'listening');
  t.after(() => auth.close());
  const apiBase = `http://127.0.0.1:${auth.address().port}`;

  const server = await viteServer({
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(apiBase),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('test-only'),
    },
    server: {port: 0, host: '127.0.0.1', hmr: false},
    logLevel: 'error',
  });
  await server.listen();
  t.after(() => server.close());

  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 360, height: 640}, serviceWorkers: 'block'});
  const pageErrors = [];
  const consoleErrors = [];
  const badResponses = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('response', (response) => {
    const url = response.url();
    if (url.startsWith(apiBase) && response.status() >= 400) {
      badResponses.push(`${response.request().method()} ${url.slice(apiBase.length)} -> ${response.status()}`);
    }
  });
  await page.route('**/*', (route) => new URL(route.request().url()).hostname === '127.0.0.1'
    ? route.continue()
    : route.abort());

  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await page.getByLabel('Matric number or email').fill('UG25/QAT/9101');
  await page.locator('#password').fill('Campus123');
  await page.locator('form button[type=submit]').click();

  try {
    await page.getByRole('navigation', {name: 'Primary navigation'}).waitFor({state: 'visible', timeout: 8000});
  } catch (error) {
    const body = ((await page.locator('body').innerText().catch(() => '')) || '')
      .replace(/\s+/g, ' ').trim().slice(0, 500);
    assert.fail([
      'Signed-in boot did not render the workspace shell within 8s.',
      `URL: ${page.url()}`,
      `Visible text: ${body || '(empty)'}`,
      `Page errors: ${pageErrors.join(' | ') || 'none'}`,
      `Console errors: ${consoleErrors.join(' | ') || 'none'}`,
      `Local HTTP errors: ${badResponses.join(' | ') || 'none'}`,
      `Wait error: ${error.message}`,
    ].join('\n'));
  }

  assert.equal(await page.getByRole('button', {name: 'Sign in'}).count(), 0,
    'the auth screen must be replaced by the workspace');
});
