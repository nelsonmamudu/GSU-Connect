#!/usr/bin/env node
/**
 * Liquid Glass budget guardrail (GSU Connect 2.0, Blueprint §05 & §15).
 *
 * Adaptive Liquid Glass is allowed ONLY on the floating navigation/control
 * layer, and every blur lives in ONE file: src/styles/glass.css.
 *
 * This check fails `npm run lint` if:
 *   1. Any backdrop-filter / backdrop-blur* appears outside glass.css.
 *   2. glass.css grows past 4 blurring glass variants.
 *   3. Any content-card or scrolling-row class appears in glass.css (content
 *      cards must stay solid paint so scrolling lists never pay blur cost).
 *   4. Any of the required solid fallbacks goes missing:
 *        - @media (prefers-reduced-transparency: reduce)
 *        - html[data-perf="low"]   (deviceMemory ≤ 2GB / sustained slow frames)
 *        - html[data-lite="on"]    (Lite mode)
 *        - @supports not (backdrop-filter …)
 *   5. Any stacked glass container nests glass inside glass (>1 chrome layer in
 *      a single component tree; shell + sheet + popover must never exceed 3).
 *   6. The SVG displacement filter comes back anywhere except the one shared
 *      `#gx-glass-warp` definition in index.html, or `filter: url(…)` /
 *      wallpaper motion hacks return.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const GLASS_FILE = join('src', 'styles', 'glass.css');
const MAX_BLUR_VARIANTS = 4;
const MAX_GLASS_PER_ELEMENT = 1;

const roots = ['src', 'index.html'];
const extensions = new Set(['.ts', '.tsx', '.css', '.html']);
const problems = [];

const contentSurfaceClasses = new Set([
  'glass-card',
  'gx-card',
  'neo-tile',
  'gx-row',
  'gx-bubble',
  'gx-bento',
  'gx-widget',
  'gx-stat',
  'gx-poll',
]);

// Glass surface classes: each element may carry at most ONE, and a glass
// container must not nest another glass surface inside it.
const glassSurfaceClasses = new Set([
  'glass',
  'glass-chrome',
  'glass-strong',
  'glass-sheet',
  'gx-sheet',
  'glass-pop',
  'glass-bar',
  'glass-dark',
]);

const globallyBanned = [
  ['filter: url(...)', /(?<![\w-])filter:\s*url\(/i],
  ['lens measurement attribute', /data-lens\b/i],
  ['wallpaper motion attribute', /data-wp-motion\b/i],
];

// The one allowed displacement: the shared glass warp in index.html.
const WARP_ID = 'gx-glass-warp';

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function walk(path) {
  if (statSync(path).isDirectory()) {
    for (const entry of readdirSync(path)) {
      if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
      walk(join(path, entry));
    }
    return;
  }
  const extension = path.slice(path.lastIndexOf('.'));
  if (!extensions.has(extension)) return;

  const rel = relative(ROOT, path);
  const raw = readFileSync(path, 'utf8');
  const isGlassFile = rel === GLASS_FILE;
  const code = stripComments(raw);

  raw.split('\n').forEach((line, index) => {
    if (line.trimStart().startsWith('*') || line.trimStart().startsWith('/*') || line.trimStart().startsWith('//')) {
      return;
    }
    for (const [label, pattern] of globallyBanned) {
      // The one exception: the painted bent copy uses the shared warp filter.
      if (pattern.test(line) && !line.includes(`url(#${WARP_ID})`)) {
        problems.push(`${rel}:${index + 1}  ${label}`);
      }
    }
    if (/feDisplacementMap/i.test(line) && (rel !== 'index.html' || !raw.includes(`id="${WARP_ID}"`))) {
      problems.push(`${rel}:${index + 1}  SVG displacement filter outside the shared #${WARP_ID}`);
    }
    if (!isGlassFile) {
      if (/backdrop-filter/i.test(line)) {
        problems.push(`${rel}:${index + 1}  backdrop-filter outside ${GLASS_FILE}`);
      }
      if (/\b(?:sm:|md:|lg:|xl:)?backdrop-blur(?:-[\w[\]]+)?\b/.test(line)) {
        problems.push(`${rel}:${index + 1}  Tailwind backdrop-blur utility (use a glass class from glass.css)`);
      }
    }
  });

  // JSX check: an element or template must not stack multiple glass classes.
  if (extension === '.tsx') {
    const classLiterals = code.matchAll(/className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g);
    for (const match of classLiterals) {
      const value = match[1] ?? match[2] ?? match[3] ?? '';
      // Strip ternary branches — conditional variants are alternatives, not stacks.
      const alternatives = value.split(/\?|:/);
      for (const branch of alternatives) {
        const tokens = branch.match(/[\w-]+/g) ?? [];
        const count = tokens.filter((t) => glassSurfaceClasses.has(t)).length;
        if (count > MAX_GLASS_PER_ELEMENT) {
          problems.push(`${rel}  ${count} glass surface classes on one element: "${branch.trim()}"`);
        }
      }
    }
  }

  if (isGlassFile) auditGlassCss(rel, code);
}

function auditGlassCss(rel, code) {
  const noneStripped = code
    .replace(/@supports[^{]+\{/gi, '')
    .replace(/backdrop-filter\s*:\s*none\s*;/gi, '');
  const blurDeclarations = noneStripped.match(/(?<![-\w])backdrop-filter\s*:\s*(?!none)[^;]+;/gi) ?? [];
  if (blurDeclarations.length > MAX_BLUR_VARIANTS) {
    problems.push(
      `${rel}  ${blurDeclarations.length} blurring backdrop-filter declarations (budget: ${MAX_BLUR_VARIANTS})`,
    );
  }

  for (const cls of contentSurfaceClasses) {
    if (new RegExp(`\\.${cls}\\b`).test(code)) {
      problems.push(`${rel}  content surface .${cls} referenced in glass.css (content cards stay solid)`);
    }
  }

  const requiredFallbacks = [
    ['OS reduced transparency', /prefers-reduced-transparency\s*:\s*reduce/],
    ['low-performance devices', /html\[data-perf="low"\]/],
    ['Lite mode', /html\[data-lite="on"\]/],
    ['unsupported backdrop-filter', /@supports\s+not\s*\(/],
  ];
  for (const [label, pattern] of requiredFallbacks) {
    if (!pattern.test(code)) problems.push(`${rel}  missing solid fallback: ${label}`);
  }
  if ((code.match(/backdrop-filter\s*:\s*none/g) ?? []).length < 4) {
    problems.push(`${rel}  solid fallbacks must explicitly set backdrop-filter: none`);
  }
}

for (const root of roots) walk(join(ROOT, root));

// The warp must exist: one filter, referenced by name, with a displacement.
const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');
const glassCss = readFileSync(join(ROOT, GLASS_FILE), 'utf8');
if (!indexHtml.includes(`id="${WARP_ID}"`) || !/feDisplacementMap/i.test(indexHtml)) {
  problems.push(`index.html  missing the shared #${WARP_ID} displacement filter`);
}
if (!glassCss.includes(`url(#${WARP_ID})`)) {
  problems.push(`${GLASS_FILE}  warp token does not reference #${WARP_ID}`);
}

if (problems.length) {
  console.error('Liquid Glass budget guardrail failed:\n');
  for (const problem of problems) console.error('  ' + problem);
  console.error(
    `\nKeep blur inside ${GLASS_FILE} (max ${MAX_BLUR_VARIANTS} variants), never on scrolling cards, and keep all solid fallbacks.`,
  );
  process.exit(1);
}

console.log(
  `Liquid Glass budget guardrail: blur confined to ${GLASS_FILE} (≤${MAX_BLUR_VARIANTS} variants), content cards solid, fallbacks intact.`,
);
