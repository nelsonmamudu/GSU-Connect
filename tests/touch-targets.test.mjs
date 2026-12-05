// The 44-point target, as a test rather than a note.
//
// The spec states accessibility as acceptance criteria: "every interactive
// element meets the 44-point target". A browser audit of the real app found
// sixteen controls below it — filter chips at 34, the segmented control at 36,
// post actions at 36, the rail theme toggle at 28 — so the sizes were raised and
// this file keeps them raised.
//
// It renders the shared controls at their real shape from the real stylesheet,
// measures every one, and fails if any box is under 44 in either axis. It also
// asserts the inverse, so the test cannot pass by accident: a deliberately
// undersized control must be caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const MIN = 44;

// These need a chromium binary: CI runs them in the browser-fixtures job; set
// CHROMIUM_PATH when running locally. Fail with a sentence rather than a stack trace.
if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the 44-point target check needs a Chromium binary.');
}

test('every interactive control clears the 44-point target', async (t) => {
  const server = await createServer({
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://fixture.invalid'),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('fixture-only'),
    },
    server: { host: '127.0.0.1', port: 0, hmr: false },
    logLevel: 'error',
  });
  await server.listen();
  t.after(() => server.close());

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());

  const port = server.httpServer.address().port;

  for (const size of [{ width: 430, height: 900 }, { width: 1366, height: 900 }]) {
    await t.test(`${size.width}px`, async (t) => {
      const page = await browser.newPage({ viewport: size, serviceWorkers: 'block' });
      t.after(() => page.close());
      await page.route('**/*', (route) =>
        new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
      );
      await page.goto(`http://127.0.0.1:${port}/tests/fixtures/touch-targets.html`);
      await page.waitForSelector('[role="tab"]');

      const boxes = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('button, a[href], [role="button"], [role="tab"]')) {
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const label = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30);
          out.push({ label, w: Math.round(r.width), h: Math.round(r.height) });
        }
        return out;
      });

      assert.ok(boxes.length >= 15, `expected the fixture controls to render, got ${boxes.length}`);

      const small = boxes.filter((b) => b.w < MIN || b.h < MIN);
      assert.deepEqual(
        small,
        [],
        `controls below ${MIN}pt: ${small.map((b) => `${b.label} ${b.w}x${b.h}`).join(', ')}`,
      );
    });
  }

  // The guardrail has to be able to fail. If this assertion ever stops failing
  // in principle — a selector change, a viewport that never lays out — the test
  // above would be passing vacuously.
  await t.test('the measurement catches a control that is too small', async (t) => {
    const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
    t.after(() => page.close());
    await page.setContent(
      '<button style="width:30px;height:30px">tiny</button>' +
        '<button style="width:44px;height:44px">fine</button>',
    );
    const sizes = await page.evaluate(() =>
      [...document.querySelectorAll('button')].map((el) => {
        const r = el.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
      }),
    );
    assert.equal(sizes.length, 2);
    assert.ok(sizes[0].w < MIN && sizes[0].h < MIN, 'the tiny button must measure under 44');
    assert.ok(sizes[1].w >= MIN && sizes[1].h >= MIN, 'the fine button must measure 44 or more');
  });
});
