#!/usr/bin/env node
/**
 * Type usage guardrail (GSU Connect 2.0, Rule R2).
 *
 * RULE 2: ONE sans face for display and body. Serif ("New York" / Newsreader)
 * is reserved ONLY for:
 *   1. Official notice headlines  -> /* type-allow: official-notice-headline *\/
 *   2. Quoted text of a Whisper   -> /* type-allow: whisper-quote *\/
 *
 * The supplied Campus free-day serif/italic line has one path/marker-scoped
 * exception below. It is not a general type-allow or italic escape hatch.
 * Italic is otherwise banned in UI copy and CSS declarations outside @font-face blocks
 * in src/styles/tokens.css.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const TOKENS_FILE = join('src', 'styles', 'tokens.css');
const extensions = new Set(['.ts', '.tsx', '.css', '.html']);

const ALLOWED_TYPE_MARKERS = new Set([
  'official-notice-headline',
  'whisper-quote',
]);

/**
 * Strip JS/TS/CSS comments while preserving line numbers and string literals.
 */
export function stripCommentsPreservingLines(src, ext) {
  if (ext === '.html') {
    return src.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  }
  if (ext === '.css') {
    return src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  }
  let out = '';
  let i = 0;
  let state = 'code';
  while (i < src.length) {
    const ch = src[i];
    const nx = src[i + 1];
    if (state === 'code') {
      if (ch === '/' && nx === '/') {
        state = 'linec';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === '/' && nx === '*') {
        state = 'blockc';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === "'") {
        state = 'sq';
        out += ch;
        i++;
        continue;
      }
      if (ch === '"') {
        state = 'dq';
        out += ch;
        i++;
        continue;
      }
      if (ch === '`') {
        state = 'bt';
        out += ch;
        i++;
        continue;
      }
      out += ch;
      i++;
    } else if (state === 'linec') {
      if (ch === '\n') {
        state = 'code';
        out += '\n';
      } else {
        out += ' ';
      }
      i++;
    } else if (state === 'blockc') {
      if (ch === '*' && nx === '/') {
        state = 'code';
        out += '  ';
        i += 2;
        continue;
      }
      out += ch === '\n' ? '\n' : ' ';
      i++;
    } else if (state === 'sq') {
      if (ch === '\\') {
        out += src.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (ch === "'") state = 'code';
      out += ch;
      i++;
    } else if (state === 'dq') {
      if (ch === '\\') {
        out += src.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (ch === '"') state = 'code';
      out += ch;
      i++;
    } else if (state === 'bt') {
      if (ch === '\\') {
        out += src.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (ch === '`') state = 'code';
      out += ch;
      i++;
    }
  }
  return out;
}

function stripFontFaceBlocks(cssCode) {
  return cssCode.replace(/@font-face\s*\{[^}]*\}/gi, (m) => m.replace(/[^\n]/g, ' '));
}

function hasTypeAllowMarker(rawLines, lineIndex) {
  const windowStart = Math.max(0, lineIndex - 3);
  for (let idx = windowStart; idx <= lineIndex; idx++) {
    const m = rawLines[idx]?.match(/type-allow:\s*([\w-]+)/);
    if (m && ALLOWED_TYPE_MARKERS.has(m[1])) return true;
  }
  return false;
}

export function auditTypeInSource(rel, raw) {
  const ext = rel.slice(rel.lastIndexOf('.'));
  const problems = [];
  const rawLines = raw.split('\n');
  let code = stripCommentsPreservingLines(raw, ext);

  const isTokensFile = rel === TOKENS_FILE;
  if (ext === '.css') {
    code = stripFontFaceBlocks(code);
  }

  const codeLines = code.split('\n');
  codeLines.forEach((line, index) => {
    const lineNo = index + 1;
    // Literal supplied R.campus exception, not permission for general italic UI.
    const campusEmpty = rel === 'src/components/CampusView.tsx' &&
      rawLines[index - 1]?.includes('type-allow: prototype-campus-empty') &&
      line.includes('font-serif text-[22px] italic leading-tight text-ink');

    // 1. font-serif class or var(--font-serif) / font-family: ... serif
    if (/(?<![-\w])font-serif(?![-\w])/.test(line)) {
      if (!hasTypeAllowMarker(rawLines, index) && !campusEmpty) {
        problems.push(
          `${rel}:${lineNo}  font-serif without /* type-allow: official-notice-headline */ or /* type-allow: whisper-quote */`,
        );
      }
    }
    if (!isTokensFile && /--font-serif\b/.test(line)) {
      if (!hasTypeAllowMarker(rawLines, index)) {
        problems.push(`${rel}:${lineNo}  --font-serif reference outside ${TOKENS_FILE}`);
      }
    }
    if (
      !isTokensFile &&
      /font-family\s*:\s*[^;]*(?:\bNewsreader\b|\bNew York\b|\bGeorgia\b|(?<!sans-)serif\b)/i.test(line)
    ) {
      if (!hasTypeAllowMarker(rawLines, index)) {
        problems.push(`${rel}:${lineNo}  serif font-family declaration outside ${TOKENS_FILE}`);
      }
    }

    // 2. italic utility class or font-style: italic
    if (/(?<![-\w])italic(?![-\w])/.test(line)) {
      // Ignore @font-face URLs or CSS font-style handled below; in TSX/HTML/CSS catch class tokens.
      const withoutFontStyleProp = line.replace(/font-style\s*:\s*italic/gi, '');
      const withoutFontUrl = withoutFontStyleProp.replace(/url\([^)]*italic[^)]*\)/gi, '');
      if (!campusEmpty && /(?<![-\w])(?:[a-z]+:)*italic(?![-\w])/.test(withoutFontUrl)) {
        problems.push(`${rel}:${lineNo}  italic utility/token is banned by Rule R2`);
      }
    }
    if (/font-style\s*:\s*italic\b/i.test(line)) {
      problems.push(`${rel}:${lineNo}  font-style: italic outside @font-face`);
    }
  });

  return problems;
}

export function scanWorkspaceForTypeUsage(rootDir = process.cwd()) {
  const roots = ['src', 'index.html'];
  const problems = [];

  function walk(absPath) {
    const st = statSync(absPath);
    if (st.isDirectory()) {
      for (const entry of readdirSync(absPath)) {
        if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
        walk(join(absPath, entry));
      }
      return;
    }
    const ext = absPath.slice(absPath.lastIndexOf('.'));
    if (!extensions.has(ext)) return;
    const rel = relative(rootDir, absPath);
    const raw = readFileSync(absPath, 'utf8');
    problems.push(...auditTypeInSource(rel, raw));
  }

  for (const r of roots) walk(join(rootDir, r));
  return problems;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const problems = scanWorkspaceForTypeUsage();
  if (problems.length) {
    console.error('Type usage guardrail (Rule R2) failed:\n');
    for (const p of problems) console.error('  ' + p);
    console.error(
      '\nKeep serif exclusively on official notice headlines and Whisper quotes (with an explicit type-allow comment), and do not use italic in UI copy.',
    );
    process.exit(1);
  }
  console.log(
    'Type usage guardrail: serif confined to allowed notice/whisper surfaces; zero UI italics.',
  );
}
