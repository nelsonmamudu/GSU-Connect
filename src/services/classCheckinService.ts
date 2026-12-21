import { supabase } from '../lib/supabase';
import { isCheckinBackendUnavailableError } from '../lib/classCheckinHelpers';

export { isCheckinBackendUnavailableError };

export interface ActiveClassCheckinSession {
  id: string;
  course_code: string;
  course_title: string;
  venue: string;
  department: string;
  level: string | null;
  session_date: string;
  expires_at: string;
  created_by: string;
  creator_name: string;
  is_creator: boolean;
  attendee_count: number;
  checked_in_at: string | null;
}

export interface OpenedCheckinSession {
  id: string;
  /** Current rotating code at the moment the server answered. */
  code: string;
  /**
   * Per-session secret. Present only for the creator (from open, or from the
   * roster when the caller created the session). Null for other roster
   * viewers. Never present in list_active_class_checkin_sessions.
   */
  code_secret?: string | null;
  code_step?: number;
  code_step_seconds?: number;
  code_window_ends_at?: string;
  server_now_ms?: number;
  course_code: string;
  course_title: string;
  venue: string;
  department: string;
  level: string | null;
  session_date: string;
  expires_at: string;
  active: boolean;
}

export interface CheckinAttendeeRow {
  student_id: string;
  full_name: string;
  id_number: string;
  level: string;
  checked_in_at: string;
}

export interface CheckinRosterResult {
  session: OpenedCheckinSession;
  attendees: CheckinAttendeeRow[];
}

export interface SubmittedCheckinResult {
  session_id: string;
  checked_in_at: string;
  course_code: string;
  course_title: string;
  venue: string;
}

export async function listActiveClassCheckinSessions(): Promise<ActiveClassCheckinSession[]> {
  const { data, error } = await supabase.rpc('list_active_class_checkin_sessions');
  if (error) throw error;
  return Array.isArray(data) ? (data as ActiveClassCheckinSession[]) : [];
}

export async function openClassCheckinSession(input: {
  courseCode: string;
  courseTitle?: string;
  venue?: string;
  level?: string | null;
  durationMinutes?: number;
}): Promise<OpenedCheckinSession> {
  const { data, error } = await supabase.rpc('open_class_checkin_session', {
    p_course_code: input.courseCode,
    p_course_title: input.courseTitle ?? '',
    p_venue: input.venue ?? '',
    p_level: input.level ?? null,
    p_duration_minutes: input.durationMinutes ?? 60,
  });
  if (error) throw error;
  return data as OpenedCheckinSession;
}

export async function closeClassCheckinSession(sessionId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('close_class_checkin_session', {
    p_session_id: sessionId,
  });
  if (error) throw error;
  return Boolean(data);
}

export async function submitClassCheckin(
  sessionId: string,
  code: string,
): Promise<SubmittedCheckinResult> {
  const { data, error } = await supabase.rpc('submit_class_checkin', {
    p_session_id: sessionId,
    p_code: code,
  });
  if (error) throw error;
  return data as SubmittedCheckinResult;
}

export async function fetchClassCheckinRoster(sessionId: string): Promise<CheckinRosterResult> {
  const { data, error } = await supabase.rpc('fetch_class_checkin_roster', {
    p_session_id: sessionId,
  });
  if (error) throw error;
  return data as CheckinRosterResult;
}
