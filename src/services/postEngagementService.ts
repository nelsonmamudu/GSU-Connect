// Server-backed Pulse engagement: saved posts, post reactions and mutes.
//
// The signed-in account is now where these live, so they survive clearing
// app data and follow the user to a new phone. The device copies in
// lib/postEngagement stay only as an offline mirror: reads prefer the
// server, writes update both, and a failed server write is reported as a
// failure instead of being quietly kept on the device alone.
//
// Reactions were device-only because counting them needs a server aggregate
// (confessions UPDATE is admin-only). public.post_reaction_counts answers
// with counts only, gated by the same can_read_confession rule as the post,
// so nobody can learn who reacted with what. Mutes live in muted_users and
// the database folds them into can_read_confession, which hides the muted
// person's named posts and comments from Pulse without touching chat.
import { supabase } from '../lib/supabase';
import {
  readPostReactions,
  readSavedPostIds,
  setPostReaction,
  toggleSavedPost,
} from '../lib/postEngagement';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

function toUuidSet(values: unknown[]): Set<string> {
  return new Set(values.filter((v): v is string => typeof v === 'string' && isUuid(v)));
}

/**
 * Replace the device mirror for saved posts with the server rows. Called
 * after a successful server read; the mirror then holds exactly what the
 * account holds, so the saved screen works offline.
 */
export function mirrorSavedPostIds(uid: string, ids: Set<string>): void {
  try {
    const current = readSavedPostIds(uid);
    ids.forEach((id) => { if (!current.has(id)) toggleSavedPost(uid, id); });
    current.forEach((id) => { if (!ids.has(id)) toggleSavedPost(uid, id); });
  } catch {
    // A mirror write must never fail the read that produced it.
  }
}

/** Replace the device mirror for reactions with the server rows. */
export function mirrorPostReactions(uid: string, reactions: Record<string, string>): void {
  try {
    const current = readPostReactions(uid);
    for (const [postId, emoji] of Object.entries(reactions)) {
      if (current[postId] !== emoji) setPostReaction(uid, postId, emoji);
    }
    for (const postId of Object.keys(current)) {
      if (!(postId in reactions)) setPostReaction(uid, postId, null);
    }
  } catch {
    // A mirror write must never fail the read that produced it.
  }
}

/**
 * First-run move-up. When the server table is still empty for this account
 * but the device holds saved posts or reactions from before server sync
 * existed, those are uploaded once so nothing is lost. If the server
 * already has rows, the server wins and the device mirror is refreshed
 * from it instead.
 */
export async function syncSavedPostsFromDevice(uid: string): Promise<Set<string>> {
  if (!uid) return new Set();
  const { data, error } = await supabase
    .from('saved_posts')
    .select('post_id')
    .eq('user_id', uid);
  if (error) throw new Error(error.message);
  const serverIds = toUuidSet((data ?? []).map((row) => (row as { post_id?: unknown }).post_id));
  if (serverIds.size > 0) {
    mirrorSavedPostIds(uid, serverIds);
    return serverIds;
  }
  const localIds = [...readSavedPostIds(uid)].filter(isUuid);
  if (localIds.length > 0) {
    const { error: insertError } = await supabase
      .from('saved_posts')
      .upsert(localIds.map((postId) => ({ user_id: uid, post_id: postId })), {
        onConflict: 'user_id,post_id',
        ignoreDuplicates: true,
      });
    if (insertError) throw new Error(insertError.message);
    return new Set(localIds);
  }
  return serverIds;
}

/** Same first-run move-up for reactions, in one upsert. */
export async function syncReactionsFromDevice(uid: string): Promise<Record<string, string>> {
  if (!uid) return {};
  const { data, error } = await supabase
    .from('post_reactions')
    .select('post_id, emoji')
    .eq('user_id', uid);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Array<{ post_id?: unknown; emoji?: unknown }>;
  const serverReactions: Record<string, string> = {};
  for (const row of rows) {
    if (typeof row.post_id === 'string' && isUuid(row.post_id) && typeof row.emoji === 'string' && row.emoji) {
      serverReactions[row.post_id] = row.emoji;
    }
  }
  if (Object.keys(serverReactions).length > 0) {
    mirrorPostReactions(uid, serverReactions);
    return serverReactions;
  }
  const local = readPostReactions(uid);
  const entries = Object.entries(local).filter(([postId, emoji]) => isUuid(postId) && Boolean(emoji));
  if (entries.length > 0) {
    const { error: insertError } = await supabase
      .from('post_reactions')
      .upsert(
        entries.map(([postId, emoji]) => ({ user_id: uid, post_id: postId, emoji })),
        { onConflict: 'user_id,post_id' }
      );
    if (insertError) throw new Error(insertError.message);
    return local;
  }
  return serverReactions;
}

/** Load both mirrors from the server in one pass, moving device data up first. */
export async function loadPostEngagement(uid: string): Promise<{
  savedIds: Set<string>;
  reactions: Record<string, string>;
}> {
  const [savedIds, reactions] = await Promise.all([
    syncSavedPostsFromDevice(uid),
    syncReactionsFromDevice(uid),
  ]);
  return { savedIds, reactions };
}

/**
 * Save or unsave a post on the server first, then mirror to the device.
 * Returns the saved state the server confirmed. Throws when the server
 * write fails, so the caller can say the truth instead of claiming a save.
 */
export async function serverToggleSavedPost(uid: string, postId: string): Promise<boolean> {
  if (!uid || !postId || !isUuid(postId)) throw new Error('Open a post before saving it.');
  const currentlySaved = readSavedPostIds(uid).has(postId);
  if (currentlySaved) {
    const { data, error } = await supabase
      .from('saved_posts')
      .delete()
      .eq('user_id', uid)
      .eq('post_id', postId)
      .select('post_id');
    if (error) throw new Error(error.message);
    if (!data || data.length !== 1) throw new Error('This post could not be removed from saved. Please try again.');
  } else {
    const { error } = await supabase
      .from('saved_posts')
      .upsert({ user_id: uid, post_id: postId }, { onConflict: 'user_id,post_id', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
  // Mirror to the device only after the server confirmed.
  return toggleSavedPost(uid, postId);
}

/**
 * Set or clear this account's reaction on a post. The server write comes
 * first; the device mirror follows only after it succeeds.
 */
export async function serverSetPostReaction(
  uid: string,
  postId: string,
  emoji: string | null
): Promise<Record<string, string>> {
  if (!uid || !postId || !isUuid(postId)) {
    throw new Error('Could not save your reaction. Please try again.');
  }
  const current = readPostReactions(uid)[postId] ?? null;
  const nextEmoji = emoji === null || current === emoji ? null : emoji;
  if (nextEmoji === null) {
    const { error } = await supabase
      .from('post_reactions')
      .delete()
      .eq('user_id', uid)
      .eq('post_id', postId);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from('post_reactions')
      .upsert(
        { user_id: uid, post_id: postId, emoji: nextEmoji },
        { onConflict: 'user_id,post_id' }
      );
    if (error) throw new Error(error.message);
  }
  return setPostReaction(uid, postId, nextEmoji);
}

export interface PostReactionCount {
  postId: string;
  emoji: string;
  count: number;
}

/**
 * Reaction counts for a set of posts. The server returns numbers only, and
 * only for posts the caller may read. Returns an empty list when the counts
 * cannot be loaded, so the UI simply shows no counts rather than guessing.
 */
export async function fetchPostReactionCounts(postIds: string[]): Promise<PostReactionCount[]> {
  const ids = [...new Set(postIds.filter(isUuid))];
  if (ids.length === 0) return [];
  const { data, error } = await supabase.rpc('post_reaction_counts', { p_posts: ids });
  if (error || !Array.isArray(data)) return [];
  return (data as Array<Record<string, unknown>>).map((row) => ({
    postId: String(row.post_id ?? ''),
    emoji: String(row.emoji ?? ''),
    count: Number(row.reaction_count) || 0,
  })).filter((row) => row.postId && row.emoji && row.count > 0);
}

/**
 * When the reactions on these posts happened, inside a window, as epoch
 * milliseconds per post. `post_reaction_times()` returns timestamps only —
 * no user id, no emoji — so this can tell a hot post from a popular one
 * without ever exposing who reacted. An empty answer means "no recent
 * reactions", and a failed read is treated the same way: no chip beats a
 * wrong chip.
 */
export async function fetchRecentReactionTimes(
  postIds: string[],
  windowMinutes: number,
): Promise<Record<string, number[]>> {
  const ids = [...new Set(postIds.filter(isUuid))];
  if (ids.length === 0) return {};
  const { data, error } = await supabase.rpc('post_reaction_times', {
    p_posts: ids,
    p_window_minutes: windowMinutes,
  });
  if (error || !Array.isArray(data)) return {};
  const byPost: Record<string, number[]> = {};
  for (const row of data as Array<Record<string, unknown>>) {
    const postId = String(row.post_id ?? '');
    const at = Date.parse(String(row.reacted_at ?? ''));
    if (!postId || !Number.isFinite(at)) continue;
    (byPost[postId] ??= []).push(at);
  }
  return byPost;
}

/** The account's muted people, newest first. Empty when the table cannot be read. */
export async function fetchMutedUserIds(uid: string): Promise<string[]> {
  if (!uid) return [];
  const { data, error } = await supabase
    .from('muted_users')
    .select('muted_user_id')
    .eq('user_id', uid)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? [])
    .map((row) => (row as { muted_user_id?: unknown }).muted_user_id)
    .filter((id): id is string => typeof id === 'string' && isUuid(id));
}

/** Mute or unmute a person on the server. Chat messages are never affected. */
export async function setMuted(uid: string, targetUid: string, muted: boolean): Promise<string[]> {
  if (!uid || !targetUid || uid === targetUid || !isUuid(targetUid)) {
    throw new Error('Could not update this mute. Please try again.');
  }
  if (muted) {
    const { error } = await supabase
      .from('muted_users')
      .upsert({ user_id: uid, muted_user_id: targetUid }, { onConflict: 'user_id,muted_user_id', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from('muted_users')
      .delete()
      .eq('user_id', uid)
      .eq('muted_user_id', targetUid);
    if (error) throw new Error(error.message);
  }
  return fetchMutedUserIds(uid);
}

export interface TrendingTopic {
  term: string;
  postCount: number;
}

/**
 * Real trending topics from recent Pulse posts in this account's scope.
 * The server applies the same visibility rule as the feed, so a term can
 * never come from a post the caller cannot read. Returns an empty list
 * when there is not enough recent activity; the caller shows a clean
 * empty state then.
 */
export async function fetchTrendingTopics(limit = 6): Promise<TrendingTopic[]> {
  const { data, error } = await supabase.rpc('trending_topics', { p_limit: limit });
  if (error || !Array.isArray(data)) return [];
  return (data as Array<Record<string, unknown>>)
    .map((row) => ({ term: String(row.term ?? '').trim(), postCount: Number(row.post_count) || 0 }))
    .filter((row) => row.term.length > 0);
}
