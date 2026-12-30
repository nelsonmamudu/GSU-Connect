import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dynamicTypeCss } from '../scripts/vite-dynamic-type.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('Dynamic Type build hook scales px/rem type and Tailwind --text-* tokens exactly once', () => {
  const plugin = dynamicTypeCss();
  const css = [
    ':root{--text-sm:.875rem;--ts:1}',
    '.a{font-size:15px;line-height:20px;padding:1rem}',
    '.b{font-size:calc(1.0625rem * var(--ts))}',
    '.sr{width:1px;font-size:1px}',
    '.c{font-size:14px;line-height:1.25rem}',
  ].join('');
  const bundle = {
    'assets/index.css': { type: 'asset', source: css },
    'assets/index.js': { type: 'chunk', code: 'console.log(1)' },
  };
  plugin.generateBundle({}, bundle);
  const out = bundle['assets/index.css'].source;
  assert.match(out, /--text-sm:\s*calc\(\.875rem \* var\(--ts, 1\)\)/);
  assert.match(out, /font-size:\s*calc\(15px \* var\(--ts, 1\)\)/);
  assert.match(out, /line-height:\s*calc\(20px \* var\(--ts, 1\)\)/);
  assert.match(out, /line-height:\s*calc\(1\.25rem \* var\(--ts, 1\)\)/);
  assert.match(out, /padding:\s*1rem/);
  assert.match(out, /font-size:\s*calc\(1\.0625rem \* var\(--ts\)\)/);
  assert.doesNotMatch(out, /var\(--ts[^)]*\)[^;]*var\(--ts/);
  assert.match(out, /font-size:\s*1px/);
});

test('Dynamic Type dev hook rewrites Vite JS-wrapped CSS without breaking HMR glue', () => {
  const plugin = dynamicTypeCss();
  const devModule =
    'import { updateStyle as __vite__updateStyle } from "/@vite/client";\n' +
    'const __vite__id = "/src/index.css";\n' +
    'const __vite__css = ".x{font-size:15px}\\n:root{--text-sm:.875rem}";\n' +
    '__vite__updateStyle(__vite__id, __vite__css);\n';
  const res = plugin.transform(devModule, '/home/user/GSU-Connect/src/index.css');
  assert.ok(res && typeof res.code === 'string');
  assert.match(res.code, /__vite__updateStyle\(__vite__id, __vite__css\)/);
  const json = res.code.match(/const __vite__css = ("(?:[^"\\]|\\.)*")/);
  assert.ok(json);
  const css = JSON.parse(json[1]);
  assert.match(css, /calc\(15px \* var\(--ts, 1\)\)/);
  assert.match(css, /calc\(\.875rem \* var\(--ts, 1\)\)/);
});

test('Final §3.2: --ts scales fonts only, never root rem layout', () => {
  const prefs = read('src/lib/displayPrefs.ts');
  const html = read('index.html');
  assert.doesNotMatch(prefs, /style\.fontSize\s*=\s*`\$\{\(16 \* ts\)/);
  assert.doesNotMatch(html, /style\.fontSize\s*=\s*\(16 \* ts\)/);
  assert.match(prefs, /root\.dataset\.textScale\s*=/);
  assert.match(prefs, /if \(root\.style\.fontSize\) root\.style\.fontSize = ''/);
  assert.match(html, /r\.dataset\.textScale\s*=/);
});

test('Final §3.5 / §4.3: lazy PushedShellLayer keeps pop alive and leaves no resting transforms', () => {
  // The lazy pushed layer and the primary stage live in the shell (MainShell), not App.
  const app = read('src/components/shell/MainShell.tsx');
  const layer = read('src/components/shell/PushedShellLayer.tsx');
  const css = stripComments(read('src/index.css'));

  assert.match(app, /lazyChunk\(\(\) =>\s*import\('\.\.\/\.\.\/components\/shell\/PushedShellLayer'\)/);
  assert.doesNotMatch(app, /^import \{ PushedRoutes \}/m);
  assert.match(app, /className="gx-primary-stage"\s+data-resting="false"/);
  const mainCol = app.match(/<div className="([^"]*min-h-\[100dvh\][^"]*min-\[1000px\]:pl-\[240px\][^"]*)"/);
  assert.ok(mainCol);
  assert.doesNotMatch(mainCol[1], /z-\[?\d+\]?/);

  assert.match(layer, /-28/);
  assert.match(layer, /ensureDimOverlay/);
  assert.match(layer, /removeDimOverlay/);
  // Push/pop use the zip timing/easing tokens and parse CSS time units before
  // passing the duration to WAAPI.
  assert.match(layer, /--d-push/);
  assert.match(layer, /--out/);
  assert.match(layer, /cssTimeToMs/);
  assert.doesNotMatch(layer, /--gx-d-page|--gx-ease-out/);
  assert.doesNotMatch(layer, /duration:\s*(420|360)\b/);
  assert.match(layer, /shellBackAttr=\{!frozen\}/);
  assert.match(layer, /kind: 'pop-stage'/);
  assert.match(layer, /kind: 'pop-nested'/);
  assert.match(layer, /useEdgeSwipeBack\(/);

  const enter = css.match(/\.gx-push-enter\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(enter, /will-change:\s*transform/);
  assert.doesNotMatch(enter, /animation|\bboth\b/);
});

test('Final §3.5 GlassSheet: touch drag works on mobile and exit is not cut off at 240ms', () => {
  const glass = read('src/components/ui/Glass.tsx');
  assert.doesNotMatch(glass, /\}, 240\);/);
  assert.match(glass, /onTransitionEnd=/);
  assert.match(glass, /reduce \? 210 : 480/);
  assert.match(glass, /transform 560ms var\(--spring\)/);
  assert.match(glass, /touchAction: 'none'/);
  assert.match(glass, /travelled >= 110 && !state\.crossedThreshold/);
  // Dismiss keeps finger offset instead of snapping back to 0 first.
  const endDrag = glass.slice(glass.indexOf('const endDrag ='), glass.indexOf('if (!mounted) return null;'));
  assert.doesNotMatch(endDrag, /setDragY\(0\);\s*if \(!state\)/);
});

test('Final §3.6 haptics: light on tab/chip, medium on send/check-in, warning on destructive alert', () => {
  for (const p of [
    'src/components/shell/TabBar.tsx',
    'src/components/shell/DesktopRail.tsx',
    'src/components/ui/Chip.tsx',
    'src/components/ui/Tabs.tsx',
  ]) {
    const src = read(p);
    assert.match(src, /haptic\('light'\)/, `${p} uses light`);
    assert.doesNotMatch(src, /haptic\('selection'\)/, `${p} must not use selection`);
  }
  // Check-in is now the lecturer's session start (CheckinLecturer). It confirms with success.
  // The student check-in screen has no haptic in the redesign; Door Book shows none, so none was added.
  const checkin = read('src/components/checkin/CheckinLecturer.tsx').match(/const start = async \(\) => \{[\s\S]{0,1200}/)?.[0] ?? '';
  assert.match(checkin, /haptic\('success'\)/);
  const send = read('src/components/ChatsView.tsx').match(/const textToSend = draft;[\s\S]{0,140}/)?.[0] ?? '';
  assert.match(send, /haptic\('medium'\)/);
  const settings = read('src/components/SettingsView.tsx');
  assert.match(settings, /haptic\('warning'\);\s*setSignOutScope\('local'\);\s*setLogoutError\(''\);\s*setSignOutConfirmOpen\(true\)/);
  assert.match(settings, /haptic\('warning'\);\s*setDeleteModalOpen\(true\)/);
  const haptics = read('src/lib/haptics.ts');
  assert.match(haptics, /if \(!isHapticsEnabled\(\)\) return;/);
  assert.match(haptics, /gsu:haptic/);
});

test('Reduce Transparency & Increase Contrast tiers make bars and sheet footers truly opaque', () => {
  const glassCss = stripComments(read('src/styles/glass.css'));
  for (const tier of [
    'html[data-reduce-transparency="true"]',
    'html[data-increase-contrast="true"]',
    '@media (prefers-reduced-transparency: reduce)',
  ]) {
    const start = glassCss.indexOf(tier);
    assert.ok(start >= 0, `${tier} tier exists`);
    const slice = glassCss.slice(start, start + 1800);
    assert.match(slice, /--gx-glass-strong:\s*var\(--surface\)/, `${tier} opaque sheet footer`);
    assert.match(slice, /mask-image:\s*none;/, `${tier} removes .glass-bar feather mask`);
  }
});

test('low-perf tier keeps translucent glass and only drops the SVG refraction lens', () => {
  // The zip never turns a weak device solid: Auto stays refract/frosted and
  // only the expensive url(#gx-glass-warp) bend is downgraded to plain blur.
  const glassCss = stripComments(read('src/styles/glass.css'));
  const start = glassCss.indexOf('html[data-perf="low"]');
  assert.ok(start >= 0, 'html[data-perf="low"] tier exists');
  // Just the perf-low rule itself (up to its closing brace).
  const slice = glassCss.slice(start, glassCss.indexOf('}', start) + 1);
  assert.match(slice, /--gx-warp:\s*;/, 'perf-low clears the warp token (plain blur)');
  assert.doesNotMatch(slice, /backdrop-filter:\s*none/, 'perf-low must never remove the blur');
  assert.doesNotMatch(slice, /background-color:\s*var\(--surface\)/, 'perf-low must never swap to solid paint');
  assert.doesNotMatch(glassCss, /html\[data-perf="low"\][^{]*\{[^}]*backdrop-filter:\s*none/);

  const displayPrefs = read('src/lib/displayPrefs.ts');
  assert.doesNotMatch(
    displayPrefs,
    /forceSolid[\s\S]{0,200}dataset\.perf/,
    'data-perf=low must not force the solid tier',
  );

  const liteMode = read('src/lib/liteMode.ts');
  assert.match(liteMode, /applyDisplayPrefs\(\)/, 'perf changes re-apply display prefs so the tier updates');
});
