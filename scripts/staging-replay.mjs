#!/usr/bin/env node
// Prepare a Phase 1 baseline file for replay through the Supabase connector.
//
// Usage: node scripts/staging-replay.mjs <file.sql> [--part N] [--parts N]
//
// The connector takes SQL as a text argument, so a file has to be pasted, and a
// 150 KB paste is impractical. This prints the file as numbered chunks of whole
// statements, and strips the full-line comments that are prose rather than SQL.
// It never sends anything: the operator copies a chunk and calls execute_query.
import { readFileSync } from 'node:fs';

const [, , file, ...rest] = process.argv;
if (!file) {
  console.error('usage: node scripts/staging-replay.mjs <file.sql> [--part N] [--parts N]');
  process.exit(2);
}
const flag = (name, fallback) => {
  const i = rest.indexOf(name);
  return i === -1 ? fallback : Number(rest[i + 1]);
};
const parts = flag('--parts', 1);
const part = flag('--part', 1);

const raw = readFileSync(file, 'utf8');

// Split into statements while respecting dollar-quoted bodies and single quotes.
function split(sql) {
  const out = [];
  let buf = '';
  let dollar = null;
  let inSingle = false;
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (dollar) {
      if (sql.startsWith(dollar, i)) {
        buf += dollar;
        i += dollar.length - 1;
        dollar = null;
        continue;
      }
      buf += ch;
      continue;
    }
    if (inSingle) {
      buf += ch;
      if (ch === "'") {
        if (sql[i + 1] === "'") {
          buf += sql[i + 1];
          i += 1;
        } else inSingle = false;
      }
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      buf += ch;
      continue;
    }
    if (ch === '$') {
      const m = /^\$[A-Za-z_]*\$/.exec(sql.slice(i));
      if (m) {
        dollar = m[0];
        buf += dollar;
        i += dollar.length - 1;
        continue;
      }
    }
    if (ch === ';') {
      buf += ch;
      out.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

// Strip prose comment lines before splitting: a comment can contain a semicolon,
// and splitting first would turn its tail into a bogus statement.
const withoutComments = raw
  .split('\n')
  .filter((line) => !line.trimStart().startsWith('--'))
  .join('\n');

const statements = split(withoutComments).filter((s) => s.length > 1);

const per = Math.ceil(statements.length / parts);
const start = (part - 1) * per;
const chunk = statements.slice(start, start + per);
process.stderr.write(
  `${statements.length} statements, part ${part}/${parts}, sending ${chunk.length} (${chunk.join('\n').length} bytes)\n`
);
process.stdout.write(chunk.join('\n'));
