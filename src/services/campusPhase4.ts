// Phase 4 RPCs (20261245): signed replies on named Pulse posts, event RSVPs,
// and personal schedule entries. Anonymous whispers never pass the server-side
// post_as = 'named' gate; LAUNCH_SCOPE.anonymousComments stays false.
import { supabase } from '../lib/supabase';
import type { CalendarEvent, CalendarEventType, UserRole } from '../types';

function emitWorkspaceChange(name: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(name));
  }
}

export interface PostReply {
  id: string;
  body: string;
  createdAt: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorDepartment: string | null;
  likeCount: number;
  likedByMe: boolean;
  mine: boolean;
}

export async function listPostReplyCounts(postIds: string[]): Promise<Record<string, number>> {
  if (!postIds.length) return {};
  const { data, error } = await supabase.rpc('post_reply_counts', { p_posts: postIds });
  if (error || !Array.isArray(data)) return {};
  const counts: Record<string, number> = {};
  for (const row of data as Array<{ post_id: string; reply_count: number | string }>) {
    counts[String(row.post_id)] = Number(row.reply_count) || 0;
  }
  return counts;
}

export async function listPostReplies(postId: string): Promise<PostReply[]> {
  const { data, error } = await supabase.rpc('list_post_replies', { p_post: postId });
  if (error) throw new Error('Could not load replies. Please try again.');
  return (Array.isArray(data) ? data : []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    body: String(row.body ?? ''),
    createdAt: String(row.created_at),
    authorId: String(row.author_id ?? ''),
    authorName: String(row.author_name ?? 'GSU Member'),
    authorRole: (row.author_role as UserRole) || 'student',
    authorDepartment: row.author_department ? String(row.author_department) : null,
    likeCount: Number(row.like_count) || 0,
    likedByMe: row.liked_by_me === true,
    mine: row.mine === true,
  }));
}

export async function submitPostReply(postId: string, body: string): Promise<string> {
  const { data, error } = await supabase.rpc('submit_post_reply', {
    p_post: postId,
    p_body: body,
  });
  if (error || !data) {
    throw new Error('Could not send your reply. Check its length or try again.');
  }
  return String(data);
}

export async function togglePostReplyLike(
  replyId: string,
): Promise<{ liked: boolean; likeCount: number }> {
  const { data, error } = await supabase.rpc('toggle_post_reply_like', { p_reply: replyId });
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) throw new Error('Could not update that like. Please try again.');
  return { liked: row.liked === true, likeCount: Number(row.like_count) || 0 };
}

export async function fetchMyEventRsvps(): Promise<Set<string>> {
  const { data, error } = await supabase.rpc('my_event_rsvps');
  if (error || !Array.isArray(data)) return new Set();
  return new Set(data.map((row: { event_id: string }) => String(row.event_id)));
}

export async function toggleEventRsvp(eventId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('toggle_event_rsvp', { p_event: eventId });
  if (error) throw new Error('Could not update your RSVP. Please try again.');
  emitWorkspaceChange('gsu:event-rsvps-changed');
  return data === true;
}

const KIND_TO_EVENT_TYPE: Record<string, CalendarEventType> = {
  class: 'campus_event',
  event: 'seminar',
  due: 'deadline',
  exam: 'exam',
};

export const PERSONAL_SCHEDULE_KINDS = [
  { key: 'class', label: 'Class', eventType: 'campus_event' as CalendarEventType },
  { key: 'event', label: 'Event', eventType: 'seminar' as CalendarEventType },
  { key: 'due', label: 'Deadline', eventType: 'deadline' as CalendarEventType },
  { key: 'exam', label: 'Exam', eventType: 'exam' as CalendarEventType },
] as const;

export async function fetchPersonalScheduleEvents(uid: string): Promise<CalendarEvent[]> {
  const { data, error } = await supabase.rpc('list_personal_schedule');
  if (error || !Array.isArray(data)) return [];
  return data.map((row: Record<string, unknown>): CalendarEvent => ({
    id: `personal:${String(row.id)}`,
    title: String(row.title ?? ''),
    description: '',
    eventType: KIND_TO_EVENT_TYPE[String(row.kind)] || 'campus_event',
    date: String(row.entry_date).slice(0, 10),
    startTime: String(row.start_time ?? '').slice(0, 5),
    endTime: row.end_time ? String(row.end_time).slice(0, 5) : '',
    venue: String(row.venue ?? ''),
    courseCode: String(row.course_code ?? ''),
    department: '',
    level: 'All',
    authorId: uid,
    authorName: 'Personal schedule',
    authorRole: 'student',
    personal: true,
  }));
}

export interface PersonalScheduleInput {
  title: string;
  courseCode: string;
  kind: 'class' | 'event' | 'due' | 'exam';
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
}

export async function addPersonalScheduleEntry(input: PersonalScheduleInput): Promise<void> {
  const { error } = await supabase.rpc('add_personal_schedule_entry', {
    p_title: input.title,
    p_course_code: input.courseCode,
    p_kind: input.kind,
    p_date: input.date,
    p_start_time: input.startTime,
    p_end_time: input.endTime || null,
    p_venue: input.venue,
  });
  if (error) throw new Error('Could not save to your schedule. Check the times and try again.');
  emitWorkspaceChange('gsu:personal-schedule-changed');
}

export async function deletePersonalScheduleEntry(personalId: string): Promise<void> {
  const rawId = personalId.startsWith('personal:') ? personalId.slice('personal:'.length) : personalId;
  const { error } = await supabase.rpc('delete_personal_schedule_entry', { p_id: rawId });
  if (error) throw new Error('Could not remove that entry. Please try again.');
  emitWorkspaceChange('gsu:personal-schedule-changed');
}
