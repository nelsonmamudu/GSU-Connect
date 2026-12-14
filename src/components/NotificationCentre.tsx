import { matchesNotificationFilter, notificationGroup, notificationTimeLabel, storedNotificationFilter, type NotificationFilter } from '../lib/notificationPresentation';
import { parseNotificationLink } from '../lib/deepLink';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BellRing, CheckCheck, Megaphone, MessageSquare, Shield } from 'lucide-react';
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
import { IconTile, type IconTileTone } from './ui/IconTile';
import { Button } from './ui/Button';
import { focusRing } from './ui/styles';
import { topModal } from '../lib/dialogFocus';
import { GlassSegmented } from './ui/Glass';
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

const FILTERS: {id: NotificationFilter; label: string}[] = [
  {id:'all', label:'All'}, {id:'mentions',label:'Mentions'}, {id:'notices',label:'Notices'},
];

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

  return { items, unread, loading, error, readBusy, actionNotice, refresh, retry, openItem, markAll };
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
  const { items, unread, loading, error, readBusy, actionNotice, retry, openItem, markAll } =
    useNotifications(user.uid, onOpenLink);
  const [filter, setFilter] = useState<NotificationFilter>(() => storedNotificationFilter(user.uid));
  const filtered = items.filter(item => matchesNotificationFilter(item, filter));
  const chooseFilter = (next: NotificationFilter) => {
    setFilter(next);
    try { sessionStorage.setItem(`gsu_notification_filter_${user.uid}`, next); } catch { /* In-memory selection remains usable. */ }
  };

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
          <Button
              size="sm"
              variant="secondary"
              disabled={readBusy || loading || unread === 0}
              onClick={() => void markAll()}
              className="gap-1.5 px-3.5 text-[13px]"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all read
            </Button>
        }
      />
      <div className="mx-auto w-full max-w-[720px] px-4 pb-36 pt-1 min-[1000px]:pb-12">
        {actionNotice && <p role="alert" className="mb-3 rounded-[16px] bg-warn-bg p-3 text-[14px] text-warn">{actionNotice}</p>}

        {!loading && !error && (
          <GlassSegmented label="Filter notifications" value={filter}
            items={FILTERS.map(f => ({key:f.id,label:f.label}))}
            onChange={chooseFilter} className="mb-[14px]" />
        )}

        {loading ? (
          <SkeletonRows label="Loading notifications…" rows={4} className="-mx-4" />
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
            body="When classmates and lecturers reach out, you’ll see it here."
          />
        ) : filtered.length === 0 ? (
          <StateBlock
            icon={Bell}
            title="Nothing here"
            body="Mentions and notices will show up here."
          />
        ) : (
          <div className="space-y-6">
            {(['Today', 'Earlier'] as const).map((group) => {
              const grouped = filtered.filter(item => notificationGroup(item.createdAt) === group);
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
                        <li key={item.id}>
                          <button
                            type="button"
                            disabled={readBusy}
                            onClick={() => {
                              haptic('light');
                              void openItem(item);
                            }}
                            className={`gx-list-row cursor-pointer items-center disabled:opacity-60 ${focusRing}`}
                            style={{ '--row-sep-left': '72px' } as React.CSSProperties}
                          >
                            <IconTile icon={meta.icon} tone={meta.tone} size="lg" />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[15px] font-semibold leading-[1.25] text-ink">{item.title}</span>
                              {item.body && (
                                <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">
                                  {item.body}
                                </span>
                              )}
                            </span>
                            <span className="flex shrink-0 flex-col items-end gap-1.5">
                              <span className="text-[12px] tabular-nums text-ink-2">{notificationTimeLabel(item.createdAt)}</span>
                              {isUnread && <span aria-label="Unread" className="h-[9px] w-[9px] rounded-full bg-brand-fill" />}
                            </span>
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
        {filter === 'mentions' && !loading && !error && <p className="mt-4 text-[13px] leading-snug text-ink-2">Message and post activity. Tagged mentions are not separately identified.</p>}
        {items.length >= 30 && <p className="mt-4 text-[13px] text-ink-2">Showing the latest 30 notifications. Older notifications are not loaded.</p>}
      </div>
    </>
  );
};

export const NotificationBell: React.FC<{ uid: string; onOpen: () => void }> = props => <NotificationBellBody key={props.uid} {...props} />;
export const NotificationsScreen: React.FC<NotificationsScreenProps> = props => <NotificationsScreenBody key={props.user.uid} {...props} />;
export default NotificationsScreen;
