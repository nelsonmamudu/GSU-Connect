// The palette guardrail.
//
// The accent family (fill + soft tint + ink) is user-chosen via Appearance →
// Accent; the default resolves to the zip's green swatch (#0A7A4F). A fill is
// never a text colour on white — the readable version is the ink role
// (accent-deep). Gold stays a brand-fixed fill (never text) for deadlines,
// streaks and the sun motif. This resolves the real custom-property graph across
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
const lightContrastVars = declarations(blockAfter(tokensCss, 'html[data-increase-contrast="true"]'));
const darkContrastVars = declarations(blockAfter(tokensCss, 'html.dark[data-increase-contrast="true"]'));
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

/** Read a resolved #rrggbb token for the requested theme and contrast mode. */
function token(
  name: string,
  theme: 'light' | 'dark' = 'light',
  contrastMode: 'normal' | 'increased' = 'normal',
): string {
  let vars = theme === 'dark' ? new Map([...rootVars, ...darkVars]) : new Map([...rootVars]);
  if (contrastMode === 'increased') {
    const extra = theme === 'dark' ? darkContrastVars : lightContrastVars;
    vars = new Map([...vars, ...extra]);
  }
  const raw = resolveVar(`--color-${name}`, vars);
  const match = raw.match(/^(#[0-9a-fA-F]{6})$/);
  assert.ok(match, `--color-${name} did not resolve to a hex colour in ${theme}/${contrastMode} (got ${raw})`);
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

test('the accent fill is a fill and never carries text', () => {
  const fill = token('accent');
  // Default Appearance accent = the zip's green swatch (displayPrefs can
  // repoint `--accent` inline, but the shipped default is green in both themes).
  // The design's accent: #00875A in the light, #2BD68C in the dark (kit.tsx Btn).
  assert.equal(fill, '#00875a', 'the default accent fill is the design green');
  assert.equal(token('accent', 'dark'), '#2bd68c', 'the dark accent brightens to the design mint');

  const offenders = sources(join(root, 'src')).filter(({ text }) =>
    // `text-accent` / `text-gold` as a class on a light surface is a trap; use
    // text-accent-deep / text-gold-ink (or text-accent-on-brand on deep green).
    /\btext-(?:accent|gold)\b(?!-)/.test(text),
  );

  assert.deepEqual(
    offenders.map(({ path }) => path.replace(root, '')),
    [],
    'text-accent/text-gold would paint body copy in a fill colour; use the ink roles',
  );
});

test('the on-accent text clears AA on the deep-green hero', () => {
  const ratio = contrast(token('on-brand-deep'), token('brand-deep', 'dark'));
  assert.equal(token('on-brand-deep'), '#ffffff', 'the hero card is dark in both themes');
  assert.ok(ratio >= 4.5, `accent-on-brand on the hero is ${ratio.toFixed(2)}`);
});

test('the label on the accent fill follows the design: white in the light, ink in the dark', () => {
  assert.equal(token('on-accent', 'light'), '#ffffff', 'white on #00875A');
  assert.equal(token('on-accent', 'dark'), '#000000', 'black ink on #2BD68C, as the design draws it');
  for (const theme of ['light', 'dark'] as const) {
    const fill = token('accent', theme);
    const ratio = contrast(token('on-accent', theme), fill);
    assert.ok(ratio >= 4.5, `${theme} on-accent on the fill is ${ratio.toFixed(2)}`);
  }

  assert.ok(
    contrast(token('ink'), token('accent')) < 4.5,
    'sanity: light-theme body ink would fail on the fill, which is why on-accent exists',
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

test('Final palette anchors match the Final Interface Blueprint', () => {
  assert.equal(token('brand-fill', 'light'), '#00875a');
  assert.equal(token('brand-fill', 'dark'), '#2bd68c', 'the dark fill is the design mint, with ink on it');
  assert.equal(token('tint-2'), '#12a56c');
  assert.equal(token('brand-deep'), '#00402c');
  assert.equal(token('gold', 'light'), '#f5a300');
  assert.equal(token('gold', 'dark'), '#f5a300');
  assert.equal(token('red', 'light'), '#ff3b30');
  assert.equal(token('canvas', 'light'), '#ffffff');
  assert.equal(token('surface', 'light'), '#ffffff');
  assert.equal(token('canvas', 'dark'), '#000000');
  assert.equal(token('surface', 'dark'), '#1c1c1e');
  assert.equal(token('sunken', 'dark'), '#1d1d1f');
  assert.equal(token('brand', 'light'), '#007a51', 'text/icons one step deeper than the fill, for AA on tinted grounds');
  assert.equal(token('brand', 'dark'), '#2bd68c', 'the design brightens green text/icons in the dark');
});

test('theme-adaptive brand text/icon green clears AA on canvas, surface and soft tint', () => {
  for (const theme of ['light', 'dark'] as const) {
    const brand = token('brand', theme);
    for (const surface of ['canvas', 'surface', 'brand-soft'] as const) {
      const ratio = contrast(brand, token(surface, theme));
      assert.ok(ratio >= 4.5, `${theme} brand on ${surface} is ${ratio.toFixed(2)}`);
    }
  }
});

test('the label on a solid brand fill clears AA in BOTH themes', () => {
  assert.equal(token('on-brand', 'light'), '#ffffff');
  assert.equal(token('on-brand', 'dark'), '#000000', 'black ink on the mint; white on #2BD68C would be 1.8:1');
  for (const theme of ['light', 'dark'] as const) {
    for (const fill of ['brand-fill', 'brand-fill-hover'] as const) {
      const ratio = contrast(token('on-brand', theme), token(fill, theme));
      assert.ok(ratio >= 4.5, `${theme} on-brand on ${fill} is ${ratio.toFixed(2)}`);
    }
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

test('surfaces follow the design: flat canvas, elevated card and the bg2 step', () => {
  // The design's canvas is flat (white / black) and cards are separated by
  // hairlines, not by a tinted page. `bg2` is the recessed step (grouped rows,
  // search fields) and the dark card is the one elevated surface.
  assert.equal(token('canvas', 'light'), '#ffffff');
  assert.equal(token('surface', 'light'), '#ffffff');
  assert.equal(token('sunken', 'light'), '#f2f2f7');
  assert.equal(token('canvas', 'dark'), '#000000');
  assert.equal(token('surface', 'dark'), '#1c1c1e');
  assert.ok(luminance(token('sunken', 'dark')) > luminance(token('surface', 'dark')), 'the dark sunken step reads above the card');
  // The bar is the one translucent surface (design `--bar`).
  assert.match(tokensCss, /--bar: rgba\(250, 250, 252, 0\.94\)/);
  assert.match(tokensCss, /--bar: rgba\(24, 24, 26, 0\.92\)/);
  assert.match(tokensCss, /--color-bar: var\(--bar\)/);
});

test('Final RULE 2: one SF-first sans for display and body; retired display faces are gone', () => {
  assert.match(tokensCss, /font-family:\s*"Instrument Sans"/);
  assert.match(tokensCss, /font-family:\s*"Newsreader"/);
  assert.match(tokensCss, /\/fonts\/instrument-sans-latin-wght-normal\.woff2/);
  assert.match(tokensCss, /\/fonts\/newsreader-latin-wght-italic\.woff2/);
  assert.match(indexCss, /\/fonts\/jetbrains-mono-latin-400-normal\.woff2/);

  const sans = resolveVar('--font-sans', rootVars);
  const display = resolveVar('--font-display', rootVars);
  for (const stack of [sans, display]) {
    assert.match(stack, /^-apple-system,\s*BlinkMacSystemFont,\s*"SF Pro /);
    assert.match(stack, /"Instrument Sans"/, 'offline cross-platform sans fallback stays self-hosted');
    assert.doesNotMatch(stack, /Newsreader|Georgia|--font-serif/i);
    assert.match(stack, /sans-serif$/);
  }

  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(stripped, /Bricolage Grotesque|DM Sans|Plus Jakarta Sans/i);
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com|bricolage-grotesque/);
});

test('retired v2 palette hexes never come back in src styles or components', () => {
  const retired = /#(?:067a52|ffb400|f3f1ec|0b0e0d)\b/i;
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(?:tsx?|css)$/.test(path)) {
        const text = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        if (retired.test(text)) offenders.push(path.replace(root, ''));
      }
    }
  };
  walk(join(root, 'src'));
  assert.deepEqual(offenders, [], `use Final tokens instead of retired v2 hexes in: ${offenders.join(', ')}`);
});

test('Increase contrast mode clears WCAG AAA (>= 7:1) for secondary/muted text and AA for brand across (light, dark) × (normal, increased)', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const mode of ['normal', 'increased'] as const) {
      const minTextRatio = mode === 'increased' ? 7 : 4.5;
      for (const bg of ['surface', 'canvas'] as const) {
        const bgHex = token(bg, theme, mode);
        for (const fg of ['ink', 'ink-2', 'ink-3', 'ink-soft', 'ink-body', 'ink-muted'] as const) {
          const ratio = contrast(token(fg, theme, mode), bgHex);
          assert.ok(
            ratio >= minTextRatio,
            `${theme}/${mode} ${fg} on ${bg} is ${ratio.toFixed(2)} (expected >= ${minTextRatio})`,
          );
        }
      }
      for (const bg of ['surface', 'canvas', 'brand-soft'] as const) {
        const ratio = contrast(token('brand', theme, mode), token(bg, theme, mode));
        assert.ok(
          ratio >= 4.5,
          `${theme}/${mode} brand on ${bg} is ${ratio.toFixed(2)} (expected >= 4.5)`,
        );
      }
    }
  }
});
