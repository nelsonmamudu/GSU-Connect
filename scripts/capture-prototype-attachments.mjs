// Source-derived attachment-grid evidence. No production CSS or fake outcomes.
import { createServer as httpServer } from 'node:http';
import { once } from 'node:events';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { chatsDouble } from '../tests/chats-list-fixture.mjs';
import {
  seedReferenceMessaging,
  messagingEpoch,
} from '../tests/prototype-messaging-fixture.mjs';
const out =
  process.env.PARITY_ATTACHMENTS_DIR || 'qa-tour/reference/parity-attachments';
await mkdir(out, { recursive: true });
const source = await readFile('tests/reference/original-a.html', 'utf8');
const { state, handler } = chatsDouble();
const api = httpServer(handler);
api.listen(0, '127.0.0.1');
await once(api, 'listening');
const vite = await createServer({
  cacheDir: 'node_modules/.vite-capture-attachments',
  plugins: [
    {
      name: 'preserved-reference',
      configureServer(s) {
        s.middlewares.use('/__prototype', (_req, res) => {
          res.setHeader('Content-Type', 'text/html');
          res.end(source);
        });
      },
    },
  ],
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(
      `http://127.0.0.1:${api.address().port}`
    ),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('fixture-only'),
  },
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error',
});
await vite.listen();
const base = `http://127.0.0.1:${vite.httpServer.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const results = [],
  errors = [];
try {
  for (const dark of [false, true]) {
    const context = await browser.newContext({
      viewport: { width: 393, height: 852 },
      colorScheme: dark ? 'dark' : 'light',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    await context.route('**/*', (r) =>
      new URL(r.request().url()).hostname === '127.0.0.1'
        ? r.continue()
        : r.abort()
    );
    const ref = await context.newPage();
    await ref.goto(base + '/__prototype');
    await ref.locator('.splash').waitFor({ state: 'detached' });
    seedReferenceMessaging(
      state,
      await ref.evaluate(() => ({
        people: PEOPLE,
        chats: CHATS,
        messages: MSGS,
      }))
    );
    await ref.evaluate((dark) => {
      st.theme = dark ? 'dark' : 'light';
      applyCfg();
      switchTab('chats');
    }, dark);
    await ref.addStyleTag({
      content:
        '#stage{padding:0} .panel,.ctl-toggle,.status,.island,.hind{display:none!important} #phone{width:393px;height:852px;max-height:none;border-radius:0;box-shadow:none} .nav{height:44px;padding:0 14px} .scroll{padding-top:44px}',
    });
    const app = await context.newPage();
    app.setDefaultTimeout(20000);
    app.on('pageerror', (e) => errors.push(e.message));
    await app.clock.setFixedTime(new Date(messagingEpoch));
    await app.addInitScript(
      (dark) => localStorage.setItem('gsu_theme', dark ? 'dark' : 'light'),
      dark
    );
    await app.goto(base);
    await app.getByRole('button', { name: 'Sign in', exact: true }).click();
    await app.locator('#idNumber').fill('UG25/QAT/9101');
    await app.locator('#password').fill('Campus123');
    await app.locator('form button[type=submit]').click();
    await app
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('button', { name: 'Chats', exact: true })
      .click();
    for (const [id, name] of [
      ['cls200', 'group'],
      ['fatima', 'direct'],
    ]) {
      await ref.evaluate((id) => atlasGo('nav', `chat:${id}`), id);
      await ref.locator('.push-in').waitFor({ state: 'detached' });
      await ref
        .locator(`.screen:not([hidden]) [data-sheet="attach:${id}"]`)
        .click();
      if (id === 'cls200')
        await app.getByRole('button', { name: /^Room: 200L/ }).click();
      else
        await app
          .locator('button[class*="min-h-[76px]"]', {
            hasText: 'Fatima Abdullahi',
          })
          .first()
          .click();
      await app
        .getByRole('textbox', { name: 'Message', exact: true })
        .waitFor();
      await app.getByRole('button', { name: 'Attach', exact: true }).click();
      const screen = app.getByRole('dialog', { name: 'Attach', exact: true });
      await screen.waitFor();
      await ref.locator('#sheetw .sheet').waitFor();
      await app.mouse.move(390, 400);
      await ref.mouse.move(390, 400);
      await app.evaluate(() => document.fonts.ready);
      await app.screenshot({
        path: `${out}/${name}-${dark ? 'dark' : 'light'}-app.png`,
        animations: 'disabled',
      });
      await ref.locator('#phone').screenshot({
        path: `${out}/${name}-${dark ? 'dark' : 'light'}-reference.png`,
        animations: 'disabled',
      });
      results.push({
        name,
        dark,
        implementation: await screen.innerText(),
        reference: await ref.locator('#phone').innerText(),
      });
      console.log('Captured', name, dark ? 'dark' : 'light');
      await app.keyboard.press('Escape');
      await screen.waitFor({ state: 'detached' });
      await app
        .getByRole('button', { name: 'Back to chats', exact: true })
        .click();
      await app
        .getByRole('button', { name: 'Join class', exact: true })
        .waitFor();
      await ref.evaluate(() => closeSheet(true));
    }
    await context.close();
  }
  if (errors.length) throw Error(errors.join('\n'));
  await writeFile(
    `${out}/capture.json`,
    JSON.stringify(
      {
        source: 'tests/reference/original-a.html',
        sha256: createHash('sha256').update(source).digest('hex'),
        scope:
          '393×852; group/direct grid × light/dark; real shell/local REST and source-derived identities. Not action/pixel parity acceptance.',
        limitations: [
          'Real Event support is retained as a separate action, not substituted for the source Location tile.',
          'Location is explicitly unavailable; no coordinates, continuous tracking or source live-for-15-min claim is fabricated.',
          'Direct-chat Poll explains the backend group-only restriction; it does not fabricate a sent poll.',
          'Source Photo/Camera/File instantly add mock attachments. Production requires real picker selection, validation, preview, upload and message acceptance.',
          'Underlying content, sheet height/material/spacing, palette and app extensions still differ. Previews/errors are exercised in local browser tests, not matched to invented source success.',
        ],
        results,
      },
      null,
      2
    ) + '\n'
  );
} finally {
  await browser.close();
  await vite.close();
  api.close();
}
