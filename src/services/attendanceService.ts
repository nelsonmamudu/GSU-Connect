import { supabase } from '../lib/supabase';
import type { AttendanceOverview } from '../lib/attendance';
import { isCheckinBackendUnavailableError } from '../lib/classCheckinHelpers';

export { isCheckinBackendUnavailableError };

/**
 * The signed-in student's own attendance. The RPC takes no arguments and reads
 * `auth.uid()` itself, so there is nothing here that could ask about someone
 * else. Signed-out callers are rejected by the function, not by this wrapper.
 */
export async function fetchMyAttendanceOverview(): Promise<AttendanceOverview> {
  const { data, error } = await supabase.rpc('my_attendance_overview');
  if (error) throw error;
  const payload = (data ?? {}) as Partial<AttendanceOverview>;
  return {
    late_after_start_minutes: payload.late_after_start_minutes ?? 0,
    overall: payload.overall ?? {
      total_sessions: 0,
      attended: 0,
      late: 0,
      absent: 0,
      present: 0,
      percentage: 0,
      current_streak: 0,
    },
    courses: Array.isArray(payload.courses) ? payload.courses : [],
  };
}
