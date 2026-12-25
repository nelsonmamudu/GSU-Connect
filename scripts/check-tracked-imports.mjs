#!/usr/bin/env node
// Vercel builds the repo, not the working tree.
//
// A module that exists only as an untracked file therefore compiles here and
// dies on the deploy with `[UNRESOLVED_IMPORT] Could not resolve './lib/…'`,
// which is exactly how the 23 Dec build broke: main.tsx imported
// lib/reachability.ts, the file was on disk, and git never had it.
//
// This walks every module `src/` imports (relative and `@/` aliases) and fails
// when the target is missing from disk or is not tracked by git. Once a file is
// tracked, adding it later is fine — this only guards the deployable set.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'src');
const EXTS = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json', '.css'];
const INDEXES = EXTS.map((ext) => `/index${ext}`);

// `from '…'`, `import '…'`, `import('…')`, `export … from '…'`.
const SPECIFIER = /\b(?:from|import|require)\s*\(?\s*['"]([^'"\n]+)['"]/g;

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else if (/\.(?:ts|tsx|mts|js|jsx|mjs)$/.test(entry)) files.push(full);
  }
  return files;
}

function trackedFiles() {
  try {
    const out = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
    return new Set(out.split('\0').filter(Boolean));
  } catch {
    return null;
  }
}

function resolveSpecifier(spec, fromFile) {
  // Vite suffixes (`?raw`, `?url&no-inline`) are loaders, not part of the path.
  const bare = spec.split('?')[0];
  const base = bare.startsWith('@/')
    ? resolve(root, bare.slice(2))
    : resolve(dirname(fromFile), bare);
  const candidates = [base, ...EXTS.map((ext) => base + ext), ...INDEXES.map((suffix) => base + suffix)];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null;
}

const tracked = trackedFiles();
if (!tracked) {
  console.log('tracked-imports: not a git checkout, skipping');
  process.exit(0);
}

const problems = [];
for (const file of walk(source)) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(SPECIFIER)) {
    const spec = match[1];
    if (!spec.startsWith('.') && !spec.startsWith('@/')) continue;
    const target = resolveSpecifier(spec, file);
    const where = relative(root, file);
    if (!target) {
      problems.push(`${where}: '${spec}' does not exist on disk`);
      continue;
    }
    const rel = relative(root, target).split('\\').join('/');
    if (!tracked.has(rel)) {
      problems.push(`${where}: '${spec}' resolves to ${rel}, which git does not track (Vercel builds from git)`);
    }
  }
}

if (problems.length > 0) {
  console.error('tracked-imports: the bundle imports modules the deploy will not have:');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(`tracked-imports: ${problems.length} unresolved or untracked ${problems.length === 1 ? 'import' : 'imports'}`);
  process.exit(1);
}

console.log('tracked-imports: every module src/ imports is on disk and tracked by git');
