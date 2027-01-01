/**
 * Chapter 12 · «Campus Hub» — screen ids, tab-bar rows and the `?campus12=<id>` door.
 * CSS-free so the eager shell reads the door only.
 */

export const CAMPUS12_SCREEN_IDS = [
  'campus-today',
  'class-radar',
  'class-radar-post',
  'campus-offline',
  'timetable-day',
  'class-add',
  'timetable-free',
  'calendar-month',
  'deadline-detail',
  'exam-clash',
  'timetable-week',
  'class-detail',
  'class-page-menu',
  'notices-list',
  'notices-search',
  'notice-actions',
  'notice-attachment',
  'emergency-student',
  'my-submissions',
  'notice-detail',
  'pq-list',
  'pq-course',
  'pq-answers',
  'pq-detail',
  'gpa-calc',
  'gpa-add-course',
  'gpa-history',
  'gpa-result',
  'library-home',
  'book-detail',
  'library-upload',
  'library-upload-done',
  'library-mine',
  'offline-files',
  'focus-timer',
  'focus-states',
  'deals-list',
  'deal-states',
  'campus-map',
  'map-places',
  'office-student',
  'office-student-page',
  'library-states',
  'timetable-exams',
] as const;

export type Campus12ScreenId = (typeof CAMPUS12_SCREEN_IDS)[number];

/** Rows that sit on the real Campus tab bar (the frames' `hasBar`). */
export const CAMPUS12_TAB_SCREENS: ReadonlySet<Campus12ScreenId> = new Set<Campus12ScreenId>([
  'campus-today',
  'class-radar',
  'campus-offline',
  'timetable-day',
  'timetable-free',
  'calendar-month',
  'timetable-week',
  'class-detail',
  'notices-list',
  'notices-search',
  'pq-list',
  'pq-course',
  'gpa-calc',
  'library-home',
  'library-mine',
  'focus-states',
  'deals-list',
  'campus-map',
  'map-places',
  'office-student',
  'library-states',
  'timetable-exams',
]);

export function isCampus12ScreenId(value: string): value is Campus12ScreenId {
  return (CAMPUS12_SCREEN_IDS as readonly string[]).includes(value);
}

/** Where back goes when the chapter's own stack is empty. */
export const CAMPUS12_PARENT: Record<Campus12ScreenId, Campus12ScreenId | null> = {
  'campus-today': null,
  'class-radar': 'campus-today',
  'class-radar-post': 'class-radar',
  'campus-offline': 'campus-today',
  'timetable-day': 'campus-today',
  'class-add': 'timetable-day',
  'timetable-free': 'timetable-day',
  'calendar-month': 'campus-today',
  'deadline-detail': 'campus-today',
  'exam-clash': 'timetable-exams',
  'timetable-week': 'campus-today',
  'class-detail': 'timetable-day',
  'class-page-menu': 'class-detail',
  'notices-list': 'campus-today',
  'notices-search': 'notices-list',
  'notice-actions': 'notice-detail',
  'notice-attachment': 'notice-detail',
  'emergency-student': 'notices-list',
  'my-submissions': 'notices-list',
  'notice-detail': 'notices-list',
  'pq-list': 'campus-today',
  'pq-course': 'pq-list',
  'pq-answers': 'pq-detail',
  'pq-detail': 'pq-list',
  'gpa-calc': 'campus-today',
  'gpa-add-course': 'gpa-calc',
  'gpa-history': 'gpa-calc',
  'gpa-result': 'gpa-calc',
  'library-home': 'campus-today',
  'book-detail': 'library-home',
  'library-upload': 'library-home',
  'library-upload-done': 'library-upload',
  'library-mine': 'library-home',
  'offline-files': 'library-mine',
  'focus-timer': 'campus-today',
  'focus-states': 'focus-timer',
  'deals-list': 'campus-today',
  'deal-states': 'deals-list',
  'campus-map': 'campus-today',
  'map-places': 'campus-map',
  'office-student': 'campus-today',
  'office-student-page': 'office-student',
  'library-states': 'library-home',
  'timetable-exams': 'timetable-week',
};

/** Read `?campus12=<id>` on first render; null when the query names no row. */
export function readCampus12Door(): Campus12ScreenId | null {
  if (typeof window === 'undefined') return null;
  try {
    const id = new URLSearchParams(window.location.search).get('campus12');
    return id && isCampus12ScreenId(id) ? id : null;
  } catch {
    return null;
  }
}
