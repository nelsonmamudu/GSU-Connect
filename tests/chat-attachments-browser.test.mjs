// Real app and attachment services with an isolated REST/storage double.
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer as httpServer } from 'node:http';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { chatsDouble, seedMessages, C3 } from './chats-list-fixture.mjs';

test('attachment entry, honest capabilities, previews and scoped sends', async (t) => {
  const { state, handler } = chatsDouble();
  const api = httpServer(handler);
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  t.after(() => api.close());
  const vite = await createServer({
    cacheDir: 'node_modules/.vite-attachments',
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
  t.after(() => vite.close());
  const base = `http://127.0.0.1:${vite.httpServer.address().port}`,
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
    });
  t.after(() => browser.close());
  const dialog = (p, name) => p.getByRole('dialog', { name, exact: true });
  const message = (p) =>
    p.getByRole('textbox', { name: 'Message', exact: true });
  const attach = (p) => p.getByRole('button', { name: 'Attach', exact: true });
  async function pageFor(t, { width = 393, dark = false, xl = false } = {}) {
    state.messages = seedMessages();
    state.messageError = null;
    state.messageDelayMs = 0;
    const p = await browser.newPage({
      viewport: { width, height: 852 },
      colorScheme: dark ? 'dark' : 'light',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    p.setDefaultTimeout(10000);
    t.after(() => p.close());
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    t.after(() => assert.deepEqual(errors, []));
    await p.route('**/*', (r) =>
      new URL(r.request().url()).hostname === '127.0.0.1'
        ? r.continue()
        : r.abort()
    );
    await p.addInitScript(
      ({ dark, xl }) => {
        localStorage.setItem('gsu_theme', dark ? 'dark' : 'light');
        if (xl) localStorage.setItem('gsu_text_scale_v1', '1.25');
        window.locationRequests = 0;
        if (navigator.geolocation)
          navigator.geolocation.getCurrentPosition = () => {
            window.locationRequests++;
          };
      },
      { dark, xl }
    );
    await p.goto(base);
    await p.getByRole('button', { name: 'Continue with matric number', exact: true }).click();
    await p.locator('#idNumber').fill('UG25/QAT/9101');
    await p.locator('#password').fill('Campus123');
    await p.locator('form button[type=submit]').click();
    await p
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('button', { name: 'Chats', exact: true })
      .click();
    await p
      .locator('button[class*="min-h-[76px]"]', { hasText: 'Ibrahim Sani' })
      .first()
      .click();
    await message(p).waitFor();
    return p;
  }
  async function pick(p, label) {
    await attach(p).click();
    await dialog(p, 'Attach')
      .getByRole('button', { name: label, exact: true })
      .click();
  }
  async function file(p, label, payload) {
    await attach(p).click();
    const chooser = p.waitForEvent('filechooser');
    await dialog(p, 'Attach')
      .getByRole('button', { name: label, exact: true })
      .click();
    const input = await chooser;
    await input.setFiles(payload);
    return input;
  }
  const doc = (name) => ({
    name,
    mimeType: 'text/plain',
    buffer: Buffer.from(
      'Synthetic attachment bytes, not a real uploaded handout.'
    ),
  });
  const png = {
    name: 'synthetic.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=',
      'base64'
    ),
  };
  for (const settings of [
    { width: 393 },
    { width: 320, dark: true, xl: true },
    { width: 1280 },
  ])
    await t.test(
      'source six-tile grid and safe handoffs ' + JSON.stringify(settings),
      async (t) => {
        const p = await pageFor(t, settings);
        await message(p).fill('Keep my text draft');
        await attach(p).click();
        const sheet = dialog(p, 'Attach');
        assert.deepEqual(
          await sheet
            .getByRole('group', { name: 'Attach to message' })
            .getByRole('button')
            .allTextContents(),
          ['Photo', 'Camera', 'File', 'Poll', 'Location', 'Contact']
        );
        assert.equal(
          await sheet
            .getByRole('button', { name: 'Share an event', exact: true })
            .count(),
          1
        );
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1
          ),
          true
        );
        const bad = await sheet.getByRole('button').evaluateAll((es) =>
          es
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return (
                r.width < 44 ||
                r.height < 44 ||
                r.x < 0 ||
                r.right > innerWidth + 1
              );
            })
            .map((e) => e.textContent)
        );
        assert.deepEqual(bad, []);
        await sheet
          .getByRole('button', { name: 'Location', exact: true })
          .click();
        await dialog(p, 'Location')
          .getByText(/not been requested or shared/)
          .waitFor();
        assert.equal(await p.evaluate(() => window.locationRequests), 0);
        await p.keyboard.press('Escape');
        await p.waitForFunction(
          () => document.activeElement?.getAttribute('aria-label') === 'Attach'
        );
        await pick(p, 'Poll');
        await dialog(p, 'Poll')
          .getByText(/only be created in group/)
          .waitFor();
        assert.equal(state.messages.length, seedMessages().length);
        assert.equal(
          await p.evaluate(async () =>
            (await import('/src/lib/backButton.ts')).runBackHandlers()
          ),
          true
        );
        await dialog(p, 'Poll').waitFor({ state: 'detached' });
        assert.equal(await message(p).inputValue(), 'Keep my text draft');
        await pick(p, 'Contact');
        const contacts = dialog(p, 'Share GSU Contact');
        await contacts.waitFor();
        await p.waitForFunction(
          (el) => document.activeElement === el,
          await contacts.elementHandle()
        );
        await contacts.getByRole('button').last().focus();
        await p.keyboard.press('Tab');
        assert.equal(
          await contacts.evaluate((e) => e.contains(document.activeElement)),
          true
        );
        await p.keyboard.press('Escape');
        await contacts.waitFor({ state: 'detached' });
        await message(p).waitFor();
      }
    );
  await t.test(
    'file and camera cancellation never fabricate a message; previews support Escape and native Back',
    async (t) => {
      const p = await pageFor(t);
      let chooser = p.waitForEvent('filechooser');
      await pick(p, 'Camera');
      const camera = await chooser;
      assert.equal(
        await camera.element().getAttribute('capture'),
        'environment'
      );
      await camera.setFiles([]);
      assert.equal(state.messages.length, seedMessages().length);
      await file(p, 'File', doc('preview.txt'));
      await dialog(p, 'Send Document').waitFor();
      await dialog(p, 'Send Document')
        .getByLabel('Document note')
        .fill('Not sent');
      await p.keyboard.press('Escape');
      await dialog(p, 'Send Document').waitFor({ state: 'detached' });
      await file(p, 'Photo', png);
      await dialog(p, 'Send Photo').getByRole('img').waitFor();
      assert.equal(
        await p.evaluate(async () =>
          (await import('/src/lib/backButton.ts')).runBackHandlers()
        ),
        true
      );
      await dialog(p, 'Send Photo').waitFor({ state: 'detached' });
      assert.equal(state.messages.length, seedMessages().length);
    }
  );
  await t.test(
    'a picker opened in another room cannot attach a file to the current room',
    async (t) => {
      const p = await pageFor(t);
      const chooser = p.waitForEvent('filechooser');
      await pick(p, 'File');
      const oldPicker = await chooser;
      await p
        .getByRole('button', { name: 'Back to chats', exact: true })
        .click();
      await p
        .locator('button[class*="min-h-[76px]"]', {
          hasText: 'Fatima Abdullahi',
        })
        .first()
        .click();
      await message(p).waitFor();
      await oldPicker.setFiles(doc('wrong-room.txt'));
      const another = p.waitForEvent('filechooser');
      await pick(p, 'File');
      const roundTripPicker = await another;
      await p
        .getByRole('button', { name: 'Back to chats', exact: true })
        .click();
      await p
        .locator('button[class*="min-h-[76px]"]', {
          hasText: 'Fatima Abdullahi',
        })
        .first()
        .click();
      await message(p).waitFor();
      await roundTripPicker.setFiles(doc('stale-round-trip.txt'));
      assert.equal(await dialog(p, 'Send Document').count(), 0);
      assert.equal(
        state.messages.some((m) =>
          ['wrong-room.txt', 'stale-round-trip.txt'].includes(m.file_name)
        ),
        false
      );
    }
  );
  await t.test(
    'invalid images and empty documents are explicit errors without previews or writes',
    async (t) => {
      const p = await pageFor(t);
      await file(p, 'Photo', {
        name: 'broken.png',
        mimeType: 'image/png',
        buffer: Buffer.from('not an image'),
      });
      await p
        .getByText('Unsupported or corrupted image file.', { exact: true })
        .waitFor();
      assert.equal(await dialog(p, 'Send Photo').count(), 0);
      await file(p, 'File', {
        name: 'empty.txt',
        mimeType: 'text/plain',
        buffer: Buffer.alloc(0),
      });
      await p
        .getByText('The selected document is empty.', { exact: true })
        .waitFor();
      assert.equal(state.messages.length, seedMessages().length);
    }
  );
  await t.test(
    'document upload failure stays in its preview with note intact; retry submits one message',
    async (t) => {
      const p = await pageFor(t);
      let fail = true,
        uploads = 0;
      await p.route('**/storage/v1/object/**', (r) => {
        uploads++;
        return fail
          ? r.fulfill({
              status: 403,
              json: {
                message: 'Storage unavailable',
                error: 'Storage unavailable',
                statusCode: '403',
              },
            })
          : r.fulfill({ status: 200, json: { Key: 'fixture-file' } });
      });
      await file(p, 'File', doc('retry.txt'));
      const preview = dialog(p, 'Send Document');
      await preview.getByLabel('Document note').fill('Preserve this note');
      await preview
        .getByRole('button', { name: 'Send File', exact: true })
        .click();
      await preview
        .getByRole('alert')
        .filter({ hasText: 'Storage unavailable' })
        .waitFor();
      assert.equal(
        await preview.getByLabel('Document note').inputValue(),
        'Preserve this note'
      );
      assert.equal(state.messages.length, seedMessages().length);
      fail = false;
      await preview.locator('form').evaluate((f) => {
        f.requestSubmit();
        f.requestSubmit();
      });
      await preview.waitFor({ state: 'detached' });
      assert.equal(
        state.messages.filter((m) => m.file_name === 'retry.txt').length,
        1
      );
      assert.equal(uploads, 2);
    }
  );
  await t.test(
    'accepted document send cannot clear a newer preview or its note',
    async (t) => {
      const p = await pageFor(t);
      state.messageDelayMs = 1200;
      await p.route('**/storage/v1/object/**', (r) =>
        r.fulfill({ status: 200, json: { Key: 'fixture-file' } })
      );
      await file(p, 'File', doc('old.txt'));
      const preview = dialog(p, 'Send Document');
      const posted = p.waitForRequest(
        (r) =>
          r.method() === 'POST' &&
          new URL(r.url()).pathname === '/rest/v1/messages'
      );
      const done = p.waitForResponse(
        (r) =>
          r.request().method() === 'POST' &&
          new URL(r.url()).pathname === '/rest/v1/messages'
      );
      await preview
        .getByRole('button', { name: 'Send File', exact: true })
        .click();
      await posted;
      await preview
        .getByRole('button', { name: 'Close Send Document', exact: true })
        .click();
      await file(p, 'File', doc('new.txt'));
      await preview.getByLabel('Document note').fill('New draft note');
      await done;
      await p.waitForTimeout(200);
      assert.equal(
        await preview.getByLabel('Document note').inputValue(),
        'New draft note'
      );
      await preview.getByText('new.txt', { exact: true }).waitFor();
      assert.equal(
        state.messages.filter((m) => m.file_name === 'old.txt').length,
        1
      );
      assert.equal(
        state.messages.some((m) => m.file_name === 'new.txt'),
        false
      );
    }
  );
  await t.test(
    'narrow dark XL previews and builders keep controls inside the dialog',
    async (t) => {
      const p = await pageFor(t, { width: 320, dark: true, xl: true });
      await file(
        p,
        'File',
        doc('a-very-long-document-name-without-spaces.txt')
      );
      const preview = dialog(p, 'Send Document');
      await preview.waitFor();
      const check = async (sheet) => {
        assert.equal(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1
          ),
          true
        );
        assert.deepEqual(
          await sheet.locator('button,input,textarea').evaluateAll((es) =>
            es
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return (
                  r.width > 0 &&
                  r.height > 0 &&
                  (r.width < 44 ||
                    r.height < 44 ||
                    r.x < 0 ||
                    r.right > innerWidth + 1)
                );
              })
              .map((e) => e.getAttribute('aria-label') || e.textContent)
          ),
          []
        );
      };
      await check(preview);
      await p.keyboard.press('Escape');
      await pick(p, 'Share an event');
      await check(dialog(p, 'Share Campus Event'));
      await p.keyboard.press('Escape');
      await pick(p, 'Contact');
      await check(dialog(p, 'Share GSU Contact'));
      await p.keyboard.press('Escape');
      await p
        .getByRole('button', { name: 'Back to chats', exact: true })
        .click();
      await p.getByRole('button', { name: /^Room: 200L/ }).click();
      await message(p).waitFor();
      await pick(p, 'Poll');
      const poll = dialog(p, 'Create Group Poll');
      await poll
        .getByRole('button', { name: 'Add option', exact: true })
        .click();
      await check(poll);
    }
  );
  await t.test(
    'offline photo send keeps its caption and never uploads',
    async (t) => {
      const p = await pageFor(t);
      await file(p, 'Photo', png);
      const photo = dialog(p, 'Send Photo');
      await photo.getByLabel('Photo caption').fill('My caption');
      await p.context().setOffline(true);
      await photo
        .getByRole('button', { name: 'Send Photo', exact: true })
        .click();
      await photo.getByRole('alert').filter({ hasText: 'offline' }).waitFor();
      assert.equal(
        await photo.getByLabel('Photo caption').inputValue(),
        'My caption'
      );
      assert.equal(state.messages.length, seedMessages().length);
      await p.context().setOffline(false);
    }
  );
  await t.test(
    'contact send errors belong to the picker; retry omits ID numbers from the actual payload',
    async (t) => {
      const p = await pageFor(t);
      await pick(p, 'Contact');
      const contacts = dialog(p, 'Share GSU Contact');
      state.messageError = 'Sharing temporarily unavailable.';
      const candidate = contacts
        .getByRole('button')
        .filter({ hasText: 'Fatima' })
        .first();
      await candidate.click();
      await contacts
        .getByRole('alert')
        .filter({ hasText: state.messageError })
        .waitFor();
      state.messageError = null;
      await candidate.click();
      await contacts.waitFor({ state: 'detached' });
      const row = state.messages.find((m) => {
        try {
          return (
            JSON.parse(m.content.replace(/^__GSU_META__:/, '')).messageType ===
            'contact'
          );
        } catch {
          return false;
        }
      });
      assert.ok(row);
      const body = JSON.parse(row.content.replace(/^__GSU_META__:/, ''));
      assert.equal(body.contactName.includes('Fatima'), true);
      assert.equal('contactIdNumber' in body, false);
      assert.equal('contactIdNumber' in row, false);
      assert.equal(row.chat_id, C3);
    }
  );
  await t.test(
    'contact directory failures are not empty results and retry remains usable',
    async (t) => {
      const p = await pageFor(t);
      await pick(p, 'Contact');
      let fail = true;
      await p.route('**/rpc/search_people', (r) =>
        fail
          ? r.fulfill({
              status: 503,
              json: { message: 'Directory unavailable' },
            })
          : r.fallback()
      );
      const contacts = dialog(p, 'Share GSU Contact');
      await contacts
        .getByRole('searchbox', { name: 'Search GSU contacts' })
        .fill('zzzz');
      await contacts
        .getByRole('alert')
        .filter({ hasText: 'Contact search is unavailable' })
        .waitFor();
      assert.equal(
        await contacts
          .getByText('No matching approved contacts found.', { exact: true })
          .count(),
        0
      );
      fail = false;
      await contacts
        .getByRole('button', { name: 'Retry search', exact: true })
        .click();
      await contacts
        .getByText('No matching approved contacts found.', { exact: true })
        .waitFor();
    }
  );
  await t.test(
    'accepted contact send cannot close a newly opened picker or overwrite its search',
    async (t) => {
      const p = await pageFor(t);
      state.messageDelayMs = 1200;
      await pick(p, 'Contact');
      const contacts = dialog(p, 'Share GSU Contact');
      const posted = p.waitForRequest(
        (r) =>
          r.method() === 'POST' &&
          new URL(r.url()).pathname === '/rest/v1/messages'
      );
      const done = p.waitForResponse(
        (r) =>
          r.request().method() === 'POST' &&
          new URL(r.url()).pathname === '/rest/v1/messages'
      );
      await contacts
        .getByRole('button')
        .filter({ hasText: 'Fatima' })
        .first()
        .click();
      await posted;
      await contacts
        .getByRole('button', { name: 'Close Share GSU Contact', exact: true })
        .click();
      await pick(p, 'Contact');
      await contacts.getByRole('searchbox').fill('Ibrahim');
      await done;
      await p.waitForTimeout(200);
      assert.equal(
        await contacts.getByRole('searchbox').inputValue(),
        'Ibrahim'
      );
      assert.equal(await contacts.isVisible(), true);
    }
  );
  await t.test(
    'the contact service rejects an unapproved profile before sending',
    async (t) => {
      const p = await pageFor(t);
      const result = await p.evaluate(async (chatId) => {
        try {
          await (
            await import('/src/services/supabaseService.ts')
          ).sendContactMessage(
            chatId,
            { uid: 'u-me', fullName: 'Amina' },
            {
              uid: 'pending-person',
              fullName: 'Pending Person',
              status: 'pending',
            }
          );
          return 'unexpected success';
        } catch (error) {
          return error.message;
        }
      }, C3);
      assert.equal(result, 'Only approved GSU contacts can be shared.');
      assert.equal(state.messages.length, seedMessages().length);
    }
  );
  await t.test(
    'group poll and event remain real builders, with errors and safe dismissal',
    async (t) => {
      const p = await pageFor(t);
      await p
        .getByRole('button', { name: 'Back to chats', exact: true })
        .click();
      await p.getByRole('button', { name: /^Room: 200L/ }).click();
      await message(p).waitFor();
      await pick(p, 'Poll');
      const poll = dialog(p, 'Create Group Poll');
      await poll.getByLabel('Question').fill('Revision time?');
      await poll.getByLabel('Option 1').fill('Morning');
      await poll.getByLabel('Option 2').fill('Evening');
      state.messageError = 'Poll unavailable';
      await poll
        .getByRole('button', { name: 'Post Poll', exact: true })
        .click();
      await poll
        .getByRole('alert')
        .filter({ hasText: 'Poll unavailable' })
        .waitFor();
      await p.keyboard.press('Escape');
      await poll.waitFor({ state: 'detached' });
      await pick(p, 'Share an event');
      const event = dialog(p, 'Share Campus Event');
      await event.getByLabel('Event title').fill('Study session');
      await event.getByLabel('Event venue').fill('Library');
      state.messageError = 'Event unavailable';
      await event
        .getByRole('button', { name: 'Share Event', exact: true })
        .click();
      await event
        .getByRole('alert')
        .filter({ hasText: 'Event unavailable' })
        .waitFor();
      assert.equal(
        await event.getByLabel('Event title').inputValue(),
        'Study session'
      );
      await p.keyboard.press('Escape');
      await event.waitFor({ state: 'detached' });
    }
  );
});
