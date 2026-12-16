// The update check costs one GitHub request per launch. The manifest is read
// first because a release download does not use the keyless API quota of 60 an
// hour per address; the releases API is only the fallback for older releases.
// These pin the things that keep that honest:
//
//   * the manifest is parsed and mapped to an update, and the API is not
//     asked when it answers,
//   * a missing or unusable manifest falls back to the API unchanged,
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
  EXPECTED_PACKAGE,
  MANIFEST_URL,
  createUpdateChecker,
  installUpdate,
  isNewerVersion,
  outcomeMessage,
  parseApkManifest,
  publishedSha256,
  type ApkUpdate,
  type InstallDeps,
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

function manifest(version: string, extra: Record<string, unknown> = {}) {
  return {
    version,
    versionCode: 15,
    url: 'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk',
    sizeBytes: 10545424,
    sha256: 'd103a1d75bcc2f3ac14de783d3c579c59b1dbc932f37afe44179aaedffb478fd',
    minVersion: '1.0.0',
    notes: `GSU Connect ${version} for Android.`,
    publishedAt: '2026-12-16T11:31:00Z',
    ...extra,
  };
}

/**
 * Answers the releases API with `status` and `body`, counting the API calls.
 * The manifest request is answered 404: a release published before the
 * workflow wrote one has none, so these tests exercise the API fallback path.
 * Only the API calls are counted — the manifest is a release download, and
 * these tests are about the quota the API draws on.
 */
function stub(status: number, body: unknown = EMPTY_RELEASES) {
  const calls: string[] = [];
  const request = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url === MANIFEST_URL) {
      return new Response('not found', { status: 404 });
    }
    calls.push(url);
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { request, calls };
}

/**
 * Answers the manifest request with `status` and `body` and the releases API
 * with `apiStatus` and `apiBody`, counting the calls.
 */
function manifestStub(
  status: number,
  body: unknown,
  apiStatus = 200,
  apiBody: unknown = EMPTY_RELEASES
) {
  const calls: string[] = [];
  const request = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    if (url === MANIFEST_URL) {
      return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify(apiBody), { status: apiStatus, headers: { 'content-type': 'application/json' } });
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

// ---------------------------------------------------------------------------
// The update manifest.
//
// android-apk-release.yml writes android-update.json as a release asset; a
// release download costs no keyless API quota, so the app reads it first.
// ---------------------------------------------------------------------------

const GOOD_SHA = 'd103a1d75bcc2f3ac14de783d3c579c59b1dbc932f37afe44179aaedffb478fd';

test('a manifest is parsed into an ApkUpdate', () => {
  const parsed = parseApkManifest(manifest('1.0.14'));
  assert.deepEqual(parsed, {
    version: '1.0.14',
    url: 'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk',
    sizeBytes: 10545424,
    sha256: GOOD_SHA,
  });
});

test('a manifest without a checksum is offered with null, so install fails closed', () => {
  const parsed = parseApkManifest(manifest('1.0.14', { sha256: undefined }));
  assert.equal(parsed?.sha256, null);
  assert.equal(parsed?.version, '1.0.14');
});

test('a manifest with an upper-case checksum is normalised to lower case', () => {
  assert.equal(parseApkManifest(manifest('1.0.14', { sha256: GOOD_SHA.toUpperCase() }))?.sha256, GOOD_SHA);
});

test('a manifest that is not a usable update is rejected', () => {
  assert.equal(parseApkManifest(undefined), null);
  assert.equal(parseApkManifest(null), null);
  assert.equal(parseApkManifest('1.0.14'), null);
  assert.equal(parseApkManifest([]), null);
  assert.equal(parseApkManifest({ version: '1.0.14' }), null, 'no URL');
  assert.equal(parseApkManifest({ version: 'nightly', url: 'https://example.test/a.apk' }), null);
  assert.equal(parseApkManifest({ version: '1.0.14', url: 'http://example.test/a.apk' }), null,
    'only https is a download URL');
  assert.equal(parseApkManifest(manifest('1.0.14', { sizeBytes: -1 }))?.sizeBytes, 0);
  assert.equal(parseApkManifest(manifest('1.0.14', { sha256: 'zzzz' }))?.sha256, null);
});

test('the manifest is read first and the API is not asked when it answers', async () => {
  const { request, calls } = manifestStub(200, manifest('1.0.14'), 200, [release('9.9.9')]);
  const checker = createUpdateChecker({ request, store: null, now: () => T0 });

  const result = await checker.check('1.0.6');

  assert.equal(result.status, 'update');
  assert.equal(result.update?.version, '1.0.14');
  assert.equal(result.update?.url, 'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk');
  assert.deepEqual(calls, [MANIFEST_URL], 'a release download costs no API quota');
});

test('a manifest at or below the running version is current, with no API call', async () => {
  const { request, calls } = manifestStub(200, manifest('1.0.6'), 200, [release('9.9.9')]);
  const checker = createUpdateChecker({ request, store: null, now: () => T0 });

  assert.equal((await checker.check('1.0.6')).status, 'current');
  assert.deepEqual(calls, [MANIFEST_URL]);
});

test('a missing manifest (an older release) falls back to the API unchanged', async () => {
  // 404 is what /releases/latest/download/android-update.json gives before the
  // workflow published one. The API path below is the behaviour being kept.
  const { request, calls } = manifestStub(404, 'not found', 200, [release('1.0.7')]);
  const checker = createUpdateChecker({ request, store: null, now: () => T0 });

  const result = await checker.check('1.0.6');

  assert.equal(result.status, 'update');
  assert.equal(result.update?.version, '1.0.7');
  assert.deepEqual(calls, [MANIFEST_URL, 'https://api.github.com/repos/nelsonmamudu/GSU-Connect/releases?per_page=30']);
});

test('an unusable manifest (bad JSON, a 5xx, a rejected body) falls back to the API', async () => {
  // A body that is not a usable update: the API decides.
  const garbage = manifestStub(200, { not: 'an update' }, 200, [release('1.0.8')]);
  const rejected = createUpdateChecker({ request: garbage.request, store: null, now: () => T0 });
  const result = await rejected.check('1.0.6');
  assert.equal(result.status, 'update');
  assert.equal(result.update?.version, '1.0.8');

  // A 5xx from the release host: not an answer, so the API is tried.
  const serverError = manifestStub(500, {}, 200, [release('1.0.9')]);
  const errored = createUpdateChecker({ request: serverError.request, store: null, now: () => T0 });
  assert.equal((await errored.check('1.0.6')).update?.version, '1.0.9');

  // Offline entirely: no answer, no stamp, no error.
  const offline = (async () => {
    throw new TypeError('Failed to fetch');
  }) as typeof fetch;
  const noNetwork = createUpdateChecker({ request: offline, store: null, now: () => T0 });
  assert.equal((await noNetwork.check('1.0.6')).status, 'unavailable');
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

// ---------------------------------------------------------------------------
// The install flow.
//
// Every branch of installUpdate() is driven through injected dependencies, so
// the paths that used to fall back to Chrome are asserted rather than assumed.
// ---------------------------------------------------------------------------

function update(overrides: Partial<ApkUpdate> = {}): ApkUpdate {
  return {
    version: '1.0.7',
    url: 'https://example.test/gsu-connect-1.0.7.apk',
    sizeBytes: 10545424,
    sha256: GOOD_SHA,
    ...overrides,
  };
}

/** Records what the flow did, and lets a test make any one step fail. */
function deps(overrides: Partial<InstallDeps> = {}) {
  const calls = {
    canInstall: 0,
    openInstallSettings: 0,
    download: 0,
    inspect: 0,
    install: 0,
  };
  const base: InstallDeps = {
    canInstall: async () => {
      calls.canInstall += 1;
      return true;
    },
    openInstallSettings: async () => {
      calls.openInstallSettings += 1;
    },
    download: async () => {
      calls.download += 1;
      return '/data/cache/apk-updates/gsu-connect-1.0.7.apk';
    },
    installedPackage: async () => EXPECTED_PACKAGE,
    inspect: async () => {
      calls.inspect += 1;
      return { packageName: EXPECTED_PACKAGE, sha256: GOOD_SHA };
    },
    install: async () => {
      calls.install += 1;
    },
  };
  return { calls, deps: { ...base, ...overrides } as InstallDeps };
}

test('the happy path installs in-app and never opens a browser', async () => {
  const { calls, deps: d } = deps();
  const outcome = await installUpdate(update(), d);

  assert.deepEqual(outcome, { state: 'opened-installer' });
  assert.equal(calls.download, 1);
  assert.equal(calls.inspect, 1, 'the APK is inspected before it is handed over');
  assert.equal(calls.install, 1);
  assert.equal(calls.openInstallSettings, 0);
});

test('permission is asked before any data is spent on the download', async () => {
  const { calls, deps: d } = deps({ canInstall: async () => {
    calls.canInstall += 1;
    return false;
  } });

  const outcome = await installUpdate(update(), d);

  assert.deepEqual(outcome, { state: 'needs-permission' });
  assert.equal(calls.openInstallSettings, 1, 'the settings screen is opened for the user');
  assert.equal(calls.download, 0, 'no 10 MB download for a phone that cannot install');
  assert.equal(calls.install, 0);
});

test('a permission revoked between check and install resumes in app, not Chrome', async () => {
  // canInstall said yes, then Android refused at install time. This is the
  // exact path that used to end in a browser tab.
  const { calls, deps: d } = deps({
    install: async () => {
      calls.install += 1;
      throw Object.assign(new Error('Allow installs'), { code: 'ALLOW_UNKNOWN_SOURCES' });
    },
  });

  const outcome = await installUpdate(update(), d);

  assert.deepEqual(outcome, { state: 'needs-permission' });
  assert.equal(calls.openInstallSettings, 1, 'settings opens instead of a browser');
});

test('a download failure is a plain error, never a browser', async () => {
  for (const error of [new Error('offline'), Object.assign(new Error('no space'), { code: 'FILE_NOTCREATED' })]) {
    const { calls, deps: d } = deps({
      download: async () => {
        calls.download += 1;
        throw error;
      },
    });

    const outcome = await installUpdate(update(), d);

    assert.equal(outcome.state, 'rejected');
    assert.match((outcome as { message: string }).message, /could not be downloaded/i);
    assert.equal(calls.inspect, 0, 'nothing to inspect');
    assert.equal(calls.install, 0);
  }
});

test('a wrong package name is rejected with a plain message', async () => {
  const { calls, deps: d } = deps({
    inspect: async () => ({ packageName: 'com.evil.clone', sha256: GOOD_SHA }),
  });

  const outcome = await installUpdate(update(), d);

  assert.equal(outcome.state, 'rejected');
  assert.match((outcome as { message: string }).message, /different app/i);
  assert.equal(calls.install, 0, 'a stranger package is never handed to Android');
});

test('a checksum mismatch is rejected and says so', async () => {
  const { calls, deps: d } = deps({
    inspect: async () => ({ packageName: EXPECTED_PACKAGE, sha256: 'a'.repeat(64) }),
  });

  const outcome = await installUpdate(update(), d);

  assert.equal(outcome.state, 'rejected');
  assert.match((outcome as { message: string }).message, /checksum/i);
  assert.equal(calls.install, 0);
});

test('a release that publishes no checksum fails closed', async () => {
  const { calls, deps: d } = deps();

  const outcome = await installUpdate(update({ sha256: null }), d);

  assert.equal(outcome.state, 'rejected');
  assert.match((outcome as { message: string }).message, /does not publish a checksum/i);
  assert.equal(calls.install, 0, 'unverifiable APKs are not installed');
});

test('an inspector that cannot read the file is rejected, not installed', async () => {
  const { calls, deps: d } = deps({
    inspect: async () => {
      throw new Error('not an apk');
    },
  });

  const outcome = await installUpdate(update(), d);

  assert.equal(outcome.state, 'rejected');
  assert.match((outcome as { message: string }).message, /could not be checked/i);
  assert.equal(calls.install, 0);
});

test('a canInstall() that throws lets Android be the judge at install time', async () => {
  // The plugin is unavailable or the platform is old: do not block the install.
  const { calls, deps: d } = deps({
    canInstall: async () => {
      throw new Error('plugin not available');
    },
  });

  const outcome = await installUpdate(update(), d);

  assert.deepEqual(outcome, { state: 'opened-installer' });
  assert.equal(calls.install, 1);
});

test('the installed package name is used as the expectation when it can be read', async () => {
  const seen: string[] = [];
  const { deps: d } = deps({
    installedPackage: async () => 'com.gsuconnect.app',
    inspect: async () => ({ packageName: 'com.gsuconnect.app', sha256: GOOD_SHA }),
    install: async () => {
      seen.push('installed');
    },
  });

  await installUpdate(update(), d);
  assert.deepEqual(seen, ['installed']);
});

test('an unreadable installed package falls back to the pinned package name', async () => {
  const { calls, deps: d } = deps({
    installedPackage: async () => {
      throw new Error('cannot read');
    },
  });

  const outcome = await installUpdate(update(), d);

  assert.deepEqual(outcome, { state: 'opened-installer' });
  assert.equal(calls.install, 1);
});

test('never a window.open: the browser fallback is gone from the source', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/lib/nativeUpdate.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /window\.open\(/, 'opening a browser installs nothing');
  assert.doesNotMatch(source, /opened-browser/);
});

test('the published SHA-256 is read from the release notes', () => {
  const body = [
    'GSU Connect 1.0.7 for Android (versionCode 8).',
    '',
    'Built from commit f45dece97875e342add3dc4c5cd388b3d905e275.',
    '',
    `SHA-256 (both APK names, same file): ${GOOD_SHA}`,
    '',
  ].join('\n');

  assert.equal(publishedSha256(body), GOOD_SHA);
  assert.equal(publishedSha256(undefined), null, 'no notes, no checksum');
  assert.equal(publishedSha256('no digest here'), null);
  // A different 64-hex string elsewhere is not picked up.
  assert.equal(publishedSha256(`deployment ${'b'.repeat(64)} is live`), null);
  // Upper case in the notes is normalised.
  assert.equal(publishedSha256(`SHA-256: ${GOOD_SHA.toUpperCase()}`), GOOD_SHA);
});

test('the release notes checksum reaches the update the banner offers', async () => {
  const { request } = stub(200, [
    release('1.0.7', { body: `SHA-256 (both APK names, same file): ${GOOD_SHA}` }),
  ]);
  const checker = createUpdateChecker({ request, store: null, now: () => T0 });
  const result = await checker.check('1.0.6');

  assert.equal(result.status, 'update');
  assert.equal(result.update?.sha256, GOOD_SHA);
});

test('a banner outcome maps to the right message and state', () => {
  assert.deepEqual(outcomeMessage({ state: 'opened-installer' }), {
    state: 'idle',
    message: 'Finish the install in the Android prompt.',
  });
  const permission = outcomeMessage({ state: 'needs-permission' });
  assert.equal(permission.state, 'needs-permission');
  assert.match(permission.message, /Allow from this source/);
  assert.match(permission.message, /tap Install/);
  assert.deepEqual(outcomeMessage({ state: 'downloaded' }), {
    state: 'idle',
    message: 'Tap Install to finish.',
  });
  assert.deepEqual(outcomeMessage({ state: 'rejected', message: 'nope' }), {
    state: 'error',
    message: 'nope',
  });
});
