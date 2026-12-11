import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Every custom modal built on `.scrim` / `.scrim-soft` (instead of <GlassSheet>)
 * must expose dialog semantics: role="dialog" | "alertdialog", aria-modal="true",
 * and an accessible name (aria-labelledby or aria-label). Without role="dialog",
 * screen readers stay on the background page and focus/Escape helpers miss it.
 */

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (full.endsWith('.tsx')) out.push(full);
  }
  return out;
}

/** Extract top-level JSX opening elements (start tag through its closing `>`). */
function openingTags(source) {
  const cleaned = source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/^\s*\/\/.*$/gm, '');
  const tags = [];
  const re = /<div\b/g;
  let m;
  while ((m = re.exec(cleaned))) {
    let i = m.index;
    let depthBrace = 0;
    let quote = null;
    for (; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (quote) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch;
        continue;
      }
      if (ch === '{') depthBrace++;
      else if (ch === '}') depthBrace--;
      else if (ch === '>' && depthBrace === 0) break;
    }
    const line = cleaned.slice(0, m.index).split('\n').length;
    tags.push({ text: cleaned.slice(m.index, i + 1), line });
  }
  return tags;
}

describe('custom modal dialog semantics', () => {
  const files = walk('src/components');

  it('every scrim container exposes an accessible modal dialog', () => {
    const violations = [];
    let checked = 0;

    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      const tags = openingTags(src);
      for (let idx = 0; idx < tags.length; idx++) {
        const tag = tags[idx];
        const isScrim = /className=\{?["'`][^"'`]*\bscrim(?:-soft)?\b/.test(tag.text);
        if (!isScrim) continue;
        checked++;

        // Either the scrim itself carries role="dialog", or its inner sheet card
        // (the next <div ...> opening tag) does.
        const candidates = [tag, tags[idx + 1]].filter(Boolean);
        const dialog = candidates.find((c) =>
          /role=\{?["'](?:dialog|alertdialog)["']\}?/.test(c.text)
        );
        if (!dialog) {
          violations.push(`${file}:${tag.line} scrim has no role="dialog" / role="alertdialog" on it or its sheet card`);
          continue;
        }
        if (!/aria-modal=\{?["']true["']\}?/.test(dialog.text)) {
          violations.push(`${file}:${dialog.line} dialog is missing aria-modal="true"`);
        }
        if (!/aria-labelledby=(?:\{|["'])/.test(dialog.text) && !/aria-label=(?:\{|["'])/.test(dialog.text)) {
          violations.push(`${file}:${dialog.line} dialog has no accessible name (aria-labelledby / aria-label)`);
        }
      }
    }

    // Five attachment dialogs moved to the shared focus-managed GlassSheet.
    // Audit the remaining custom scrims; assert the replacements separately.
    assert.ok(checked >= 13, `expected to audit at least 13 remaining custom scrims, found ${checked}`);
    assert.deepEqual(violations, [], violations.join('\n'));
  });

  it('all five attachment dialogs use the shared named modal and no custom scrims', () => {
    const src = readFileSync('src/components/chats/ChatAttachmentModals.tsx', 'utf8');
    assert.equal((src.match(/<GlassSheet\b/g) || []).length, 5);
    assert.doesNotMatch(src, /className=["'][^"']*\bscrim(?:-soft)?\b/);
    for (const title of ['Create Group Poll', 'Send Photo', 'Send Document', 'Share Campus Event', 'Share GSU Contact']) {
      assert.ok(src.includes(`title="${title}"`), `missing shared named dialog: ${title}`);
    }
    const shared = readFileSync('src/components/ui/Glass.tsx', 'utf8');
    assert.match(shared, /role="dialog"/);
    assert.match(shared, /aria-modal="true"/);
    assert.match(shared, /useDialogFocus\(/);
  });

});
