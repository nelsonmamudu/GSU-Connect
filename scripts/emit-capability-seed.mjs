#!/usr/bin/env node
// Renders the capability seed block in
//   supabase/migrations/20261220_capability_grants.sql
// from src/config/capabilities.ts, so the catalog the database enforces and the
// matrix the app reads are the same list.
//
//   npx tsx scripts/emit-capability-seed.mjs            # print the block
//   npx tsx scripts/emit-capability-seed.mjs --write     # rewrite the migration
//   npx tsx scripts/emit-capability-seed.mjs --check     # exit 1 if it drifted
//
// The block is delimited by BEGIN/END GENERATED MATRIX markers; nothing outside
// them is touched. tests/capability-seed.test.ts runs the same renderer, so CI
// fails if the file and the matrix ever disagree.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { CAPABILITIES, ROLES, ROLE_CAPABILITIES } from '../src/config/capabilities.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MIGRATION_PATH = path.join(
  repoRoot,
  'supabase/migrations/20261220_capability_grants.sql'
);
export const BEGIN_MARKER = '-- BEGIN GENERATED MATRIX';
export const END_MARKER = '-- END GENERATED MATRIX';

/** SQL text literal with the standard doubling of embedded quotes. */
const literal = (value) => `'${String(value).replace(/'/g, "''")}'`;

/** Every matrix row, as (role, capability) pairs in matrix order. */
export function matrixPairs() {
  const knownCapabilities = new Set(CAPABILITIES.map((entry) => entry.id));
  const pairs = [];
  const seen = new Set();
  for (const role of ROLES) {
    for (const capability of ROLE_CAPABILITIES[role.role]) {
      if (!knownCapabilities.has(capability)) {
        throw new Error(`Role ${role.role} lists unknown capability ${capability}`);
      }
      const key = `${role.role}\u0000${capability}`;
      if (seen.has(key)) {
        throw new Error(`Duplicate matrix row: ${role.role} / ${capability}`);
      }
      seen.add(key);
      pairs.push({ role: role.role, capability });
    }
  }
  return pairs;
}

/** The generated block, markers included, exactly as it belongs in the file. */
export function renderSeedBlock() {
  const pairs = matrixPairs();
  const lines = [`${BEGIN_MARKER} (scripts/emit-capability-seed.mjs) — do not edit by hand`];

  lines.push('insert into public.capability_roles (role, label, scope_tier, grant_only, summary) values');
  lines.push(
    ROLES.map(
      (role) =>
        `  (${literal(role.role)}, ${literal(role.label)}, ${literal(role.scopeTier)}, ${role.grantOnly}, ${literal(role.summary)})`
    ).join(',\n')
  );
  lines.push('on conflict (role) do update');
  lines.push('  set label = excluded.label,');
  lines.push('      scope_tier = excluded.scope_tier,');
  lines.push('      grant_only = excluded.grant_only,');
  lines.push('      summary = excluded.summary;');
  lines.push('');

  lines.push('insert into public.capabilities (id, grouping, label) values');
  lines.push(
    CAPABILITIES.map(
      (capability) =>
        `  (${literal(capability.id)}, ${literal(capability.grouping)}, ${literal(capability.label)})`
    ).join(',\n')
  );
  lines.push('on conflict (id) do update');
  lines.push('  set grouping = excluded.grouping,');
  lines.push('      label = excluded.label;');
  lines.push('');

  lines.push('insert into public.role_capabilities (role, capability) values');
  lines.push(pairs.map((pair) => `  (${literal(pair.role)}, ${literal(pair.capability)})`).join(',\n'));
  // The matrix must not carry a row twice; the conflict clause keeps a re-run clean.
  lines.push('on conflict (role, capability) do nothing;');
  lines.push(END_MARKER);

  return lines.join('\n');
}

/** Replaces the block inside a migration's text. */
export function replaceSeedBlock(source) {
  const start = source.indexOf(BEGIN_MARKER);
  const end = source.indexOf(END_MARKER);
  if (start === -1 || end === -1 || end < start) {
    throw new Error('Generated-matrix markers are missing from the migration');
  }
  return source.slice(0, start) + renderSeedBlock() + source.slice(end + END_MARKER.length);
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (invokedDirectly) {
  const flags = new Set(process.argv.slice(2));
  const source = readFileSync(MIGRATION_PATH, 'utf8');
  const expected = replaceSeedBlock(source);

  if (flags.has('--check')) {
    if (expected !== source) {
      console.error('Capability seed block is stale: run npm run emit:capability-seed');
      process.exit(1);
    }
    console.log('Capability seed block matches src/config/capabilities.ts');
  } else if (flags.has('--write')) {
    if (expected === source) {
      console.log('Capability seed block already up to date');
    } else {
      writeFileSync(MIGRATION_PATH, expected);
      console.log('Rewrote the capability seed block in', path.relative(repoRoot, MIGRATION_PATH));
    }
  } else {
    process.stdout.write(renderSeedBlock() + '\n');
  }
}
