// The palette guardrail.
//
// The prototype's yellow is the signature of this design, and it is 1.44:1 on
// white. It is a fill, never a text colour: the readable version is
// --color-accent-deep. It is easy to reach for `text-accent` because the token is
// named "accent", so this file reads the stylesheet and the source and fails if
// any text ever resolves to the fill.
//
// It also re-checks the contrast of the tokens that carry body text, because a
// palette tweak is exactly the kind of change that quietly drops below AA.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const css = readFileSync(join(root, 'src/index.css'), 'utf8');

/** Read a custom property from the first block that declares it. */
function token(name: string, theme: 'light' | 'dark' = 'light'): string {
  const dark = theme === 'dark';
  const block = dark ? css.slice(css.indexOf('html.dark {')) : css;
  const match = block.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(match, `--color-${name} is not defined for ${theme}`);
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

test('yellow is a fill and never carries text', () => {
  const fill = token('accent');
  assert.ok(contrast(fill, '#ffffff') < 2, 'the fill is expected to be too light for text');

  const offenders = sources(join(root, 'src')).filter(({ text }) =>
    // `text-accent` as its own class, not text-accent-deep / text-accent-subtle.
    /\btext-accent\b(?!-)/.test(text),
  );

  assert.deepEqual(
    offenders.map(({ path }) => path.replace(root, '')),
    [],
    'text-accent resolves to the yellow fill; use text-accent-deep',
  );
});

test('the hero yellow clears AA on the deep-green welcome hero', () => {
  // The one place yellow is text: the welcome headline, on #06603a rather than
  // white. It has its own token so the fill guardrail above keeps its meaning.
  const ratio = contrast(token('accent-on-brand'), '#06603a');
  assert.ok(ratio >= 4.5, `accent-on-brand on the hero is ${ratio.toFixed(2)}`);
});

test('text on the yellow fill stays dark in both themes', () => {
  // The fill is light in the dark theme too, so on-accent must not follow ink,
  // which flips to near-white. This is the trap the token exists to avoid.
  const fill = token('accent');
  for (const theme of ['light', 'dark'] as const) {
    const ratio = contrast(token('on-accent', theme), fill);
    assert.ok(ratio >= 4.5, `${theme} on-accent on the fill is ${ratio.toFixed(2)}`);
  }

  assert.ok(
    contrast(token('ink', 'dark'), fill) < 2,
    'sanity: dark-theme ink really would fail on the yellow, which is why on-accent exists',
  );
});

test('the readable reward colour clears AA on white and on its own tint', () => {
  const deep = token('accent-deep');
  const subtle = token('accent-subtle');

  assert.ok(contrast(deep, '#ffffff') >= 4.5, `accent-deep on white is ${contrast(deep, '#ffffff').toFixed(2)}`);
  assert.ok(contrast(deep, subtle) >= 4.5, `accent-deep on accent-subtle is ${contrast(deep, subtle).toFixed(2)}`);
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
  // The token passes on the canvas and failed where it actually lands: 4.40:1
  // on the yellow tint and 4.21:1 on sunken, both measured on the live Me and
  // Gist screens. A ratio against `surface` alone would never have caught it.
  const tinted = ['canvas', 'sunken', 'accent-subtle', 'brand-subtle', 'sky-subtle', 'coral-subtle'];
  for (const theme of ['light', 'dark'] as const) {
    const muted = token('ink-muted', theme);
    for (const name of tinted) {
      const ratio = contrast(muted, token(name, theme));
      assert.ok(ratio >= 4.5, `${theme} ink-muted on ${name} is ${ratio.toFixed(2)}`);
    }
  }
});

test('the brand green carries white text and reads on the canvas', () => {
  for (const theme of ['light', 'dark'] as const) {
    const brand = token('brand', theme);
    const canvas = token('canvas', theme);
    assert.ok(contrast(brand, canvas) >= 4.5, `${theme} brand on canvas is ${contrast(brand, canvas).toFixed(2)}`);
  }

  // Solid brand buttons use white text in the light theme.
  assert.ok(contrast('#ffffff', token('brand')) >= 4.5);
});

test('role colours stay legible as text', () => {
  const surface = token('surface');
  for (const name of ['coral', 'sky', 'violet', 'success', 'warn', 'danger', 'info']) {
    const ratio = contrast(token(name), surface);
    assert.ok(ratio >= 4.5, `${name} on surface is ${ratio.toFixed(2)}`);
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
