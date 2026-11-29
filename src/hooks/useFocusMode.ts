import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CalendarEvent } from '../types';
import {
  findFocusSession,
  formatFocusEnd,
  readFocusSimulation,
  writeFocusSimulation,
  type FocusSession,
} from '../lib/focusMode';

export interface FocusModeState {
  active: boolean;
  session: FocusSession | null;
  /** True when the state comes from the simulation toggle, not the clock. */
  simulating: boolean;
  /** Preformatted "until 11:00", or null. */
  endsAtLabel: string | null;
  toggleSimulation: () => void;
}

/**
 * Focus Mode is on while a timetable entry covers the current minute, or while
 * the simulation toggle is on. Re-evaluated every minute so a session ends on
 * its own without a reload.
 */
export function useFocusMode(
  events: CalendarEvent[] | undefined,
  nowMs?: number
): FocusModeState {
  const [tick, setTick] = useState(0);
  const [simulating, setSimulating] = useState<boolean>(() => readFocusSimulation());

  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const now = useMemo(() => new Date(nowMs ?? Date.now()), [nowMs, tick]);
  const session = useMemo(() => findFocusSession(events, now), [events, now]);

  const toggleSimulation = useCallback(() => {
    setSimulating((previous) => {
      const next = !previous;
      writeFocusSimulation(next);
      return next;
    });
  }, []);

  return {
    active: simulating || session !== null,
    session,
    simulating,
    endsAtLabel: session ? formatFocusEnd(session.endsAt) : null,
    toggleSimulation,
  };
}
