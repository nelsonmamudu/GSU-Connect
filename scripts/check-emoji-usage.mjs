#!/usr/bin/env node
/**
 * Emoji usage guardrail (GSU Connect 2.0).
 *
 * Interface chrome, empty states, welcome art, buttons, labels, and fallback
 * strings must use line icons (lucide-react / IconTile) rather than emoji
 * glyphs so rendering never depends on OS emoji fonts.
 *
 * Explicit user-content presets (e.g. chat message reaction presets) must carry
 * an inline or preceding-line `// emoji-allow: user-content` marker.
 * Comments are stripped before scanning so docstrings do not trip the guard.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { stripCommentsPreservingLines } from './check-type-usage.mjs';

const extensions = new Set(['.ts', '.tsx', '.css', '.html', '.json']);

// Matches literal pictographic emoji in U+1F300..U+1FAFF / U+2600..U+27BF,
// plus JS/CSS escape forms (\u{1F...}, surrogate pairs \uD83C\uDF93, etc.).
const EMOJI_CODEPOINT_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|\\u\{(?:1[fF][3-9a-fA-F][0-9a-fA-F]{2}|2[67][0-9a-fA-F]{2})\}|\\u[dD]83[c-eC-E][0-9a-fA-F]?\\u[dD][c-fC-F][0-9a-fA-F]{2}/gu;

const ALLOWED_EMOJI_MARKERS = new Set(['user-content']);

function hasEmojiAllowMarker(rawLines, lineIndex) {
  const windowStart = Math.max(0, lineIndex - 1);
  for (let idx = windowStart; idx <= lineIndex; idx++) {
    const m = rawLines[idx]?.match(/emoji-allow:\s*([\w-]+)/);
    if (m && ALLOWED_EMOJI_MARKERS.has(m[1])) return true;
  }
  return false;
}

export function auditEmojiInSource(rel, raw) {
  const ext = rel.slice(rel.lastIndexOf('.'));
  const problems = [];
  const rawLines = raw.split('\n');
  const code = ext === '.json' ? raw : stripCommentsPreservingLines(raw, ext);

  code.split('\n').forEach((line, index) => {
    const matches = [...line.matchAll(EMOJI_CODEPOINT_RE)].map((m) => m[0]);
    if (!matches.length) return;
    if (hasEmojiAllowMarker(rawLines, index)) return;
    problems.push(
      `${rel}:${index + 1}  disallowed emoji (${matches.join(' ')}) without // emoji-allow: user-content`,
    );
  });

  return problems;
}

export function scanWorkspaceForEmojiUsage(rootDir = process.cwd()) {
  const roots = ['src', 'index.html'];
  const problems = [];

  function walk(absPath) {
    const st = statSync(absPath);
    if (st.isDirectory()) {
      for (const entry of readdirSync(absPath)) {
        if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
        // `src/data/noto-emoji` is generated metadata, not interface code: every
        // line of it is emoji keys and their labels by definition, and the pack's
        // licence sits beside it. The audit is for screens.
        if (absPath.endsWith('src/data') && entry === 'noto-emoji') continue;
        walk(join(absPath, entry));
      }
      return;
    }
    const ext = absPath.slice(absPath.lastIndexOf('.'));
    if (!extensions.has(ext)) return;
    const rel = relative(rootDir, absPath);
    const raw = readFileSync(absPath, 'utf8');
    problems.push(...auditEmojiInSource(rel, raw));
  }

  for (const r of roots) walk(join(rootDir, r));
  return problems;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const problems = scanWorkspaceForEmojiUsage();
  if (problems.length) {
    console.error('Emoji usage guardrail failed:\n');
    for (const p of problems) console.error('  ' + p);
    console.error(
      '\nReplace interface emoji with line icons (lucide-react / IconTile), or mark genuine user-content presets with // emoji-allow: user-content.',
    );
    process.exit(1);
  }
  console.log(
    'Emoji usage guardrail: zero unapproved emoji in src/ and index.html.',
  );
}
