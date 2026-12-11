#!/usr/bin/env node
// The source half of the function-grant check.
//
// supabase/tests/function-grants.mjs proves what the composed chain produces.
// This proves that the chain cannot be *written* to produce a blanket grant
// again, which is how 20261225 undid 20261125 in the first place: a loop over
// pg_proc that granted whatever it found.
//
// Rules, in order of how much trouble they save:
//
//   1. No migration may grant EXECUTE to `public`. That is the default that
//      makes every new function world-executable; revoking from PUBLIC is fine.
//   2. No migration after the allow-list may build a grant dynamically. A
//      `format('grant execute ...')` loop cannot be reviewed against a list,
//      which is exactly the failure mode being closed. The allow-list file
//      itself is the one exception, because it is rendered from the manifest.
//   3. A migration after the allow-list may only grant EXECUTE on a function
//      that the manifest marks for that role. Adding a client-callable function
//      therefore requires a manifest row — a review — not a grant statement.
//
// Files from before the allow-list are history: they are replayed and audited by
// function-grants.mjs, and rewriting them would make the chain lie about what
// production has applied.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(
  readFileSync(path.join(repoRoot, 'supabase', 'access', 'function-grants.json'), 'utf8')
);

const ALLOW_LIST = '20261255_public_function_allow_list.sql';
// 20261225 is the file that caused this class of bug; it is already applied and
// stays in the tree as the record, so its dynamic grant is acknowledged rather
// than rewritten.
const LEGACY_DYNAMIC = new Set([ALLOW_LIST, '20261259_public_function_allow_list.sql', '20261225_anon_execute_lockdown.sql']);

const byName = new Map();
for (const fn of manifest.functions) {
  const name = fn.signature.slice(0, fn.signature.indexOf('('));
  if (!byName.has(name)) byName.set(name, []);
  byName.get(name).push(fn);
}

const files = readdirSync(path.join(repoRoot, 'supabase', 'migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort();

const problems = [];

for (const file of files) {
  const text = readFileSync(path.join(repoRoot, 'supabase', 'migrations', file), 'utf8');
  const lines = text.split('\n');
  const afterAllowList = file > ALLOW_LIST;

  lines.forEach((line, index) => {
    const where = `${file}:${index + 1}`;
    const lower = line.toLowerCase();

    // 1. never grant to PUBLIC
    if (/^\s*grant\b/.test(lower) && /\bto\s+(public|"public")\b/.test(lower)) {
      problems.push(`${where}: grants to PUBLIC — revoking from PUBLIC is allowed, granting is not\n    ${line.trim()}`);
    }

    // a blanket "all functions in schema public" grant is the same failure
    if (/gran\w*\s+execute\s+on\s+all\s+functions\s+in\s+schema\s+public/.test(lower)) {
      problems.push(`${where}: blanket grant over every function in public\n    ${line.trim()}`);
    }

    const isGrant = /^\s*grant\s+execute\s+on\s+function/.test(lower) || /grant\s+execute\s+on\s+function/.test(lower);
    const dynamic = /format\(\s*'grant execute/.test(lower) || /'grant execute on function %s/.test(lower);
    const toAnon = /\bto\s+[^;]*\banon\b/.test(lower);
    const toAuthenticated = /\bto\s+[^;]*\bauthenticated\b/.test(lower);

    // 2. dynamic grants, except in the two acknowledged files
    if (dynamic && afterAllowList && !LEGACY_DYNAMIC.has(file)) {
      problems.push(
        `${where}: builds a grant with format() — an unreviewable blanket grant is what 20261225 was\n` +
          `    ${line.trim()}\n` +
          '    Name the functions explicitly, or add them to supabase/access/function-grants.json.'
      );
      return;
    }

    // 3. after the allow-list, a grant has to be in the manifest
    if (!afterAllowList || !isGrant || !(toAnon || toAuthenticated)) return;
    const match = /\bfunction\s+(?:public\.)?([a-z_][a-z0-9_]*)\s*\(([^)]*)\)/.exec(line);
    if (!match) return; // multi-line or dynamic; the replay covers it
    const [, name, args] = match;
    const rows = byName.get(name) || [];
    const wanted = [];
    if (toAnon) wanted.push('anon');
    if (toAuthenticated) wanted.push('authenticated');
    if (!rows.length) {
      problems.push(
        `${where}: grants execute on ${name}, which is not in the manifest — a new function gets no ` +
          `client grant until it is added with a guard\n    ${line.trim()}`
      );
      return;
    }
    const normalised = args.replace(/\s+/g, '');
    const row =
      rows.find((r) => r.signature.slice(r.signature.indexOf('(') + 1, -1) === normalised) || rows[0];
    for (const role of wanted) {
      if (!row[role]) {
        problems.push(
          `${where}: grants execute to ${role} on ${name}, but the manifest marks ${role} false\n    ${line.trim()}`
        );
      }
    }
  });
}

// The recovery and staff RPCs are the reason for all of this. They may never be
// client-callable again, whatever a future migration says.
const NEVER_CLIENT = [
  'request_recovery_email',
  'confirm_recovery_email',
  'issue_staff_email',
  'consume_staff_email',
  'has_verified_recovery',
  'consume_password_reset_rate_limit',
];
for (const name of NEVER_CLIENT) {
  for (const row of byName.get(name) || []) {
    if (row.anon || row.authenticated) {
      problems.push(`manifest: ${row.signature} is marked client-callable — it must stay service_role only`);
    }
  }
}

if (problems.length) {
  console.error(`function grants: ${problems.length} problem(s) in the migration sources\n`);
  for (const problem of problems) console.error(`  ${problem}\n`);
  process.exit(1);
}
console.log(
  `function grants: ${files.length} migrations checked — no grant to PUBLIC, no unacknowledged dynamic ` +
    `grants, no client grant on a function missing from the ${manifest.functions.length}-row manifest`
);
