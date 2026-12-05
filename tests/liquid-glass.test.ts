// Regression guardrails for Liquid Glass & ambient washes, proven in headless
// Chromium computed styles + screenshots after users reported flat opaque UI:
//   1. index.css `:root` overrode --glass-fill/--glass-top/--glass-shadow with
//      solid #fff / transparent / none, so blur(22px) ran under opaque paint.
//   2. Unscoped selectors in glass.css fallback lists forced segmented tracks
//      and pills opaque in normal mode too.
//   3. Data Saver (3G / saveData) hid the zero-network CSS ambient wash and
//      stripped all glass for most mobile-data users.
//   4. ScreenHeader nested `position: sticky` inside the short <header> title
//      block, so the collapsing .glass-bar scrolled away instead of pinning.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('index.css never flattens glass tokens or floating glass surfaces to opaque paint', () => {
  const css = stripComments(read('src/index.css'));
  const rootBlocks = [...css.matchAll(/:root\s*\{([^}]*)\}/g)].map((m) => m[1]).join('\n');
  for (const token of ['--glass-fill', '--glass-fill-strong', '--glass-bar-fill', '--glass-top', '--glass-shadow']) {
    assert.doesNotMatch(
      rootBlocks,
      new RegExp(`${token}\\s*:\\s*(?:var\\(--color-|#|rgb|transparent|none)`, 'i'),
      `index.css :root must not override ${token} owned by tokens.css`,
    );
  }
  for (const cls of ['glass', 'glass-strong', 'glass-pill']) {
    const rules = [...css.matchAll(new RegExp(`(?:^|[},\\s])\\.${cls}\\s*\\{([^}]*)\\}`, 'g'))];
    for (const rule of rules) {
      assert.doesNotMatch(rule[1], /background(?:-color)?\s*:/, `.${cls} material must come only from glass.css`);
    }
  }
});

test('Final §5: segmented track is solid iOS --fill (not blurred glass) with an 11px lifted thumb', () => {
  const glass = stripComments(read('src/styles/glass.css'));
  assert.doesNotMatch(glass, /\.gx-seg\b/, 'Final segmented control stays solid paint, outside glass.css');

  const css = stripComments(read('src/index.css'));
  const track = css.match(/\.gx-seg\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(track, /background:\s*var\(--fill\);/);
  assert.match(track, /border-radius:\s*14px;/);
  const thumb = css.match(/\.gx-seg-thumb\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(thumb, /border-radius:\s*11px;/);
});

test('every low-perf fallback selector stays scoped to html[data-perf="low"]', () => {
  const css = stripComments(read('src/styles/glass.css'));
  const blocks = css.split('}');
  for (const block of blocks) {
    const brace = block.indexOf('{');
    if (brace === -1) continue;
    const selectorList = block.slice(0, brace);
    if (!selectorList.includes('html[data-perf="low"]')) continue;
    for (const sel of selectorList.split(',').map((s) => s.trim()).filter(Boolean)) {
      assert.ok(
        sel.startsWith('html[data-perf="low"]'),
        `unscoped selector "${sel}" inside low-perf fallback forces opaque paint in normal mode`,
      );
    }
  }
});

test('Data Saver and low-memory keep the zero-network ambient wash and translucent Data Saver glass', () => {
  const css = stripComments(read('src/styles/glass.css'));
  assert.doesNotMatch(css, /html\[data-lite="on"\]\s+\.app-shell::before\s*\{[^}]*display:\s*none/);
  assert.doesNotMatch(css, /html\[data-perf="low"\]\s+\.app-shell::before\s*\{[^}]*display:\s*none/);
  assert.doesNotMatch(
    css,
    /html\[data-lite="on"\][^{]*\{[^}]*backdrop-filter:\s*none/,
    'Data Saver saves network bytes; it must not flatten CSS Liquid Glass',
  );
  assert.match(css, /@media \(prefers-reduced-transparency: reduce\) \{[\s\S]*?\.app-shell::before \{\s*display: none;/);

  const liteMode = read('src/lib/liteMode.ts');
  assert.match(liteMode, /now - mountedAt > 3000/, 'cold-start jank must not permanently latch data-perf="low"');
  assert.match(liteMode, /jankyWindows >= 2/, 'low-perf latch requires sustained jank across consecutive windows');
});

test('collapsing glass bar sticks to the viewport instead of being trapped in the title block', () => {
  const header = read('src/components/shell/ScreenHeader.tsx')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  const stickyIdx = header.indexOf('sticky top-0 z-30');
  const landmarkIdx = header.indexOf('<header');
  assert.ok(stickyIdx !== -1 && landmarkIdx !== -1);
  assert.ok(stickyIdx < landmarkIdx, 'sticky bar must precede and sit outside the large-title <header>');
  assert.doesNotMatch(header, /<header[^>]*>[\s\S]*sticky top-0 z-30/);
});

test('shell chrome uses glass: floating rail, 44px glass bell/back/search, and 66px create button', () => {
  const rail = read('src/components/shell/DesktopRail.tsx');
  assert.match(rail, /<aside className="glass-rail /);
  assert.doesNotMatch(rail, /<aside className="[^"]*\bbg-surface\b/);

  const bell = read('src/components/NotificationCentre.tsx');
  assert.match(bell, /'glass text-ink'/);
  assert.match(bell, /h-11 w-11/);

  const tabs = read('src/components/shell/TabBar.tsx');
  assert.match(tabs, /h-\[66px\] w-\[66px\]/);
  assert.match(tabs, /h-\[66px\]/);

  const app = read('src/App.tsx');
  assert.match(app, /aria-label="Search people and campus"\s+className="glass gx-press grid h-11 w-11/);
});
