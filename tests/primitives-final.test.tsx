// Phase 2 guardrail: Final Interface Blueprint §3.3 / §5 shared primitives and
// data states. Keeps the visual recipes and the ≥44pt hit-box compromise honest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Bell } from 'lucide-react';
import { Button } from '../src/components/ui/Button';
import { Chip } from '../src/components/ui/Chip';
import { EmptyState } from '../src/components/ui/EmptyState';
import { OfflinePill, SkeletonRows } from '../src/components/ui/DataState';
import { StateBlock } from '../src/components/ui/StateBlock';
import { ListGroup, ListRow, Toggle } from '../src/components/ui/ListGroup';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

function lum(hex: string): number {
  const c = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('Button: Final capsule sizes (50/44/44 real boxes), tint bevel, busy keeps width & focus', () => {
  const primary = renderToStaticMarkup(<Button size="lg">Create account</Button>);
  assert.match(primary, /min-h-\[50px\]/);
  assert.match(primary, /rounded-full/);
  assert.match(primary, /bg-brand-fill/);
  assert.match(primary, /hover:bg-brand-fill-hover/);
  assert.match(primary, /text-on-brand/);
  assert.match(primary, /inset_0_1px_0_rgba\(255,255,255,0\.28\)/);

  for (const size of ['sm', 'md'] as const) {
    const html = renderToStaticMarkup(<Button size={size}>Go</Button>);
    assert.match(html, /min-h-\[44px\]/, `${size} keeps a real 44px box`);
  }

  const busy = renderToStaticMarkup(
    <Button loading loadingLabel="Posting…">Post</Button>,
  );
  assert.match(busy, /aria-busy="true"/);
  assert.match(busy, /aria-disabled="true"/);
  assert.doesNotMatch(busy, / disabled=""| disabled>/, 'busy stays focusable');
  assert.match(busy, /col-start-1 row-start-1 inline-flex items-center justify-center gap-2 invisible/);
  assert.match(busy, /gx-spin/, 'spinner uses the app motion primitive');

  const dangerSolid = read('src/components/ui/Button.tsx');
  assert.match(dangerSolid, /bg-\[#d92d20\]/);
  assert.ok(ratio('#d92d20', '#ffffff') >= 4.5, 'solid destructive button text clears AA');
});

test('Chip: green+white when selected, hairline surface at rest, optional count pill', () => {
  const on = renderToStaticMarkup(<Chip active count={104}>All</Chip>);
  assert.match(on, /aria-pressed="true"/);
  assert.match(on, /chip-selected/);
  assert.match(on, /min-h-\[44px\]/);
  assert.match(on, /bg-white\/25 text-white/);
  assert.match(on, /99\+/);

  const off = renderToStaticMarkup(<Chip count={3}>Unread</Chip>);
  assert.match(off, /aria-pressed="false"/);
  assert.match(off, /border-line bg-surface/);
  assert.match(off, /bg-fill-2 text-ink-2/);

  const css = read('src/index.css');
  const sel = css.match(/\.chip-selected\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(sel, /var\(--brand-fill\)/);
  assert.match(sel, /#ffffff|#fff\b/i);
});

test('Segmented & sheet: Original A 12px track, 10px thumb, full-width centred grabber, 110pt dismiss', () => {
  const glass = read('src/components/ui/Glass.tsx');
  const segMarkup = glass.match(/className=\{`gx-seg relative \$\{className\}`\}/);
  assert.ok(segMarkup, 'segmented track must not carry a blurred glass class');
  assert.match(glass, /transform 430ms var\(--out\)/);
  assert.match(glass, /transform 560ms var\(--spring\)/);
  assert.match(glass, /state\.travelled > 110/);
  assert.doesNotMatch(glass, /state\.travelled > 170/);

  // Grabber lives in its own flex justify-center row above the title/close row,
  // so it centres across the sheet instead of the narrower title column.
  assert.match(
    glass,
    /<div className="flex justify-center pb-1 pt-2\.5">\s*<span aria-hidden="true" className="h-\[5px\] w-\[38px\] rounded-full bg-ink-3\/35" \/>/,
  );
  assert.match(glass, /text-\[20px\] font-bold leading-\[1\.2\] text-ink/);

  const css = read('src/index.css');
  const seg = css.match(/\.gx-seg\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(seg, /border-radius:\s*12px/);
  assert.match(css.match(/\.gx-seg::before\s*\{[^}]*\}/)?.[0] ?? '', /background:\s*var\(--fill\)/);
  const thumb = css.match(/(?:^|\n)\.gx-seg-thumb\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(thumb, /border-radius:\s*10px/);
  assert.match(css, /html\.dark \.gx-seg-thumb > span\s*\{[^}]*background:\s*#3a413e/);
  const sheet = css.match(/\.glass-sheet,\s*\n\.gx-sheet\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(sheet, /border-radius:\s*38px/);
});

test('ListGroup / ListRow / Toggle: 52px rows, inset hairline offsets, 51x31 switch in 44px box', () => {
  const group = renderToStaticMarkup(
    <ListGroup>
      <ListRow title="Alerts" icon={Bell} tone="orange" />
      <ListRow title="Drill down" leading={<span className="h-11 w-11" />} chevron onClick={() => {}} />
      <ListRow title="Plain row" />
    </ListGroup>,
  );
  assert.match(group, /--row-sep-left:58px/);
  assert.match(group, /--row-sep-left:72px/);
  assert.match(group, /--row-sep-left:16px/);

  const togOn = renderToStaticMarkup(<Toggle checked onChange={() => {}} label="Alerts" />);
  assert.match(togOn, /role="switch"/);
  assert.match(togOn, /aria-checked="true"/);
  assert.match(togOn, /h-11 w-\[54px\]/);
  assert.match(togOn, /h-\[31px\] w-\[51px\]/);
  assert.match(togOn, /h-\[27px\] w-\[27px\]/);
  assert.match(togOn, /translateX\(20px\)/);
  assert.match(togOn, /bg-tint-2/);

  const css = read('src/index.css');
  const row = css.match(/\.gx-list-row\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(row, /min-height:\s*52px/);
  assert.match(css, /left:\s*var\(--row-sep-left, 58px\)/);
});

test('Data states: layout-matched shimmer skeletons, 76px empty tile, floating offline capsule', () => {
  const skel = renderToStaticMarkup(<SkeletonRows variant="feed" label="Loading Pulse…" />);
  assert.match(skel, /role="status"/);
  assert.match(skel, /aria-busy="true"/);
  assert.match(skel, /gx-skel/);
  assert.doesNotMatch(skel, /animate-pulse/);
  assert.match(read('src/index.css'), /@keyframes shimmer/);
  assert.match(read('src/index.css'), /\.gx-skel\s*\{/);

  const empty = renderToStaticMarkup(
    <EmptyState icon={Bell} title="All caught up" body="Nothing needs your review.">
      <Button size="md">Refresh</Button>
    </EmptyState>,
  );
  assert.match(empty, /h-\[76px\] w-\[76px\] rounded-\[26px\]/);
  assert.match(empty, /bg-tint-bg text-brand/);
  assert.match(empty, /text-\[20px\] font-bold/);

  const err = renderToStaticMarkup(
    <StateBlock kind="error" title="Couldn't load" actionLabel="Try again" onAction={() => {}} />,
  );
  assert.match(err, /role="alert"/);
  assert.match(err, /Try again/);

  const offline = renderToStaticMarkup(<OfflinePill />);
  assert.match(offline, /top-\[calc\(env\(safe-area-inset-top,0px\)\+52px\)\]/);
  assert.match(offline, /\bglass\b/);
  assert.match(offline, /rounded-full/);
  assert.match(offline, /You&#x27;re offline · showing saved content/);
  assert.match(offline, /Some actions need a connection\. Check unsent messages after reconnecting\./);
  assert.doesNotMatch(offline, /Messages will send when you reconnect/);

  // The offline capsule renders from the shell (MainShell), not App.
  const app = read('src/components/shell/MainShell.tsx');
  assert.match(app, /<OfflinePill \/>/);
  assert.doesNotMatch(app, /Offline · Showing saved content\. Messages will send/);
});

test('IconTile tones pair every glyph with ≥3:1 non-text contrast', () => {
  const pairs: Array<[string, string]> = [
    ['#0a7a4f', '#ffffff'],
    ['#ff3b30', '#ffffff'],
    ['#0a84ff', '#ffffff'],
    ['#ff9f0a', '#3a2200'],
    ['#af52de', '#ffffff'],
    ['#30b0c7', '#063a44'],
    ['#f6b91a', '#3a2a00'],
    ['#1c1f1d', '#ffffff'],
    ['#8e8e93', '#ffffff'],
  ];
  for (const [bg, fg] of pairs) {
    assert.ok(ratio(bg, fg) >= 3, `${fg} on ${bg} = ${ratio(bg, fg).toFixed(2)}:1`);
  }
});

test('CreateSheet uses compact hairline tiles and IconTile tones across all unique actions', () => {
  const sheet = read('src/components/CreateSheet.tsx');
  // Preserved Original A uses two-up description cards. Preserve the
  // hairline surface and IconTile palette without freezing the old four-up grid.
  assert.match(
    sheet,
    /rounded-\[20px\] bg-surface p-3\.5 text-left shadow-\[0_0_0_0\.5px_var\(--line\)\]/
  );
  assert.match(sheet, /<IconTile/);
  const tones = [...sheet.matchAll(/tone:\s*'([a-z]+)'/g)].map((m) => m[1]);
  const allowed = new Set(['green', 'red', 'blue', 'orange', 'purple', 'teal', 'gold', 'dark', 'gray', 'soft']);
  assert.ok(tones.length >= 12, `expected 12 tile tones, got ${tones.length}`);
  for (const tone of tones) assert.ok(allowed.has(tone), `unknown tone ${tone}`);
});
