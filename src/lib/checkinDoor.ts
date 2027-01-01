/**
 * Chapter 13 · «Class Check-in» — screen ids, tab-bar rows, parent map and the
 * `?checkin=<id>` door. CSS-free so the eager shell reads the door only.
 */

/** The 16 Chapter 13 screens, in Book row order (380–395). */
export const CHECKIN_SCREEN_IDS = [
  'checkin-student',
  'checkin-states',
  'checkin-why',
  'attendance-mine',
  'lect-class-pick',
  'roster-flagged',
  'attendance-export',
  'checkin-success',
  'checkin-wrong',
  'checkin-gps',
  'checkin-lecturer-start',
  'checkin-lecturer-code',
  'checkin-end-confirm',
  'checkin-roster',
  'checkin-projector',
  'checkin-summary',
] as const;

export type CheckinScreenId = (typeof CHECKIN_SCREEN_IDS)[number];

/** Rows that sit on the real Campus tab bar (the frames' `hasBar`). */
export const CHECKIN_TAB_SCREENS: ReadonlySet<CheckinScreenId> = new Set<CheckinScreenId>([
  'checkin-states',
  'attendance-mine',
  'checkin-lecturer-start',
  'checkin-lecturer-code',
  'checkin-roster',
  'checkin-summary',
]);

/** Where back goes when the chapter's own stack is empty. */
export const CHECKIN_PARENT: Record<CheckinScreenId, CheckinScreenId | null> = {
  'checkin-student': null,
  'checkin-states': 'checkin-student',
  'checkin-why': 'checkin-gps',
  'attendance-mine': 'checkin-student',
  'lect-class-pick': 'checkin-lecturer-start',
  'roster-flagged': 'checkin-roster',
  'attendance-export': null,
  'checkin-success': null,
  'checkin-wrong': 'checkin-student',
  'checkin-gps': null,
  'checkin-lecturer-start': null,
  'checkin-lecturer-code': 'checkin-lecturer-start',
  'checkin-end-confirm': 'checkin-lecturer-code',
  'checkin-roster': 'checkin-lecturer-code',
  'checkin-projector': 'checkin-lecturer-code',
  'checkin-summary': 'attendance-export',
};

export function isCheckinScreenId(value: unknown): value is CheckinScreenId {
  return typeof value === 'string' && (CHECKIN_SCREEN_IDS as readonly string[]).includes(value);
}

/** `?checkin=<id>` — the door a capture (or a link) uses to open one Chapter 13 screen. */
export function readCheckinDoor(search?: string): CheckinScreenId | null {
  if (typeof window === 'undefined') return null;
  const raw = (search ?? window.location.search).replace(/^\?/, '');
  const params = new URLSearchParams(raw);
  const id = params.get('checkin');
  return isCheckinScreenId(id) ? id : null;
}
