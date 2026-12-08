#!/usr/bin/env node
/**
 * AST-based native `<select>` guardrail (`npm run check:selects`).
 *
 * Parses JSX across `src/**\/*.tsx` with `@babel/parser` and fails whenever a
 * native `<select>` element appears. Android WebView paints `<select>` as an
 * unstyled system popup; use `ChipRow` (≤5 options) or `SheetPicker` / `Select`
 * (>5 options) instead.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from '@babel/parser';
import { pathToFileURL } from 'node:url';

function hasAllowComment(code, lineNumber) {
  const lines = code.split('\n');
  for (let i = Math.max(0, lineNumber - 3); i <= Math.min(lines.length - 1, lineNumber); i += 1) {
    if (/select-allow:/i.test(lines[i])) return true;
  }
  return false;
}

export function scanSourceForNativeSelects(code, fileLabel = 'fixture.tsx') {
  const ast = parse(code, {
    sourceType: 'module',
    plugins: ['typescript', 'jsx'],
  });

  const violations = [];

  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'JSXOpeningElement') {
      const tagName = node.name.type === 'JSXIdentifier' ? node.name.name : '';
      if (tagName === 'select') {
        const line = node.loc?.start.line ?? 1;
        if (!hasAllowComment(code, line)) {
          violations.push({
            file: fileLabel,
            line,
            reason: 'native <select> is forbidden; use ChipRow (≤5 options) or SheetPicker',
          });
        }
      }
    }

    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'start' || key === 'end') continue;
      const child = node[key];
      if (Array.isArray(child)) {
        for (const item of child) visit(item);
      } else if (child && typeof child === 'object') {
        visit(child);
      }
    }
  }

  visit(ast.program);
  return violations;
}

function walkTsxFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkTsxFiles(full, out);
    else if (entry.endsWith('.tsx')) out.push(full);
  }
  return out;
}

export function checkWorkspaceNativeSelects(rootDir = process.cwd()) {
  const srcDir = join(rootDir, 'src');
  const files = walkTsxFiles(srcDir);
  const allViolations = [];
  for (const file of files) {
    const code = readFileSync(file, 'utf8');
    const rel = relative(rootDir, file);
    allViolations.push(...scanSourceForNativeSelects(code, rel));
  }
  return allViolations;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const violations = checkWorkspaceNativeSelects();
  if (violations.length > 0) {
    console.error('Native <select> guardrail failed:');
    for (const v of violations) {
      console.error(`  - ${v.file}:${v.line}: ${v.reason}`);
    }
    process.exit(1);
  }
  console.log('Native <select> guardrail: zero <select> elements in src/.');
}
