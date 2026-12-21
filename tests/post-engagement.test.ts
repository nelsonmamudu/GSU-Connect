import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatCompactCount } from '../src/lib/postEngagement';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('formatCompactCount stays plain for reaction totals', () => {
  assert.equal(formatCompactCount(0), '0');
  assert.equal(formatCompactCount(7), '7');
  assert.equal(formatCompactCount(999), '999');
  assert.equal(formatCompactCount(1000), '1k');
  assert.equal(formatCompactCount(1500), '1.5k');
  assert.equal(formatCompactCount(-3), '0');
});

test('20261318 keeps saved posts, reactions and mutes owner-only', () => {
  const sql = read('supabase/migrations/20261318_saved_posts_reactions_mutes.sql');
  for (const table of ['saved_posts', 'post_reactions', 'muted_users']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${table} \\(`));
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security;`));
    assert.match(sql, new RegExp(`revoke all on public\\.${table} from public, anon;`));
  }
  // No select-all policy: every policy pins user_id to the signed-in account.
  assert.match(sql, /using \(user_id = \(select auth\.uid\(\)\)\)/);
  assert.match(sql, /check \(user_id = \(select auth\.uid\(\)\)\)/);
  assert.match(sql, /constraint muted_users_not_self check \(user_id <> muted_user_id\)/);
  // Mute folds into the one visibility predicate every Pulse reader calls.
  assert.match(sql, /from public\.muted_users m\s+where m\.user_id = \(select auth\.uid\(\)\)\s+and m\.muted_user_id = c\.author_id/);
  // Comment readers drop a muted person's comments too.
  assert.match(sql, /create or replace function public\.list_post_replies\(p_post uuid\)/);
  assert.match(sql, /create or replace function public\.post_reply_counts\(p_posts uuid\[\]\)/);
});

test('20261318 reaction counts expose numbers only for readable posts', () => {
  const sql = read('supabase/migrations/20261318_saved_posts_reactions_mutes.sql');
  const countsFn = sql.slice(sql.indexOf('create or replace function public.post_reaction_counts'));
  const end = countsFn.indexOf('revoke all on function public.post_reaction_counts');
  const body = countsFn.slice(0, end);
  assert.match(body, /public\.can_read_confession\(r\.post_id\)/);
  assert.doesNotMatch(body, /user_id as/, 'no user id should leave the counts function');
  assert.doesNotMatch(body, /select[^;]*r\.user_id/);
});

test('20261318 trending reads only caller-visible recent posts', () => {
  const sql = read('supabase/migrations/20261318_saved_posts_reactions_mutes.sql');
  const fn = sql.slice(sql.indexOf('create or replace function public.trending_topics'));
  const body = fn.slice(0, fn.indexOf('revoke all on function public.trending_topics'));
  assert.match(body, /public\.can_read_confession\(c\.id\)/);
  assert.match(body, /c\.status = 'approved'/);
  assert.match(body, /interval '7 days'/);
  assert.match(body, /where s\.posts >= 2/);
  assert.match(sql, /revoke all on function public\.trending_topics\(integer\) from public, anon;/);
  assert.match(sql, /grant execute on function public\.trending_topics\(integer\) to authenticated;/);
  assert.doesNotMatch(sql, /grant execute on function public\.trending_topics\(integer\)[^;]*\banon\b/);
});

test('the two new RPCs are authenticated-only in the grants manifest', () => {
  const manifest = JSON.parse(read('supabase/access/function-grants.json')) as {
    functions: Array<{ signature: string; anon: boolean; authenticated: boolean }>;
  };
  for (const sig of ['post_reaction_counts(uuid[])', 'trending_topics(integer)']) {
    const row = manifest.functions.find((f) => f.signature === sig);
    assert.ok(row, `${sig} should be in the manifest`);
    assert.equal(row.anon, false);
    assert.equal(row.authenticated, true);
  }
});

test('device data moves up once and the server writes come first', () => {
  const svc = read('src/services/postEngagementService.ts');
  assert.match(svc, /export async function syncSavedPostsFromDevice/);
  assert.match(svc, /export async function syncReactionsFromDevice/);
  assert.match(svc, /export async function loadPostEngagement/);
  // First-run move-up only happens when the server table is still empty.
  assert.match(svc, /if \(serverIds\.size > 0\)/);
  assert.match(svc, /if \(Object\.keys\(serverReactions\)\.length > 0\)/);
  // Saved toggle writes to the server before mirroring to the device.
  const toggle = svc.slice(svc.indexOf('export async function serverToggleSavedPost'));
  assert.ok(toggle.indexOf(".from('saved_posts')") < toggle.indexOf('toggleSavedPost(uid, postId)'));
  const react = svc.slice(svc.indexOf('export async function serverSetPostReaction'));
  assert.ok(react.indexOf(".from('post_reactions')") < react.indexOf('setPostReaction(uid, postId, nextEmoji)'));
});

test('mute is offered where block lives and says chat still arrives', () => {
  const person = read('src/components/PersonProfileScreen.tsx');
  assert.match(person, /VolumeX/);
  assert.match(person, /setMuted\(currentUser\.uid, person\.uid, !muted\)/);
  assert.match(person, /chat messages still arrive normally/);
  assert.match(person, /min-h-\[44px\]/);

  const settings = read('src/components/SettingsView.tsx');
  assert.match(settings, /Manage muted people/);
  assert.match(settings, /page === 'muted'/);
  assert.match(settings, /settings\/muted/);
  assert.match(settings, /chat messages still arrive normally/);
});

test('Search trending is server-backed with a clean empty state', () => {
  const search = read('src/components/SearchScreen.tsx');
  assert.match(search, /fetchTrendingTopics\(6\)/);
  assert.doesNotMatch(search, /const trendingTerms = \[/, 'the hardcoded list must be gone');
  assert.match(search, /Not enough campus posts yet to show topics/);
});

test('Pulse tray saves to the account and shows totals', () => {
  const feed = read('src/components/ConfessionsView.tsx');
  assert.match(feed, /serverToggleSavedPost/);
  assert.match(feed, /serverSetPostReaction/);
  assert.match(feed, /fetchPostReactionCounts/);
  assert.match(feed, /Post saved to your account/);
  assert.doesNotMatch(feed, /Saved on this device/);
});

test('App loads server engagement once per sign-in', () => {
  const app = read('src/App.tsx');
  assert.match(app, /loadPostEngagement\(uid\)/);
  assert.match(app, /postEngagementService/);
});
