import { supabase } from '../lib/supabase';

export interface FocusParticipant {
  uid: string;
  fullName: string;
  photoURL?: string;
  avatarId?: string;
}

/** Read only currently-live focus sessions and their public directory cards. */
export async function listActiveFocusParticipants(): Promise<FocusParticipant[]> {
  const now = new Date().toISOString();
  const { data: sessions, error } = await supabase
    .from('focus_presence')
    .select('user_id')
    .gt('expires_at', now);
  if (error) throw new Error(error.message);
  const ids = [...new Set((sessions || []).map((row: { user_id: string }) => row.user_id))];
  if (!ids.length) return [];
  const { data: profiles, error: profileError } = await supabase
    .from('public_profiles')
    .select('id, full_name, photo_url, avatar_id')
    .in('id', ids);
  if (profileError) throw new Error(profileError.message);
  return (profiles || []).map((row: {
    id: string;
    full_name: string;
    photo_url?: string | null;
    avatar_id?: string | null;
  }) => ({
    uid: row.id,
    fullName: row.full_name,
    photoURL: row.photo_url || undefined,
    avatarId: row.avatar_id || undefined,
  }));
}

/** The database TTL keeps abandoned sessions from counting after a disconnect. */
export async function setOwnFocusPresence(
  userId: string,
  active: boolean,
  courseCode: string,
): Promise<void> {
  if (!userId) return;
  if (!active) {
    const { error } = await supabase.from('focus_presence').delete().eq('user_id', userId);
    if (error) throw new Error(error.message);
    return;
  }
  const expiresAt = new Date(Date.now() + 90_000).toISOString();
  const { error } = await supabase.from('focus_presence').upsert({
    user_id: userId,
    course_code: courseCode || null,
    expires_at: expiresAt,
  }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
}

/**
 * One subscription per caller. `supabase.channel(name)` REUSES an existing
 * channel with the same topic, and adding `postgres_changes` callbacks to an
 * already-subscribed channel throws ("cannot add postgres_changes callbacks
 * … after subscribe()"), which crashed the Focus room whenever Campus was
 * mounted underneath it. Every mount therefore gets its own fresh topic, so
 * `.on()` always runs on a new channel and unmounts clean up independently.
 */
let focusChannelSeq = 0;

export function subscribeToFocusPresence(onChange: () => void): () => void {
  focusChannelSeq += 1;
  const channel = supabase
    .channel(`campus-focus-presence-${focusChannelSeq}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'focus_presence',
    }, onChange)
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}
