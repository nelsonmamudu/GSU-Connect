import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMyAttendanceOverview } from '../services/attendanceService';
import { isCheckinBackendUnavailableError } from '../lib/classCheckinHelpers';
import { requestErrorText } from '../lib/requestError';
import type { AttendanceOverview } from '../lib/attendance';

export interface AttendanceOverviewState {
  overview: AttendanceOverview | null;
  loading: boolean;
  error: string | null;
  /** The check-in tables are not on this deployment yet. */
  backendUnavailable: boolean;
  refresh: () => void;
}

/**
 * Reads `my_attendance_overview()` once for the signed-in student and keeps the
 * answer for as long as the screens that need it are mounted.
 *
 * `enabled` lets a caller that only *sometimes* shows attendance (For You's
 * Today card) stay quiet on the other segments instead of paying for a request
 * it will not draw.
 */
export function useAttendanceOverview({
  enabled = true,
  userId,
}: {
  enabled?: boolean;
  userId?: string | null;
} = {}): AttendanceOverviewState {
  const [overview, setOverview] = useState<AttendanceOverview | null>(null);
  const [loading, setLoading] = useState(Boolean(enabled && userId));
  const [error, setError] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [nonce, setNonce] = useState(0);
  const requestedFor = useRef<string | null>(null);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    if (!enabled || !userId) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    // A repeat visit keeps the numbers on screen; only the first read shows a
    // skeleton, so the Today chip never flickers away and back.
    if (requestedFor.current !== userId) setLoading(true);
    fetchMyAttendanceOverview()
      .then((next) => {
        if (!active) return;
        requestedFor.current = userId;
        setOverview(next);
        setError(null);
        setBackendUnavailable(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (isCheckinBackendUnavailableError(err)) {
          setBackendUnavailable(true);
          setOverview(null);
        } else {
          setError(requestErrorText(err, 'Could not load your attendance.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled, userId, nonce]);

  return { overview, loading, error, backendUnavailable, refresh };
}
