import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Flame, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import type { CalendarEvent } from '../types';
import type { StreakState } from '../lib/engagement';
import { recordFocusSessionComplete } from '../lib/campusEngagement';
import {
  appendFocusSession,
  describeFocusCompletion,
  FOCUS_RING_RADIUS,
  FOCUS_TOTAL_SECONDS,
  focusCourseOptions,
  focusRingOffset,
  formatFocusClock,
  readFocusSessionsToday,
  remainingFocusSeconds,
  SELF_STUDY_LABEL,
} from '../lib/focusRoom';
import { BACK_PRIORITY, useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import { haptic } from '../lib/haptics';
import { OverlayPortal } from './ui/OverlayPortal';
import { SheetPicker } from './ui/SheetPicker';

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

/**
 * Focus Room (prototype `Focus`): 25:00 circular Pomodoro on `#0e1513`.
 *
 * The prototype's "Studying with you right now" avatars and fixed streak count
 * were hardcoded demo data. This renders only real facts: the student's own
 * timetable course codes, completed sessions stored on this device today, and
 * the streak from `campus_streaks`.
 */
export const FocusRoomScreen: React.FC<FocusRoomScreenProps> = ({
  userId,
  calendarEvents,
  activeCourseCode = null,
  streak,
  onClose,
}) => {
  const courseOptions = useMemo(
    () => focusCourseOptions(calendarEvents, activeCourseCode),
    [calendarEvents, activeCourseCode],
  );
  const [course, setCourse] = useState<string>(() => courseOptions[0] ?? SELF_STUDY_LABEL);
  const [running, setRunning] = useState(false);
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [left, setLeft] = useState(FOCUS_TOTAL_SECONDS);
  const [sessionsToday, setSessionsToday] = useState(() => readFocusSessionsToday(userId).length);
  const [notice, setNotice] = useState<string | null>(null);
  const completingRef = useRef(false);
  const streakRef = useRef(streak);
  streakRef.current = streak;

  useBodyScrollLock(true);
  useAndroidBack(
    true,
    useCallback(() => {
      onClose();
      return true;
    }, [onClose]),
    BACK_PRIORITY.overlay,
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const finishSession = useCallback(async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    setRunning(false);
    setEndsAtMs(null);
    setLeft(FOCUS_TOTAL_SECONDS);
    haptic('success');
    const before = streakRef.current;
    const logged = appendFocusSession(userId, course);
    setSessionsToday(logged.length);
    const { synced, snapshot } = await recordFocusSessionComplete(userId);
    const after: StreakState =
      synced && snapshot?.streak
        ? {
            current: snapshot.streak.current,
            longest: snapshot.streak.longest,
            activeToday: snapshot.streak.activeToday,
            activeDays: snapshot.activeDays,
          }
        : streakRef.current;
    setNotice(describeFocusCompletion({ before, after, synced }));
    completingRef.current = false;
  }, [course, userId]);

  // Wall-clock tick: checks Date.now() against endsAtMs so a locked screen or
  // backgrounded tab still finishes on time when the student returns.
  useEffect(() => {
    if (!running || endsAtMs === null) return;
    const tick = () => {
      const remaining = remainingFocusSeconds(endsAtMs, Date.now());
      setLeft(remaining);
      if (remaining <= 0) void finishSession();
    };
    tick();
    const interval = window.setInterval(tick, 250);
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [running, endsAtMs, finishSession]);

  // Best-effort screen wake lock while a session runs (supported on Android Chrome).
  useEffect(() => {
    if (!running) return;
    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    };
    const request = () => {
      if (document.hidden || cancelled) return;
      nav.wakeLock
        ?.request('screen')
        .then((lock) => {
          if (cancelled) void lock.release().catch(() => undefined);
          else sentinel = lock;
        })
        .catch(() => undefined);
    };
    request();
    const onVisible = () => {
      if (!document.hidden && !sentinel) request();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      if (sentinel) void sentinel.release().catch(() => undefined);
    };
  }, [running]);

  const toggleRunning = () => {
    haptic('medium');
    setNotice(null);
    if (running) {
      setRunning(false);
      setEndsAtMs(null);
      return;
    }
    setEndsAtMs(Date.now() + left * 1000);
    setRunning(true);
  };

  const reset = () => {
    haptic('light');
    setRunning(false);
    setEndsAtMs(null);
    setLeft(FOCUS_TOTAL_SECONDS);
    setNotice(null);
  };

  const circumference = 2 * Math.PI * FOCUS_RING_RADIUS;
  const statusLabel = running
    ? 'Stay with it'
    : left < FOCUS_TOTAL_SECONDS
      ? 'Paused'
      : 'Ready when you are';
  const focusedMinutes = sessionsToday * 25;

  return (
    <OverlayPortal>
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Focus room"
      className="fixed inset-0 z-[80] overflow-y-auto bg-[#0e1513] text-white"
    >
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(60% 40% at 50% 30%, rgba(5,140,92,0.45), transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div
        className="relative mx-auto flex min-h-full w-full max-w-md flex-col items-center px-6 pb-[max(24px,env(safe-area-inset-bottom))]"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}
      >
        <div className="flex w-full items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onClose();
            }}
            aria-label="Back from focus room"
            className="gx-press glass-dark grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold text-white/80">
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            25 min Pomodoro
          </span>
        </div>

        <div className="mt-8 w-full text-center sm:mt-12">
          <p className="text-[15px] font-semibold text-white/70">Focus room</p>
          <div className="mx-auto mt-3 flex max-w-[280px] justify-center">
            <SheetPicker
              label="Course for this focus session"
              value={course}
              disabled={running}
              tone="dark"
              icon={Timer}
              options={[
                ...courseOptions.map((code) => ({ value: code, label: code })),
                { value: SELF_STUDY_LABEL, label: SELF_STUDY_LABEL },
              ]}
              onChange={setCourse}
              className="w-auto min-w-[180px] max-w-full justify-center px-5 text-[16px] font-bold"
              buttonClassName="[&>span:nth-child(2)]:flex-none"
            />
          </div>
        </div>

        <div className="relative mt-8 grid place-items-center">
          <svg
            width="260"
            height="260"
            viewBox="0 0 260 260"
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="130"
              cy="130"
              r={FOCUS_RING_RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="12"
            />
            <circle
              cx="130"
              cy="130"
              r={FOCUS_RING_RADIUS}
              fill="none"
              stroke="#2fd48c"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={focusRingOffset(left)}
              className={running ? 'transition-[stroke-dashoffset] duration-1000 ease-linear' : ''}
            />
          </svg>
          <div
            className="absolute text-center"
            role="timer"
            aria-live="off"
            aria-label={`${formatFocusClock(left)} remaining`}
          >
            <p className="font-display text-[68px] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
              {formatFocusClock(left)}
            </p>
            <p className="mt-2 text-[14px] text-white/60">{statusLabel}</p>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-4">
          <button
            type="button"
            onClick={reset}
            aria-label="Reset timer"
            className="gx-press glass-dark grid h-14 w-14 place-items-center rounded-full text-white"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleRunning}
            aria-label={running ? 'Pause timer' : 'Start focus session'}
            className="gx-press grid h-[72px] w-[72px] place-items-center rounded-full bg-[#2fd48c] text-[#03241a] shadow-[0_8px_30px_rgba(47,212,140,0.35)]"
          >
            {running ? (
              <Pause className="h-7 w-7 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-7 w-7 translate-x-0.5 fill-current" aria-hidden="true" />
            )}
          </button>
        </div>

        {notice && (
          <div
            role="status"
            className="mt-7 flex w-full items-start gap-2.5 rounded-[22px] border border-[#2fd48c]/40 bg-[#2fd48c]/15 p-4 text-left"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2fd48c]" aria-hidden="true" />
            <p className="text-[14px] font-semibold leading-snug text-white">{notice}</p>
          </div>
        )}

        <div className="glass-dark mt-8 w-full rounded-[28px] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.07em] text-white/55">
                Today on this device
              </p>
              <p className="mt-1 text-[16px] font-bold text-white tabular-nums">
                {sessionsToday === 0 ? (
                  'No sessions yet'
                ) : (
                  <>
                    {sessionsToday} {sessionsToday === 1 ? 'session' : 'sessions'}
                    <span className="font-medium text-white/65"> · {focusedMinutes} min focused</span>
                  </>
                )}
              </p>
            </div>
            {/* The sessions and minutes are local to this device; the flame is
                the account's campus streak, so it says so rather than sitting
                beside the device numbers as a bare digit. */}
            <span
              aria-label={`Campus streak: ${streak.current} ${streak.current === 1 ? 'day' : 'days'}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-bold text-white tabular-nums"
            >
              <Flame className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" fill="currentColor" />
              {streak.current}-day streak
            </span>
          </div>
          <p className="mt-3 border-t border-white/10 pt-3 text-[13px] leading-relaxed text-white/65">
            {streak.current > 0
              ? streak.activeToday
                ? `Your ${streak.current}-day streak is already counted for today. Every finished block still adds to your focused time.`
                : `Finish all 25 minutes to count today toward your ${streak.current}-day streak.`
              : 'Finish all 25 minutes to count today toward your campus streak.'}
          </p>
        </div>
      </div>
    </div>
    </OverlayPortal>
  );
};
