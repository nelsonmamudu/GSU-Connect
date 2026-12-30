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
    p_radius_m: input.radiusM ?? 150,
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

/* --------------------------------------------------------------------------
 * The lecturer side.
 *
 * These reads and writes are for the person who teaches the class: which
 * courses they may start today, the live board behind the roster, accepting or
 * refusing a flag, adding a student by hand, and ending the session. Every one
 * of them is refused by the server for anybody else.
 * ------------------------------------------------------------------------ */

/** One course the signed-in lecturer (or their department) teaches. */
export interface CourseAssignment {
  course_id: string;
  course_code: string;
  course_title: string;
  level: string | null;
  department: string;
  lecturer_id: string;
  lecturer_name: string;
  is_mine: boolean;
  starts_at: string | null;
  ends_at: string | null;
  venue: string;
  open_session_id: string | null;
}

export interface CheckinBoardRow {
  record_id: string;
  student_id: string;
  full_name: string;
  id_number: string;
  level: string;
  checked_in_at: string;
  status: CheckinMark;
  flag: CheckinFlag;
  distance_m: number | null;
  edited_at: string | null;
  duplicate_device: boolean;
}

export interface CheckinAbsentRow {
  student_id: string;
  full_name: string;
  id_number: string;
  level: string;
}

export interface CheckinBoard {
  session: OpenedCheckinSession & {
    closed_at: string | null;
    created_by: string;
    creator_name: string;
    flagged_count: number;
    absent_count: number;
  };
  present: CheckinBoardRow[];
  flagged: CheckinBoardRow[];
  absent: CheckinAbsentRow[];
}

export interface CourseLecturerRow {
  id: string;
  department: string;
  level: string | null;
  course_code: string;
  lecturer_id: string;
  lecturer_name: string;
  lecturer_email: string;
  assigned_at: string;
}

export interface CourseLecturerManagement {
  department: string;
  assignments: CourseLecturerRow[];
  staff: Array<{ id: string; full_name: string; staff_id: string; level: string }>;
  can_assign: boolean;
}

export async function fetchMyCourseAssignments(day?: string): Promise<CourseAssignment[]> {
  const { data, error } = await supabase.rpc('list_my_course_assignments', {
    p_day: day ?? null,
  });
  if (error) throw error;
  return Array.isArray(data) ? (data as CourseAssignment[]) : [];
}

export async function fetchClassCheckinBoard(sessionId: string): Promise<CheckinBoard> {
  const { data, error } = await supabase.rpc('fetch_class_checkin_board', {
    p_session_id: sessionId,
  });
  if (error) throw error;
  return data as CheckinBoard;
}

export async function acceptClassCheckinFlag(recordId: string): Promise<{ record_id: string; flag: null }> {
  const { data, error } = await supabase.rpc('accept_class_checkin_flag', {
    p_record_id: recordId,
  });
  if (error) throw error;
  return data as { record_id: string; flag: null };
}

export async function refuseClassCheckinRecord(
  recordId: string,
  reason?: string,
): Promise<{ record_id: string; removed: boolean; student_id: string }> {
  const { data, error } = await supabase.rpc('refuse_class_checkin_record', {
    p_record_id: recordId,
    p_reason: reason ?? '',
  });
  if (error) throw error;
  return data as { record_id: string; removed: boolean; student_id: string };
}

export async function addClassCheckinByHand(input: {
  sessionId: string;
  studentId: string;
  status?: 'present' | 'late';
  note?: string;
}): Promise<{ record_id: string; student_id: string; status: CheckinMark; checked_in_at: string }> {
  const { data, error } = await supabase.rpc('add_class_checkin_by_hand', {
    p_session_id: input.sessionId,
    p_student_id: input.studentId,
    p_status: input.status ?? 'present',
    p_note: input.note ?? null,
  });
  if (error) throw error;
  return data as { record_id: string; student_id: string; status: CheckinMark; checked_in_at: string };
}

export async function listCourseLecturers(department?: string | null): Promise<CourseLecturerManagement> {
  const { data, error } = await supabase.rpc('list_course_lecturers', {
    p_department: department ?? null,
  });
  if (error) throw error;
  return data as CourseLecturerManagement;
}

export async function assignCourseLecturer(input: {
  department: string;
  level: string;
  courseCode: string;
  lecturerId: string;
}): Promise<{ id: string; department: string; level: string | null; course_code: string; lecturer_id: string }> {
  const { data, error } = await supabase.rpc('assign_course_lecturer', {
    p_department: input.department,
    p_level: input.level,
    p_course_code: input.courseCode,
    p_lecturer_id: input.lecturerId,
  });
  if (error) throw error;
  return data as { id: string; department: string; level: string | null; course_code: string; lecturer_id: string };
}

export async function removeCourseLecturer(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('remove_course_lecturer', { p_id: id });
  if (error) throw error;
  return Boolean(data);
}

/* --------------------------------------------------------------------------
 * After the class: the reports (386, 395) and the warning.
 * ------------------------------------------------------------------------ */

/** One past session in the lecturer's list. */
export interface CheckinReportRow {
  session_id: string;
  session_date: string;
  starts_at: string;
  course_code: string;
  course_title: string;
  venue: string;
  level: string;
  status: 'open' | 'closed';
  present: number;
  late: number;
  absent: number;
  expected: number;
}

export interface CourseReportSession {
  session_id: string;
  session_date: string;
  starts_at: string;
  present: number;
  late: number;
  absent: number;
  expected: number;
  percentage: number;
}

export interface CourseReportStudent {
  student_id: string;
  full_name: string;
  id_number: string;
  level: string;
  attended: number;
  total: number;
  percentage: number;
}

export interface CourseAttendanceReport {
  course_code: string;
  course_title: string;
  department: string;
  level: string;
  session_count: number;
  average_percentage: number;
  sessions: CourseReportSession[];
  needs_attention: CourseReportStudent[];
}

export async function fetchMyCheckinReports(limit = 40): Promise<CheckinReportRow[]> {
  const { data, error } = await supabase.rpc('list_my_checkin_reports', { p_limit: limit });
  if (error) throw error;
  return Array.isArray(data) ? (data as CheckinReportRow[]) : [];
}

export async function fetchCourseAttendanceReport(sessionId: string): Promise<CourseAttendanceReport> {
  const { data, error } = await supabase.rpc('course_attendance_report', { p_session_id: sessionId });
  if (error) throw error;
  return data as CourseAttendanceReport;
}

export async function notifyCheckinAbsentees(
  sessionId: string,
  message: string,
): Promise<{ session_id: string; sent: number }> {
  const { data, error } = await supabase.rpc('notify_class_checkin_absentees', {
    p_session_id: sessionId,
    p_message: message,
  });
  if (error) throw error;
  return data as { session_id: string; sent: number };
}
