/**
 * The switch system has to agree with itself in four places: the registry, the
 * database seed, the written list, and the client. These tests fail when one of
 * them drifts, which is the failure that would quietly ship a dark feature on.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURES, FEATURE_KEYS, DARK_AT_LAUNCH, isFeatureKey, featureDefault } from '../src/config/features';
import { LAUNCH_SCOPE } from '../src/config/launchScope';
import {
  __setFeatureReader,
  __setFeatureSnapshot,
  featureEnabled,
  featureMap,
  loadFeatureFlags,
} from '../src/lib/featureFlags';

const MIGRATION = readFileSync(
  new URL('../supabase/migrations/20261324_feature_registry.sql', import.meta.url),
  'utf8',
);
const DOCS = readFileSync(new URL('../docs/feature-switches.md', import.meta.url), 'utf8');

test('every switch is fully described', () => {
  assert.ok(FEATURE_KEYS.length >= 14, 'the registry lost switches');
  for (const key of FEATURE_KEYS) {
    const f = FEATURES[key];
    assert.match(key, /^[a-z][a-z0-9_]{1,39}$/, `${key} must fit the database key rule`);
    assert.ok(f.label.length > 2, `${key} needs a label for the admin screen`);
    assert.ok(f.description.length > 10, `${key} needs a sentence explaining what it hides`);
    assert.equal(typeof f.defaultEnabled, 'boolean');
    // A dark feature must say how the server refuses it. Client hiding is not enough.
    assert.ok(['trigger', 'rpc', 'not-built'].includes(f.enforcement), `${key} has no enforcement story`);
    if (f.enforcement === 'trigger') assert.ok((f.tables ?? []).length > 0, `${key} claims a trigger but names no table`);
    if (!f.atLaunch) assert.ok(f.beforeTurningOn, `${key} is dark but does not say what it needs before turning on`);
  }
});

test('the launch scope is the registry, not a second list', () => {
  assert.equal(LAUNCH_SCOPE.marketplace, featureDefault('marketplace'));
  assert.equal(LAUNCH_SCOPE.ridesErrands, featureDefault('rides_errands'));
  assert.equal(LAUNCH_SCOPE.anonymousComments, featureDefault('anonymous_comments'));
  assert.equal(LAUNCH_SCOPE.voiceCalls, featureDefault('voice_calls'));
});

test('the database seeds exactly the keys the app knows', () => {
  const seeded = [...MIGRATION.matchAll(/\('([a-z][a-z0-9_]{1,39})', '/g)].map((m) => m[1]);
  const unique = [...new Set(seeded)].sort();
  assert.deepEqual(unique, [...FEATURE_KEYS].sort(), 'the migration and src/config/features.ts disagree');
  for (const key of DARK_AT_LAUNCH) {
    const line = MIGRATION.split('\n').find((l) => l.trim().startsWith(`('${key}',`));
    assert.ok(line, `${key} is dark but not seeded`);
    assert.ok(line.includes(', false)'), `${key} is seeded as on, but the registry says it is dark`);
  }
});

test('the written list names every switch', () => {
  for (const key of FEATURE_KEYS) {
    assert.ok(DOCS.includes(`\`${key}\``), `docs/feature-switches.md does not mention ${key}`);
  }
});

test('a dark feature is refused by the server, not only hidden', () => {
  // Anonymous comments are the one dark feature whose table already exists.
  assert.ok(
    MIGRATION.includes("perform phase1_private.require_feature('anonymous_comments')"),
    'anonymous comments are hidden in the client only',
  );
  const registry = MIGRATION.slice(MIGRATION.indexOf('require_feature'));
  assert.ok(registry.length > 0);
  assert.ok(MIGRATION.includes('feature_flags_public'), 'clients cannot read the switches');
});

test('defaults apply until the server answers, and the server wins after', () => {
  __setFeatureSnapshot(null);
  assert.equal(featureEnabled('anonymous_comments'), false, 'a dark feature must never be on by default');
  assert.equal(featureEnabled('moments'), true, 'a launch feature must not be off by default');

  __setFeatureSnapshot({ marketplace: true, moments: false });
  assert.equal(featureEnabled('marketplace'), true, 'the live value must win');
  assert.equal(featureEnabled('moments'), false);
  const map = featureMap();
  assert.equal(map.marketplace, true);
  assert.equal(map.wrapped, false, 'an unset key falls back to its default');

  __setFeatureSnapshot(null);
  assert.equal(featureEnabled('anonymous_comments'), false, 'resetting the snapshot restores defaults');
  assert.equal(featureEnabled('marketplace'), true, 'Market ships on by default');
});

test('a failed read leaves the defaults standing', async () => {
  __setFeatureSnapshot(null);
  __setFeatureReader(async () => {
    throw new Error('offline');
  });
  await assert.doesNotReject(() => loadFeatureFlags(true));
  assert.equal(featureEnabled('anonymous_comments'), false, 'a failed read must not turn anything on or off');
  __setFeatureReader(null);
});

test('the live values arrive in one read and unknown keys are ignored', async () => {
  __setFeatureSnapshot(null);
  let calls = 0;
  __setFeatureReader(async () => {
    calls += 1;
    return { marketplace: true, wrapped: false, moments: true, made_up_key: true };
  });
  await loadFeatureFlags(true);
  assert.equal(calls, 1, 'one call reads every switch');
  assert.equal(featureEnabled('marketplace'), true);
  assert.equal(featureEnabled('anonymous_comments'), false, 'a key the server omitted keeps its default');
  assert.deepEqual(Object.keys(featureMap()).sort(), [...FEATURE_KEYS].sort());
  __setFeatureReader(null);
  __setFeatureSnapshot(null);
});

test('unknown keys are not features', () => {
  assert.equal(isFeatureKey('nope'), false);
  assert.equal(isFeatureKey('marketplace'), true);
});
