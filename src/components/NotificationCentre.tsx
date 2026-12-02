import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellRing, Check, Megaphone, MessageSquare, Shield, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markNotificationsRead,
  type AppNotification,
} from '../services/notifications';
import { currentPushState, enablePush, syncExistingPushToken } from '../lib/push';
import { GlassSheet } from './ui/Glass';

interface NotificationCentreProps {
  uid: string;
  onOpenLink: (link: string | null) => void;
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
export const NotificationCentre: React.FC<NotificationCentreProps> = ({ uid, onOpenLink }) => {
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
        className="relative min-w-[44px] min-h-[44px] -mr-1 rounded-xl flex items-center justify-center text-ink-soft hover:bg-sunken transition-colors cursor-pointer shrink-0"
      >
        {unread > 0 ? <BellRing className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-danger text-on-brand text-[11px] font-bold flex items-center justify-center tabular-nums">
            {unread > 99 ? '99+' : unread}
          </span>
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
              onClick={() => void markAll()}
              className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-line px-3 text-[12px] font-semibold text-ink-soft hover:bg-sunken"
            >
              <Check className="h-3.5 w-3.5" />
              Mark all read
            </button>
          ) : undefined
        }
        size="tall"
      >
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
          {pushPrompt && (
            <button
              type="button"
              onClick={() => void askForPush()}
              className="mb-3 flex w-full items-center gap-3 rounded-2xl bg-brand-subtle/70 p-3 text-left dark:bg-brand-subtle/30"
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
                className="min-h-[44px] rounded-xl border border-line px-4 text-sm font-semibold text-ink-soft hover:bg-sunken"
              >
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-sunken text-ink-muted">
                <Bell className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-ink">Nothing yet</p>
              <p className="mx-auto max-w-[46ch] text-[13px] leading-relaxed text-ink-muted">
                Notices and messages addressed to you will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {items.map((item) => {
                const Icon = KIND_ICON[item.kind] ?? Bell;
                const isUnread = !item.readAt;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => void openItem(item)}
                      className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left transition-colors ${
                        isUnread
                          ? 'bg-brand-subtle/60 hover:bg-brand-subtle dark:bg-brand-subtle/25 dark:hover:bg-brand-subtle/35'
                          : 'hover:bg-sunken'
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                          item.kind === 'notice'
                            ? 'bg-brand-subtle text-brand dark:bg-brand-subtle/40'
                            : item.kind === 'moderation'
                              ? 'bg-warn-bg text-warn'
                              : 'bg-sunken text-ink-soft'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span
                            className={`truncate text-[13.5px] ${
                              isUnread ? 'font-bold text-ink' : 'font-semibold text-ink-soft'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="shrink-0 text-[11px] text-ink-muted">
                            {timeLabel(item.createdAt)}
                          </span>
                        </span>
                        {item.body && (
                          <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-ink-muted">
                            {item.body}
                          </span>
                        )}
                      </span>
                      {isUnread && (
                        <span
                          aria-hidden="true"
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </GlassSheet>
    </>
  );
};

export default NotificationCentre;
