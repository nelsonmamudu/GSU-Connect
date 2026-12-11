import test from 'node:test';
import assert from 'node:assert/strict';
import { auditTypeInSource, scanWorkspaceForTypeUsage } from '../scripts/check-type-usage.mjs';
import { auditEmojiInSource, scanWorkspaceForEmojiUsage } from '../scripts/check-emoji-usage.mjs';

test('check:type passes on current workspace', () => {
  assert.deepEqual(scanWorkspaceForTypeUsage(), []);
});

test('check:type rejects unapproved font-serif and italic, and accepts valid type-allow markers', () => {
  const disallowedSerif = auditTypeInSource(
    'src/components/Sample.tsx',
    '<p className="font-serif text-lg">Empty day</p>',
  );
  assert.equal(disallowedSerif.length, 1);
  assert.match(disallowedSerif[0], /font-serif without/);

  const disallowedItalic = auditTypeInSource(
    'src/components/Sample.tsx',
    '<p className="text-sm italic text-ink-2">Edited</p>',
  );
  assert.equal(disallowedItalic.length, 1);
  assert.match(disallowedItalic[0], /italic utility/);

  const disallowedCssItalic = auditTypeInSource(
    'src/index.css',
    '.quote { font-style: italic; }',
  );
  assert.equal(disallowedCssItalic.length, 1);

  const allowedFontFaceItalic = auditTypeInSource(
    'src/styles/tokens.css',
    '@font-face {\n  font-family: "Newsreader";\n  font-style: italic;\n  src: url("/fonts/newsreader-latin-wght-italic.woff2") format("woff2");\n}',
  );
  assert.deepEqual(allowedFontFaceItalic, []);

  const allowedNotice = auditTypeInSource(
    'src/components/Notice.tsx',
    '{/* type-allow: official-notice-headline */}\n<h2 className="font-serif text-xl">{title}</h2>',
  );
  assert.deepEqual(allowedNotice, []);

  const allowedWhisper = auditTypeInSource(
    'src/components/Whisper.tsx',
    '/* type-allow: whisper-quote */\n<p className="font-serif text-xl">{quote}</p>',
  );
  assert.deepEqual(allowedWhisper, []);

  const bogusAllow = auditTypeInSource(
    'src/components/Fake.tsx',
    '{/* type-allow: random-reason */}\n<p className="font-serif">Nope</p>',
  );
  assert.equal(bogusAllow.length, 1);
});

test('literal Campus free-day serif/italic exception cannot escape its component and marker', () => {
  const source='{/* type-allow: prototype-campus-empty */}\n<p className="font-serif text-[22px] italic leading-tight text-ink">A free day.</p>';
  assert.deepEqual(auditTypeInSource('src/components/CampusView.tsx',source),[]);
  assert.equal(auditTypeInSource('src/components/Sample.tsx',source).length,2);
  assert.equal(auditTypeInSource('src/components/CampusView.tsx',source.split('\n')[1]).length,2);
});

test('check:emoji passes on current workspace', () => {
  assert.deepEqual(scanWorkspaceForEmojiUsage(), []);
});

test('check:emoji rejects literal and escaped emoji in code, ignores comments, and honours emoji-allow', () => {
  const disallowedLiteral = auditEmojiInSource(
    'src/components/Empty.tsx',
    '<p>All caught up 🎓</p>',
  );
  assert.equal(disallowedLiteral.length, 1);

  const disallowedEscaped = auditEmojiInSource(
    'src/components/Empty.tsx',
    'const cap = "\\u{1F393}";',
  );
  assert.equal(disallowedEscaped.length, 1);

  const disallowedSurrogate = auditEmojiInSource(
    'src/components/Empty.tsx',
    'const cap = "\\uD83C\\uDF93";',
  );
  assert.equal(disallowedSurrogate.length, 1);

  const ignoredInComments = auditEmojiInSource(
    'src/components/feed/PostActionsBar.tsx',
    '/** 💬 replies · 🔁 repost · ❤️ like */\nexport const x = 1;',
  );
  assert.deepEqual(ignoredInComments, []);

  const allowedReaction = auditEmojiInSource(
    'src/types.ts',
    "// emoji-allow: user-content\n{ emoji: '👍', label: 'Thumbs up' }",
  );
  assert.deepEqual(allowedReaction, []);
});
