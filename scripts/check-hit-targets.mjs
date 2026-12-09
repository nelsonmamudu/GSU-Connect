#!/usr/bin/env node
/**
 * AST-based 44×44 touch-target guardrail (`npm run check:targets`).
 *
 * Parses JSX across `src/**\/*.tsx` with `@babel/parser` and fails when a
 * `<button>`, `[role="button"]`, or `<a onClick=...>` element:
 *   1. Explicitly sets a height or width below 44px (`h-4`..`h-10`, `w-4`..`w-10`,
 *      `min-h-[10px]`..`min-h-[43px]`, `min-w-[10px]`..`min-w-[43px]`), unless
 *      opted into `.hit-44` or `target-allow: <reason>` ( note `min-w-0` is a
 *      flex-shrink reset, not a sub-44 width).
 *   2. Renders as an inline link-button (`underline`, `hover:underline`, or
 *      bare text colour utility) with no height guarantee (`min-h-[44px]+`,
 *      `h-11+`, `.hit-44`, `.gx-row`, `.gx-list-row`, `.gx-inset-row`).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from '@babel/parser';
import { pathToFileURL } from 'node:url';

const SUB_44_HEIGHT_RE =
  /(?:^|[\s"'`])(?:min-h-(?:[1-9]|10|\[(?:[1-9]|[1-3]\d|4[0-3])px\])|h-(?:[1-9]|10|\[(?:[1-9]|[1-3]\d|4[0-3])px\]))(?=[\s"'`]|$)/;
const SUB_44_WIDTH_RE =
  /(?:^|[\s"'`])(?:min-w-(?:[1-9]|10|\[(?:[1-9]|[1-3]\d|4[0-3])px\])|w-(?:[1-9]|10|\[(?:[1-9]|[1-3]\d|4[0-3])px\]))(?=[\s"'`]|$)/;

const SAFE_HEIGHT_RE =
  /(?:^|[\s"'`])(?:min-h-\[(?:4[4-9]|[5-9]\d|\d{3,})px\]|min-h-(?:1[1-9]|[2-9]\d|full|screen|dvh)|h-\[(?:4[4-9]|[5-9]\d|\d{3,})px\]|h-(?:1[1-9]|[2-9]\d|full|screen|dvh)|hit-44|gx-row|gx-list-row|gx-inset-row|inset-0|aspect-square|py-(?:3|3\.5|4|5|6)|p-(?:3|3\.5|4|5|6))(?=[\s"'`]|$)/;

const INLINE_LINK_BUTTON_RE =
  /(?:^|[\s"'`])(?:hover:)?underline(?=[\s"'`]|$)/;

function extractAttrText(attrValue, source) {
  if (!attrValue) return '';
  if (attrValue.type === 'StringLiteral') return attrValue.value;
  if (attrValue.type === 'JSXExpressionContainer') {
    return source.slice(attrValue.expression.start, attrValue.expression.end);
  }
  return '';
}

function hasAllowComment(code, lineNumber) {
  const lines = code.split('\n');
  for (let i = Math.max(0, lineNumber - 3); i <= Math.min(lines.length - 1, lineNumber); i += 1) {
    if (/target-allow:/i.test(lines[i])) return true;
  }
  return false;
}

export function scanSourceForSub44Targets(code, fileLabel = 'fixture.tsx') {
  const ast = parse(code, {
    sourceType: 'module',
    plugins: ['typescript', 'jsx'],
  });

  const violations = [];

  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'JSXOpeningElement') {
      const tagName = node.name.type === 'JSXIdentifier' ? node.name.name : '';
      const attrs = new Map();
      for (const attr of node.attributes) {
        if (attr.type === 'JSXAttribute' && attr.name.type === 'JSXIdentifier') {
          attrs.set(attr.name.name, extractAttrText(attr.value, code));
        }
      }

      const role = attrs.get('role');
      const ariaHidden = attrs.get('aria-hidden');
      const isInteractive =
        ariaHidden !== 'true' &&
        (tagName === 'button' ||
          role === 'button' ||
          (tagName === 'a' && attrs.has('onClick')));

      if (isInteractive) {
        const line = node.loc?.start.line ?? 1;
        const cls = attrs.get('className') ?? '';
        const hasHit44 = /\bhit-44\b/.test(cls);

        if (!hasHit44 && !hasAllowComment(code, line)) {
          const badH = cls.match(SUB_44_HEIGHT_RE);
          const badW = cls.match(SUB_44_WIDTH_RE);
          if (badH || badW) {
            const token = (badH?.[0] ?? badW?.[0] ?? '').trim();
            violations.push({
              file: fileLabel,
              line,
              reason: `explicit sub-44px sizing "${token}" on <${tagName}>`,
            });
          } else if (
            tagName === 'button' &&
            cls.length > 0 &&
            !SAFE_HEIGHT_RE.test(cls) &&
            !cls.includes('sizes[size]') &&
            !cls.includes('inputClass') &&
            !cls.includes('controlClass') &&
            (INLINE_LINK_BUTTON_RE.test(cls) ||
              (!/\b(?:w-full|flex-1|block)\b/.test(cls) &&
                !/\b(?:px-|py-|p-)\b/.test(cls)))
          ) {
            violations.push({
              file: fileLabel,
              line,
              reason: `inline <${tagName}> lacks 44px height or .hit-44 ("${cls.replace(/\s+/g, ' ').slice(0, 80)}")`,
            });
          }
        }
      }
    }

    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'comments') continue;
      const child = node[key];
      if (Array.isArray(child)) {
        for (const item of child) visit(item);
      } else if (child && typeof child === 'object') {
        visit(child);
      }
    }
  }

  visit(ast);
  return violations;
}

function collectTsxFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) collectTsxFiles(full, out);
    else if (full.endsWith('.tsx')) out.push(full);
  }
  return out;
}

export function checkWorkspaceTargets(rootDir = process.cwd()) {
  const files = collectTsxFiles(join(rootDir, 'src'));
  const all = [];
  for (const file of files) {
    const rel = relative(rootDir, file);
    const code = readFileSync(file, 'utf8');
    all.push(...scanSourceForSub44Targets(code, rel));
  }
  return all;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const violations = checkWorkspaceTargets();
  if (violations.length > 0) {
    console.error('Touch-target guardrail failed (< 44×44pt):\n');
    for (const v of violations) {
      console.error(`  ${v.file}:${v.line}  ${v.reason}`);
    }
    console.error('\nUse min-h-[44px] / h-11 w-11, or add .hit-44 when compact visual sizing is required.');
    process.exit(1);
  }
  console.log('Touch-target guardrail: all JSX buttons/controls satisfy ≥ 44×44pt.');
}
