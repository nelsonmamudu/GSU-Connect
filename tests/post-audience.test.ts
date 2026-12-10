import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/**
 * A narrowed post audience is a confidentiality decision, so it has to be
 * enforced by the database. strix-security found (CWE-602) that "My dept" was
 * stored inside the post's content envelope and checked only by the feed, which
 * left search, ?post= links and a plain REST select readable campus-wide.
 *
 * These pin the two halves of the fix: the audience has a column a policy can
 * filter on, and the read policy actually applies it.
 */
const migrations = readdirSync(new URL('../supabase/migrations', import.meta.url))
  .filter((f) => f.endsWith('.sql'))
  .map((f) => readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8'))
  .join('\n');

const service = readFileSync(
  new URL('../src/services/supabaseService.ts', import.meta.url),
  'utf8',
);
const view = readFileSync(
  new URL('../src/components/ConfessionsView.tsx', import.meta.url),
  'utf8',
);

test('the audience is a real column, so a policy can filter on it', () => {
  assert.match(migrations, /add column if not exists audience text/i);
  assert.match(migrations, /confessions_audience_check/i, 'only known values may be stored');
});

test('the most recent confessions read policy checks the audience', () => {
  const policies = [...migrations.matchAll(/create policy "confessions read"[\s\S]{0,1200}?\);/g)];
  assert.ok(policies.length > 0, 'a read policy must exist');
  const latest = policies[policies.length - 1][0];
  assert.match(latest, /audience = 'everyone'/, 'the default audience passes');
  assert.match(latest, /audience in \('dept', 'class'\)/, 'narrowed posts take the department test');
  assert.match(latest, /author_department/, 'the test compares the author’s department');
});

test('the insert writes the column, not just the envelope', () => {
  const start = service.indexOf('export async function createConfession');
  const body = service.slice(start, service.indexOf('\n}\n', start));
  assert.match(body, /\n\s+audience,/, 'the row must carry the audience in its own column');
});

test('the composer does not promise campus-wide secrecy', () => {
  // 'class' shares the department scope in the read policy, so the copy must
  // not claim the post is hidden from the rest of campus.
  assert.doesNotMatch(
    view,
    /hidden from the rest of campus/,
    'the promise must match what the database enforces',
  );
});
