/**
 * Chapter 20 · «Lecturer & Office Tools» — screen ids, the chapter's own stack
 * and the `?staff=<id>` door. Kept small and free of CSS so the eager shell can
 * read the door without paying for the chapter's injected stylesheet.
 * `staffMotion.ts` re-exports all of it beside the chapter's motion pack.
 */

/** The 26 Chapter 20 screens, in Book row order (642–667). */
export const STAFF_SCREEN_IDS = [
  'lect-home',
  'role-tools',
  'classrep-home',
  'class-moderate',
  'classrep-approvals',
  'classrep-post',
  'ambassador-codes',
  'office-hours',
  'lect-answer',
  'poll-new',
  'lect-mark-correct',
  'lect-file-verify',
  'my-classes',
  'announce-sent',
  'notice-audience',
  'office-request-open',
  'lostfound-admin',
  'mgmt-survey',
  'mgmt-concern',
  'emergency-compose',
  'mod-report-open',
  'lect-ask',
  'office-post',
  'notice-create',
  'office-readcounts',
  'class-poll',
] as const;

export type StaffScreenId = (typeof STAFF_SCREEN_IDS)[number];

/** Which screens sit on the bottom bar in their Book frames (kind: route, tab bar drawn). */
export const STAFF_TAB_SCREENS: ReadonlySet<StaffScreenId> = new Set<StaffScreenId>([
  'lect-home',
  'role-tools',
  'classrep-home',
]);

/** The two Still (safety) rows: opacity only, 180 ms. */
export const STAFF_STILL_SCREENS: ReadonlySet<StaffScreenId> = new Set<StaffScreenId>([
  'emergency-compose',
  'mod-report-open',
]);

/** The screen back returns to when the stack is empty (from the Book's entry / `after`). */
export const STAFF_PARENT: Record<StaffScreenId, StaffScreenId | null> = {
  'lect-home': null,
  'role-tools': null,
  'classrep-home': 'role-tools',
  'class-moderate': 'classrep-home',
  'classrep-approvals': 'classrep-home',
  'classrep-post': 'classrep-home',
  'ambassador-codes': 'classrep-home',
  'office-hours': 'lect-home',
  'lect-answer': 'lect-home',
  'poll-new': 'class-poll',
  'lect-mark-correct': 'lect-home',
  'lect-file-verify': 'lect-mark-correct',
  'my-classes': 'lect-home',
  'announce-sent': 'lect-home',
  'notice-audience': 'notice-create',
  'office-request-open': 'notice-audience',
  'lostfound-admin': 'office-request-open',
  'mgmt-survey': 'lostfound-admin',
  'mgmt-concern': 'mgmt-survey',
  'emergency-compose': 'mgmt-concern',
  'mod-report-open': 'emergency-compose',
  'lect-ask': 'lect-home',
  'office-post': 'lect-home',
  'notice-create': 'classrep-home',
  'office-readcounts': 'announce-sent',
  'class-poll': 'lect-home',
};

export function isStaffScreenId(value: unknown): value is StaffScreenId {
  return typeof value === 'string' && (STAFF_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?staff=<id>` — the door a capture (or a link) uses to open one Chapter 20 screen. */
export function readStaffDoor(search?: string): StaffScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('staff');
  return isStaffScreenId(id) ? id : null;
}
