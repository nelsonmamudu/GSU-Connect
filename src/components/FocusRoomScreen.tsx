import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import type { CalendarEvent } from '../types';
import type { StreakState } from '../lib/engagement';
import { recordFocusSessionComplete } from '../lib/campusEngagement';
import {
  appendFocusSession,
  FOCUS_RING_RADIUS,
  FOCUS_TOTAL_SECONDS,
  focusCourseOptions,
  SELF_STUDY_LABEL,
  focusSessionsTotalMinutes,
  focusRingOffset,
  formatFocusClock,
  readFocusSessionsToday,
  remainingFocusSeconds,
} from '../lib/focusRoom';
import { BACK_PRIORITY, useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import { haptic } from '../lib/haptics';
import { OverlayPortal } from './ui/OverlayPortal';
import { topModal, useDialogFocus } from '../lib/dialogFocus';
import { UserAvatar } from './UserAvatar';
import {
  listActiveFocusParticipants,
  setOwnFocusPresence,
  subscribeToFocusPresence,
  type FocusParticipant,
} from '../services/focusPresenceService';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

interface FocusRoomScreenProps {
  userId: string;
  calendarEvents: CalendarEvent[];
  activeCourseCode?: string | null;
  streak: StreakState;
  onClose: () => void;
}

export const FocusRoomScreen: React.FC<FocusRoomScreenProps> = ({
  userId,
  calendarEvents,
  activeCourseCode = null,
  streak,
  onClose,
}) => {
  const course = useMemo(
    () => focusCourseOptions(calendarEvents, activeCourseCode)[0] || '',
    [calendarEvents, activeCourseCode],
  );
  const courseLabel = course || SELF_STUDY_LABEL;
  const [running, setRunning] = useState(false);
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [left, setLeft] = useState(FOCUS_TOTAL_SECONDS);
  const [sessionsToday, setSessionsToday] = useState(() => readFocusSessionsToday(userId));
  const [focusers, setFocusers] = useState<FocusParticipant[]>([]);
  const [presenceAvailable, setPresenceAvailable] = useState<boolean | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const completingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(true);
  const touchStartY = useRef<number | null>(null);
  const streakRef = useRef(streak);
  streakRef.current = streak;

  const requestClose = useCallback(() => {
    if (running || left < FOCUS_TOTAL_SECONDS) setConfirmLeave(true);
    else onClose();
  }, [running, left, onClose]);

  useDialogFocus(true, dialogRef);
  useDialogFocus(confirmLeave, confirmRef);
  useBodyScrollLock(true);
  useAndroidBack(
    true,
    useCallback(() => {
      if (confirmLeave) setConfirmLeave(false);
      else requestClose();
      return true;
    }, [confirmLeave, requestClose]),
    BACK_PRIORITY.overlay,
  );

  useEffect(() => {
    activeRef.current = true;
    return () => { activeRef.current = false; };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (confirmLeave && topModal() === confirmRef.current) {
        event.stopPropagation();
        event.preventDefault();
        setConfirmLeave(false);
      } else if (topModal() === dialogRef.current) {
        event.stopPropagation();
        event.preventDefault();
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmLeave, requestClose]);

  const refreshFocusers = useCallback(async () => {
    try {
      const latest = await listActiveFocusParticipants();
      if (activeRef.current) {
        setFocusers(latest);
        setPresenceAvailable(true);
      }
    } catch {
      if (activeRef.current) {
        setFocusers([]);
        setPresenceAvailable(false);
      }
    }
  }, []);

  useEffect(() => {
    void refreshFocusers();
    const unsubscribe = subscribeToFocusPresence(() => { void refreshFocusers(); });
    const refreshTimer = window.setInterval(() => { void refreshFocusers(); }, 15_000);
    return () => {
      window.clearInterval(refreshTimer);
      unsubscribe();
    };
  }, [refreshFocusers]);

  useEffect(() => {
    const publish = () => {
      void setOwnFocusPresence(userId, running, course).catch(() => undefined);
    };
    publish();
    if (!running) return;
    const heartbeat = window.setInterval(publish, 30_000);
    return () => {
      window.clearInterval(heartbeat);
      void setOwnFocusPresence(userId, false, '').catch(() => undefined);
    };
  }, [userId, running, course]);

  const finishSession = useCallback(async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    setRunning(false);
    setEndsAtMs(null);
    setLeft(0);
    setConfirmLeave(false);
    haptic('success');
    const logged = appendFocusSession(userId, course || SELF_STUDY_LABEL, Date.now(), FOCUS_TOTAL_SECONDS / 60);
    setSessionsToday(logged);
    try {
      const before = streakRef.current;
      const { synced, snapshot } = await recordFocusSessionComplete(userId);
      const after: StreakState =
        synced && snapshot?.streak
          ? {
              current: snapshot.streak.current,
              longest: snapshot.streak.longest,
              activeToday: snapshot.streak.activeToday,
              activeDays: snapshot.activeDays,
            }
          : before;
      if (activeRef.current) streakRef.current = after;
    } catch {
      // The local session remains recorded if the network is unavailable.
    } finally {
      completingRef.current = false;
      if (activeRef.current) {
        window.dispatchEvent(new CustomEvent('gsu:toast', {
          detail: { text: 'Sprint complete. Streak +1', tone: 'success' },
        }));
        onClose();
      }
    }
  }, [course, onClose, userId]);

  useEffect(() => {
    if (!running || endsAtMs === null) return;
    const tick = () => {
      const remaining = remainingFocusSeconds(endsAtMs, Date.now(), FOCUS_TOTAL_SECONDS);
      setLeft(remaining);
      if (remaining <= 0) void finishSession();
    };
    tick();
    const interval = window.setInterval(tick, 250);
    const onVisible = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [running, endsAtMs, finishSession]);

  useEffect(() => {
    if (!running) return;
    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    const request = () => {
      if (document.hidden || cancelled) return;
      nav.wakeLock?.request('screen').then((lock) => {
        if (cancelled) void lock.release().catch(() => undefined);
        else {
          sentinel = lock;
          lock.addEventListener?.('release', () => { if (sentinel === lock) sentinel = null; });
        }
      }).catch(() => undefined);
    };
    request();
    const onVisible = () => { if (!document.hidden && !sentinel) request(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      if (sentinel) void sentinel.release().catch(() => undefined);
    };
  }, [running]);

  const toggleRunning = () => {
    haptic('medium');
    if (running) {
      setRunning(false);
      setEndsAtMs(null);
      return;
    }
    setEndsAtMs(Date.now() + left * 1000);
    setRunning(true);
  };

  const requestCloseFromSwipe = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartY.current;
    touchStartY.current = null;
    if (start !== null && event.changedTouches[0].clientY - start > 72) requestClose();
  };

  const circumference = 2 * Math.PI * FOCUS_RING_RADIUS;
  const activeFocusers = useMemo(() => focusers.slice(0, 6), [focusers]);
  const focusedMinutes = focusSessionsTotalMinutes(sessionsToday);

  return (
    <OverlayPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Focus room"
        ref={dialogRef}
        tabIndex={-1}
        className="fixed inset-0 z-[60] overflow-y-auto bg-[#0c0816] text-white"
        style={{ background: 'radial-gradient(120% 70% at 50% 0%, #3a2a66, #1a1330 60%, #0c0816)' }}
        onTouchStart={(event) => {
          const target = event.target as HTMLElement;
          touchStartY.current = target.closest('button') ? null : event.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={requestCloseFromSwipe}
      >
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-5 pb-[max(40px,env(safe-area-inset-bottom))] pt-[max(10px,env(safe-area-inset-top))]">
          <header className="flex h-11 shrink-0 items-center justify-between">
            <button
              type="button"
              onClick={() => { haptic('light'); requestClose(); }}
              aria-label="Close focus room"
              className="glass grid h-11 w-11 place-items-center rounded-full text-white gx-press"
              style={{
                backgroundColor: 'rgba(60,50,100,0.4)',
                ['--glass-rgb' as string]: '60,50,100',
              }}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div
              className="glass-pill flex h-[34px] items-center gap-2 rounded-full px-[14px] text-[12px] font-semibold text-white"
              aria-live="polite"
              style={{
                backgroundColor: 'rgba(60,50,100,0.4)',
                ['--glass-rgb' as string]: '60,50,100',
              }}
            >
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#4BE0A0]" aria-hidden="true" />
              <span>{presenceAvailable === null ? 'Checking live focus…' : !presenceAvailable ? 'Live count unavailable' : focusers.length ? `${focusers.length} focusing now` : 'Be the first to focus'}</span>
            </div>
          </header>

          <main className="flex flex-1 flex-col items-center justify-center gap-7 pb-10 pt-6">
            <div className="relative grid h-[260px] w-[260px] place-items-center">
              <svg width="260" height="260" viewBox="0 0 260 260" aria-hidden="true" className="-rotate-90">
                <circle cx="130" cy="130" r={FOCUS_RING_RADIUS} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="12" />
                <circle
                  cx="130"
                  cy="130"
                  r={FOCUS_RING_RADIUS}
                  fill="none"
                  stroke="#4BE0A0"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={focusRingOffset(left, FOCUS_TOTAL_SECONDS)}
                  className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                />
              </svg>
              <div className="absolute text-center" role="timer" aria-live="off" aria-label={`${formatFocusClock(left)} remaining`}>
                <p className="font-mono text-[58px] font-normal leading-none tracking-[-0.03em] text-white tabular-nums">
                  {formatFocusClock(left)}
                </p>
                <p className="mt-2 text-[13px] text-white/70">{courseLabel}</p>
              </div>
            </div>

            {activeFocusers.length > 0 && (
              <div className="flex items-center" role="list" aria-label={`${focusers.length} people focusing now`}>
                {activeFocusers.map((person, index) => (
                  <span
                    key={person.uid}
                    role="listitem"
                    className={`relative h-9 w-9 overflow-hidden rounded-full border-[3px] border-[#1a1330] ${index ? '-ml-[10px]' : ''}`}
                    title={person.fullName}
                  >
                    <UserAvatar
                      name={person.fullName}
                      photoURL={person.photoURL}
                      avatarId={person.avatarId}
                      size="sm"
                      roundedClass="rounded-full"
                      className="!h-[30px] !w-[30px]"
                    />
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={toggleRunning}
              aria-label={running ? 'Pause focus sprint' : left < FOCUS_TOTAL_SECONDS ? 'Resume focus sprint' : 'Start focus sprint'}
              className="glass gx-press flex h-[60px] w-[180px] items-center justify-center gap-2.5 rounded-full text-[18px] font-semibold text-white transition-transform duration-200 active:scale-[0.98]"
              style={{
                backgroundColor: 'rgba(255,255,255,0.14)',
                ['--glass-rgb' as string]: '60,50,100',
              }}
            >
              {running ? <Pause className="h-5 w-5 fill-current" aria-hidden="true" /> : <Play className="h-5 w-5 fill-current" aria-hidden="true" />}
              <span>{running ? 'Pause' : left < FOCUS_TOTAL_SECONDS ? 'Resume' : 'Start'}</span>
            </button>

            <p className="sr-only" aria-live="polite">
              Today: {sessionsToday.length} sessions, {focusedMinutes} minutes focused. Campus streak {streak.current} days.
            </p>
          </main>
        </div>

        {confirmLeave && (
          <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmLeave(false);
          }}>
            <div
              ref={confirmRef}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="focus-end-title"
              aria-describedby="focus-end-copy"
              tabIndex={-1}
              className="glass-strong gx-sheet-enter w-full max-w-[360px] rounded-[28px] p-5 text-ink"
            >
              <h2 id="focus-end-title" className="text-[20px] font-semibold">End this sprint?</h2>
              <p id="focus-end-copy" className="mt-2 text-[15px] leading-snug text-ink-2">Your streak keeps going if you finish one sprint today.</p>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-full bg-danger px-3 text-[14px] font-semibold text-white gx-press"
                >
                  End sprint
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLeave(false)}
                  className="min-h-[44px] rounded-full bg-brand-fill px-3 text-[14px] font-semibold text-on-brand gx-press"
                >
                  Keep focusing
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </OverlayPortal>
  );
};
