import {
  matchesNotificationFilter,
  notificationGroup,
  notificationTimeLabel,
  storedNotificationFilter,
  type NotificationFilter,
} from '../lib/notificationPresentation';
import { parseNotificationLink } from '../lib/deepLink';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellRing, CalendarDays, Megaphone, MessageSquare, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markNotificationsRead,
  type AppNotification,
} from '../services/notifications';
import { syncExistingPushToken } from '../lib/push';
import { haptic } from '../lib/haptics';
import type { AppUser } from '../types';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { focusRing } from './ui/styles';
import { topModal } from '../lib/dialogFocus';
import { ScreenHeader } from './shell/ScreenHeader';

const KIND_META: Record<
  AppNotification['kind'],
  { icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>; color: string }
> = {
  notice: { icon: Megaphone, color: '#0a7a4f' },
  chat: { icon: MessageSquare, color: '#0a84ff' },
  moderation: { icon: Shield, color: '#af52de' },
  system: { icon: Bell, color: '#0a84ff' },
  mention: { icon: MessageSquare, color: '#af52de' },
  class_reminder: { icon: CalendarDays, color: '#ff9f0a' },
  study_streak: { icon: BellRing, color: '#ff9f0a' },
};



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
  const mounted = useRef(true);
  const generation = useRef(0);
  const requestVersion = useRef(0);
  const readLock = useRef(new Set<string>());
  const [readBusy, setReadBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [caughtUp, setCaughtUp] = useState(false);
  const openLinkRef = useRef(onOpenLink);
  openLinkRef.current = onOpenLink;

  // FCM rotates registration tokens, and a reinstall mints a new one. Only runs
  // where permission was already granted, so it never shows a prompt.
  useEffect(() => {
    void syncExistingPushToken();
  }, []);

  const refresh = useCallback(async (showSkeleton = false) => {
    if (readLock.current.size) return;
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
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${uid}` },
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
    const onOnline = () => { void refresh(); };
    window.addEventListener('online', onOnline);
    return () => { document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('online', onOnline); };
  }, [refresh]);

  const openItem = useCallback(async (item: AppNotification) => {
    if (readLock.current.size) return;
    readLock.current.add(item.id); setReadBusy(true); setActionNotice(null);
    const actor = generation.current;
    requestVersion.current += 1;
    try {
      if (!item.readAt) {
        const changed = await markNotificationsRead([item.id]);
        if (!mounted.current || actor !== generation.current) return;
        if (changed > 0) {
          const now = new Date().toISOString();
          setItems(prev => prev.map(n => n.id === item.id ? { ...n, readAt: now } : n));
          setUnread(n => Math.max(0, n - 1));
        }
      }
    } catch {
      if (mounted.current && actor === generation.current) setActionNotice('Could not mark this notification read. You can still open it.');
    } finally {
      readLock.current.delete(item.id);
      if (mounted.current && actor === generation.current) { setReadBusy(false); setLoading(false); void refresh(); }
    }
    if (!mounted.current || actor !== generation.current) return;
    if (parseNotificationLink(item.link)) openLinkRef.current?.(item.link);
    else setActionNotice('This notification has no supported destination. Its details are shown here.');
  }, [refresh]);

  const retry = useCallback(() => { void refresh(true); }, [refresh]);

  const markAll = useCallback(async () => {
    if (readLock.current.size) return;
    readLock.current.add('all'); setReadBusy(true); setActionNotice(null);
    requestVersion.current += 1;
    const actor = generation.current;
    // Only rows visible at submission can be optimistically reconciled. A new
    // notification arriving during the RPC must not be invented as read.
    const submitted = new Set(items.filter(n => !n.readAt).map(n => n.id));
    try {
      const changed = await markNotificationsRead();
      if (!mounted.current || actor !== generation.current) return;
      if (changed > 0) {
        const now = new Date().toISOString();
        setItems(prev => prev.map(n => submitted.has(n.id) ? { ...n, readAt: n.readAt ?? now } : n));
        setUnread(n => Math.max(0, n - changed));
        setCaughtUp(true);
        window.setTimeout(() => setCaughtUp(false), 2600);
      }
    } catch {
      if (mounted.current && actor === generation.current) setActionNotice('Could not mark all read. Please try again.');
    } finally {
      readLock.current.delete('all');
      if (mounted.current && actor === generation.current) {
        setReadBusy(false); setLoading(false); void refresh();
      }
    }
  }, [items, refresh]);

  return { items, unread, loading, error, readBusy, actionNotice, caughtUp, refresh, retry, openItem, markAll };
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
        <BellRing className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
      ) : (
        <Bell className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
      )}
      {unread > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-[3px] top-[4px] grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[var(--red-badge)] px-1 text-[11px] font-bold leading-none tabular-nums text-white"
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
  const { items, unread, loading, error, readBusy, actionNotice, caughtUp, retry, openItem, markAll } =
    useNotifications(user.uid, onOpenLink);
  const [filter, setFilter] = useState<NotificationFilter>(() => storedNotificationFilter(user.uid));
  const selectFilter = (next: NotificationFilter) => {
    setFilter(next);
    try { sessionStorage.setItem(`gsu_notification_filter_${user.uid}`, next); } catch { /* ignore */ }
  };
  const visibleItems = items.filter((item) => matchesNotificationFilter(item, filter));
  const FILTERS: NotificationFilter[] = ['all', 'mentions', 'notices'];
  const filterLabel: Record<NotificationFilter, string> = { all: 'All', mentions: 'Mentions', notices: 'Notices' };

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
        user={user}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onBack}
        backLabel="Back"
        actions={
          <button
            type="button"
            aria-label="Mark all read"
            disabled={readBusy || loading || unread === 0}
            onClick={() => {
              haptic('light');
              void markAll();
            }}
            className="glass gx-press inline-flex h-11 min-h-[44px] items-center justify-center rounded-[22px] px-3.5 text-[13px] font-semibold text-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            Mark all read
          </button>
        }
      />
      <div className="mx-auto w-full max-w-[720px] px-4 pb-10 pt-1 min-[1000px]:pb-12">
        <div role="tablist" aria-label="Notification filters" className="relative mb-3 flex h-10 rounded-[14px] bg-fill p-[3px]">
          <span
            aria-hidden="true"
            className="absolute bottom-[3px] left-[3px] top-[3px] w-[calc((100%-6px)/3)] rounded-[11px] bg-surface shadow-[0_2px_8px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.05)] transition-transform duration-500 [transition-timing-function:cubic-bezier(.34,1.45,.5,1)] dark:bg-[#3a413e]"
            style={{ transform: `translateX(${FILTERS.indexOf(filter) * 100}%)` }}
          />
          {FILTERS.map((key, index) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onKeyDown={(event) => {
                  const next = event.key === 'Home' ? 0 : event.key === 'End' ? FILTERS.length - 1 : event.key === 'ArrowRight' ? (index + 1) % FILTERS.length : event.key === 'ArrowLeft' ? (index + FILTERS.length - 1) % FILTERS.length : -1;
                  if (next < 0) return;
                  event.preventDefault();
                  haptic('selection');
                  selectFilter(FILTERS[next]);
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                }}
                onClick={() => { haptic('selection'); selectFilter(key); }}
                className={`hit-44 relative z-10 grid h-full min-h-0 min-w-0 flex-1 place-items-center whitespace-nowrap px-2 text-[14px] font-semibold transition-colors ${active ? 'text-ink' : 'text-ink-2'}`}
              >
                {filterLabel[key]}
              </button>
            );
          })}
        </div>
        {unread > 0 && <p className="mb-2 px-1 text-[12px] font-semibold text-ink-2">{unread} unread</p>}
        {actionNotice && <p role="alert" className="mb-3 rounded-[16px] bg-warn-bg p-3 text-[14px] text-warn">{actionNotice}</p>}
        {caughtUp && (
          <p role="status" className="mb-3 rounded-[16px] bg-tint-bg p-3 text-center text-[14px] font-semibold text-tint-text">
            You’re all caught up
          </p>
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
            title="No notifications yet"
            body="New notices, replies and reminders will show here."
          />
        ) : visibleItems.length === 0 ? (
          <StateBlock
            icon={Bell}
            title="Nothing here"
            body="Try another filter."
          />
        ) : (
          <div className="space-y-5">
            {(['Today', 'Earlier'] as const).map((group) => {
              const grouped = visibleItems.filter(item => notificationGroup(item.createdAt) === group);
              if (grouped.length === 0) return null;
              return (
                <section key={group} aria-label={`${group} notifications`}>
                  <div className="sect mb-2 mt-1 px-1"><h2>{group}</h2></div>
                  <div className="gx-list-group grp">
                    {grouped.map((item) => {
                      const meta = KIND_META[item.kind] ?? KIND_META.system;
                      const isUnread = !item.readAt;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={readBusy}
                          onClick={() => {
                            haptic('light');
                            void openItem(item);
                          }}
                          className={`gx-list-row gx-press min-h-[52px] items-start text-left disabled:opacity-60 ${focusRing}`}
                          style={{ '--row-sep-left': '68px' } as React.CSSProperties}
                        >
                          <span
                            aria-hidden="true"
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-white"
                            style={{ backgroundColor: meta.color }}
                          >
                            <meta.icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`t-sub block ${isUnread ? 'font-semibold' : 'font-medium'} text-ink`}>
                              {item.title}
                            </span>
                            {item.body && <span className="l2 t-foot line-clamp-2 break-words text-ink-2">{item.body}</span>}
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1.5">
                            <span className="l3 t-cap whitespace-nowrap text-ink-3">{notificationTimeLabel(item.createdAt)}</span>
                            {isUnread && <span aria-label="Unread" className="h-[9px] w-[9px] rounded-full" style={{ backgroundColor: 'var(--tint2)' }} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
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
