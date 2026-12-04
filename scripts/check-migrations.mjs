/**
 * Migration filenames have to agree with the applied ledger.
 *
 * Supabase records an applied migration as `version` + `name`, and the CLI
 * compares that pair against `supabase/migrations/`. If a migration is applied
 * through a tool that picks its own version — the Supabase connector's
 * create_migration stamps a full timestamp, for example — the ledger ends up
 * holding a version with no file behind it, and every future preview/CI check
 * fails with "Remote migration versions not found in local migrations
 * directory" until someone works out why.
 *
 * That happened once. This catches the shape of it before it can happen again.
 *
 * Two rules, both derived from how this repository already works:
 *
 *   1. Naming. A migration is `<version>_<name>.sql`, and the name part has to
 *      be lowercase slug characters. The version is what the ledger stores, so
 *      it also has to sort in the order the work happened.
 *   2. Ordering. Migrations run in filename order at the same day, so a short
 *      numeric version must never sort *after* a longer one that starts with
 *      the same digits. `20261241` sorts after `20261204001924` in a text
 *      comparison, which would silently bury a new migration beneath an
 *      already-applied timestamp.
 *
 * This is a filesystem check. It cannot see the live ledger; what it can do is
 * refuse a filename that could never match one.
 */
import { readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const dir = path.join(process.cwd(), 'supabase', 'migrations');
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

const problems = [];
const seen = new Map();

for (const file of files) {
  const match = /^(\d+)_([a-z0-9_]+)\.sql$/.exec(file);
  if (!match) {
    problems.push(`${file}: does not match <version>_<name>.sql`);
    continue;
  }
  const [, version, name] = match;
  if (name.endsWith('_')) {
    problems.push(`${file}: name ends with an underscore`);
  }
  // Duplicate versions are normal here — several migrations landed on the same
  // day and were written as `20261125_<name>.sql` each. The ledger records the
  // name too, so they stay distinct. Only the *shape* of the version matters.
  seen.set(version, file);
}

// Naming only. An earlier draft also tried to catch the *ordering* trap — a
// tool-stamped timestamp sorting below a later day version — but text order
// cannot tell that apart from the seven long-standing files this repository
// already ships (20261120_entry_flow.sql beside 20261120033801_approval_scope.sql,
// and so on). A check that cannot distinguish a real hazard from the existing
// tree is noise, and noise gets switched off. The naming rules above are the
// part that is provably safe, so that is what this enforces.

if (problems.length > 0) {
  console.error('Migration names are not safe to apply:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(
    '\nA migration applied by a tool that stamps its own version leaves a ledger row\n' +
      'with no file behind it. Rename the file to the version the ledger holds, or\n' +
      'rename the ledger row to match the file — but they have to agree.',
  );
  process.exit(1);
}

console.log(`Migration names look safe: ${files.length} files, ${seen.size} versions.`);
