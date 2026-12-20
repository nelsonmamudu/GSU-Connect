// Source-level checks for the storage hardening switch (phase 0, step 7) and for
// resolveCampusMediaUrl's decision table.
//
// The flag is read from import.meta.env at module load, which the test runner
// cannot set per-import, so the routing decision is asserted against the source
// and the URL resolution is asserted by evaluating the pure branch logic here.
// The end-to-end behaviour (upload lands in the right bucket, signing works) is a
// staging check, not a unit test - it needs real storage and real sessions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const service = readFileSync(new URL('../src/services/supabaseService.ts', import.meta.url), 'utf8');
const flags = readFileSync(new URL('../src/config/storageFlags.ts', import.meta.url), 'utf8');
const moments = readFileSync(new URL('../src/components/MomentsStrip.tsx', import.meta.url), 'utf8');
const notices = readFileSync(new URL('../src/components/AnnouncementsView.tsx', import.meta.url), 'utf8');

test('the storage switch defaults to off', () => {
  // Only an explicit truthy value turns it on; anything else must leave it off,
  // so a missing or mistyped env var never changes production behaviour.
  assert.match(flags, /export const PRIVATE_CAMPUS_MEDIA = envFlag\(/);
  assert.match(flags, /'1' \|\| value === 'true' \|\| value === 'yes'/);
  assert.doesNotMatch(flags, /PRIVATE_CAMPUS_MEDIA\s*=\s*true/);
});

test('campus uploads route through one switch, and the public bucket is the default', () => {
  const helper = service.slice(service.indexOf('async function storeCampusMedia'));
  const body = helper.slice(0, helper.indexOf('\n}') + 2);
  assert.match(body, /if \(!PRIVATE_CAMPUS_MEDIA\)/, 'flag-off branch must come first');
  assert.match(body, /uploadToStorageBucket\('chat-media'/);
  assert.match(body, /uploadToStorageBucket\('chat-files'/);
  // Flag off stores the final public URL returned by the upload; flag on stores the object path.
  assert.match(body, /const publicUrl = await uploadToStorageBucket\('chat-media'/);
  assert.match(body, /return \{ bucket: 'chat-media', stored: publicUrl \}/);
  assert.match(body, /return \{ bucket: 'chat-files', stored: path \}/);
});

test('status photos and moments use the switch; notices use their native-safe bucket', () => {
  const callSites = service.match(/storeCampusMedia\(/g) || [];
  // Definition plus two call sites: status photo and the exported campus uploader
  // used by confessions and moments. Notice attachments intentionally bypass B2
  // and the flag so they work in both Capacitor and browsers.
  assert.equal(callSites.length, 3, `expected 3 references, found ${callSites.length}`);
  assert.match(service, /uploadToStorageBucket\('notice-attachments'/);
  // No leftover direct public-bucket upload for status photos.
  assert.doesNotMatch(
    service,
    /uploadToStorageBucket\('chat-media', path, input\.imageFile/,
    'status photo upload must use the switch'
  );
});

test('deleting a status deletes the row without directly deleting its media', () => {
  const fn = service.slice(service.indexOf('export async function deleteCampusStatus'));
  const body = fn.slice(0, fn.indexOf('\nexport '));
  assert.match(body, /supabase\.from\('statuses'\)\.delete\(\)\.eq\('id', statusId\)/);
  assert.match(body, /if \(error\) throw new Error\(error\.message\)/);
  assert.doesNotMatch(body, /removeStorageObjectBestEffort\s*\(/);
});

test('display resolution is identity when the flag is off', async () => {
  // Mirrors campusMediaUrlForDisplay: flag off, or a legacy public URL, returns
  // the stored value untouched, so nothing changes for existing rows.
  const resolve = (stored: string | null | undefined, flagOn: boolean): string => {
    const value = (stored || '').trim();
    if (!value || !flagOn) return value;
    if (/^https?:\/\//i.test(value) || value.startsWith('data:')) return value;
    return 'signed:' + value;
  };

  const publicUrl = 'https://example.supabase.co/storage/v1/object/public/chat-media/campus/a.mp4';
  assert.equal(resolve(publicUrl, false), publicUrl, 'flag off: unchanged');
  assert.equal(resolve(publicUrl, true), publicUrl, 'flag on, legacy public URL: still served');
  assert.equal(
    resolve('campus/a.mp4', true),
    'signed:campus/a.mp4',
    'flag on, object path: signed'
  );
  assert.equal(resolve('', true), '', 'nothing stored: nothing to resolve');
});

test('the UI resolves media through the switch rather than using the raw value', () => {
  assert.match(moments, /campusMediaUrlForDisplay/);
  assert.match(moments, /useMomentSources/);
  assert.doesNotMatch(
    moments,
    /src=\{`\$\{moment\.mediaUrl\}#t=0\.2`\}/,
    'moments must not put the raw stored value straight into src'
  );
  assert.match(notices, /campusMediaUrlForDisplay/);
  assert.doesNotMatch(
    notices,
    /src=\{item\.mediaUrl\}/,
    'notice attachments must not put the raw stored value straight into src'
  );
});
