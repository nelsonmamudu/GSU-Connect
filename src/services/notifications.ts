import { supabase } from '../lib/supabase';

export type NotificationKind = 'notice' | 'chat' | 'moderation' | 'system' | 'mention' | 'class_reminder' | 'study_streak';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string | null;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPreferences {
  pushEnabled: boolean;
  notices: boolean;
  chats: boolean;
  moderation: boolean;
  mentionsReplies: boolean;
  classReminders: boolean;
  studyStreaks: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
}

interface NotificationRow {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  link: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
}

interface PreferenceRow {
  push_enabled: boolean;
  notices: boolean;
  chats: boolean;
  moderation: boolean;
  mentions_replies: boolean;
  class_reminders: boolean;
  study_streaks: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
}

const toNotification = (row: NotificationRow): AppNotification => ({
  id: row.id,
  kind: row.kind,
  title: row.title,
  body: row.body ?? '',
  link: row.link,
  entityId: row.entity_id,
  readAt: row.read_at,
  createdAt: row.created_at,
});

const toPreferences = (row: PreferenceRow | null): NotificationPreferences => ({
  pushEnabled: row?.push_enabled ?? true,
  notices: row?.notices ?? true,
  chats: row?.chats ?? true,
  moderation: row?.moderation ?? true,
  mentionsReplies: row?.mentions_replies ?? true,
  classReminders: row?.class_reminders ?? true,
  studyStreaks: row?.study_streaks ?? true,
  // Postgres returns HH:MM:SS; the time inputs want HH:MM.
  quietHoursStart: row?.quiet_hours_start?.slice(0, 5) ?? null,
  quietHoursEnd: row?.quiet_hours_end?.slice(0, 5) ?? null,
});

export async function fetchNotifications(
  limit = 30,
  before?: string | null
): Promise<AppNotification[]> {
  const { data, error } = await supabase.rpc('notifications_page', {
    p_limit: limit,
    p_before: before ?? null,
  });
  if (error) throw error;
  return ((data ?? []) as NotificationRow[]).map(toNotification);
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const { data, error } = await supabase.rpc('notifications_unread_count');
  if (error) throw error;
  return Number(data ?? 0);
}

/** Passing nothing marks the whole inbox read, which is what "Mark all read" does. */
export async function markNotificationsRead(ids?: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('mark_notifications_read', {
    p_ids: ids && ids.length > 0 ? ids : null,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const { data, error } = await supabase.rpc('my_notification_preferences');
  if (error) throw error;
  // A single composite row comes back as an object in PostgREST.
  const row = (Array.isArray(data) ? data[0] : data) as PreferenceRow | null;
  return toPreferences(row);
}

export async function saveNotificationPreferences(
  patch: Partial<NotificationPreferences> & { clearQuietHours?: boolean }
): Promise<NotificationPreferences> {
  const { data, error } = await supabase.rpc('set_notification_preferences_v2', {
    p_push_enabled: patch.pushEnabled ?? null,
    p_notices: patch.notices ?? null,
    p_chats: patch.chats ?? null,
    p_moderation: patch.moderation ?? null,
    p_mentions_replies: patch.mentionsReplies ?? null,
    p_class_reminders: patch.classReminders ?? null,
    p_study_streaks: patch.studyStreaks ?? null,
    p_quiet_hours_start: patch.quietHoursStart ?? null,
    p_quiet_hours_end: patch.quietHoursEnd ?? null,
    p_clear_quiet_hours: patch.clearQuietHours ?? false,
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as PreferenceRow | null;
  return toPreferences(row);
}

/**
 * Whether this account wants push at all.
 *
 * `null` when the answer cannot be had: signed out, offline, or the RPC threw.
 * Never throws — the callers are push paths, and a preferences read failing
 * must not take down a registration or a resume sync. The missing-row default
 * on the server is `true`, and this mirrors it: an unreadable preference is
 * "unknown", which every caller treats as "do not treat the student as opted
 * out".
 */
export async function fetchPushEnabled(): Promise<boolean | null> {
  try {
    const prefs = await fetchNotificationPreferences();
    return prefs.pushEnabled;
  } catch {
    return null;
  }
}

/** Sets push_enabled and returns the new value, or null if the write failed. */
export async function setPushEnabled(enabled: boolean): Promise<boolean | null> {
  try {
    const prefs = await saveNotificationPreferences({ pushEnabled: enabled });
    return prefs.pushEnabled;
  } catch {
    return null;
  }
}

export async function registerPushDevice(
  token: string,
  platform: 'web' | 'android' | 'ios' = 'web',
  userAgent?: string
): Promise<void> {
  const { error } = await supabase.rpc('register_push_device', {
    p_token: token,
    p_platform: platform,
    p_user_agent: userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : null),
  });
  if (error) throw error;
}

export async function disablePushDevice(token: string): Promise<void> {
  const { error } = await supabase.rpc('disable_push_device', { p_token: token });
  if (error) throw error;
}
