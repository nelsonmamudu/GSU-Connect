import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { emojiKeyToHex, notoEmojiLottieUrl } from '../src/lib/notoEmoji';

const root = path.resolve(import.meta.dirname, '..');
const assetsRoot = path.join(root, 'src/assets/emoji');
const manifest = readFileSync(path.join(root, 'src/lib/emojiManifest.ts'), 'utf8');

test('curated Noto emoji catalog contains 126 bundled first-frame SVGs with no Fluent assets', () => {
  const files = readdirSync(assetsRoot);
  assert.equal(files.filter((name) => name.endsWith('.svg')).length, 126);
  for (const name of files) {
    assert.ok(name.endsWith('.svg'), `unexpected directory or file in emoji assets: ${name}`);
  }
  const manifestEntries = [...manifest.matchAll(/file: "([^"]+\.svg)"/g)].map((match) => match[1]);
  assert.equal(manifestEntries.length, 126);
  assert.equal(new Set(manifestEntries).size, 126);
  for (const relative of manifestEntries) {
    assert.match(relative, /^[0-9a-f]+(?:_[0-9a-f]+)*\.svg$/, relative);
    const full = path.join(assetsRoot, relative);
    assert.ok(statSync(full).isFile(), `missing Noto first frame: ${relative}`);
    const svg = readFileSync(full, 'utf8');
    assert.match(svg, /<svg\b/i, `not an SVG: ${relative}`);
  }
  const manifestKeys = [...manifest.matchAll(/^\s+\['((?:\\u\{[0-9A-Fa-f]+\})+)'\]: \{/gm)].map((m) => m[1]);
  assert.equal(manifestKeys.length, 126);
  for (const key of manifestKeys) {
    const unicodeKey = key.replace(/\\u\{([0-9A-Fa-f]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
    assert.ok(
      manifestEntries.includes(`${emojiKeyToHex(unicodeKey)}.svg`),
      `manifest key ${key} has no matching ${emojiKeyToHex(unicodeKey)}.svg`,
    );
  }
});

test('Noto emoji credit replaces the Fluent notice and is shown in About', () => {
  const notice = readFileSync(path.join(root, 'THIRD_PARTY_NOTICES'), 'utf8');
  assert.match(notice, /Animated Noto Emoji by Google, CC BY 4\.0/);
  assert.match(notice, /CC BY 4\.0/);
  assert.match(notice, /creativecommons\.org\/licenses\/by\/4\.0/);
  assert.doesNotMatch(notice, /Fluent|Microsoft|MIT License/);
  const settings = readFileSync(path.join(root, 'src/components/SettingsView.tsx'), 'utf8');
  const about = settings.slice(settings.indexOf("page === 'about'"), settings.indexOf('return (', settings.indexOf("page === 'about'")));
  assert.match(about, /Animated Noto Emoji by Google/);
  assert.match(about, /CC BY 4\.0/);
});

test('no Fluent code, style, asset or doc references remain', () => {
  const offenders: string[] = [];
  function walk(dir: string) {
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name === '.git' || name === 'dist') continue;
      const full = path.join(dir, name);
      if (path.relative(root, full) === 'tests/noto-emoji.test.ts') continue;
      const stat = statSync(full);
      if (stat.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.(?:ts|tsx|js|jsx|mjs|cjs|css|html|json|md|svg)$/.test(name)) continue;
      if (/\bfluent\b/i.test(readFileSync(full, 'utf8'))) {
        offenders.push(path.relative(root, full));
      }
    }
  }
  for (const entry of ['src', 'docs', 'README.md', 'THIRD_PARTY_NOTICES', 'tests', 'landing']) {
    const full = path.join(root, entry);
    try {
      if (statSync(full).isDirectory()) walk(full);
      else if (/\bfluent\b/i.test(readFileSync(full, 'utf8'))) offenders.push(entry);
    } catch {
      // optional directory
    }
  }
  assert.deepEqual(offenders, []);
});

test('quick reactions retain the six established Unicode storage keys and use bundled Noto first frames', () => {
  const types = readFileSync(path.join(root, 'src/types.ts'), 'utf8');
  const quickMap = readFileSync(path.join(root, 'src/lib/reactionEmojiAssets.ts'), 'utf8');
  const reactionBlock = types.match(/export const MESSAGE_REACTIONS = \[([\s\S]*?)\] as const;/)?.[1] ?? '';
  assert.equal((reactionBlock.match(/emoji:/g) ?? []).length, 6);
  for (const codePoint of ['1F44D', '2764', 'FE0F', '1F602', '1F62E', '1F64F', '1F525']) {
    assert.ok(reactionBlock.includes(`\\u{${codePoint}}`), `missing stored codepoint ${codePoint}`);
    assert.ok(quickMap.includes(`\\u{${codePoint}}`), `missing asset map codepoint ${codePoint}`);
  }
  assert.match(quickMap, /\?url/);
  assert.match(quickMap, /1f44d\.svg/);
  assert.doesNotMatch(quickMap, /Color|Fluent/);
});

test('Noto animation loads lazily from fonts.gstatic.com and CSP allows that host', () => {
  const helper = readFileSync(path.join(root, 'src/lib/notoEmoji.ts'), 'utf8');
  const component = readFileSync(path.join(root, 'src/components/chats/NotoEmoji.tsx'), 'utf8');
  const picker = readFileSync(path.join(root, 'src/components/chats/EmojiPickerSheet.tsx'), 'utf8');
  const vercel = readFileSync(path.join(root, 'vercel.json'), 'utf8');
  assert.equal(
    notoEmojiLottieUrl(String.fromCodePoint(0x2764, 0xfe0f)),
    'https://fonts.gstatic.com/s/e/notoemoji/latest/2764_fe0f/lottie.json',
  );
  assert.equal(
    notoEmojiLottieUrl(String.fromCodePoint(0x1f44d)),
    'https://fonts.gstatic.com/s/e/notoemoji/latest/1f44d/lottie.json',
  );
  assert.match(helper, /import\('lottie-web\/build\/player\/lottie_light\.min\.js'\)/);
  assert.match(helper, /fonts\.gstatic\.com\/s\/e\/notoemoji\/latest/);
  assert.match(component, /loadNotoEmojiLottie/);
  assert.match(component, /shouldReduceMotion\(\)/);
  assert.match(component, /IntersectionObserver/);
  assert.match(picker, /mode="loop"/);
  const csp = JSON.parse(vercel).headers[0].headers.find(
    (header: { key: string; value: string }) => header.key === 'Content-Security-Policy',
  );
  assert.ok(csp, 'CSP header missing');
  assert.match(csp.value, /connect-src[^;]*https:\/\/fonts\.gstatic\.com/);
});

test('Profile Yours has no Posts row or next-badge prompt', () => {
  const profile = readFileSync(path.join(root, 'src/components/ProfileView.tsx'), 'utf8');
  const yours = profile.match(/<section aria-label="Yours">([\s\S]*?)<\/section>/)?.[1] ?? '';
  assert.doesNotMatch(yours, /title="Posts"/);
  assert.doesNotMatch(profile, /nextBadge|Next:/);
  for (const label of ['Saved', 'My Moments', 'My files', 'Study streak']) assert.ok(yours.includes(label));
});
