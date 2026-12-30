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

test('Final §5: segmented track is Original A solid 36px visual --fill track, 32px thumb and 44px targets', () => {
  const glass = stripComments(read('src/styles/glass.css'));
  assert.doesNotMatch(glass, /\.gx-seg\b/, 'Final segmented control stays solid paint, outside glass.css');

  const css = stripComments(read('src/index.css'));
  const track = css.match(/\.gx-seg\s*\{([^}]*)\}/)?.[1] ?? '';
  const material = css.match(/\.gx-seg::before\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(material, /background:\s*var\(--fill\);/);
  assert.match(material, /inset:\s*4px 0/);
  assert.match(track, /border-radius:\s*12px;/);
  const thumb = css.match(/(?:^|\n)\.gx-seg-thumb\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(thumb, /border-radius:\s*10px;/);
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

test('Final §4 chrome: ≥1000px rail, shared [contextual][bell] capsule, neutral fill thumb, 54x50 FAB and 66px dock', () => {
  const rail = read('src/components/shell/DesktopRail.tsx');
  assert.match(rail, /<aside className="glass-rail /);
  assert.match(rail, /w-\[216px\][^"]*min-\[1000px\]:flex/);
  assert.doesNotMatch(rail, /<aside className="[^"]*\bbg-surface\b/);
  assert.doesNotMatch(rail, /bg-ink font-bold/, 'rail selection uses --tint-bg, never black fill');

  const header = read('src/components/shell/ScreenHeader.tsx');
  // One material for the capsule; its geometry now comes from the design system.
  // The capsule is one row when it holds the contextual action and the bell (Door Book: one capsule).
  assert.match(header, /className=\{`glass ds-header-capsule shrink-0\$\{contextual \? ' flex items-center' : ''\}`\}/);
  assert.doesNotMatch(header, /className="[^"]*\bglass\b[^"]*\bglass\b/);
  assert.match(header, /window\.scrollY > 30/);

  // Bell has no glass of its own (one material per capsule) and uses the RED system badge (Rule 11).
  const bell = read('src/components/NotificationCentre.tsx');
  assert.match(bell, /export const NotificationBell/);
  assert.match(bell, /h-11 w-11/);
  assert.match(bell, /bg-\[var\(--red-badge\)\]/);
  assert.doesNotMatch(bell, /GlassSheet/, 'Final §4.3: inbox pushes as a route, never a sheet');

  const tabs = read('src/components/shell/TabBar.tsx');
  // Door Book FAB is 54 x 50 (the green + on rows 69–73); 66px is the dock height.
  assert.match(tabs, /h-\[50px\] w-\[54px\]/);
  assert.match(tabs, /h-\[66px\]/);
  assert.match(tabs, /min-\[1000px\]:hidden/);
  // The selected dock pill is the neutral --fill thumb (Door Book plate: Home pill is grey).
  assert.match(tabs, /block h-full w-full rounded-full bg-fill/);
  // Rim light rides the selection lens: bright top rim, soft opposite shade.
  assert.match(tabs, /inset 0 1px 0 var\(--glass-top\)/);
  assert.match(tabs, /inset 0 -1px 1px rgba\(0, 0, 0, 0\.07\)/);
  // The painted bend concentrates on the tab bar rim via the edge mask.
  assert.match(tabs, /maskImage: TAB_BEND_MASK/);
  assert.match(rail, /inset 0 1px 0 var\(--glass-top\)/, 'rail selection carries the same rim light');
  assert.match(tabs, /bg-\[var\(--red-badge\)\]/, 'Chats tab unread count stays a RED system badge (Rule 11)');

  // The search and notification controls live in MainShell now. Search is a 34px
  // visual inside a 44px hit area (hit-44), as on the Door Book plate.
  const app = read('src/components/shell/MainShell.tsx');
  assert.match(app, /aria-label="Search people and campus"\s+className="gx-press hit-44 grid h-\[34px\] w-\[34px\]/);
  assert.match(app, /target\.kind === 'notifications'/);
});

test('GlassSheet shares the ref-counted body scroll lock instead of naive save/restore', () => {
  const glass = read('src/components/ui/Glass.tsx');
  assert.match(glass, /lockBodyScroll\(\)/);
  assert.doesNotMatch(glass, /body\.style\.overflow\s*=/);
});

test('Final §4.3 push motion uses transient WAAPI transforms that are cleared after the flight', () => {
  const css = stripComments(read('src/index.css'));
  const shell = read('src/components/shell/PushedShellLayer.tsx');
  const rule = css.match(/\.gx-push-enter\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(rule, /will-change:\s*transform;/);
  assert.doesNotMatch(rule, /(?:^|;)\s*transform\s*:/, 'resting pushed screens must not keep a transform');
  assert.match(shell, /front\?\.animate\(/, 'the incoming layer animates with Web Animations');
  assert.match(shell, /clearDragStyles\(stage\)/, 'transient drag transforms are removed on settle');
  assert.match(shell, /activeAnimations\.forEach\(\(animation\) => animation\.cancel\(\)\)/);
});
