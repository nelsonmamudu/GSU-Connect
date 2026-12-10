import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellRing, CheckCheck, Megaphone, MessageSquare, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markNotificationsRead,
  type AppNotification,
} from '../services/notifications';
import { currentPushState, pushEnable, syncExistingPushToken } from '../lib/push';
import { haptic } from '../lib/haptics';
import type { AppUser } from '../types';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { Button } from './ui/Button';
import { focusRing } from './ui/styles';
import { topModal } from '../lib/dialogFocus';
import { ScreenHeader } from './shell/ScreenHeader';

const KIND_META: Record<
  AppNotification['kind'],
  { icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>; tone: IconTileTone }
> = {
  notice: { icon: Megaphone, tone: 'orange' },
  chat: { icon: MessageSquare, tone: 'green' },
  moderation: { icon: Shield, tone: 'gold' },
  system: { icon: Bell, tone: 'blue' },
};

type NotificationFilter = 'all' | 'unread' | 'messages' | 'notices';

const FILTERS: { id: NotificationFilter; label: string; match: (n: AppNotification) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'unread', label: 'Unread', match: (n) => !n.readAt },
  { id: 'messages', label: 'Messages', match: (n) => n.kind === 'chat' },
  { id: 'notices', label: 'Notices', match: (n) => n.kind === 'notice' || n.kind === 'moderation' },
];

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
  return new Date(then).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/**
 * Owns the inbox data + realtime unread count. Exactly one consumer is mounted
 * at a time: `NotificationBell` on root tab headers, or `NotificationsScreen`
 * once the inbox is pushed (Final §4.3: drill-downs push, never sheet).
 */
let notificationChannelSeq = 0;

export function useNotifications(uid: string, onOpenLink?: (link: string | null) => void) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pushPrompt, setPushPrompt] = useState(currentPushState() === 'default');
  const mounted = useRef(true);
  const generation = useRef(0);
  const requestVersion = useRef(0);
  const readLock = useRef(new Set<string>());
  const [readBusy, setReadBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const openLinkRef = useRef(onOpenLink);
  openLinkRef.current = onOpenLink;

  // FCM rotates registration tokens, and a reinstall mints a new one. Only runs
  // where permission was already granted, so it never shows a prompt.
  useEffect(() => {
    void syncExistingPushToken();
  }, []);

  const refresh = useCallback(async (showSkeleton = false) => {
    const version = ++requestVersion.current;
    const actor = generation.current;
    if (showSkeleton && mounted.current) setLoading(true);
    try {
      const [page, count] = await Promise.all([fetchNotifications(30), fetchUnreadNotificationCount()]);
      if (!mounted.current || actor !== generation.current || version !== requestVersion.current) return;
      setItems(page);
      setUnread(count);
      setError(null);
    } catch {
      if (mounted.current && actor === generation.current && version === requestVersion.current) setError('Notifications could not be loaded.');
    } finally {
      if (mounted.current && actor === generation.current && version === requestVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    generation.current += 1;
    setItems([]); setUnread(0); setError(null); setLoading(true); setActionNotice(null);
    void refresh();
    return () => {
      mounted.current = false; generation.current += 1;
    };
  }, [uid, refresh]);

  useEffect(() => {
    // Unique topic per subscriber: supabase-js reuses channels by topic, and an
    // async removeChannel from the bell (or a strict-mode remount) may still be
    // unsubscribing when the inbox subscribes with the same `notifications:uid`.
    const channel = supabase
      .channel(`notifications:${uid}:${++notificationChannelSeq}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
        () => {
          void refresh();
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [uid, refresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const openItem = useCallback(async (item: AppNotification) => {
    if (readLock.current.has(item.id) || readLock.current.has('all')) return;
    readLock.current.add(item.id);
    const actor = generation.current;
    if (!item.readAt) {
      try {
        await markNotificationsRead([item.id]);
        if (!mounted.current || actor !== generation.current) return;
        requestVersion.current += 1; setLoading(false);
        const now = new Date().toISOString();
        setItems(prev => prev.map(n => n.id === item.id ? { ...n, readAt: now } : n));
        setUnread(n => Math.max(0, n - 1));
      } catch {
        if (mounted.current && actor === generation.current) setActionNotice('Could not mark this notification read. You can still open it.');
      }
    }
    readLock.current.delete(item.id);
    if (mounted.current && actor === generation.current) openLinkRef.current?.(item.link);
  }, []);

  const retry = useCallback(() => {
    void refresh(true);
  }, [refresh]);

  const markAll = useCallback(async () => {
    if (readLock.current.size) return;
    readLock.current.add('all'); setReadBusy(true); setActionNotice(null);
    const actor = generation.current;
    try {
      await markNotificationsRead();
      if (!mounted.current || actor !== generation.current) return;
      requestVersion.current += 1; setLoading(false);
      const now = new Date().toISOString();
      setItems(prev => prev.map(n => ({ ...n, readAt: n.readAt ?? now })));
      setUnread(0);
    } catch {
      if (mounted.current && actor === generation.current) setActionNotice('Could not mark all read. Please try again.');
    } finally {
      readLock.current.delete('all');
      if (mounted.current && actor === generation.current) setReadBusy(false);
    }
  }, []);

  const askForPush = useCallback(async () => {
    const result = await pushEnable();
    if (!mounted.current) return;
    setPushPrompt(!result.ok && currentPushState() === 'default');
    if (result.ok) await refresh();
  }, [refresh]);

  return { items, unread, loading, error, readBusy, actionNotice, pushPrompt, refresh, retry, openItem, markAll, askForPush };
}

/**
 * Bell slot inside the shared `[contextual][bell]` glass capsule (Final §4.2).
 * No glass of its own — the capsule owns the single material. Rule 11: the
 * unread count on the bell is a RED system badge.
 */
const NotificationBellBody: React.FC<{ uid: string; onOpen: () => void }> = ({ uid, onOpen }) => {
  const { unread } = useNotifications(uid);
  return (
    <button
      type="button"
      onClick={() => {
        haptic('light');
        onOpen();
      }}
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      className={`gx-press relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-fill ${focusRing}`}
    >
      {unread > 0 ? (
        <BellRing className="h-[22px] w-[22px]" aria-hidden="true" />
      ) : (
        <Bell className="h-[22px] w-[22px]" aria-hidden="true" />
      )}
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-[3px] top-[4px] grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#ff3b30] px-1 text-[11px] font-bold leading-none tabular-nums text-white"
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  );
};

interface NotificationsScreenProps {
  user: AppUser;
  onOpenLink: (link: string | null) => void;
  onBack: () => void;
  onOpenProfile: () => void;
}

/** Final §7.14 Notifications (push): Large Title + `Mark all read` trailing action. */
const NotificationsScreenBody: React.FC<NotificationsScreenProps> = ({
  user,
  onOpenLink,
  onBack,
  onOpenProfile,
}) => {
  const { items, unread, loading, error, readBusy, actionNotice, pushPrompt, retry, openItem, markAll, askForPush } =
    useNotifications(user.uid, onOpenLink);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const filtered = items.filter((item) => FILTERS.find((f) => f.id === filter)!.match(item));
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !topModal()) {
        event.preventDefault();
        onBack();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <>
      <ScreenHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'You’re all caught up'}
        user={user}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onBack}
        backLabel="Back"
        actions={
          unread > 0 ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={readBusy}
              onClick={() => void markAll()}
              className="gap-1.5 px-3.5 text-[13px]"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all read
            </Button>
          ) : undefined
        }
      />
      <div className="mx-auto w-full max-w-[720px] px-4 pb-36 pt-1 min-[1000px]:pb-12">
        {actionNotice && <p role="alert" className="mb-3 rounded-[16px] bg-warn-bg p-3 text-[14px] text-warn">{actionNotice}</p>}
        {pushPrompt && (
          <button
            type="button"
            onClick={() => {
              haptic('light');
              void askForPush();
            }}
            className={`gx-press mb-4 flex w-full items-center gap-3 rounded-[22px] bg-tint-bg p-3.5 text-left shadow-[0_0_0_0.5px_var(--line)] ${focusRing}`}
          >
            <IconTile icon={BellRing} tone="green" size="lg" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Turn on push</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">
                Get notices and messages on this device. You can switch it off any time.
              </span>
            </span>
          </button>
        )}

        {!loading && !error && items.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter notifications"
            className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FILTERS.map((f) => {
              const active = filter === f.id;
              const count = f.id === 'unread' ? unread : 0;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onKeyDown={event => {
                    const tabs = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') || []);
                    const i = tabs.indexOf(event.currentTarget);
                    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : event.key === 'ArrowRight' ? (i + 1) % tabs.length : event.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : -1;
                    if (next >= 0) { event.preventDefault(); tabs[next].click(); tabs[next].focus(); tabs[next].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
                  }}
                  onClick={() => {
                    haptic('selection');
                    setFilter(f.id);
                  }}
                  className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors ${focusRing} ${
                    active ? 'bg-brand-fill text-white' : 'bg-fill text-ink hover:bg-sunken'
                  }`}
                >
                  {f.label}
                  {count > 0 && (
                    <span
                      className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                        active ? 'bg-white/25 text-white' : 'bg-brand-fill text-white'
                      }`}
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <SkeletonRows label="Loading notifications…" rows={5} className="-mx-4" />
        ) : error ? (
          <StateBlock
            kind="error"
            title="Couldn't load notifications"
            body="Check your connection and try again."
            actionLabel="Try again"
            onAction={retry}
          />
        ) : items.length === 0 ? (
          <StateBlock
            icon={Bell}
            title="Nothing yet"
            body="Notices and messages addressed to you will appear here."
          />
        ) : filtered.length === 0 ? (
          <StateBlock
            icon={filter === 'unread' ? CheckCheck : Bell}
            title={filter === 'unread' ? 'All caught up' : 'Nothing here yet'}
            body={
              filter === 'unread'
                ? 'You have read every notification.'
                : filter === 'messages'
                  ? 'Mentions and messages addressed to you will appear here.'
                  : 'Campus notices and moderation updates will appear here.'
            }
          />
        ) : (
          <div className="space-y-6">
            {(['Today', 'Earlier'] as const).map((group) => {
              const grouped = filtered.filter((item) =>
                group === 'Today'
                  ? Date.parse(item.createdAt) >= todayMs
                  : Date.parse(item.createdAt) < todayMs,
              );
              if (grouped.length === 0) return null;
              return (
                <section key={group} aria-label={`${group} notifications`}>
                  <h2 className="mb-2 px-1 text-[13px] font-medium uppercase tracking-[0.05em] text-ink-2">
                    {group}
                  </h2>
                  <ul className="gx-list-group">
                    {grouped.map((item) => {
                      const meta = KIND_META[item.kind] ?? KIND_META.system;
                      const isUnread = !item.readAt;
                      return (
                        <li key={item.id} className={isUnread ? 'bg-tint-bg/50' : undefined}>
                          <button
                            type="button"
                            onClick={() => {
                              haptic('light');
                              void openItem(item);
                            }}
                            className={`gx-list-row cursor-pointer items-start ${focusRing}`}
                            style={{ '--row-sep-left': '72px' } as React.CSSProperties}
                          >
                            <IconTile icon={meta.icon} tone={meta.tone} size="lg" />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-baseline justify-between gap-2">
                                <span
                                  className={`line-clamp-2 text-[16px] leading-snug ${
                                    isUnread ? 'font-semibold text-ink' : 'font-medium text-ink'
                                  }`}
                                >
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
                              <span
                                aria-label="Unread"
                                className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand"
                              />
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
    </>
  );
};

export const NotificationBell: React.FC<{ uid: string; onOpen: () => void }> = props => <NotificationBellBody key={props.uid} {...props} />;
export const NotificationsScreen: React.FC<NotificationsScreenProps> = props => <NotificationsScreenBody key={props.user.uid} {...props} />;
export default NotificationsScreen;
