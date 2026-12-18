import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
const assetsRoot = path.join(root, 'src/assets/emoji');
const manifest = readFileSync(path.join(root, 'src/lib/emojiManifest.ts'), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

test('curated Fluent emoji catalog contains only bundled Color SVGs and keeps MIT notice', () => {
  const svgFiles = walk(assetsRoot).filter((file) => file.endsWith('.svg'));
  const manifestFiles = [...manifest.matchAll(/file: "([^"]+\.svg)"/g)].map((match) => match[1]);
  assert.equal(svgFiles.length, 126);
  assert.equal(manifestFiles.length, 126);
  assert.equal(new Set(manifestFiles).size, 126);
  for (const relative of manifestFiles) {
    assert.ok(relative.includes('/Color/'), `expected Color-style SVG: ${relative}`);
    assert.ok(relative.endsWith('_color.svg') || relative.endsWith('_color_default.svg'), relative);
    assert.ok(svgFiles.includes(path.join(assetsRoot, relative)), `missing SVG: ${relative}`);
  }
  const notice = readFileSync(path.join(root, 'THIRD_PARTY_NOTICES'), 'utf8');
  assert.match(notice, /MIT License/);
  assert.match(notice, /Copyright \(c\) Microsoft Corporation\./);
  assert.match(notice, /covers the copied Color-style SVGs in src\/assets\/emoji\//);
});

test('quick reactions retain the six established Unicode storage keys and use Fluent asset URLs', () => {
  const types = readFileSync(path.join(root, 'src/types.ts'), 'utf8');
  const quickMap = readFileSync(path.join(root, 'src/lib/reactionEmojiAssets.ts'), 'utf8');
  const reactionBlock = types.match(/export const MESSAGE_REACTIONS = \[([\s\S]*?)\] as const;/)?.[1] ?? '';
  assert.equal((reactionBlock.match(/emoji:/g) ?? []).length, 6);
  for (const codePoint of ['1F44D', '2764', 'FE0F', '1F602', '1F62E', '1F64F', '1F525']) {
    assert.ok(reactionBlock.includes(`\\u{${codePoint}}`), `missing stored codepoint ${codePoint}`);
    assert.ok(quickMap.includes(`\\u{${codePoint}}`), `missing asset map codepoint ${codePoint}`);
  }
  assert.match(quickMap, /\?url/);
});

test('Profile Yours has no Posts row or next-badge prompt', () => {
  const profile = readFileSync(path.join(root, 'src/components/ProfileView.tsx'), 'utf8');
  const yours = profile.match(/<section aria-label="Yours">([\s\S]*?)<\/section>/)?.[1] ?? '';
  assert.doesNotMatch(yours, /title="Posts"/);
  assert.doesNotMatch(profile, /nextBadge|Next:/);
  for (const label of ['Saved', 'My Moments', 'My files', 'Study streak']) assert.ok(yours.includes(label));
});
