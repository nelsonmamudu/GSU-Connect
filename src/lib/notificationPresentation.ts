import type { AppNotification } from '../services/notifications';
import { parseNotificationLink } from './deepLink';

export type NotificationFilter = 'all' | 'mentions' | 'notices';
/** Original A groups message/post activity under Mentions, not literal @ tagging. */
export function matchesNotificationFilter(item: AppNotification, filter: NotificationFilter): boolean {
  if (filter === 'all') return true;
  const activity = item.kind === 'chat' || parseNotificationLink(item.link)?.kind === 'post';
  return filter === 'mentions' ? activity : !activity;
}
export function notificationGroup(iso: string, nowMs = Date.now()): 'Today' | 'Earlier' {
  const today = new Date(nowMs); today.setHours(0, 0, 0, 0);
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && ms >= today.getTime() ? 'Today' : 'Earlier';
}
export function notificationTimeLabel(iso: string, nowMs = Date.now()): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return 'Date unavailable';
  const min = Math.floor(Math.max(0, nowMs - then) / 60000);
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d`;
  return new Date(then).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
export function storedNotificationFilter(uid: string): NotificationFilter {
  try {
    const value = sessionStorage.getItem(`gsu_notification_filter_${uid}`);
    if (value === 'mentions' || value === 'notices') return value;
  } catch { /* Navigation still works when storage is unavailable. */ }
  return 'all';
}
