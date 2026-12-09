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
// TWO THRESHOLDS, on purpose.
//
//   * 200 KiB is the hard ceiling for any build. Over it, this fails.
//   * 192 KiB is the lower internal alarm for the SHIPPING (env-literal)
//     build — the one `android-apk-release.yml` and CI produce with
//     `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` present at build time. The
//     env build is measurably larger than a plain build (a branch measured at
//     197.9 KB locally was 200.2 KB in the release workflow and failed there;
//     issue on #193). The alarm keeps ~8 KiB of headroom so a PR cannot eat
//     the ceiling in one go. Plain local builds are held to the 200 KiB
//     ceiling only.
//
//     The env build is detected by the inlined Supabase URL literal in the
//     first-load assets (only a build with VITE_SUPABASE_URL set inlines it);
//     override with BUNDLE_BUDGET_MODE=env|plain if that ever mis-detects.
//
// On failure this prints the top 10 modules in the entry chunk (by minified
// bytes, attributed through the chunk's sourcemap when one exists) so the
// regression can be named in the same CI log. Build with `--sourcemap` for the
// module breakdown; without one the per-asset table above is what you get.
//
// MEASURE WITH THE CI ENV SET, or the number is not the one that ships.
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
/** 192 KiB of gzipped JavaScript: the internal alarm for the shipping build. */
const JS_ALARM = 192 * 1024;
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

const MODE = process.env.BUNDLE_BUDGET_MODE || 'auto';
const ENV_LITERAL = /https:\/\/[a-z0-9-]+\.supabase\.co/;
const looksEnvBuild = (() => {
  if (MODE !== 'auto') return MODE === 'env';
  for (const asset of assets) {
    try {
      if (ENV_LITERAL.test(readFileSync(path.join(DIST, asset), 'utf8'))) return true;
    } catch {
      // unreadable asset: treat as unknown, not as env evidence
    }
  }
  return false;
})();

rows.sort((a, b) => b[1] - a[1]);
for (const [asset, size] of rows) console.log(`  ${kb(size).padStart(8)}  ${asset}`);

console.log(`\n  ${kb(total).padStart(8)}  first-load JavaScript (budget ${kb(JS_BUDGET)}${looksEnvBuild ? `, alarm ${kb(JS_ALARM)}` : ''})`);
console.log(`  ${kb(cssTotal).padStart(8)}  stylesheet (budget ${kb(CSS_BUDGET)})`);

// ---- Top modules in the entry chunk (sourcemap attribution, no dependencies) ----
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64V = new Map([...B64].map((c, i) => [c, i]));
function vqlDecode(str) {
  const out = [];
  let shift = 0;
  let value = 0;
  for (const c of str) {
    const digit = B64V.get(c);
    const cont = digit & 32;
    value += (digit & 31) << shift;
    if (cont) {
      shift += 5;
    } else {
      out.push((value & 1) ? -(value >> 1) : (value >> 1));
      value = 0;
      shift = 0;
    }
  }
  return out;
}

function attributeEntryModules(entryAsset) {
  const entryFile = path.join(DIST, entryAsset);
  const mapFile = `${entryFile}.map`;
  if (!existsSync(mapFile)) {
    console.log('\n  (no sourcemap for the entry chunk — rebuild with `npx vite build --sourcemap` for the module breakdown)');
    return;
  }
  const js = readFileSync(entryFile);
  const map = JSON.parse(readFileSync(mapFile, 'utf8'));
  const lineStarts = [0];
  for (let i = 0; i < js.length; i++) if (js[i] === 10) lineStarts.push(i + 1);
  const lines = String(map.mappings).split(';');
  const perSource = new Map();
  let srcIdx = 0;
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (!line) continue;
    const absStart = lineStarts[li];
    const absEnd = li + 1 < lineStarts.length ? lineStarts[li + 1] - 1 : js.length;
    let genCol = 0;
    let curSrc = null;
    let prevPos = absStart;
    for (const segStr of line.split(',')) {
      if (!segStr) continue;
      const seg = vqlDecode(segStr);
      genCol += seg[0];
      const segAbs = absStart + genCol;
      if (prevPos < segAbs && curSrc !== null) {
        perSource.set(curSrc, (perSource.get(curSrc) ?? 0) + (segAbs - prevPos));
      }
      if (seg.length >= 4) {
        srcIdx += seg[1];
        curSrc = srcIdx;
      }
      prevPos = segAbs;
    }
    if (prevPos < absEnd && curSrc !== null) {
      perSource.set(curSrc, (perSource.get(curSrc) ?? 0) + (absEnd - prevPos));
    }
  }
  const top = [...perSource.entries()]
    .map(([i, bytes]) => ({source: (map.sources[i] ?? '?').replace(/^\.\.\/\.\.\//, ''), bytes}))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10);
  if (top.length === 0) return;
  console.log(`\n  Top 10 modules in ${path.basename(entryAsset)} (minified bytes):`);
  for (const {source, bytes} of top) console.log(`  ${String(bytes).padStart(8)} B  ${source}`);
}

function printTopModules() {
  const entry =
    assets.find((asset) => /\/assets\/index-[^/]+\.js$/.test(asset)) ??
    rows[0]?.[0];
  if (entry) attributeEntryModules(entry);
}

if (total > JS_BUDGET) {
  fail(`first-load JavaScript is ${kb(total)}, ${kb(total - JS_BUDGET)} over the 200 KB ceiling.`);
} else if (looksEnvBuild && total > JS_ALARM) {
  fail(`first-load JavaScript is ${kb(total)}, over the 192 KB internal alarm for the shipping build (hard ceiling ${kb(JS_BUDGET)}).`);
} else if (looksEnvBuild) {
  console.log(`✓ first-load JavaScript is ${kb(JS_ALARM - total)} under the 192 KB internal alarm.`);
} else {
  console.log(`✓ first-load JavaScript is ${kb(JS_BUDGET - total)} under budget (plain build: the 192 KB alarm applies to env builds only).`);
}

if (cssTotal > CSS_BUDGET) {
  fail(`stylesheet is ${kb(cssTotal)}, ${kb(cssTotal - CSS_BUDGET)} over budget.`);
}

for (const asset of assets) {
  const hit = FORBIDDEN.find((rule) => rule.pattern.test(asset));
  if (hit) fail(`${asset} is loaded on first paint — ${hit.why}.`);
}

if (process.exitCode) printTopModules();

if (process.exitCode) process.exit(process.exitCode);
