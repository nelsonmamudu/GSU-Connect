import { supabase } from '../lib/supabase';
import { isCheckinBackendUnavailableError } from '../lib/classCheckinHelpers';

export { isCheckinBackendUnavailableError };

/** How the server marked a record. The app never computes this itself. */
export type CheckinMark = 'present' | 'late' | 'absent';

/**
 * Why a record is flagged. A flag is information for the lecturer, never a
 * reason to refuse a check-in: `location_off` means no fix was sent,
 * `far_from_room` means the fix was outside the room radius.
 */
export type CheckinFlag = 'location_off' | 'far_from_room' | null;

/** What the device told the server about its location. */
export type CheckinLocationState = 'granted' | 'denied' | 'unavailable' | 'off' | 'not_now';

export interface CheckinRecordSummary {
  status: CheckinMark;
  checked_in_at: string;
  flag: CheckinFlag;
  distance_m: number | null;
}

/**
 * A session that is open for the signed-in student's own class right now.
 * `uses_location` is true only when the lecturer gave the session a room
 * position, which is what decides the pin icon on the tile; the location
 * permission is still only ever asked for when Check in is tapped.
 */
export interface ActiveClassCheckinSession {
  id: string;
  course_code: string;
  course_title: string;
  venue: string;
  venue_lat: number | null;
  venue_lng: number | null;
  radius_m: number;
  uses_location: boolean;
  department: string;
  level: string | null;
  session_date: string;
  starts_at: string;
  opens_at: string;
  expires_at: string;
  status: 'open' | 'closed';
  seconds_left: number;
  created_by: string;
  creator_name: string;
  is_creator: boolean;
  attendee_count: number;
  expected_count: number;
  my_record: CheckinRecordSummary | null;
}

export interface OpenedCheckinSession {
  id: string;
  /** Current code at the moment the server answered. */
  code: string;
  /** Per-session secret, only ever present for the lecturer who opened it. */
  code_secret: string | null;
  code_step: number;
  code_step_seconds: number;
  code_window_ends_at: string;
  server_now_ms: number;
  course_code: string;
  course_title: string;
  venue: string;
  department: string;
  level: string | null;
  session_date: string;
  starts_at: string;
  opens_at: string;
  expires_at: string;
  status: 'open' | 'closed';
  radius_m: number;
  venue_lat: number | null;
  venue_lng: number | null;
  attendee_count: number;
  expected_count: number;
  /** True when an admin or HOD opened this rather than the class lecturer. */
  opened_for_lecturer?: boolean;
}

export interface CheckinAttendeeRow {
  student_id: string;
  full_name: string;
  id_number: string;
  level: string;
  checked_in_at: string;
  status: CheckinMark;
  flag: CheckinFlag;
  distance_m: number | null;
  edited_at: string | null;
}

export interface CheckinRosterResult {
  session: OpenedCheckinSession;
  attendees: CheckinAttendeeRow[];
}

export interface SubmittedCheckinResult {
  session_id: string;
  record_id: string;
  status: CheckinMark;
  flag: CheckinFlag;
  distance_m: number | null;
  checked_in_at: string;
  /** True when this account already had a record; the first one is returned. */
  already_checked_in: boolean;
  course_code: string;
  course_title: string;
  venue: string;
  starts_at: string;
  attendee_count: number;
  expected_count: number;
}

/**
 * Open sessions for this student's next class. Empty unless a lecturer has a
 * real session running: the Campus tile is drawn from this and nothing else.
 */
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
  /** The class start. The window opens ten minutes before and closes fifteen after. */
  startsAt?: string;
  venueLat?: number | null;
  venueLng?: number | null;
  radiusM?: number;
  /** Only an admin or HOD names a department; a lecturer opens their own. */
  department?: string | null;
}): Promise<OpenedCheckinSession> {
  const { data, error } = await supabase.rpc('open_class_checkin_session', {
    p_course_code: input.courseCode,
    p_course_title: input.courseTitle ?? '',
    p_venue: input.venue ?? '',
    p_level: input.level ?? null,
    p_starts_at: input.startsAt ?? new Date().toISOString(),
    p_venue_lat: input.venueLat ?? null,
    p_venue_lng: input.venueLng ?? null,
    p_radius_m: input.radiusM ?? 60,
    p_department: input.department ?? null,
  });
  if (error) throw error;
  return data as OpenedCheckinSession;
}

export async function closeClassCheckinSession(sessionId: string, reason?: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('close_class_checkin_session', {
    p_session_id: sessionId,
    p_reason: reason ?? '',
  });
  if (error) throw error;
  return Boolean(data);
}

/**
 * Submit a code.
 *
 * The location arguments are what the device knows, not what it wishes: a
 * denied, unavailable or skipped fix is sent as such so the record can carry
 * the `location_off` flag. No fix is ever required for the check-in to count.
 */
export async function submitClassCheckin(input: {
  sessionId: string;
  code: string;
  deviceId: string;
  location: CheckinLocationState;
  lat?: number | null;
  lng?: number | null;
  accuracyM?: number | null;
}): Promise<SubmittedCheckinResult> {
  const { data, error } = await supabase.rpc('submit_class_checkin', {
    p_session_id: input.sessionId,
    p_code: input.code,
    p_device_id: input.deviceId,
    p_location: input.location,
    p_lat: input.lat ?? null,
    p_lng: input.lng ?? null,
    p_accuracy_m: input.accuracyM ?? null,
  });
  if (error) throw error;
  return data as SubmittedCheckinResult;
}

/** Correct a record. The lecturer who opened the session, or an admin/HOD. */
export async function amendClassCheckinRecord(input: {
  recordId: string;
  status: CheckinMark;
  reason?: string;
}): Promise<{ record_id: string; session_id: string; status: CheckinMark; edited_by: string }> {
  const { data, error } = await supabase.rpc('amend_class_checkin_record', {
    p_record_id: input.recordId,
    p_status: input.status,
    p_reason: input.reason ?? '',
  });
  if (error) throw error;
  return data as { record_id: string; session_id: string; status: CheckinMark; edited_by: string };
}

export async function fetchClassCheckinRoster(sessionId: string): Promise<CheckinRosterResult> {
  const { data, error } = await supabase.rpc('fetch_class_checkin_roster', {
    p_session_id: sessionId,
  });
  if (error) throw error;
  return data as CheckinRosterResult;
}
