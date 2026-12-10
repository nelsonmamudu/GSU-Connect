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
  FOCUS_MODES,
  SELF_STUDY_LABEL,
  focusModeById,
  focusSessionsTotalMinutes,
  type FocusModeId,
  focusCourseOptions,
  focusRingOffset,
  formatFocusClock,
  readFocusSessionsToday,
  remainingFocusSeconds,
} from '../lib/focusRoom';
import { BACK_PRIORITY, useAndroidBack } from '../lib/backButton';
import { useBodyScrollLock } from '../lib/scrollLock';
import { haptic } from '../lib/haptics';
import { OverlayPortal } from './ui/OverlayPortal';
import { SheetPicker } from './ui/SheetPicker';
import { GlassSheet } from './ui/Glass';
import { topModal, useDialogFocus } from '../lib/dialogFocus';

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
  const [modeId, setModeId] = useState<FocusModeId>('self');
  // Duration follows the chosen mode: Deep work really is 50 minutes.
  const totalSeconds = focusModeById(modeId).minutes * 60;
  const [running, setRunning] = useState(false);
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [left, setLeft] = useState(FOCUS_TOTAL_SECONDS);
  const [sessionsToday, setSessionsToday] = useState(() => readFocusSessionsToday(userId));
  const [notice, setNotice] = useState<string | null>(null);
  const completingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  useDialogFocus(true, dialogRef);
  const requestClose = useCallback(() => {
    if (running || left < totalSeconds) setConfirmLeave(true);
    else onClose();
  }, [running, left, totalSeconds, onClose]);
  const activeRef = useRef(true);
  useEffect(() => { activeRef.current = true; return () => { activeRef.current = false; }; }, []);
  const streakRef = useRef(streak);
  streakRef.current = streak;

  useBodyScrollLock(true);
  useAndroidBack(
    true,
    useCallback(() => {
      requestClose();
      return true;
    }, [requestClose]),
    BACK_PRIORITY.overlay,
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && topModal() === dialogRef.current) {
        event.stopPropagation();
        event.preventDefault();
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  const finishSession = useCallback(async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    setRunning(false);
    setEndsAtMs(null);
    setLeft(totalSeconds);
    setConfirmLeave(false);
    haptic('success');
    const before = streakRef.current;
    // Store how long this block really was, so a 50-minute session is not
    // later reported as 25 minutes of focused time.
    const logged = appendFocusSession(userId, course, Date.now(), totalSeconds / 60);
    setSessionsToday(logged);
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
    if (activeRef.current) setNotice(describeFocusCompletion({ before, after, synced, minutes: totalSeconds / 60 }));
    completingRef.current = false;
  }, [course, userId, totalSeconds]);

  // Wall-clock tick: checks Date.now() against endsAtMs so a locked screen or
  // backgrounded tab still finishes on time when the student returns.
  useEffect(() => {
    if (!running || endsAtMs === null) return;
    const tick = () => {
      const remaining = remainingFocusSeconds(endsAtMs, Date.now(), totalSeconds);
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
          else {
            sentinel = lock;
            lock.addEventListener?.('release', () => { if (sentinel === lock) sentinel = null; });
          }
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
    setLeft(totalSeconds);
    setNotice(null);
  };

  const circumference = 2 * Math.PI * FOCUS_RING_RADIUS;
  const statusLabel = running
    ? 'Stay with it'
    : left < totalSeconds
      ? 'Paused'
      : 'Ready when you are';
  const finishedSessions = sessionsToday.length;
  const focusedMinutes = focusSessionsTotalMinutes(sessionsToday);

  return (
    <OverlayPortal>
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Focus room"
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-[60] overflow-y-auto bg-[#0e1513] text-white"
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
              requestClose();
            }}
            aria-label="Back from focus room"
            className="gx-press glass-dark grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold text-white/80">
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            {focusModeById(modeId).minutes} min · {focusModeById(modeId).label}
          </span>
        </div>

        <div className="mt-8 w-full text-center sm:mt-12">
          <p className="text-[15px] font-semibold text-white/70">Focus room</p>
          {/* Mode chips, as the prototype has them. The duration changes with
              the mode, so this is a real choice rather than a label. */}
          <div
            role="group"
            aria-label="Focus mode"
            className="mx-auto mt-3 flex max-w-[320px] flex-wrap justify-center gap-1.5 rounded-[24px] bg-white/10 p-1"
          >
            {FOCUS_MODES.map((mode) => {
              const on = modeId === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={on}
                  disabled={running}
                  onClick={() => {
                    if (running) return;
                    haptic('selection');
                    setModeId(mode.id);
                    setLeft(mode.minutes * 60);
                  }}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold transition-colors disabled:opacity-50 ${
                    on ? 'bg-white text-[#0b0f0d]' : 'text-white/70'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
          {/* With no timetable courses there is nothing to choose between, and an
              empty "Choose…" control is worse than no control at all. */}
          <div className={`mx-auto mt-3 max-w-[280px] justify-center ${courseOptions.length === 0 ? 'hidden' : 'flex'}`}>
            <SheetPicker
              label="Course for this focus session"
              value={course}
              disabled={running}
              tone="dark"
              icon={Timer}
              options={[
                ...courseOptions.map((code) => ({ value: code, label: code })),
                // Distinct wording from the Self study *mode* chip above, so the
                // two rows no longer read as one duplicated control.
                { value: SELF_STUDY_LABEL, label: 'No course' },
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
              strokeDashoffset={focusRingOffset(left, totalSeconds)}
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.07em] text-white/55">
                Today on this device
              </p>
              <p className="mt-1 text-[16px] font-bold text-white tabular-nums">
                {finishedSessions === 0 ? (
                  'No sessions yet'
                ) : (
                  <>
                    {finishedSessions} {finishedSessions === 1 ? 'session' : 'sessions'}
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
                : `Finish all ${focusModeById(modeId).minutes} minutes to count today toward your ${streak.current}-day streak.`
              : `Finish all ${focusModeById(modeId).minutes} minutes to count today toward your campus streak.`}
          </p>
        </div>
      </div>
    </div>
    <GlassSheet open={confirmLeave} onClose={() => setConfirmLeave(false)} title="Leave focus room?">
      <p className="text-[15px] leading-relaxed text-ink-2">This unfinished session won’t count. Stay to keep your timer running, or leave to discard it.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => setConfirmLeave(false)} className="min-h-[44px] flex-1 rounded-full bg-tint-bg px-4 font-semibold text-brand">Stay</button>
        <button type="button" onClick={onClose} className="min-h-[44px] flex-1 rounded-full bg-fill px-4 font-semibold text-ink">Leave session</button>
      </div>
    </GlassSheet>
    </OverlayPortal>
  );
};
