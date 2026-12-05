// The palette guardrail.
//
// Harmattan Gold (#ffb400) is a fill, never a text colour on white: the readable
// version is gold-ink / accent-deep. Every accent ships as fill + soft tint +
// ink on that tint. This resolves the real custom-property graph across
// src/styles/tokens.css (following var(--…) aliases in both light and dark) and
// fails if any text token or tint pairing drops below WCAG AA.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const tokensCss = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
const indexCss = readFileSync(join(root, 'src/index.css'), 'utf8');
const css = `${tokensCss}\n${indexCss}`;

/** Extract the first `{ … }` body after `selector`. */
function blockAfter(source: string, selector: string): string {
  const start = source.indexOf(selector);
  assert.notEqual(start, -1, `missing ${selector} in stylesheet`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  throw new Error(`unclosed block for ${selector}`);
}

function declarations(body: string): Map<string, string> {
  const map = new Map<string, string>();
  const withoutComments = body.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of withoutComments.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    map.set(match[1], match[2].trim());
  }
  return map;
}

const rootVars = declarations(blockAfter(tokensCss, ':root'));
const darkVars = declarations(blockAfter(tokensCss, 'html.dark'));
const themeVars = declarations(blockAfter(tokensCss, '@theme inline'));

function resolveVar(name: string, vars: Map<string, string>, seen = new Set<string>()): string {
  const key = name.startsWith('--') ? name : `--${name}`;
  assert.ok(!seen.has(key), `cyclic custom property reference at ${key}`);
  seen.add(key);
  const value = vars.get(key) ?? themeVars.get(key);
  assert.ok(value !== undefined, `${key} is not defined`);
  const alias = value.match(/^var\((--[\w-]+)\)$/);
  if (alias) return resolveVar(alias[1], vars, seen);
  return value;
}

/** Read a resolved #rrggbb token for the requested theme. */
function token(name: string, theme: 'light' | 'dark' = 'light'): string {
  const vars = theme === 'dark' ? new Map([...rootVars, ...darkVars]) : rootVars;
  const raw = resolveVar(`--color-${name}`, vars);
  const match = raw.match(/^(#[0-9a-fA-F]{6})$/);
  assert.ok(match, `--color-${name} did not resolve to a hex colour in ${theme} (got ${raw})`);
  return match[1].toLowerCase();
}

function luminance(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Every .ts/.tsx under src, with its path, for the class scan. */
function sources(dir: string, found: { path: string; text: string }[] = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) sources(path, found);
    else if (/\.tsx?$/.test(entry)) found.push({ path, text: readFileSync(path, 'utf8') });
  }
  return found;
}

test('gold is a fill and never carries text', () => {
  const fill = token('accent');
  assert.ok(contrast(fill, '#ffffff') < 2, 'the gold fill is expected to be too light for text');

  const offenders = sources(join(root, 'src')).filter(({ text }) =>
    // `text-accent` / `text-gold` as a class on a light surface is a trap; use
    // text-accent-deep / text-gold-ink (or text-accent-on-brand on deep green).
    /\btext-(?:accent|gold)\b(?!-)/.test(text),
  );

  assert.deepEqual(
    offenders.map(({ path }) => path.replace(root, '')),
    [],
    'text-accent/text-gold resolves to the gold fill; use text-gold-ink',
  );
});

test('the hero gold clears AA on the deep-green welcome hero', () => {
  const ratio = contrast(token('accent-on-brand'), '#055a3d');
  assert.ok(ratio >= 4.5, `accent-on-brand on the hero is ${ratio.toFixed(2)}`);
});

test('text on the gold fill stays dark in both themes', () => {
  const fill = token('accent');
  for (const theme of ['light', 'dark'] as const) {
    const ratio = contrast(token('on-accent', theme), fill);
    assert.ok(ratio >= 4.5, `${theme} on-accent on the fill is ${ratio.toFixed(2)}`);
  }

  assert.ok(
    contrast(token('ink', 'dark'), fill) < 2,
    'sanity: dark-theme ink really would fail on the gold fill, which is why on-accent exists',
  );
});

test('the readable reward colour clears AA on white and on its own tint', () => {
  const deep = token('accent-deep');
  const subtle = token('accent-subtle');

  assert.ok(contrast(deep, '#ffffff') >= 4.5, `accent-deep on white is ${contrast(deep, '#ffffff').toFixed(2)}`);
  assert.ok(contrast(deep, subtle) >= 4.5, `accent-deep on accent-subtle is ${contrast(deep, subtle).toFixed(2)}`);
});

test('every v2 accent ink clears AA on its own soft tint in both themes', () => {
  const pairs = [
    ['brand-ink', 'brand-soft'],
    ['gold-ink', 'gold-soft'],
    ['coral-ink', 'coral-soft'],
    ['sky-ink', 'sky-soft'],
    ['pink-ink', 'pink-soft'],
  ] as const;
  for (const theme of ['light', 'dark'] as const) {
    for (const [inkName, softName] of pairs) {
      const ratio = contrast(token(inkName, theme), token(softName, theme));
      assert.ok(ratio >= 4.5, `${theme} ${inkName} on ${softName} is ${ratio.toFixed(2)}`);
    }
  }
});

test('body and muted text clear AA in both themes', () => {
  for (const theme of ['light', 'dark'] as const) {
    const surface = token('surface', theme);
    for (const name of ['ink', 'ink-soft', 'ink-body', 'ink-muted']) {
      const ratio = contrast(token(name, theme), surface);
      assert.ok(ratio >= 4.5, `${theme} ${name} on surface is ${ratio.toFixed(2)}`);
    }
  }
});

test('muted text clears AA on every tinted surface it is used on', () => {
  const tinted = ['canvas', 'sunken', 'accent-subtle', 'brand-subtle', 'sky-subtle', 'coral-subtle'];
  for (const theme of ['light', 'dark'] as const) {
    const muted = token('ink-muted', theme);
    for (const name of tinted) {
      const ratio = contrast(muted, token(name, theme));
      assert.ok(ratio >= 4.5, `${theme} ink-muted on ${name} is ${ratio.toFixed(2)}`);
    }
  }
});

test('the brand green carries white text in light and reads on the canvas in both themes', () => {
  for (const theme of ['light', 'dark'] as const) {
    const brand = token('brand', theme);
    const canvas = token('canvas', theme);
    assert.ok(contrast(brand, canvas) >= 4.5, `${theme} brand on canvas is ${contrast(brand, canvas).toFixed(2)}`);
    assert.ok(
      contrast(token('on-brand', theme), brand) >= 4.5,
      `${theme} on-brand on brand is ${contrast(token('on-brand', theme), brand).toFixed(2)}`,
    );
  }
});

test('role colours stay legible as text', () => {
  const surface = token('surface');
  for (const name of ['coral', 'sky', 'violet', 'success', 'warn', 'danger', 'info']) {
    const ratio = contrast(token(name), surface);
    assert.ok(ratio >= 4.5, `${name} on surface is ${ratio.toFixed(2)}`);
  }
});

test('outgoing chat bubbles keep white text at AA in both themes', () => {
  for (const theme of ['light', 'dark'] as const) {
    const ratio = contrast(token('on-bubble-out', theme), token('bubble-out', theme));
    assert.ok(ratio >= 4.5, `${theme} bubble text is ${ratio.toFixed(2)}`);
  }
});

test('the focus ring is Sky, distinct from the active brand state, and clears 3:1', () => {
  for (const theme of ['light', 'dark'] as const) {
    const focusHex = resolveVar('--color-focus', theme === 'dark' ? new Map([...rootVars, ...darkVars]) : rootVars);
    assert.notEqual(focusHex.toLowerCase(), token('brand', theme), 'focus ring must not share the active-state colour');
    assert.ok(
      contrast(focusHex, token('surface', theme)) >= 3,
      `${theme} focus ring on surface is ${contrast(focusHex, token('surface', theme)).toFixed(2)}`,
    );
  }
});

test('the canvas, surface and sunken steps are ordered, not identical', () => {
  const canvas = token('canvas');
  const surface = token('surface');
  const sunken = token('sunken');

  // Light theme: canvas < sunken < surface in luminance, each visibly apart.
  assert.ok(luminance(canvas) < luminance(surface), 'canvas sits below surface');
  assert.ok(luminance(sunken) < luminance(surface), 'sunken sits below surface');
  assert.notEqual(canvas, sunken);
  assert.notEqual(sunken, surface);
});

test('v2 typefaces are self-hosted and Plus Jakarta Sans is gone', () => {
  assert.match(tokensCss, /font-family:\s*"Instrument Sans"/);
  assert.match(tokensCss, /font-family:\s*"Newsreader"/);
  assert.match(tokensCss, /\/fonts\/instrument-sans-latin-wght-normal\.woff2/);
  assert.match(tokensCss, /\/fonts\/newsreader-latin-wght-italic\.woff2/);
  assert.match(indexCss, /\/fonts\/bricolage-grotesque-latin-wght-normal\.woff2/);
  assert.doesNotMatch(css, /Plus Jakarta Sans/i);
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});
