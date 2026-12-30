import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayChain } from '../supabase/tests/chain/run-chain.mjs';
import { FEATURES, FEATURE_KEYS, featureDefault } from '../src/config/features.ts';

// Keys the server guards without a client switch: rides_errands is the table
// guard from 20261325 (the client does not gate the table on this key).
const SERVER_ONLY_KEYS = ['rides_errands'];
const SERVER_KEYS = [...FEATURE_KEYS, ...SERVER_ONLY_KEYS].sort();
const DEFAULTS = Object.fromEntries([
  ...FEATURE_KEYS.map((k) => [k, featureDefault(k)]),
  ...SERVER_ONLY_KEYS.map((k) => [k, false]),
]);

const registrySource = readFileSync(new URL('../src/config/features.ts', import.meta.url), 'utf8');
const migrationSource = readFileSync(
  new URL('../supabase/migrations/20261332_switch_registry.sql', import.meta.url),
  'utf8',
);

test('client registry and server feature_flags keys match, with today values as fallback', async () => {
  const { db } = await replayChain();
  try {
    const rows = (await db.query('select key, enabled from public.feature_flags order by key')).rows;
    assert.deepEqual(
      rows.map((row) => row.key),
      SERVER_KEYS,
      'server feature_flags keys must equal the client registry keys plus server-only keys',
    );
    for (const row of rows) {
      assert.equal(
        row.enabled,
        DEFAULTS[row.key],
        `${row.key}: client fallback must match the current server value`,
      );
    }

    // The app reads the switches at runtime through this RPC.
    await db.exec('set role authenticated');
    const clientRows = (await db.query('select key, enabled from public.app_feature_flags() order by key')).rows;
    await db.exec('reset role');
    assert.deepEqual(clientRows, rows);

    // Server check passes on a matching table and rejects drift.
    await db.query('select phase1_private.assert_feature_registry()');
    await db.exec(
      "insert into public.feature_flags(key,label,description,enabled) values ('rogue_switch','Rogue','test only',true)",
    );
    await assert.rejects(
      db.query('select phase1_private.assert_feature_registry()'),
      /do not match the client registry/,
    );
  } finally {
    await db.close();
  }
});

test('registry source and migration expected list cannot drift apart', () => {
  for (const key of FEATURE_KEYS) {
    assert.ok(FEATURES[key], `${key} missing from client registry`);
    assert.match(registrySource, new RegExp(`^  ${key}: \\{`, 'm'), `${key} missing from client registry source`);
  }
  const block = migrationSource.match(/v_registry constant text\[\] := array\[([\s\S]*?)\];/)?.[1] ?? '';
  const serverKeys = (block.match(/'([a-z_]+)'/g) ?? []).map((value) => value.slice(1, -1));
  assert.deepEqual([...serverKeys].sort(), SERVER_KEYS);

  // Admin updates must stay admin-only on the server.
  const adminUpdate = readFileSync(
    new URL('../supabase/migrations/20261323_admin_launch_controls.sql', import.meta.url),
    'utf8',
  );
  assert.match(adminUpdate, /if not public\.is_admin\(\) then\s+raise exception 'Only admins can change feature flags'/);
  assert.match(migrationSource, /grant execute on function public\.app_feature_flags\(\) to authenticated;/);
  assert.match(migrationSource, /revoke all on function public\.app_feature_flags\(\) from public, anon, authenticated;/);
});
