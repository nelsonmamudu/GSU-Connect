// Reduced motion, measured.
//
// The spec is absolute: "the reduced-motion media query collapses all springs".
// The stylesheet used to satisfy that by naming classes, so anything added later
// escaped — gx-pill-in and the 440ms gx-glide-pop were both still animating under
// reduce when this test was written. The rule is now global, and this keeps it
// that way: no element in the running app may have a duration worth noticing.
//
// The threshold is deliberately generous (5ms). It exists to catch a real spring,
// not to argue about whether 0.01ms is motion.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const LIMIT_MS = 5;

// These need a chromium binary: CI runs them in the browser-fixtures job; set
// CHROMIUM_PATH when running locally. Fail with a sentence rather than a stack trace.
if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the reduced-motion check needs a Chromium binary.');
}

test('reduced motion leaves nothing animating', async (t) => {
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

  // A page that exercises the animated primitives directly, since the shell
  // needs a session and the point here is the stylesheet.
  const page = await browser.newPage({
    viewport: { width: 430, height: 900 },
    reducedMotion: 'reduce',
  });
  t.after(() => page.close());

  await page.goto(`http://127.0.0.1:${port}/tests/fixtures/touch-targets.html`);
  await page.waitForSelector('[role="tab"]');
  // Add the classes that were escaping, so the assertion covers them by name.
  await page.evaluate(() => {
    for (const cls of ['gx-glide-pop', 'gx-pill-in', 'gx-seg-pop', 'page-enter', 'sheet-rise', 'neo-rise']) {
      const el = document.createElement('div');
      el.className = cls;
      el.textContent = cls;
      document.body.appendChild(el);
    }
  });

  const slow = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      const anim = cs.animationName && cs.animationName !== 'none'
        ? parseFloat(cs.animationDuration) * 1000
        : 0;
      const trans = cs.transitionProperty !== 'none'
        ? parseFloat(cs.transitionDuration) * 1000
        : 0;
      const worst = Math.max(anim, trans);
      if (worst > 5) {
        out.push({
          cls: (el.className || el.tagName).toString().slice(0, 40),
          ms: Math.round(worst),
        });
      }
    }
    return out;
  });

  assert.deepEqual(slow, [], `still animating under reduce: ${slow.map((s) => `${s.cls} ${s.ms}ms`).join(', ')}`);

  // And the same page without the preference really does animate, so the test is
  // not passing because nothing was ever animating in the first place.
  const normal = await browser.newPage({ viewport: { width: 430, height: 900 }, reducedMotion: 'no-preference' });
  t.after(() => normal.close());
  await normal.goto(`http://127.0.0.1:${port}/tests/fixtures/touch-targets.html`);
  await normal.waitForSelector('[role="tab"]');
  await normal.evaluate(() => {
    const el = document.createElement('div');
    el.className = 'gx-glide-pop';
    el.textContent = 'glide';
    document.body.appendChild(el);
  });
  const active = await normal.evaluate(() => {
    const el = document.querySelector('.gx-glide-pop');
    const cs = getComputedStyle(el);
    return { name: cs.animationName, ms: parseFloat(cs.animationDuration) * 1000 };
  });
  assert.notEqual(active.name, 'none', 'the glide must animate when motion is allowed');
  assert.ok(active.ms > LIMIT_MS, `expected a real duration, got ${active.ms}ms`);
});
