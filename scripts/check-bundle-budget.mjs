// The first-load budget, as a build check rather than an aspiration.
//
// Reads the built `dist/index.html`, adds up the gzipped size of every script it
// loads or preloads before the first paint, and fails when the first load has
// grown past what the low-end Android target can afford. It also asserts the two
// heavy, on-demand features stayed out of that set:
//
//   * OCR (tesseract + its 3.9 MB wasm + 2.9 MB language model)
//   * PDF rendering (pdf.js, ~440 KB)
//
// Both are only ever reached from the review-proof flow, behind a dynamic
// import. If either shows up in the entry, this fails.
//
// Run after a build: `npm run build && npm run check:budget`.
//
// MEASURE WITH THE CI ENV SET, or the number is not the one that ships.
//
// `android-apk-release.yml` builds with `VITE_SUPABASE_URL` and
// `VITE_SUPABASE_ANON_KEY` set from repository variables. Those literals let
// Rollup fold the Supabase client's config branches differently, and the built
// entry is measurably larger than a build without them — a branch measured at
// 197.9 KB locally was 200.2 KB in the release workflow, and failed there.
// `ci.yml` does not set them, so typecheck-and-build passing proves nothing
// about this budget.
//
// Reproduce it with same-shaped dummy values (never real secrets):
//
//   VITE_SUPABASE_URL="https://abcdefghijklmnopqrst.supabase.co" \
//   VITE_SUPABASE_ANON_KEY="eyJhbGciOi...<a JWT of the usual length>" \
//   npm run build && npm run check:budget
//
// A dummy key of the right shape is enough: what changes the bundle is the
// literal being present at build time, not the value.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const HTML = path.join(DIST, 'index.html');

/** 200 KiB of gzipped JavaScript: the batch's stated ceiling. */
const JS_BUDGET = 200 * 1024;
/** The whole stylesheet budget, kept separate so a JS win cannot hide a CSS loss. */
const CSS_BUDGET = 40 * 1024;
const FORBIDDEN = [
  { pattern: /pdf/i, why: 'pdf.js must stay behind a dynamic import' },
  { pattern: /tesseract|ocr|traineddata/i, why: 'OCR must stay behind a dynamic import' },
];

function fail(message) {
  console.error(`✗ ${message}`);
  process.exitCode = 1;
}

function gzipSize(file) {
  return gzipSync(readFileSync(file)).length;
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

if (!existsSync(HTML)) {
  console.error('No dist/index.html: run `npm run build` first.');
  process.exit(1);
}

const html = readFileSync(HTML, 'utf8');
const assets = [...new Set(html.match(/\/assets\/[^"']+\.js/g) || [])];
if (assets.length === 0) {
  fail('index.html references no scripts — the build looks wrong.');
}

let total = 0;
const rows = [];
for (const asset of assets) {
  const file = path.join(DIST, asset);
  if (!existsSync(file)) {
    fail(`${asset} is referenced but missing from dist.`);
    continue;
  }
  const size = gzipSize(file);
  total += size;
  rows.push([asset, size]);
}

const css = readdirSync(path.join(DIST, 'assets')).filter((name) => name.endsWith('.css'));
const cssTotal = css.reduce((sum, name) => sum + gzipSize(path.join(DIST, 'assets', name)), 0);

rows.sort((a, b) => b[1] - a[1]);
for (const [asset, size] of rows) console.log(`  ${kb(size).padStart(8)}  ${asset}`);

console.log(`\n  ${kb(total).padStart(8)}  first-load JavaScript (budget ${kb(JS_BUDGET)})`);
console.log(`  ${kb(cssTotal).padStart(8)}  stylesheet (budget ${kb(CSS_BUDGET)})`);

if (total > JS_BUDGET) {
  fail(`first-load JavaScript is ${kb(total)}, ${kb(total - JS_BUDGET)} over budget.`);
} else {
  console.log(`✓ first-load JavaScript is ${kb(JS_BUDGET - total)} under budget.`);
}

if (cssTotal > CSS_BUDGET) {
  fail(`stylesheet is ${kb(cssTotal)}, ${kb(cssTotal - CSS_BUDGET)} over budget.`);
}

for (const asset of assets) {
  const hit = FORBIDDEN.find((rule) => rule.pattern.test(asset));
  if (hit) fail(`${asset} is loaded on first paint — ${hit.why}.`);
}

if (process.exitCode) process.exit(process.exitCode);
