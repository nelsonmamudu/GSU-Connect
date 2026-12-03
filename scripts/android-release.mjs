#!/usr/bin/env node
// Builds the Play upload bundle (AAB) from the same web build the site ships.
//
// The order matters and is the point of this script:
//   1. the version is bumped in android/version.properties (only with --bump),
//      so Play sees a versionCode it has never accepted;
//   2. the web build runs and must pass the bundle budget — a Play update is the
//      one build nobody can hot-fix, so it is the last place to ignore the budget;
//   3. `cap sync` copies dist/ and the plugin list into the Android project;
//   4. Gradle signs the bundle with the upload key in android/keystore.properties.
//
//   npm run android:aab                 build the current version
//   npm run android:aab -- --bump       bump versionCode, then build
//   npm run android:aab -- --bump --name 1.0.1
//   npm run android:aab -- --dry-run    print the plan, run nothing
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const VERSION_FILE = path.join(ROOT, 'android', 'version.properties');
const KEYSTORE_PROPS = path.join(ROOT, 'android', 'keystore.properties');
const AAB = path.join(
  ROOT,
  'android',
  'app',
  'build',
  'outputs',
  'bundle',
  'release',
  'app-release.aab'
);

export function parseVersion(text) {
  const code = Number((text.match(/^VERSION_CODE\s*=\s*(\d+)\s*$/m) || [])[1]);
  const name = ((text.match(/^VERSION_NAME\s*=\s*(.+)$/m) || [])[1] || '').trim();
  return { code, name };
}

export function formatVersion(code, name) {
  return [
    '# The Play version. Read by android/app/build.gradle; bumped by',
    '# scripts/android-release.mjs before every upload, because Play refuses a bundle',
    '# whose versionCode it has already accepted.',
    '#',
    '# VERSION_NAME is what students see in Play ("1.0.0" for the first submission).',
    '# VERSION_CODE must go up by at least one on every upload, forever.',
    `VERSION_CODE=${code}`,
    `VERSION_NAME=${name}`,
    '',
  ].join('\n');
}

function fail(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function flag(argv, name) {
  const index = argv.indexOf(name);
  if (index === -1) return undefined;
  const next = argv[index + 1];
  return next && !next.startsWith('--') ? next : true;
}

function run(command, args, cwd) {
  console.log(`\n→ ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

export function main(argv = process.argv.slice(2)) {
  const dryRun = Boolean(flag(argv, '--dry-run'));
  const bump = Boolean(flag(argv, '--bump'));
  const named = flag(argv, '--name');

  if (!existsSync(VERSION_FILE)) fail('android/version.properties is missing.');
  let { code, name } = parseVersion(readFileSync(VERSION_FILE, 'utf8'));
  if (!Number.isInteger(code) || code < 1) fail('VERSION_CODE in android/version.properties is not a number.');
  if (!name) fail('VERSION_NAME in android/version.properties is empty.');

  if (bump) {
    code += 1;
    if (typeof named === 'string') name = named;
  }

  console.log(`GSU Connect ${name} (versionCode ${code})${bump ? ' — bumped' : ''}`);
  if (bump && !dryRun) writeFileSync(VERSION_FILE, formatVersion(code, name), 'utf8');

  // Play cannot revoke an install, so an unsigned or mis-signed bundle must stop here
  // rather than at the upload screen. A dry run may still show the plan without the
  // key: that is how someone checks what the script will do before creating one.
  if (!existsSync(KEYSTORE_PROPS) && dryRun) {
    console.log('! android/keystore.properties is missing — a real build would stop here.');
  } else if (!existsSync(KEYSTORE_PROPS)) {
    fail(
      'android/keystore.properties is missing, so the bundle would be unsigned.\n' +
        '  Create the upload key once:  keytool -genkeypair -v -keystore ~/gsu-connect-upload.jks \\\n' +
        '      -alias upload -keyalg RSA -keysize 2048 -validity 10000\n' +
        '  Then copy android/keystore.properties.example to android/keystore.properties.\n' +
        '  See docs/play-release.md.'
    );
  }

  if (dryRun) {
    console.log('\nDry run — these are the commands it would run:');
    console.log('  npm run build');
    console.log('  npm run check:budget');
    console.log('  npx cap sync android');
    console.log('  ./gradlew bundleRelease   (in android/)');
    console.log(`\nWould produce: ${path.relative(ROOT, AAB)}`);
    return 0;
  }

  run('npm', ['run', 'build'], ROOT);
  // The budget is a release gate: a Play build is the one nobody can hot-fix.
  run('npm', ['run', 'check:budget'], ROOT);
  run('npx', ['cap', 'sync', 'android'], ROOT);
  run('./gradlew', ['bundleRelease'], path.join(ROOT, 'android'));

  if (!existsSync(AAB)) fail(`Gradle finished but ${path.relative(ROOT, AAB)} is not there.`);
  const bytes = statSync(AAB).size;
  const digest = createHash('sha256').update(readFileSync(AAB)).digest('hex');

  console.log('\n✓ Upload bundle ready');
  console.log(`  file        ${path.relative(ROOT, AAB)}`);
  console.log(`  version     ${name} (versionCode ${code})`);
  console.log(`  size        ${(bytes / 1024 / 1024).toFixed(1)} MB`);
  console.log(`  sha256      ${digest}`);
  console.log('\n  Upload it in Play Console → Testing → Internal testing → Create new release.');
  console.log('  The versionCode cannot be reused: the next upload needs --bump.\n');
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  process.exit(main());
}
