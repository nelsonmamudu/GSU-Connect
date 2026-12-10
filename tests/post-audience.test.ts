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

test('the audience rule itself compares departments on both sides', () => {
  // The rule now lives in one function rather than inline in a policy, so the
  // table and the SECURITY DEFINER RPCs share it. Its content still has to be
  // the department comparison.
  const start = migrations.indexOf('create or replace function public.can_read_confession');
  assert.ok(start > 0, 'the shared predicate must exist');
  const body = migrations.slice(start, migrations.indexOf('$function$;', start));
  assert.match(body, /audience = 'everyone'/, 'the default audience passes');
  assert.match(body, /audience in \('dept', 'class'\)/, 'narrowed posts take the department test');
  assert.match(body, /author_department/, 'the test compares the author’s department');
  assert.match(body, /p\.department/, 'and the reader’s department');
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

/**
 * Second round, same feature. strix-security found the audience was enforced on
 * the confessions *table policy* only — but the poll and reply RPCs are
 * SECURITY DEFINER, so they never evaluate a row policy. A student in another
 * department could still read a narrowed post's poll tallies, vote in it, and
 * read its whole reply thread.
 *
 * The fix is a single shared predicate, so the table and the functions cannot
 * disagree. These pin that the functions actually call it.
 */
const rpcMigration = migrations.slice(migrations.indexOf('can_read_confession'));

test('one shared predicate decides who may read a post', () => {
  assert.match(migrations, /create or replace function public\.can_read_confession/);
  // The table policy delegates rather than repeating the rule.
  const policies = [...migrations.matchAll(/create policy "confessions read"[\s\S]{0,400}?\);/g)];
  const latest = policies[policies.length - 1][0];
  assert.match(latest, /can_read_confession\(id\)/, 'the policy must delegate to the shared predicate');
});

test('poll tallies and voting both apply the predicate', () => {
  const results = rpcMigration.slice(
    rpcMigration.indexOf('phase1_private.get_post_poll_results'),
    rpcMigration.indexOf('phase1_private.vote_on_post_poll'),
  );
  assert.match(results, /can_read_confession\(v\.post_id\)/, 'tallies must be filtered');

  const vote = rpcMigration.slice(
    rpcMigration.indexOf('phase1_private.vote_on_post_poll'),
    rpcMigration.indexOf('public.post_reply_counts'),
  );
  assert.match(vote, /can_read_confession\(c\.id\)/, 'voting must resolve visibility');
  assert.match(vote, /'That poll is no longer available'/, 'refusal must not confirm existence');
});

test('reply counts, threads and the reply gate all apply the predicate', () => {
  assert.match(rpcMigration, /post_reply_counts[\s\S]{0,700}?can_read_confession\(c\.post_id\)/);
  assert.match(rpcMigration, /list_post_replies[\s\S]{0,1400}?can_read_confession\(p_post\)/);
  assert.match(
    rpcMigration,
    /named_reply_post[\s\S]{0,600}?can_read_confession\(c\.id\)/,
    'the reply insert gate must apply the audience too',
  );
});

test('recent searches are per-account and cleared at sign-out', () => {
  const search = readFileSync(
    new URL('../src/components/SearchScreen.tsx', import.meta.url),
    'utf8',
  );
  const auth = readFileSync(
    new URL('../src/services/authService.ts', import.meta.url),
    'utf8',
  );
  assert.match(search, /gsu_search_recent_\$\{uid\}/, 'the key must carry the account');
  assert.doesNotMatch(search, /localStorage\.setItem\('gsu_search_recent_v1'/, 'no device-wide writer');
  assert.match(auth, /k\.startsWith\('gsu_search_recent_'\)/, 'sign-out must drop the history');
  assert.match(auth, /k === 'gsu_search_recent_v1'/, 'the legacy key must be cleaned up too');
});
