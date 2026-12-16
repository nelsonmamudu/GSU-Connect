// Guards the release pipeline and the store listing, so neither can rot quietly.
//
// What is worth pinning: the Play version has one source of truth, the upload key
// is read from a git-ignored file rather than hard-coded, the release script does
// not build an unsigned bundle, the store copy still fits Play's character
// limits, and the app re-registers a rotated push token instead of going silent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (relative) => readFileSync(path.join(ROOT, relative), 'utf8');

test('the Play version has one source and a valid value', () => {
  const version = read('android/version.properties');
  const code = Number((version.match(/^VERSION_CODE=(\d+)$/m) || [])[1]);
  const name = (version.match(/^VERSION_NAME=(.+)$/m) || [])[1]?.trim() ?? '';

  assert.ok(Number.isInteger(code) && code >= 1, 'VERSION_CODE must be a positive integer');
  assert.match(name, /^\d+\.\d+\.\d+$/, 'VERSION_NAME should look like 1.0.0');

  const gradle = read('android/app/build.gradle');
  assert.match(gradle, /file\('\.\.\/version\.properties'\)/, 'Gradle must read the shared version file');
  assert.match(gradle, /versionCode appVersionCode/, 'Gradle must use the shared versionCode');
  assert.match(gradle, /versionName appVersionName/, 'Gradle must use the shared versionName');
  // The old hard-coded pair would silently override the file.
  assert.doesNotMatch(gradle, /versionCode 1\b/, 'a literal versionCode must not remain');
});

test('the upload key comes from a git-ignored file, never from the repo', () => {
  const gradle = read('android/app/build.gradle');
  assert.match(gradle, /file\('\.\.\/keystore\.properties'\)/);
  assert.match(gradle, /if \(hasKeystore\) \{[\s\S]*signingConfig signingConfigs\.release/,
    'the release build must only be signed when the key file exists');

  const example = read('android/keystore.properties.example');
  for (const key of ['storeFile', 'storePassword', 'keyAlias', 'keyPassword']) {
    assert.match(example, new RegExp(`^${key}=`, 'm'), `${key} must be in the example`);
  }

  const ignore = read('.gitignore');
  assert.match(ignore, /^android\/keystore\.properties$/m, 'the real key file must be ignored');
  assert.match(ignore, /^!android\/keystore\.properties\.example$/m, 'the example must stay committed');

  // The private key itself must never be tracked anywhere.
  assert.equal(existsSync(path.join(ROOT, 'android/keystore.properties')), false,
    'android/keystore.properties should not exist in the repository');
});

test('the release script refuses to build without the upload key', () => {
  const script = read('scripts/android-release.mjs');
  assert.match(script, /bundleRelease/, 'it must build the AAB, not an APK');
  assert.match(script, /check:budget/, 'the release must respect the bundle budget');
  assert.match(script, /cap', 'sync', 'android'/, 'the web build must be synced first');

  // A dry run must plan the Gradle bundle step and produce nothing.
  const out = execFileSync(process.execPath, ['scripts/android-release.mjs', '--dry-run'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.match(out, /gradlew bundleRelease/);
  assert.match(out, /versionCode \d+/);

  const pkg = JSON.parse(read('package.json'));
  assert.match(pkg.scripts['android:aab'], /android-release\.mjs/);
  assert.match(pkg.scripts['android:sync'], /cap sync android/);
  assert.match(pkg.scripts['test:all'], /test:release/);
});

test('the publish step ships a versioned and a stable APK name', () => {
  // Two names, one file: the versioned asset is what a phone downloads, and
  // `gsu-connect.apk` is a permanent link to the newest build. A re-run must
  // only ever replace the alias, never the bytes under a published version.
  const workflow = read('.github/workflows/android-apk-release.yml');
  const publish = workflow.slice(workflow.indexOf('- name: Publish release'));

  assert.match(publish, /STABLE="gsu-connect\.apk"/);
  assert.match(publish, /gh release upload "\$TAG" "\$STABLE" --clobber/,
    'the stable alias must be the one replaced');
  assert.match(publish, /gh release create "\$TAG" "\$APK" "\$STABLE" "\$MANIFEST" --latest/,
    'a new tag must carry both names, the manifest, and claim Latest explicitly');
  assert.equal((publish.match(/gh release create/g) || []).length, 1,
    'exactly one create call, so --latest cannot be lost');
  // --latest is per release: `releases/latest/download/gsu-connect.apk` only
  // points at this build if this build is the release GitHub calls Latest.
  // 1.0.6 was published without it, so 1.0.7 must not inherit that.
  assert.doesNotMatch(publish, /--latest=false/);
  assert.doesNotMatch(publish, /gh release upload "\$TAG" "\$APK" --clobber/,
    'a versioned asset must not be clobbered');
  const commands = publish
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  assert.equal(
    commands.filter((line) => line.includes('--clobber')).length,
    1,
    'exactly one clobbered asset, on a command line'
  );
  // A re-run must not replace the bytes under an already-published version.
  assert.match(publish, /gh release view "\$TAG" --json assets/,
    'the existing assets are listed before uploading the versioned APK');
  assert.match(publish, /sha256sum/, 'the notes still pin the checksum');
});

test('the publish step ships an android-update.json manifest the app reads', () => {
  // A release download does not use GitHub's keyless API quota (60/hour per
  // address), so the app reads this manifest first and only falls back to the
  // releases API. The manifest must therefore be published on the same tag as
  // the APK, with the same SHA-256 the notes print.
  const workflow = read('.github/workflows/android-apk-release.yml');
  const publish = workflow.slice(workflow.indexOf('- name: Publish release'));

  assert.match(publish, /MANIFEST="android-update\.json"/);
  assert.match(publish, /python3/, 'the JSON is built with python3, so it is always valid');
  assert.match(publish, /json\.dump/, 'the manifest is written through the json module');
  for (const field of ['version', 'versionCode', 'url', 'sizeBytes', 'sha256', 'minVersion', 'notes', 'publishedAt']) {
    assert.match(publish, new RegExp(`"${field}"`), `the manifest must carry ${field}`);
  }
  assert.match(publish, /releases\/latest\/download\/\$\{STABLE\}/,
    'the manifest URL must be the permanent APK link');
  assert.match(publish, /"\$SHA"/, 'the manifest checksum is the one sha256sum computed');
  // The app reads /releases/latest/download/android-update.json, so the asset
  // must be on the release GitHub calls Latest.
  assert.match(publish, /gh release create "\$TAG" "\$APK" "\$STABLE" "\$MANIFEST" --latest/);
  assert.match(publish, /gh release upload "\$TAG" "\$MANIFEST"/,
    'a re-run must publish the manifest too');
});

test('the store copy fits Play limits and names the non-affiliation', () => {
  const doc = read('docs/play-store-listing.md');
  const field = (marker) => {
    const start = doc.indexOf(marker);
    assert.notEqual(start, -1, `${marker} is missing`);
    const open = doc.indexOf('```', start) + 3;
    const close = doc.indexOf('```', open);
    assert.ok(close > open, `${marker} has no fenced block`);
    return doc.slice(open, close).trim();
  };

  const title = field('<!-- play:title -->');
  const short = field('<!-- play:short -->');
  const full = field('<!-- play:full -->');

  assert.ok(title.length <= 30, `title is ${title.length} characters, Play allows 30`);
  assert.ok(short.length <= 80, `short description is ${short.length} characters, Play allows 80`);
  assert.ok(full.length <= 4000, `full description is ${full.length} characters, Play allows 4000`);
  assert.ok(full.length > 400, 'the full description should say something');

  assert.match(full, /not endorsed by, Gombe State University/,
    'Play requires the non-affiliation statement in the listing');
  assert.match(full, /support@gsuconnect\.com/);
  assert.match(doc, /play-data-safety\.md/, 'the listing must point at the Data safety answers');
});

test('the push switch-on has every step it needs', () => {
  const guide = read('docs/push-go-live.md');
  for (const key of [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
    'VITE_FIREBASE_VAPID_KEY',
  ]) {
    assert.match(guide, new RegExp(key), `${key} must be named in the guide`);
  }
  assert.match(guide, /redeploy|new deployment/i, 'the guide must say values are baked at build time');
  assert.match(guide, /FIREBASE_SERVICE_ACCOUNT/);
  assert.match(guide, /PUSH_FUNCTION_TOKEN/);

  // A CLI deploy must not put a JWT requirement in front of a caller that has no
  // JWT: the database calls push-send with the shared token.
  const config = read('supabase/config.toml');
  assert.match(config, /\[functions\.push-send\]\nverify_jwt = false/,
    'push-send must be pinned to verify_jwt = false, or every push is rejected');
  assert.match(guide, /--no-verify-jwt/);

  const sql = read('supabase/ops/push_vault_secrets.sql');
  assert.match(sql, /push_function_url/);
  assert.match(sql, /push_function_token/);
  assert.match(sql, /vault\.create_secret/);
});

test('a device re-registers when FCM rotates its token', () => {
  const lib = read('src/lib/push.ts');
  assert.match(lib, /export async function syncExistingPushToken/);

  const callers = ['src/components/NotificationCentre.tsx', 'src/App.tsx']
    .filter((file) => existsSync(path.join(ROOT, file)))
    .map((file) => read(file))
    .join('\n');
  assert.match(callers, /syncExistingPushToken\(\)/,
    'nothing calls it, so a returning phone would quietly stop receiving');

  // The registration still has to be the FCM token, not a made-up one.
  assert.match(lib, /api\.getToken\(fcm/);
  assert.match(lib, /registerPushDevice\(token, 'web'\)/);
});

test('Android XML resources are well-formed (no "--" inside comments)', async () => {
  // The resource merger rejects `--` inside <!-- --> comments, which fails
  // assembleRelease (1.0.5 broke on a "Matches --bg" note in app_colors.xml).
  const { readdirSync, statSync } = await import('node:fs');
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      return statSync(full).isDirectory() ? walk(full) : full.endsWith('.xml') ? [full] : [];
    });
  const files = walk(path.join(ROOT, 'android/app/src/main'));
  assert.ok(files.length > 0, 'expected Android XML resources');
  for (const file of files) {
    const xml = readFileSync(file, 'utf8');
    for (const [, body] of xml.matchAll(/<!--([\s\S]*?)-->/g)) {
      assert.ok(
        !body.includes('--') && !body.endsWith('-'),
        `${path.relative(ROOT, file)}: XML comments may not contain "--"`,
      );
    }
  }
});
