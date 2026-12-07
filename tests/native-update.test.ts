// The update check costs one GitHub request per launch, against a keyless quota
// of 60 an hour per address. These pin the two things that keeps honest:
//
//   * a 403 or 429 is a silent back-off to the next launch, never an error, and
//   * a check that got no answer does not start the six-hour timer.
//
// The clock and fetch are injected, so nothing here touches the network or
// localStorage.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHECK_INTERVAL_MS,
  CHECK_STORAGE_KEY,
  createUpdateChecker,
  isNewerVersion,
  type ThrottleStore,
} from '../src/lib/nativeUpdate';

const EMPTY_RELEASES: unknown[] = [];

function release(version: string, extra: Record<string, unknown> = {}) {
  return {
    tag_name: `android-v${version}`,
    draft: false,
    prerelease: false,
    assets: [
      { name: `gsu-connect-${version}.apk`, browser_download_url: `https://example.test/${version}.apk`, size: 10 },
    ],
    ...extra,
  };
}

/** Answers every request with `status` and `body`, counting the calls. */
function stub(status: number, body: unknown = EMPTY_RELEASES) {
  const calls: string[] = [];
  const request = (async (input: string | URL | Request) => {
    calls.push(String(input));
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { request, calls };
}

/** A localStorage stand-in that records what the code wrote. */
function memoryStore(): ThrottleStore & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

const T0 = Date.UTC(2026, 11, 7, 9, 0, 0);

test('a higher patch, minor or major version is newer', () => {
  assert.equal(isNewerVersion('1.0.1', '1.0.0'), true);
  assert.equal(isNewerVersion('1.1.0', '1.0.9'), true);
  assert.equal(isNewerVersion('2.0.0', '1.99.99'), true);
});

test('the running version is not an update over itself', () => {
  assert.equal(isNewerVersion('1.0.0', '1.0.0'), false);
  assert.equal(isNewerVersion('1.0', '1.0.0'), false);
});

test('an older published version never offers a downgrade', () => {
  assert.equal(isNewerVersion('1.0.0', '1.0.1'), false);
  assert.equal(isNewerVersion('0.9.9', '1.0.0'), false);
});

test('junk versions are ignored rather than offered', () => {
  assert.equal(isNewerVersion('', '1.0.0'), false);
  assert.equal(isNewerVersion('nightly', '1.0.0'), false);
  assert.equal(isNewerVersion('1.0.1', 'dev'), false);
});

test('one launch costs exactly one request, even when the hook mounts twice', async () => {
  const { request, calls } = stub(200, [release('1.0.6'), release('1.0.7')]);
  const checker = createUpdateChecker({ request, store: null, now: () => T0 });

  const first = await checker.check('1.0.6');
  const second = await checker.check('1.0.6');

  assert.equal(calls.length, 1, 'a second mount must not ask GitHub again');
  assert.equal(first.status, 'update');
  assert.equal(first.update?.version, '1.0.7');
  assert.equal(second.status, 'skipped');
});

test('an answered check starts six hours; the throttle is in localStorage', async () => {
  const store = memoryStore();
  const { request, calls } = stub(200, EMPTY_RELEASES);
  let now = T0;
  const checker = createUpdateChecker({ request, store, now: () => now });

  assert.equal((await checker.check('1.0.5')).status, 'current');
  assert.equal(store.values.get(CHECK_STORAGE_KEY), String(T0), 'the stamp is the answered time');

  // A new launch five hours later: the persisted window skips it silently.
  now = T0 + 5 * 60 * 60 * 1000;
  const nextLaunch = createUpdateChecker({ request, store, now: () => now });
  assert.equal((await nextLaunch.check('1.0.5')).status, 'skipped');
  assert.equal(calls.length, 1, 'no request inside the six hours');

  // Past six hours it asks again.
  now = T0 + CHECK_INTERVAL_MS;
  const later = createUpdateChecker({ request, store, now: () => now });
  assert.equal((await later.check('1.0.5')).status, 'current');
  assert.equal(calls.length, 2);
  assert.equal(store.values.get(CHECK_STORAGE_KEY), String(now));
});

test('a 403 or 429 backs off silently and does not write the six-hour stamp', async () => {
  for (const status of [403, 429]) {
    const store = memoryStore();
    const { request, calls } = stub(status, { message: 'API rate limit exceeded' });
    const checker = createUpdateChecker({ request, store, now: () => T0 });

    const result = await checker.check('1.0.5');

    assert.equal(result.status, 'rate-limited', `${status} must be a rate limit, not an error`);
    assert.equal(result.update, null);
    assert.equal(store.values.has(CHECK_STORAGE_KEY), false, 'a refused check is not a check');
    assert.equal(calls.length, 1, 'a rate limit is not retried in the same launch');

    // Same launch, a remount: still nothing.
    assert.equal((await checker.check('1.0.5')).status, 'skipped');
    assert.equal(calls.length, 1);

    // Next launch: it tries again, because the quota may have reset.
    const nextLaunch = createUpdateChecker({ request, store, now: () => T0 + 1000 });
    assert.equal((await nextLaunch.check('1.0.5')).status, 'rate-limited');
    assert.equal(calls.length, 2);
    assert.equal(store.values.has(CHECK_STORAGE_KEY), false);
  }
});

test('an unanswered check (offline, 5xx, bad JSON) does not block the next launch', async () => {
  const store = memoryStore();

  const offline = (async () => {
    throw new TypeError('Failed to fetch');
  }) as typeof fetch;
  const noNetwork = createUpdateChecker({ request: offline, store, now: () => T0 });
  assert.equal((await noNetwork.check('1.0.5')).status, 'unavailable');
  assert.equal(store.values.has(CHECK_STORAGE_KEY), false);

  const broken = createUpdateChecker({ request: stub(502).request, store, now: () => T0 });
  assert.equal((await broken.check('1.0.5')).status, 'unavailable');

  const garbage = createUpdateChecker({ request: stub(200, 'not a list').request, store, now: () => T0 });
  assert.equal((await garbage.check('1.0.5')).status, 'unavailable');
  assert.equal(store.values.has(CHECK_STORAGE_KEY), false);

  // The next launch is free to ask: the failures above cost it nothing.
  const { request, calls } = stub(200, [release('1.0.9')]);
  const nextLaunch = createUpdateChecker({ request, store, now: () => T0 + 60_000 });
  const result = await nextLaunch.check('1.0.5');
  assert.equal(result.status, 'update');
  assert.equal(result.update?.version, '1.0.9');
  assert.equal(calls.length, 1);
  assert.equal(store.values.get(CHECK_STORAGE_KEY), String(T0 + 60_000));
});

test('a phone that cannot read its own version asks nobody', async () => {
  const store = memoryStore();
  const { request, calls } = stub(200, [release('1.0.9')]);
  const checker = createUpdateChecker({ request, store, now: () => T0 });

  assert.equal((await checker.check(null)).status, 'unavailable');
  assert.equal(calls.length, 0, 'no version to compare means no request');
  assert.equal(store.values.has(CHECK_STORAGE_KEY), false);
});

test('drafts, prereleases, other tags and asset-less releases are not updates', async () => {
  const { request } = stub(200, [
    release('2.0.0', { draft: true }),
    release('2.0.0', { prerelease: true }),
    { tag_name: 'interface-tour-v1', assets: [{ name: 'tour.apk', browser_download_url: 'https://example.test/t.apk' }] },
    { tag_name: 'android-v1.5.0', assets: [{ name: 'notes.txt', browser_download_url: 'https://example.test/n.txt' }] },
  ]);
  const checker = createUpdateChecker({ request, store: null, now: () => T0 });

  assert.equal((await checker.check('1.0.5')).status, 'current');
});
