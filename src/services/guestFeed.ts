import { supabase } from '../lib/supabase';

/**
 * Public posts for "Just looking around" (screen 5's guest door).
 *
 * A guest has no session, so this reads only what the database lets an
 * anonymous reader see: approved, named, still-in-the-feed posts. Anonymous
 * posts and class content are never returned by this query, by policy.
 *
 * The policies that open those rows to `anon` are in migration 20261338
 * (with its rollback). Until that migration is applied the read fails on
 * purpose and the guest screen says so instead of inventing content.
 */
export interface GuestPost {
  id: string;
  text: string;
  authorName: string | null;
  department: string | null;
  createdAt: string | null;
  mediaUrl: string | null;
}

interface GuestRow {
  id: string;
  content: string | null;
  author_name: string | null;
  author_department: string | null;
  created_at: string | null;
  media_url: string | null;
  media_type: string | null;
}

const GUEST_POST_LIMIT = 8;

export async function listGuestPosts(): Promise<GuestPost[]> {
  const { data, error } = await supabase
    .from('confessions')
    .select('id, content, author_name, author_department, created_at, media_url, media_type')
    .eq('status', 'approved')
    .eq('post_as', 'named')
    .order('created_at', { ascending: false })
    .limit(GUEST_POST_LIMIT);

  if (error) throw new Error(error.message);

  return ((data ?? []) as GuestRow[])
    .filter((row) => (row.content ?? '').trim().length > 0)
    .map((row) => ({
      id: row.id,
      text: row.content ?? '',
      authorName: row.author_name,
      department: row.author_department,
      createdAt: row.created_at,
      mediaUrl: row.media_type === 'image' ? row.media_url : null,
    }));
}

/**
 * One shared post, for the signed-out lookup screen (design 8).
 *
 * A share link is `?post=<id>`; someone who is not signed in gets a preview of
 * that single post and a door into the app. The same policy that opens the
 * guest feed answers this: approved, named rows only, and only the columns the
 * migration grants. A whisper, a removed post or a class post resolves to
 * `null` and the screen says the post is not public rather than guessing.
 */
export async function getGuestPost(id: string): Promise<GuestPost | null> {
  if (!id) return null;
  const { data, error } = await supabase
    .from('confessions')
    .select('id, content, author_name, author_department, created_at, media_url, media_type')
    .eq('id', id)
    .eq('status', 'approved')
    .eq('post_as', 'named')
    .maybeSingle();

  if (error) throw new Error(error.message);
  const row = (data ?? null) as GuestRow | null;
  if (!row || !(row.content ?? '').trim()) return null;

  return {
    id: row.id,
    text: row.content ?? '',
    authorName: row.author_name,
    department: row.author_department,
    createdAt: row.created_at,
    mediaUrl: row.media_type === 'image' ? row.media_url : null,
  };
}
