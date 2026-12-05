import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellRing, Check, Megaphone, MessageSquare, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markNotificationsRead,
  type AppNotification,
} from '../services/notifications';
import { currentPushState, enablePush, syncExistingPushToken } from '../lib/push';
import { GlassSheet } from './ui/Glass';
import { haptic } from '../lib/haptics';

interface NotificationCentreProps {
  uid: string;
  onOpenLink: (link: string | null) => void;
  /** When the collapsing glass title bar is already blurred behind it. */
  barSolid?: boolean;
}

const KIND_ICON: Record<AppNotification['kind'], React.ComponentType<{ className?: string }>> = {
  notice: Megaphone,
  chat: MessageSquare,
  moderation: Shield,
  system: Bell,
};

function timeLabel(iso: string): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return '';
  const diff = Date.now() - then;
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d`;
  return new Date(then).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/**
 * The notification bell and its inbox.
 *
 * It owns its own data so the shell stays thin: a realtime insert on this person's
 * rows bumps the badge without a refresh, and opening an item marks it read and hands
 * the stored link back to the app to navigate.
 */
export const NotificationCentre: React.FC<NotificationCentreProps> = ({ uid, onOpenLink, barSolid = false }) => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pushPrompt, setPushPrompt] = useState(currentPushState() === 'default');
  const mounted = useRef(true);

  // FCM rotates registration tokens, and a reinstall mints a new one. Without
  // this a phone that granted permission months ago quietly stops receiving
  // until the person toggles push off and on again. Only runs where permission
  // was already granted, so it never shows a prompt.
  useEffect(() => {
    void syncExistingPushToken();
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [page, count] = await Promise.all([fetchNotifications(30), fetchUnreadNotificationCount()]);
      if (!mounted.current) return;
      setItems(page);
      setUnread(count);
      setError(null);
    } catch {
      if (mounted.current) setError('Notifications could not be loaded.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
    };
  }, [uid, refresh]);

  // Realtime keeps the badge honest while the tab is open. The inbox is the source
  // of truth; this is just a nudge to re-read it.
  useEffect(() => {
    const channel = supabase
      .channel(`notifications:${uid}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
        (payload) => {
          const row = payload.new as { id: string };
          setItems((prev) => (prev.some((n) => n.id === row.id) ? prev : prev));
          void refresh();
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [uid, refresh]);

  // Coming back to the tab after a push arrived on the phone.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const openItem = async (item: AppNotification) => {
    if (!item.readAt) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnread((n) => Math.max(0, n - 1));
      try {
        await markNotificationsRead([item.id]);
      } catch {
        // The list still shows it as read; the next refresh corrects any drift.
      }
    }
    setOpen(false);
    onOpenLink(item.link);
  };

  const markAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
    setUnread(0);
    try {
      await markNotificationsRead();
    } catch {
      void refresh();
    }
  };

  const askForPush = async () => {
    const result = await enablePush();
    setPushPrompt(!result.ok && currentPushState() === 'default');
    if (result.ok) await refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        className={`gx-press relative grid h-11 w-11 shrink-0 place-items-center rounded-full ${
          barSolid ? 'text-ink-2 hover:bg-sunken' : 'glass text-ink'
        }`}
      >
        {unread > 0 ? <BellRing className="h-5 w-5" aria-hidden="true" /> : <Bell className="h-5 w-5" aria-hidden="true" />}
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-coral-fill ring-2 ring-bg"
          />
        )}
      </button>

      <GlassSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'You’re all caught up'}
        action={
          items.some((n) => !n.readAt) ? (
            <button
              type="button"
              onClick={() => { haptic('light'); void markAll(); }}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-sunken px-3.5 text-[12px] font-semibold text-ink-2 hover:text-ink"
            >
              <Check className="h-3.5 w-3.5" />
              Mark all read
            </button>
          ) : undefined
        }
        size="tall"
      >
        <div className="pb-2">
          {pushPrompt && (
            <button
              type="button"
              onClick={() => void askForPush()}
              className="gx-press mb-4 flex w-full items-center gap-3 rounded-[24px] border border-brand/20 bg-brand-soft p-3.5 text-left"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
                <BellRing className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold text-ink">Turn on push</span>
                <span className="block text-[12px] text-ink-muted">
                  Get notices and messages on this device. You can switch it off any time.
                </span>
              </span>
            </button>
          )}

          {loading ? (
            <p className="py-8 text-center text-sm text-ink-muted">Loading…</p>
          ) : error ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-ink-soft">{error}</p>
              <button
                type="button"
                onClick={() => void refresh()}
                className="min-h-[44px] rounded-full border border-line bg-surface px-5 text-[14px] font-semibold text-ink-2 hover:bg-sunken"
              >
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] bg-brand-soft text-brand-ink">
                <Bell className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-ink">Nothing yet</p>
              <p className="mx-auto max-w-[46ch] text-[13px] leading-relaxed text-ink-muted">
                Notices and messages addressed to you will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {(['Today', 'Earlier'] as const).map((group) => {
                const todayStart = new Date();
                todayStart.setHours(0, 0, 0, 0);
                const grouped = items.filter((item) =>
                  group === 'Today'
                    ? Date.parse(item.createdAt) >= todayStart.getTime()
                    : Date.parse(item.createdAt) < todayStart.getTime()
                );
                if (grouped.length === 0) return null;
                return (
                  <section key={group} aria-label={`${group} notifications`}>
                    <p className="px-2 pb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3">
                      {group}
                    </p>
                    <ul className="divide-y divide-line overflow-hidden rounded-[28px] border border-line bg-surface">
                      {grouped.map((item) => {
                        const Icon = KIND_ICON[item.kind] ?? Bell;
                        const isUnread = !item.readAt;
                        const tone =
                          item.kind === 'notice'
                            ? 'bg-brand-soft text-brand-ink'
                            : item.kind === 'moderation'
                              ? 'bg-gold-soft text-gold-ink'
                              : item.kind === 'chat'
                                ? 'bg-sky-soft text-sky-ink'
                                : 'bg-coral-soft text-coral-ink';
                        return (
                          <li key={item.id} className={isUnread ? 'bg-brand-soft/35' : undefined}>
                            <button
                              type="button"
                              onClick={() => { haptic('light'); void openItem(item); }}
                              className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-sunken/70"
                            >
                              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${tone}`}>
                                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-baseline justify-between gap-2">
                                  <span className={`truncate text-[14px] leading-snug ${isUnread ? 'font-bold text-ink' : 'font-semibold text-ink-2'}`}>
                                    {item.title}
                                  </span>
                                  <span className="shrink-0 text-[12px] tabular-nums text-ink-3">
                                    {timeLabel(item.createdAt)}
                                  </span>
                                </span>
                                {item.body && (
                                  <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-ink-2">
                                    {item.body}
                                  </span>
                                )}
                              </span>
                              {isUnread && (
                                <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-coral-fill" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </GlassSheet>
    </>
  );
};

export default NotificationCentre;
