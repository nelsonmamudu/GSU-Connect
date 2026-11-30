#!/usr/bin/env node
/**
 * Performance guardrail.
 *
 * Solid Soft replaced Liquid Glass because blur and displacement filters are the
 * most expensive thing a WebView can paint while the user scrolls. This check
 * fails the build if any of that comes back, so the decision survives future
 * edits instead of living in a doc nobody reads.
 *
 * Animate only transform and opacity. If a surface needs depth, use a border and
 * one of the shadow-resting / shadow-raised / shadow-overlay utilities.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const roots = ['src', 'index.html'];
const extensions = new Set(['.ts', '.tsx', '.css', '.html']);

const banned = [
  ['backdrop-filter', /backdrop-filter/i],
  ['backdrop-blur utility', /backdrop-blur/],
  ['SVG displacement filter', /feDisplacementMap/],
  ['filter: url(...)', /filter:\s*url\(/],
  ['lens measurement attribute', /data-lens/],
  ['wallpaper motion attribute', /data-wp-motion/],
];

const problems = [];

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

  const lines = readFileSync(path, 'utf8').split('\n');
  lines.forEach((line, index) => {
    for (const [label, pattern] of banned) {
      if (pattern.test(line)) {
        problems.push(`${relative(process.cwd(), path)}:${index + 1}  ${label}`);
      }
    }
  });
}

for (const root of roots) walk(root);

if (problems.length) {
  console.error('Solid Soft guardrail failed. These lines reintroduce the glass material:\n');
  for (const problem of problems) console.error('  ' + problem);
  console.error('\nUse a solid fill, a 1px border and a shadow utility instead.');
  process.exit(1);
}

console.log('Solid Soft guardrail: no blur or displacement filters in the source.');
