// Reduced motion, measured.
//
// The spec is absolute: "the reduced-motion media query collapses all springs",
// AND the explicit Settings → Appearance → Reduce motion toggle
// (`html[data-reduce-motion="true"]`) must collapse CSS animations and
// transitions even when the OS media query is `no-preference` or inside the
// native Android shell (`data-native-shell="true"`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const LIMIT_MS = 175;
const NORMAL_MIN_MS = 200;

// These need a chromium binary: CI runs them in the browser-fixtures job; set
// CHROMIUM_PATH when running locally. Fail with a sentence rather than a stack trace.
if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the reduced-motion check needs a Chromium binary.');
}

test('OS prefers-reduced-motion clamps animations and transitions to 170ms fades', async (t) => {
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
  // Exercise the retained zip motion primitives and transitions directly.
  await page.evaluate(() => {
    for (const cls of ['gx-pulse-dot', 'gx-menu-pop', 'gx-heart-pop', 'gx-shimmer', 'gx-sheet-enter', 'gx-cover-panel']) {
      const el = document.createElement('div');
      el.className = cls;
      el.textContent = cls;
      document.body.appendChild(el);
    }
  });

  const slow = await page.evaluate((limitMs) => {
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
      if (worst > limitMs) {
        out.push({
          cls: (el.className || el.tagName).toString().slice(0, 40),
          ms: Math.round(worst),
        });
      }
    }
    return out;
  }, LIMIT_MS);

  assert.deepEqual(slow, [], `exceeded 170ms fade cap under reduce: ${slow.map((s) => `${s.cls} ${s.ms}ms`).join(', ')}`);
  const loopAndPop = await page.evaluate(() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      const cs = el ? getComputedStyle(el) : null;
      return cs ? { name: cs.animationName, ms: Math.round(parseFloat(cs.animationDuration) * 1000) } : null;
    };
    return {
      pulse: pick('.gx-pulse-dot'),
      shimmer: pick('.gx-shimmer'),
      heart: pick('.gx-heart-pop'),
      menuPop: pick('.gx-menu-pop'),
      sheetEnter: pick('.gx-sheet-enter'),
    };
  });
  assert.equal(loopAndPop.pulse?.name, 'none');
  assert.equal(loopAndPop.shimmer?.name, 'none');
  assert.equal(loopAndPop.heart?.name, 'none');
  assert.equal(loopAndPop.menuPop?.name, 'fadeOnly');
  assert.equal(loopAndPop.menuPop?.ms, 170);
  assert.equal(loopAndPop.sheetEnter?.name, 'fadeOnly');
  assert.equal(loopAndPop.sheetEnter?.ms, 170);

  await page.evaluate(() => document.documentElement.setAttribute('data-native-shell', 'true'));
  const nativeSlow = await page.evaluate((limitMs) => Array.from(document.querySelectorAll('*')).flatMap((el) => {
    const cs = getComputedStyle(el);
    const anim = cs.animationName !== 'none' ? parseFloat(cs.animationDuration) * 1000 : 0;
    const trans = cs.transitionProperty !== 'none' ? parseFloat(cs.transitionDuration) * 1000 : 0;
    const ms = Math.max(anim, trans);
    return ms > limitMs ? [{ cls: (el.className || el.tagName).toString().slice(0, 40), ms: Math.round(ms) }] : [];
  }), LIMIT_MS);
  assert.deepEqual(nativeSlow, [], `native shell exceeded 170ms fade cap under OS reduce: ${JSON.stringify(nativeSlow)}`);

  // And the same page without the preference really does animate with springs, so the
  // test is not passing because nothing was ever animating in the first place.
  const normal = await browser.newPage({ viewport: { width: 430, height: 900 }, reducedMotion: 'no-preference' });
  t.after(() => normal.close());
  await normal.goto(`http://127.0.0.1:${port}/tests/fixtures/touch-targets.html`);
  await normal.waitForSelector('[role="tab"]');
  await normal.evaluate(() => {
    const el = document.createElement('div');
    el.className = 'gx-menu-pop';
    el.textContent = 'glide';
    document.body.appendChild(el);
  });
  const active = await normal.evaluate(() => {
    const el = document.querySelector('.gx-menu-pop');
    const cs = getComputedStyle(el);
    return { name: cs.animationName, ms: parseFloat(cs.animationDuration) * 1000 };
  });
  assert.equal(active.name, 'menuPop', 'the menu pop must animate when motion is allowed');
  assert.ok(active.ms >= NORMAL_MIN_MS, `expected a real spring duration, got ${active.ms}ms`);
});

test('in-app html[data-reduce-motion="true"] clamps Pulse animations to 170ms fades WITHOUT OS media query (including native shell)', async (t) => {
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

  // Explicitly do NOT emulate OS prefers-reduced-motion.
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference',
    serviceWorkers: 'block',
  });
  t.after(() => page.close());
  // FillMyFeed setup is done for a returning account, so the Home feed renders.
  await page.addInitScript(() => {
    localStorage.setItem('gsu:feed-setup', JSON.stringify({ done: true, at: '2026-01-01T00:00:00.000Z', courses: [], interests: [], hostel: '', connections: [] }));
  });

  await page.route('**/*', (route) =>
    new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
  );

  await page.goto(`http://127.0.0.1:${port}/tests/fixtures/pulse-motion.html`);
  await page.getByRole('tablist', { name: 'Home sections' }).waitFor();

  // Converse first: without data-reduce-motion="true", .gx-press keeps its 300ms spring duration.
  const normalPressMs = await page.evaluate(() => {
    document.documentElement.removeAttribute('data-reduce-motion');
    const el = document.querySelector('.gx-press');
    if (!el) return -1;
    const durations = getComputedStyle(el)
      .transitionDuration.split(',')
      .map((s) => parseFloat(s.trim()) * 1000);
    return Math.max(...durations);
  });
  assert.ok(normalPressMs >= 200, `expected normal .gx-press transition duration >= 200ms without attribute, got ${normalPressMs}ms`);

  // Set data-reduce-motion="true" on <html> WITHOUT emulating the OS media query
  // (and verify both web and native-shell modes).
  for (const nativeShell of [false, true]) {
    const rmPage = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'no-preference',
      serviceWorkers: 'block',
    });
    t.after(() => rmPage.close());
    await rmPage.route('**/*', (route) =>
      new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
    );
    await rmPage.addInitScript((native) => {
      localStorage.setItem('gsu_reduce_motion_v1', '1');
      // FillMyFeed setup is done for a returning account, so the Home feed renders.
      localStorage.setItem('gsu:feed-setup', JSON.stringify({ done: true, at: '2026-01-01T00:00:00.000Z', courses: [], interests: [], hostel: '', connections: [] }));
      document.documentElement.setAttribute('data-reduce-motion', 'true');
      if (native) document.documentElement.setAttribute('data-native-shell', 'true');
    }, nativeShell);
    await rmPage.goto(`http://127.0.0.1:${port}/tests/fixtures/pulse-motion.html`);
    await rmPage.getByRole('tablist', { name: 'Home sections' }).waitFor();
    await rmPage.waitForTimeout(220);
    // Also click a segment tab via DOM click and open+close GlassSheet under Reduce motion
    // to verify transitionend/sheet exit handlers never hang.
    await rmPage.evaluate(() => {
      const tabs = document.querySelectorAll('[role="tablist"][aria-label="Home sections"] [role="tab"]');
      if (tabs[1]) tabs[1].click();
      document.querySelector('[data-testid="open-sheet"]')?.click();
    });
    await rmPage.getByRole('dialog', { name: 'Motion test sheet' }).waitFor();
    await rmPage.evaluate(() => {
      document.querySelector('[data-testid="close-sheet"]')?.click();
    });
    await rmPage.getByRole('dialog', { name: 'Motion test sheet' }).waitFor({ state: 'detached' });
    await rmPage.waitForTimeout(220);

    const check = await rmPage.evaluate(() => {
      const running = document
        .getAnimations()
        .filter((a) => a.playState === 'running')
        .map((a) => ({
          id: a.animationName || a.id || 'transition',
          target: (a.effect?.target?.className || a.effect?.target?.tagName || '').toString().slice(0, 40),
        }));
      const pressEl = document.querySelector('.gx-press');
      const durations = pressEl
        ? getComputedStyle(pressEl)
            .transitionDuration.split(',')
            .map((s) => parseFloat(s.trim()) * 1000)
        : [-1];
      return {
        running,
        maxPressMs: Math.max(...durations),
        osMatches: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      };
    });

    assert.equal(check.osMatches, false, 'OS prefers-reduced-motion must NOT be emulated');
    assert.deepEqual(
      check.running,
      [],
      `running animations after 220ms on Pulse (nativeShell=${nativeShell}): ${JSON.stringify(check.running)}`,
    );
    assert.ok(
      check.maxPressMs >= 0 && check.maxPressMs <= LIMIT_MS,
      `expected .gx-press transition-duration <= ${LIMIT_MS}ms (nativeShell=${nativeShell}), got ${check.maxPressMs}ms`,
    );
  }
});
