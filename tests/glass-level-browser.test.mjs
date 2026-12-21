import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

if (!process.env.CHROMIUM_PATH) {
  throw new Error('CHROMIUM_PATH is not set: the glass-level browser check needs a Chromium binary.');
}

function parseAlpha(bgColor) {
  const rgba = bgColor.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)/);
  if (rgba) return Number(rgba[1]);
  if (/^rgb\(/.test(bgColor)) return 1;
  throw new Error(`Unexpected backgroundColor format: ${bgColor}`);
}

test('Glass level slider adjusts .glass / .glass-strong / .glass-bar alphas cleanly and yields to Reduce transparency', async (t) => {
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

  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  });
  t.after(() => page.close());

  await page.route('**/*', (route) =>
    new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
  );

  await page.goto(`http://127.0.0.1:${port}/tests/fixtures/appearance-glass.html`);
  const slider = page.getByRole('slider', { name: 'Glass level' });
  await slider.waitFor();

  // Hit box must be at least 44px tall.
  const box = await slider.boundingBox();
  assert.ok(box && box.height >= 44 - 0.5, `slider height must be >= 44px, got ${box?.height}`);

  // Default 55 = exact baseline alphas in light (0.545 / 0.8325 / 0.935) and aria-valuetext "Balanced".
  assert.equal(await slider.inputValue(), '55');
  assert.equal(await slider.getAttribute('aria-valuetext'), 'Balanced');
  assert.equal(await page.getByRole('button', { name: 'Reset' }).count(), 0, 'Reset is hidden at the default level');
  const readAlphas = () =>
    page.evaluate(() => ({
      glass: getComputedStyle(document.querySelector('[data-testid="glass-probe"]')).backgroundColor,
      strong: getComputedStyle(document.querySelector('[data-testid="glass-strong-probe"]')).backgroundColor,
      bar: getComputedStyle(document.querySelector('[data-testid="glass-bar-probe"]')).backgroundColor,
      blur: getComputedStyle(document.querySelector('[data-testid="glass-probe"]')).backdropFilter,
    }));

  const at55Light = await readAlphas();
  assert.ok(Math.abs(parseAlpha(at55Light.glass) - 0.545) < 0.005, `expected 0.545 at 55, got ${at55Light.glass}`);
  assert.ok(Math.abs(parseAlpha(at55Light.strong) - 0.8325) < 0.005, `expected 0.8325 at 55, got ${at55Light.strong}`);
  assert.ok(Math.abs(parseAlpha(at55Light.bar) - 0.935) < 0.005, `expected 0.935 at 55, got ${at55Light.bar}`);

  // Move slider to 0 (Clearer).
  await slider.fill('0');
  assert.equal(await slider.getAttribute('aria-valuetext'), 'Clearer');
  const at0Light = await readAlphas();
  assert.ok(parseAlpha(at0Light.glass) < parseAlpha(at55Light.glass), `0 (${at0Light.glass}) < 55 (${at55Light.glass})`);
  assert.ok(Math.abs(parseAlpha(at0Light.glass) - 0.38) < 0.005, `expected 0.38 at 0, got ${at0Light.glass}`);

  // Move slider to 100 (Frosted).
  await slider.fill('100');
  assert.equal(await slider.getAttribute('aria-valuetext'), 'Frosted');
  const at100Light = await readAlphas();
  assert.ok(parseAlpha(at100Light.glass) > parseAlpha(at55Light.glass), `100 (${at100Light.glass}) > 55 (${at55Light.glass})`);
  assert.ok(Math.abs(parseAlpha(at100Light.glass) - 0.68) < 0.005, `expected 0.68 at 100, got ${at100Light.glass}`);

  // Reset button returns slider to 55 and meets 44x44 target.
  const resetBtn = page.getByRole('button', { name: 'Reset' });
  const resetBox = await resetBtn.boundingBox();
  assert.ok(
    resetBox && resetBox.height >= 44 - 0.5 && resetBox.width >= 44 - 0.5,
    `Reset button must be >= 44x44, got ${resetBox?.width}x${resetBox?.height}`,
  );
  await resetBtn.click();
  assert.equal(await slider.inputValue(), '55');
  assert.equal(await slider.getAttribute('aria-valuetext'), 'Balanced');
  assert.equal(await page.getByRole('button', { name: 'Reset' }).count(), 0, 'Reset hides again at the default level');

  // Verify dark mode default 55 = exact baseline 0.535 / 0.8325 / 0.935.
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  const at55Dark = await readAlphas();
  assert.ok(Math.abs(parseAlpha(at55Dark.glass) - 0.535) < 0.005, `expected dark 0.535 at 55, got ${at55Dark.glass}`);
  assert.ok(Math.abs(parseAlpha(at55Dark.strong) - 0.8325) < 0.005, `expected dark 0.8325 at 55, got ${at55Dark.strong}`);
  assert.ok(Math.abs(parseAlpha(at55Dark.bar) - 0.935) < 0.005, `expected dark 0.935 at 55, got ${at55Dark.bar}`);

  // Turning on Reduce transparency disables the slider, shows the explanation note,
  // and forces .glass opaque (alpha = 1, backdrop-filter = none) regardless of slider level.
  await slider.fill('0');
  await page.getByRole('switch', { name: 'Reduce transparency' }).click();
  assert.equal(await slider.isDisabled(), true, 'slider must be disabled when Reduce transparency is on');
  await page.getByText('Not used while Reduce transparency or Increase contrast is on.').waitFor();
  const solidUnderRt = await readAlphas();
  assert.equal(parseAlpha(solidUnderRt.glass), 1, `expected opaque paint under Reduce transparency, got ${solidUnderRt.glass}`);
  assert.equal(solidUnderRt.blur, 'none', `expected backdrop-filter: none under Reduce transparency, got ${solidUnderRt.blur}`);
});
