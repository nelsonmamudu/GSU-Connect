import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * Forwarding has one rule that is easy to break silently: the credit has to
 * survive the database round trip. Chat rows are stored either as plain text or
 * as a JSON envelope, and only the envelope can carry `isForwarded` — so the
 * insert must take the envelope path even though the message is only text.
 *
 * This is pinned against the source because the helper is module-private and
 * the consequence of regression is invisible in the UI: the bubble simply
 * renders as if the student had typed someone else's words themselves.
 */
const source = readFileSync(new URL('../src/services/supabaseService.ts', import.meta.url), 'utf8');

function usePlainBody(): string {
  const start = source.indexOf('const usePlain =');
  assert.ok(start > 0, 'the plain-text decision must still exist to be checked');
  return source.slice(start, source.indexOf(';', source.indexOf('needsEnvelope', start)));
}

test('a forwarded message is never stored as bare text', () => {
  const body = usePlainBody();
  assert.match(
    body,
    /!needsEnvelope/,
    'without this the forward loses its credit and reads as the sender’s own words',
  );
});

test('the envelope form is required by forward metadata', () => {
  const start = source.indexOf('const needsEnvelope =');
  assert.ok(start > 0);
  const body = source.slice(start, source.indexOf(';', start));
  assert.match(body, /isForwarded/);
  assert.match(body, /forwardedFromName/);
});

test('forwarding writes the original author, not the forwarder', () => {
  const start = source.indexOf('export async function forwardMessage');
  assert.ok(start > 0, 'forwardMessage must exist');
  const body = source.slice(start, source.indexOf('\n}\n', start));
  assert.match(body, /isForwarded: true/);
  assert.match(body, /original\.senderName/, 'the credit is the original author');
  assert.doesNotMatch(
    body,
    /senderName: clampStr\(sender\.fullName[^)]*\),\s*forwardedFromName: clampStr\(sender\.fullName/,
    'the forwarded credit must not be the forwarding user',
  );
});

test('a forward cannot be edited into something else', () => {
  // `canEdit` gates the Edit row; the sheet must not offer Forward on a message
  // that is still sending, or the target chat can receive a duplicate.
  const sheet = readFileSync(
    new URL('../src/components/chats/MessageActionSheets.tsx', import.meta.url),
    'utf8',
  );
  const start = sheet.indexOf("key: 'forward'");
  assert.ok(start > 0, 'the Forward row must exist');
  const before = sheet.slice(Math.max(0, start - 400), start);
  assert.match(before, /!pendingMessageIds\.has\(msg\.id\)/, 'a pending message is not forwardable');
  assert.match(before, /msg\.text/, 'only text can travel without its media');
});
